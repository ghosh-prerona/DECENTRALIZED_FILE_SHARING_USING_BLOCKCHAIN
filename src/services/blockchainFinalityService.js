export function confirmationsFor(receipt, latestBlock) {
  if (!receipt?.blockNumber || latestBlock < receipt.blockNumber) return 0;
  return latestBlock - receipt.blockNumber + 1;
}

export function isFinal(receipt, latestBlock, required = 12) {
  return confirmationsFor(receipt, latestBlock) >= required;
}

export function receiptIdentity(receipt) {
  return receipt ? { blockNumber: receipt.blockNumber, blockHash: receipt.blockHash, transactionHash: receipt.hash || receipt.transactionHash } : null;
}
