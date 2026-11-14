import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';

process.env.KMS_PROVIDER = 'local';
process.env.LOCAL_MASTER_KEY = crypto.randomBytes(32).toString('base64');
const kms = await import('../src/services/keyManagementService.js');

test('local KMS round trip', async () => {
  const key = crypto.randomBytes(32);
  const stored = await kms.storeDataKey(key);
  assert.equal(stored.provider, 'local');
  assert.deepEqual(await kms.retrieveDataKey(stored.keyRef), key);
});

test('a null key reference (crypto-shredded) cannot be recovered', async () => {
  await assert.rejects(kms.retrieveDataKey(null), /crypto-shredded|destroyed/);
});

test('a key reference wrapped under a different master key cannot be unwrapped', async () => {
  const stored = await kms.storeDataKey(crypto.randomBytes(32));
  process.env.LOCAL_MASTER_KEY = crypto.randomBytes(32).toString('base64');
  await assert.rejects(kms.retrieveDataKey(stored.keyRef));
});
