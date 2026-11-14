import test from 'node:test';
import assert from 'node:assert/strict';
import { publicFile, publicUser } from '../src/utils/serializers.js';
import { isUuid } from '../src/utils/validate.js';

test('publicFile never exposes key material or storage internals', () => {
  const row = {
    id: 'a', originalName: 'n.txt', mimeType: 'text/plain', size: '12', status: 'ACTIVE', UserId: 'u',
    storageKey: 'SECRET', storedName: 'SECRET', keyRef: 'local:SECRET', keyProvider: 'local',
    encryptionIv: 'SECRET', encryptionAuthTag: 'SECRET', contentHash: 'h', Permission: { permission: 'READ' }
  };
  const out = publicFile({ toJSON: () => row });
  assert.equal(out.size, 12);
  assert.equal(out.permission, 'READ');
  assert.equal(JSON.stringify(out).includes('SECRET'), false);
  for (const k of ['keyRef', 'storageKey', 'storedName', 'encryptionIv', 'encryptionAuthTag', 'keyProvider']) assert.ok(!(k in out), k);
  assert.equal(publicFile(null), null);
});

test('publicUser omits the password hash', () => {
  assert.deepEqual(Object.keys(publicUser({ id: 1, name: 'n', email: 'e', role: 'USER', passwordHash: 'x' })).sort(), ['email', 'id', 'name', 'role']);
});

test('isUuid', () => {
  assert.equal(isUuid('3f2b8c1e-5d4a-4e6b-9c7d-0a1b2c3d4e5f'), true);
  for (const bad of ['', 'abc', '1; DROP TABLE users', null, undefined, 42]) assert.equal(isUuid(bad), false);
});
