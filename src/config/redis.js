import Redis from 'ioredis';
import { logger } from '../utils/logger.js';

let client = null;
export function getRedis() {
  if (!process.env.REDIS_URL) return null;
  if (!client) {
    client = new Redis(process.env.REDIS_URL, { maxRetriesPerRequest: 2, enableReadyCheck: true });
    client.on('error', (error) => logger.error('Redis error', { error: error.message }));
  }
  return client;
}
export async function closeRedis() {
  if (client) { await client.quit(); client = null; }
}
export async function redisHealth() {
  const redis = getRedis();
  if (!redis) return { enabled: false, ok: true };
  const pong = await redis.ping();
  return { enabled: true, ok: pong === 'PONG' };
}
