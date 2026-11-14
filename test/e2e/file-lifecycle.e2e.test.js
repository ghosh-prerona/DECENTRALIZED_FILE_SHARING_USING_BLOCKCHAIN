import test from 'node:test';
import assert from 'node:assert/strict';

/**
 * End-to-end suite against a running API with real PostgreSQL (+ ClamAV when E2E_MALWARE_SCAN=true).
 * Run with:  npm run test:e2e      (starts docker-compose.e2e.yml, then executes this file)
 * Skipped automatically when TEST_API_URL is not set.
 */
const BASE = process.env.TEST_API_URL;
const skip = BASE ? false : 'TEST_API_URL not configured';
const uniq = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

async function call(path, { token, method = 'GET', json, form } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  let body;
  if (json) { headers['Content-Type'] = 'application/json'; body = JSON.stringify(json); }
  if (form) body = form;
  return fetch(`${BASE}${path}`, { method, headers, body });
}
async function register(label) {
  const email = `e2e-${label}-${uniq()}@example.com`;
  const res = await call('/api/auth/register', { method: 'POST', json: { name: label, email, password: 'correct-horse-battery' } });
  assert.equal(res.status, 201);
  return { ...(await res.json()), email };
}
function fileForm(content, name = 'note.txt', type = 'text/plain') {
  const form = new FormData();
  form.append('file', new Blob([content], { type }), name);
  return form;
}

test('upload -> scan -> encrypt -> store -> download -> decrypt -> share -> revoke -> delete', { skip }, async (t) => {
  const content = `secret-content-${uniq()}`;
  let alice, bob, fileId;

  await t.test('register and authenticate two users', async () => {
    alice = await register('alice');
    bob = await register('bob');
    const me = await (await call('/api/auth/me', { token: alice.token })).json();
    assert.equal(me.user.email, alice.email);
    assert.equal((await call('/api/auth/login', { method: 'POST', json: { email: alice.email, password: 'wrong-password' } })).status, 401);
  });

  await t.test('owner uploads; response exposes no key material', async () => {
    const res = await call('/api/files/upload', { method: 'POST', token: alice.token, form: fileForm(content) });
    assert.equal(res.status, 201);
    const { file } = await res.json();
    fileId = file.id;
    for (const k of ['keyRef', 'storageKey', 'encryptionIv', 'encryptionAuthTag', 'storedName']) assert.ok(!(k in file), `${k} leaked`);
    assert.ok(file.contentHash);
  });

  await t.test('owner downloads the exact plaintext', async () => {
    const res = await call(`/api/files/${fileId}/download`, { token: alice.token });
    assert.equal(res.status, 200);
    assert.equal(await res.text(), content);
  });

  await t.test('a stranger cannot see or download it', async () => {
    assert.equal((await call(`/api/files/${fileId}/download`, { token: bob.token })).status, 404);
    const list = await (await call('/api/files', { token: bob.token })).json();
    assert.equal(list.shared.length, 0);
  });

  await t.test('READ share allows download but not update or delete', async () => {
    const share = await call(`/api/files/${fileId}/share`, { method: 'POST', token: alice.token, json: { email: bob.email, permission: 'READ' } });
    assert.equal(share.status, 200);
    assert.equal(await (await call(`/api/files/${fileId}/download`, { token: bob.token })).text(), content);
    const list = await (await call('/api/files', { token: bob.token })).json();
    assert.equal(list.shared[0].permission, 'READ');
    assert.equal((await call(`/api/files/${fileId}`, { method: 'PUT', token: bob.token, form: fileForm('x') })).status, 403);
    assert.equal((await call(`/api/files/${fileId}`, { method: 'DELETE', token: bob.token })).status, 403);
  });

  await t.test('WRITE share lets the collaborator replace the content', async () => {
    await call(`/api/files/${fileId}/share`, { method: 'POST', token: alice.token, json: { email: bob.email, permission: 'WRITE' } });
    const res = await call(`/api/files/${fileId}`, { method: 'PUT', token: bob.token, form: fileForm('updated-content') });
    assert.equal(res.status, 200);
    assert.equal(await (await call(`/api/files/${fileId}/download`, { token: alice.token })).text(), 'updated-content');
  });

  await t.test('revoking access denies the next download', async () => {
    assert.equal((await call(`/api/files/${fileId}/access/${bob.user.id}`, { method: 'DELETE', token: alice.token })).status, 200);
    assert.equal((await call(`/api/files/${fileId}/download`, { token: bob.token })).status, 404);
  });

  await t.test('JSON files download as bytes (regression)', async () => {
    const up = await (await call('/api/files/upload', { method: 'POST', token: alice.token, form: fileForm('{"a":1}', 'a.json', 'application/json') })).json();
    const res = await call(`/api/files/${up.file.id}/download`, { token: alice.token });
    assert.equal(await res.text(), '{"a":1}');
  });

  await t.test('malformed ids are rejected with 400', async () => {
    assert.equal((await call('/api/files/not-a-uuid', { token: alice.token })).status, 400);
  });

  await t.test('delete crypto-shreds the file', async () => {
    assert.equal((await call(`/api/files/${fileId}`, { method: 'DELETE', token: alice.token })).status, 200);
    assert.equal((await call(`/api/files/${fileId}/download`, { token: alice.token })).status, 404);
    const logs = await (await call('/api/audit/me', { token: alice.token })).json();
    assert.ok(logs.logs.some((l) => l.action === 'FILE_DELETED_AND_KEY_REVOKED'));
  });
});

test('infected upload is rejected (needs ClamAV: E2E_MALWARE_SCAN=true)', { skip: skip || process.env.E2E_MALWARE_SCAN !== 'true' }, async () => {
  const { token } = await register('mallory');
  // EICAR standard antivirus test string, assembled so this source file is not itself flagged by scanners.
  const eicar = ['X5O!P%@AP[4\\PZX54(P^)7CC)7}$', 'EICAR-STANDARD-ANTIVIRUS-TEST-FILE!', '$H+H*'].join('');
  const res = await call('/api/files/upload', { method: 'POST', token, form: fileForm(eicar, 'eicar.com', 'application/octet-stream') });
  assert.equal(res.status, 422);
});
