import { File, Permission } from '../models/index.js';
import { saveEncryptedFile, getEncryptedFile, deleteEncryptedFile } from '../services/storageService.js';
import { encryptBuffer, decryptBuffer, sha256 } from '../services/encryptionService.js';
import { storeDataKey, retrieveDataKey, destroyDataKey } from '../services/keyManagementService.js';
import { logAudit } from '../services/auditService.js';
import { scanBuffer } from '../services/malwareScanService.js';
import { uploadBytes } from '../services/metricsService.js';
import { publicFile } from '../utils/serializers.js';
import { logger } from '../utils/logger.js';

/** Returns the file if `user` may access it at `requiredLevel`, otherwise null. */
async function accessible(id, user, requiredLevel = 'READ') {
  const f = await File.findByPk(id);
  if (!f || f.status === 'DELETED') return null;
  if (f.UserId === user.id || user.role === 'ADMIN') return f;
  const perm = await Permission.findOne({ where: { FileId: id, UserId: user.id } });
  if (!perm) return null;
  if (requiredLevel === 'WRITE' && perm.permission !== 'WRITE') return null;
  return f;
}

const chainEvent = (type, f, user) => ({
  type, fileId: f.id, userId: user.id, contentHash: f.contentHash, timestamp: new Date().toISOString()
});

/** Scan → encrypt → wrap key → store ciphertext. Returns the columns to persist. */
async function protectAndStore(file) {
  const scan = await scanBuffer(file.buffer);
  if (!scan.clean) return { rejected: scan };

  const encrypted = encryptBuffer(file.buffer);
  let keyInfo = null;
  let stored = null;
  try {
    keyInfo = await storeDataKey(encrypted.dataKey);
    stored = await saveEncryptedFile(encrypted.ciphertext, file.originalname);
  } catch (err) {
    if (stored?.storageKey) await deleteEncryptedFile(stored.storageKey, stored.storageProvider).catch(() => {});
    throw err;
  } finally {
    encrypted.dataKey.fill(0);
  }
  return {
    keyInfo, stored,
    columns: {
      originalName: file.originalname,
      storedName: stored.storedName,
      mimeType: file.mimetype,
      size: file.size,
      storageKey: stored.storageKey,
      cid: stored.cid,
      storageProvider: stored.storageProvider,
      encryptionAlgorithm: encrypted.algorithm,
      encryptionIv: encrypted.iv,
      encryptionAuthTag: encrypted.authTag,
      keyRef: keyInfo.keyRef,
      keyProvider: keyInfo.provider,
      contentHash: encrypted.contentHash
    }
  };
}

async function rollback(result) {
  if (result?.stored?.storageKey) await deleteEncryptedFile(result.stored.storageKey, result.stored.storageProvider).catch(() => {});
  if (result?.keyInfo?.keyRef) await destroyDataKey(result.keyInfo.keyRef).catch(() => {});
}

export async function uploadFile(req, res, next) {
  let result = null;
  try {
    if (!req.file) return res.status(400).json({ message: 'A file is required.' });
    result = await protectAndStore(req.file);
    if (result.rejected) return res.status(422).json({ message: 'Upload rejected: malware detected.', scan: result.rejected });

    const f = await File.create({ ...result.columns, UserId: req.user.id });
    uploadBytes.inc(Number(f.size));
    await logAudit({
      userId: req.user.id, fileId: f.id, action: 'FILE_UPLOADED_ENCRYPTED',
      details: { originalName: f.originalName, size: Number(f.size), storageProvider: f.storageProvider, contentHash: f.contentHash },
      blockchainPayload: chainEvent('FILE_UPLOADED', f, req.user)
    });
    res.status(201).json({ file: publicFile(f) });
  } catch (e) {
    await rollback(result);
    next(e);
  }
}

export async function updateFile(req, res, next) {
  let result = null;
  let committed = false;
  try {
    const f = await accessible(req.params.id, req.user, 'WRITE');
    if (!f) return res.status(403).json({ message: 'File not found or WRITE permission denied.' });
    if (!req.file) return res.status(400).json({ message: 'New file content is required for update.' });

    result = await protectAndStore(req.file);
    if (result.rejected) return res.status(422).json({ message: 'Upload rejected: malware detected.', scan: result.rejected });

    const previous = { keyRef: f.keyRef, storageKey: f.storageKey, storageProvider: f.storageProvider };
    await f.update(result.columns);
    committed = true; // from here on the NEW blob/key are referenced by the database and must never be rolled back

    // Best-effort cleanup of the superseded version; failure must not fail a committed update.
    if (previous.keyRef) await destroyDataKey(previous.keyRef).catch((err) => logger.warn('Old key cleanup failed', { fileId: f.id, error: err.message }));
    if (previous.storageKey) await deleteEncryptedFile(previous.storageKey, previous.storageProvider).catch((err) => logger.warn('Old blob cleanup failed', { fileId: f.id, error: err.message }));

    await logAudit({
      userId: req.user.id, fileId: f.id, action: 'FILE_UPDATED_ENCRYPTED',
      details: { originalName: f.originalName, size: Number(f.size), storageProvider: f.storageProvider, contentHash: f.contentHash },
      blockchainPayload: chainEvent('FILE_UPDATED', f, req.user)
    });
    res.json({ message: 'File updated successfully.', file: publicFile(f) });
  } catch (e) {
    if (!committed) await rollback(result);
    next(e);
  }
}

export async function listFiles(req, res, next) {
  try {
    const owned = await File.findAll({ where: { UserId: req.user.id, status: 'ACTIVE' }, order: [['createdAt', 'DESC']] });
    const shared = await req.user.getSharedFiles({ where: { status: 'ACTIVE' }, joinTableAttributes: ['permission'] });
    res.json({ owned: owned.map(publicFile), shared: shared.map(publicFile) });
  } catch (e) { next(e); }
}

export async function getFile(req, res, next) {
  try {
    const f = await accessible(req.params.id, req.user, 'READ');
    if (!f) return res.status(404).json({ message: 'File not found or access denied.' });
    res.json({ file: publicFile(f) });
  } catch (e) { next(e); }
}

export async function downloadFile(req, res, next) {
  try {
    const f = await accessible(req.params.id, req.user, 'READ');
    if (!f) return res.status(404).json({ message: 'File not found or access denied.' });
    if (!f.keyRef) return res.status(410).json({ message: 'File encryption key has been destroyed (crypto-shredded).' });

    const ciphertext = await getEncryptedFile(f.storageKey, f.storageProvider);
    const dataKey = await retrieveDataKey(f.keyRef);
    let plain;
    try {
      plain = decryptBuffer(ciphertext, { dataKey, iv: f.encryptionIv, authTag: f.encryptionAuthTag });
    } finally { dataKey.fill(0); }
    if (f.contentHash && sha256(plain) !== f.contentHash) return res.status(500).json({ message: 'Integrity verification failed.' });

    await logAudit({ userId: req.user.id, fileId: f.id, action: 'FILE_DOWNLOADED_AND_DECRYPTED' });
    const asciiName = f.originalName.replace(/[^\x20-\x7e]|["\\]/g, '_');
    res.setHeader('Content-Type', f.mimeType || 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${asciiName}"; filename*=UTF-8''${encodeURIComponent(f.originalName)}`);
    res.setHeader('Cache-Control', 'no-store');
    res.send(plain);
  } catch (e) { next(e); }
}

export async function deleteFile(req, res, next) {
  try {
    const f = await File.findByPk(req.params.id);
    if (!f || f.status === 'DELETED') return res.status(404).json({ message: 'File not found.' });
    if (f.UserId !== req.user.id && req.user.role !== 'ADMIN') return res.status(403).json({ message: 'Only owner or admin can delete this file.' });

    const { keyRef, storageKey, storageProvider } = f;
    // Crypto-shredding first: once keyRef is nulled the ciphertext is permanently unreadable.
    await f.update({ status: 'DELETED', keyRef: null });
    await destroyDataKey(keyRef).catch((err) => logger.warn('Key destruction hook failed', { fileId: f.id, error: err.message }));
    await deleteEncryptedFile(storageKey, storageProvider).catch((err) => logger.warn('Blob deletion failed (already shredded)', { fileId: f.id, error: err.message }));

    await logAudit({
      userId: req.user.id, fileId: f.id, action: 'FILE_DELETED_AND_KEY_REVOKED',
      blockchainPayload: chainEvent('FILE_DELETED', f, req.user)
    });
    res.json({ message: 'File deleted successfully.' });
  } catch (e) { next(e); }
}
