import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'dc-storage-'));
process.env.UPLOAD_DIR = dir;
process.env.STORAGE_PROVIDER = 'local';
const { saveEncryptedFile, getEncryptedFile, deleteEncryptedFile } = await import('../src/services/storageService.js');

test.after(() => fs.rm(dir, { recursive: true, force: true }));

test('local storage save / get / delete lifecycle', async () => {
  const data = Buffer.from('ciphertext-bytes');
  const stored = await saveEncryptedFile(data, '../../evil name?.txt');
  assert.equal(stored.storageProvider, 'local');
  assert.ok(stored.storageKey.endsWith('.enc'));
  assert.ok(!stored.storageKey.includes('/') && !stored.storageKey.includes('\\'), 'key must not contain path separators');
  assert.deepEqual(await getEncryptedFile(stored.storageKey, 'local'), data);
  await deleteEncryptedFile(stored.storageKey, 'local');
  await assert.rejects(getEncryptedFile(stored.storageKey, 'local'));
  await deleteEncryptedFile(stored.storageKey, 'local'); // idempotent
});

test('path traversal in a stored key cannot escape the upload directory', async () => {
  await assert.rejects(getEncryptedFile('../../../../etc/passwd', 'local'), (e) => e.code === 'ENOENT');
});

test('very long file names are truncated safely', async () => {
  const stored = await saveEncryptedFile(Buffer.from('x'), `${'a'.repeat(500)}.pdf`);
  assert.ok(stored.storageKey.length < 200);
  await deleteEncryptedFile(stored.storageKey, 'local');
});

test('unsupported providers are rejected', async () => {
  await assert.rejects(getEncryptedFile('k', 'ftp'), /Unsupported storage provider/);
});
