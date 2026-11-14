import { File, User, Permission } from '../models/index.js';
import { logAudit } from '../services/auditService.js';
import { isUuid } from '../utils/validate.js';

async function ownedFile(id, user) {
  const f = await File.findByPk(id);
  return f && f.status !== 'DELETED' && (f.UserId === user.id || user.role === 'ADMIN') ? f : null;
}

const event = (type, f, user) => ({ type, fileId: f.id, userId: user.id, contentHash: f.contentHash, timestamp: new Date().toISOString() });

export async function shareFile(req, res, next) {
  try {
    const { email, permission = 'READ' } = req.body || {};
    if (!email || typeof email !== 'string') return res.status(400).json({ message: 'Recipient email is required.' });
    const p = String(permission).toUpperCase();
    if (!['READ', 'WRITE'].includes(p)) return res.status(400).json({ message: 'permission must be READ or WRITE.' });

    const f = await ownedFile(req.params.id, req.user);
    if (!f) return res.status(404).json({ message: 'File not found or not owned.' });
    const recipient = await User.findOne({ where: { email: email.trim().toLowerCase() } });
    if (!recipient) return res.status(404).json({ message: 'Recipient user not found.' });
    if (recipient.id === f.UserId) return res.status(400).json({ message: 'You already own this file.' });

    const [record, created] = await Permission.findOrCreate({ where: { FileId: f.id, UserId: recipient.id }, defaults: { permission: p } });
    if (!created) await record.update({ permission: p });

    await logAudit({
      userId: req.user.id, fileId: f.id, action: 'FILE_SHARED',
      details: { recipientId: recipient.id, permission: p },
      blockchainPayload: event('FILE_SHARED', f, req.user)
    });
    res.json({ message: 'File shared successfully.', recipient: { id: recipient.id, email: recipient.email }, permission: p });
  } catch (e) { next(e); }
}

export async function listAccess(req, res, next) {
  try {
    const f = await ownedFile(req.params.id, req.user);
    if (!f) return res.status(404).json({ message: 'File not found or not owned.' });
    const permissions = await Permission.findAll({ where: { FileId: f.id }, include: [{ model: User, attributes: ['id', 'name', 'email'] }] });
    res.json({ permissions });
  } catch (e) { next(e); }
}

export async function revokeAccess(req, res, next) {
  try {
    if (!isUuid(req.params.userId)) return res.status(400).json({ message: 'Invalid identifier.' });
    const f = await ownedFile(req.params.id, req.user);
    if (!f) return res.status(404).json({ message: 'File not found or not owned.' });
    const p = await Permission.findOne({ where: { FileId: f.id, UserId: req.params.userId } });
    if (!p) return res.status(404).json({ message: 'Permission not found.' });
    await p.destroy();
    await logAudit({
      userId: req.user.id, fileId: f.id, action: 'FILE_ACCESS_REVOKED',
      details: { recipientId: req.params.userId },
      blockchainPayload: event('FILE_ACCESS_REVOKED', f, req.user)
    });
    res.json({ message: 'Access revoked successfully.' });
  } catch (e) { next(e); }
}
