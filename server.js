import dotenv from 'dotenv';
dotenv.config();
import { validateEnv } from './src/config/env.js';
import { logger } from './src/utils/logger.js';
import { startTracing, stopTracing } from './src/config/tracing.js';

const warnings = validateEnv();
warnings.forEach((w) => logger.warn(w));
await startTracing(); // before the app (and http) is loaded so auto-instrumentation can hook in

const { default: app } = await import('./src/app.js');
const { sequelize } = await import('./src/config/database.js');
const { closeRedis } = await import('./src/config/redis.js');

const port = Number(process.env.PORT || 5000);
await sequelize.authenticate();
const server = app.listen(port, () => logger.info('API started', { port, environment: process.env.NODE_ENV || 'development' }));

let closing = false;
function shutdown(signal) {
  if (closing) return;
  closing = true;
  logger.info('Graceful shutdown started', { signal });
  const force = setTimeout(() => process.exit(1), 10000);
  force.unref();
  server.close(async () => {
    try { await closeRedis(); await sequelize.close(); await stopTracing(); } catch (e) { logger.error('Shutdown error', { error: e.message }); }
    logger.info('Shutdown complete');
    process.exit(0);
  });
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('unhandledRejection', (reason) => { logger.error('Unhandled rejection', { reason: String(reason) }); });
