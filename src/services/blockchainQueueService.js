import { Op } from 'sequelize';
import { BlockchainJob, AuditLog } from '../models/index.js';
import { recordBlockchainEvent } from './blockchainService.js';

const STALE_PROCESSING_MS = 10 * 60 * 1000;

export async function enqueueBlockchainEvent(payload, auditLog = null) {
  return BlockchainJob.create({ payload, AuditLogId: auditLog?.id || null });
}

export const backoff = (attempts) => Math.min(60 * 60 * 1000, 1000 * 2 ** Math.min(attempts, 10));

export async function recoverStaleJobs() {
  await BlockchainJob.update(
    { status: 'PENDING', lastError: 'Recovered from stuck PROCESSING state' },
    { where: { status: 'PROCESSING', updatedAt: { [Op.lt]: new Date(Date.now() - STALE_PROCESSING_MS) } } }
  );
}

export async function processBlockchainJobs(limit = 10) {
  await recoverStaleJobs();
  const candidates = await BlockchainJob.findAll({
    where: { status: 'PENDING', nextAttemptAt: { [Op.lte]: new Date() } },
    order: [['createdAt', 'ASC']],
    limit
  });

  const results = [];
  for (const job of candidates) {
    // Atomic claim: only one worker can move the job PENDING -> PROCESSING.
    const [claimed] = await BlockchainJob.update(
      { status: 'PROCESSING', attempts: job.attempts + 1 },
      { where: { id: job.id, status: 'PENDING' } }
    );
    if (!claimed) continue;
    const attempts = job.attempts + 1;

    try {
      const result = await recordBlockchainEvent(job.payload);
      if (!result.enabled) {
        // Integration disabled: park the job without consuming a retry attempt.
        await job.update({ status: 'PENDING', attempts: attempts - 1, nextAttemptAt: new Date(Date.now() + 30000), lastError: 'Blockchain integration disabled' });
        results.push({ id: job.id, status: 'deferred' });
        continue;
      }
      if (result.txHash || result.duplicate) {
        await job.update({ status: 'CONFIRMED', eventHash: result.eventHash, txHash: result.txHash, blockNumber: result.blockNumber || null, confirmedAt: new Date(), lastError: null });
        if (job.AuditLogId) {
          await AuditLog.update(
            { blockchainEventHash: result.eventHash, blockchainTxHash: result.txHash || null, blockchainBlockNumber: result.blockNumber || null },
            { where: { id: job.AuditLogId } }
          );
        }
        results.push({ id: job.id, status: 'confirmed', txHash: result.txHash });
      } else {
        throw new Error('No transaction receipt returned');
      }
    } catch (error) {
      const failed = attempts >= job.maxAttempts;
      await job.update({ status: failed ? 'FAILED' : 'PENDING', lastError: error.message, nextAttemptAt: failed ? null : new Date(Date.now() + backoff(attempts)) });
      results.push({ id: job.id, status: failed ? 'failed' : 'retry', error: error.message });
    }
  }
  return results;
}
