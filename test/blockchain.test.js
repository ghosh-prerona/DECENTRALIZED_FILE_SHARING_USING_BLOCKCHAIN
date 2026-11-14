import test from 'node:test';
import assert from 'node:assert/strict';
import { canonicalEvent, recordBlockchainEvent } from '../src/services/blockchainService.js';
import { backoff } from '../src/services/blockchainQueueService.js';

const ev = { type: 'FILE_UPLOADED', fileId: 'f1', userId: 'u1', contentHash: 'abc', timestamp: '2026-01-01T00:00:00.000Z' };

test('canonical event hash is deterministic and sensitive to every field', () => {
  const a = canonicalEvent(ev);
  assert.equal(a.eventHash, canonicalEvent({ ...ev }).eventHash);
  for (const change of [{ type: 'FILE_DELETED' }, { fileId: 'f2' }, { userId: 'u2' }, { contentHash: 'abd' }, { timestamp: '2026-01-01T00:00:01.000Z' }]) {
    assert.notEqual(a.eventHash, canonicalEvent({ ...ev, ...change }).eventHash, JSON.stringify(change));
  }
  assert.match(a.eventHash, /^0x[0-9a-f]{64}$/);
});

test('integration reports disabled (no throw) when not configured', async () => {
  for (const k of ['BLOCKCHAIN_RPC_URL', 'BLOCKCHAIN_CONTRACT_ADDRESS', 'BLOCKCHAIN_PRIVATE_KEY']) delete process.env[k];
  const r = await recordBlockchainEvent(ev);
  assert.equal(r.enabled, false);
  assert.equal(r.txHash, null);
});

test('retry backoff grows exponentially and is capped at one hour', () => {
  assert.equal(backoff(1), 2000);
  assert.equal(backoff(3), 8000);
  assert.equal(backoff(50), 1000 * 2 ** 10);
  assert.ok(backoff(50) <= 3600000);
});
