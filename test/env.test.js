import test from 'node:test';
import assert from 'node:assert/strict';
import { validateEnv } from '../src/config/env.js';

const base = { DB_HOST: 'h', DB_NAME: 'd', DB_USER: 'u', DB_PASSWORD: 'p', JWT_SECRET: 's' };
const prod = {
  ...base, NODE_ENV: 'production', JWT_SECRET: 'x'.repeat(40), KMS_PROVIDER: 'aws-kms', AWS_KMS_KEY_ID: 'k',
  STORAGE_PROVIDER: 's3', STORAGE_BUCKET: 'b', CLIENT_URL: 'https://app.example.com',
  BLOCKCHAIN_RPC_URL: 'http://rpc', BLOCKCHAIN_CONTRACT_ADDRESS: '0x1', BLOCKCHAIN_PRIVATE_KEY: '0x2'
};

test('accepts minimal development configuration', () => {
  assert.doesNotThrow(() => validateEnv(base));
});

test('reports every missing required variable', () => {
  assert.throws(() => validateEnv({ DB_HOST: 'h' }), /DB_NAME, DB_USER, DB_PASSWORD, JWT_SECRET/);
});

test('rejects unknown providers and malformed master key', () => {
  assert.throws(() => validateEnv({ ...base, KMS_PROVIDER: 'nope' }), /Unsupported KMS_PROVIDER/);
  assert.throws(() => validateEnv({ ...base, STORAGE_PROVIDER: 'ftp' }), /Unsupported STORAGE_PROVIDER/);
  assert.throws(() => validateEnv({ ...base, LOCAL_MASTER_KEY: 'c2hvcnQ=' }), /32 bytes/);
});

test('production refuses local KMS, local storage and weak secrets', () => {
  assert.throws(() => validateEnv({ ...prod, KMS_PROVIDER: 'local' }), /KMS_PROVIDER=local/);
  assert.throws(() => validateEnv({ ...prod, STORAGE_PROVIDER: 'local' }), /STORAGE_PROVIDER=local/);
  assert.throws(() => validateEnv({ ...prod, JWT_SECRET: 'short' }), /JWT_SECRET/);
  assert.throws(() => validateEnv({ ...prod, BLOCKCHAIN_RPC_URL: '' }), /BLOCKCHAIN_RPC_URL/);
});

test('valid production config passes and warns about scanning/metrics', () => {
  const warnings = validateEnv(prod);
  assert.equal(warnings.length, 2);
  assert.equal(validateEnv({ ...prod, MALWARE_SCAN_ENABLED: 'true', METRICS_TOKEN: 't' }).length, 0);
});
