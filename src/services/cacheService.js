import { getRedis } from '../config/redis.js';
export async function getCache(key) { const r=getRedis(); if(!r) return null; const value=await r.get(key); return value ? JSON.parse(value) : null; }
export async function setCache(key,value,ttl=300) { const r=getRedis(); if(!r) return false; await r.set(key,JSON.stringify(value),'EX',ttl); return true; }
export async function deleteCache(key) { const r=getRedis(); if(!r) return false; await r.del(key); return true; }
