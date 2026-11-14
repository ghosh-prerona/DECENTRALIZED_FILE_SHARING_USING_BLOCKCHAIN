import test from 'node:test';
import assert from 'node:assert/strict';
import { confirmationsFor, isFinal, receiptIdentity } from '../src/services/blockchainFinalityService.js';

test('confirmation depth is calculated correctly', () => {
  const r = { blockNumber: 100 };
  assert.equal(confirmationsFor(r, 111), 12);
  assert.equal(isFinal(r, 111, 12), true);
  assert.equal(isFinal(r, 110, 12), false);
});

test('missing receipts and future blocks yield zero confirmations', () => {
  assert.equal(confirmationsFor(null, 10), 0);
  assert.equal(confirmationsFor({ blockNumber: 50 }, 10), 0);
});

test('receiptIdentity normalises ethers v6 receipts', () => {
  assert.deepEqual(receiptIdentity({ blockNumber: 1, blockHash: '0xb', hash: '0xt' }), { blockNumber: 1, blockHash: '0xb', transactionHash: '0xt' });
  assert.equal(receiptIdentity(null), null);
});
