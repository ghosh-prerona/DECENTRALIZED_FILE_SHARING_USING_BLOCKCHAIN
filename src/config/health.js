import { sequelize } from './database.js';
import { redisHealth } from './redis.js';
export async function readiness(){
  await sequelize.authenticate();
  const redis=await redisHealth();
  return { database:true, redis };
}
