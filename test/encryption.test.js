import test from 'node:test';
import assert from 'node:assert/strict';
import { encryptBuffer, decryptBuffer, sha256 } from '../src/services/encryptionService.js';

const plain = Buffer.from('top secret payload \u2713');

test('AES-256-GCM round trip restores the plaintext', () => {
  const e = encryptBuffer(plain);
  assert.equal(e.algorithm, 'AES-256-GCM');
  assert.notDeepEqual(e.ciphertext, plain);
  assert.equal(e.contentHash, sha256(plain));
  assert.deepEqual(decryptBuffer(e.ciphertext, e), plain);
});

test('every encryption uses a fresh key and IV', () => {
  const a = encryptBuffer(plain), b = encryptBuffer(plain);
  assert.notDeepEqual(a.dataKey, b.dataKey);
  assert.notEqual(a.iv, b.iv);
});

test('tampered ciphertext, tag or wrong key is rejected', () => {
  const e = encryptBuffer(plain);
  const flipped = Buffer.from(e.ciphertext); flipped[0] ^= 0xff;
  assert.throws(() => decryptBuffer(flipped, e));
  const badTag = Buffer.from(e.authTag, 'base64'); badTag[0] ^= 0xff;
  assert.throws(() => decryptBuffer(e.ciphertext, { ...e, authTag: badTag.toString('base64') }));
  assert.throws(() => decryptBuffer(e.ciphertext, { ...e, dataKey: Buffer.alloc(32, 1) }));
});

test('handles empty files', () => {
  const e = encryptBuffer(Buffer.alloc(0));
  assert.equal(decryptBuffer(e.ciphertext, e).length, 0);
});
