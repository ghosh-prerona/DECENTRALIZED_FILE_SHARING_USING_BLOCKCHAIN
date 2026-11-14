import { ethers } from 'ethers';
import crypto from 'crypto';
import { logger } from '../utils/logger.js';

const ABI = [
  'function recordEvent(bytes32 eventHash, bytes32 fileHash, bytes32 eventTypeHash, bytes32 actorHash, uint256 timestamp)',
  'function recorded(bytes32) view returns (bool)',
  'event FileEventRecorded(bytes32 indexed eventHash, bytes32 indexed fileHash, bytes32 indexed eventTypeHash, bytes32 actorHash, uint256 timestamp)'
];

export function enabled() {
  return Boolean(process.env.BLOCKCHAIN_RPC_URL && process.env.BLOCKCHAIN_CONTRACT_ADDRESS && process.env.BLOCKCHAIN_PRIVATE_KEY);
}

const hashText = (value) => ethers.keccak256(ethers.toUtf8Bytes(String(value)));

/** Deterministic event digest: the same logical event always yields the same hash (idempotency key). */
export function canonicalEvent({ type, fileId, userId, contentHash, timestamp }) {
  const ts = Math.floor(new Date(timestamp || Date.now()).getTime() / 1000);
  const fileHash = hashText(fileId || contentHash || 'unknown-file');
  const eventTypeHash = hashText(type);
  const actorHash = hashText(userId || 'system');
  const eventHash = ethers.keccak256(
    ethers.solidityPacked(
      ['bytes32', 'bytes32', 'bytes32', 'bytes32', 'uint256'],
      [fileHash, eventTypeHash, actorHash, hashText(contentHash || ''), BigInt(ts)]
    )
  );
  return { eventHash, fileHash, eventTypeHash, actorHash, timestamp: ts };
}

let cached = null;
function contract() {
  if (!cached) {
    const provider = new ethers.JsonRpcProvider(process.env.BLOCKCHAIN_RPC_URL);
    const wallet = new ethers.Wallet(process.env.BLOCKCHAIN_PRIVATE_KEY, provider);
    cached = new ethers.Contract(process.env.BLOCKCHAIN_CONTRACT_ADDRESS, ABI, wallet);
  }
  return cached;
}

export async function recordBlockchainEvent(event) {
  const canonical = canonicalEvent(event);
  if (!enabled()) {
    logger.debug('Blockchain integration disabled; event not anchored', { eventHash: canonical.eventHash });
    return { enabled: false, ...canonical, txHash: null };
  }
  const c = contract();
  if (await c.recorded(canonical.eventHash)) return { enabled: true, duplicate: true, ...canonical, txHash: null };

  const tx = await c.recordEvent(canonical.eventHash, canonical.fileHash, canonical.eventTypeHash, canonical.actorHash, canonical.timestamp);
  const confirmations = Math.max(1, Number(process.env.BLOCKCHAIN_CONFIRMATIONS || 1));
  const receipt = await tx.wait(confirmations);
  return { enabled: true, ...canonical, txHash: receipt.hash, blockNumber: receipt.blockNumber };
}

export async function verifyBlockchainEvent(eventHash) {
  if (!enabled()) return { enabled: false, recorded: false };
  return { enabled: true, recorded: await contract().recorded(eventHash) };
}

export function hashSensitiveIdentifier(value) {
  return crypto.createHash('sha256').update(String(value)).digest('hex');
}
