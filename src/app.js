import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { requestLogger } from './middleware/requestLogger.js';
import { metricsMiddleware } from './middleware/metrics.js';
import { metrics } from './services/metricsService.js';
import { readiness } from './config/health.js';
import { logger } from './utils/logger.js';
import './models/index.js';
import routes from './routes/index.js';

const app = express();
app.set('trust proxy', 1);
app.use(requestLogger);
app.use(metricsMiddleware);
app.use(helmet());

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:3000').split(',').map((s) => s.trim()).filter(Boolean);
app.use(cors({ origin: allowedOrigins, credentials: true, exposedHeaders: ['Content-Disposition', 'x-request-id'] }));
app.use(express.json({ limit: '1mb' }));

const limiterBase = { standardHeaders: true, legacyHeaders: false };
app.use('/api', rateLimit({ ...limiterBase, windowMs: 15 * 60 * 1000, max: Number(process.env.RATE_LIMIT_MAX || 500) }));
const authLimiter = rateLimit({
  ...limiterBase, windowMs: 15 * 60 * 1000, max: Number(process.env.AUTH_RATE_LIMIT_MAX || 20),
  message: { message: 'Too many attempts from this IP, please try again after 15 minutes.' }
});
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);

app.get('/metrics', async (req, res) => {
  const token = process.env.METRICS_TOKEN;
  if (token && req.headers.authorization !== `Bearer ${token}`) return res.status(401).json({ message: 'Unauthorized.' });
  res.set('Content-Type', metrics.contentType);
  res.end(await metrics.metrics());
});

// Liveness: cheap, no dependency checks.
app.get('/health', (req, res) => res.json({
  status: 'ok',
  encryption: 'AES-256-GCM',
  storage: process.env.STORAGE_PROVIDER || 'local',
  kms: process.env.KMS_PROVIDER || 'local',
  integrations: {
    redis: Boolean(process.env.REDIS_URL),
    blockchain: Boolean(process.env.BLOCKCHAIN_RPC_URL && process.env.BLOCKCHAIN_CONTRACT_ADDRESS),
    safe: Boolean(process.env.SAFE_ADDRESS),
    malwareScan: process.env.MALWARE_SCAN_ENABLED === 'true'
  }
}));

// Readiness: verifies PostgreSQL (and Redis when configured).
app.get('/ready', async (req, res) => {
  try { res.json({ status: 'ready', ...(await readiness()) }); }
  catch (e) { res.status(503).json({ status: 'unready', error: e.message }); }
});

app.use('/api', routes);
app.use((req, res) => res.status(404).json({ message: 'Route not found.' }));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  const requestId = req.requestId || 'unknown';
  if (err.type === 'entity.parse.failed') return res.status(400).json({ message: 'Malformed JSON body.' });
  if (err.type === 'entity.too.large') return res.status(413).json({ message: 'Request body too large.' });
  if (err.name === 'MulterError') return res.status(err.code === 'LIMIT_FILE_SIZE' ? 413 : 400).json({ message: err.message });
  const status = err.status || 500;
  logger.error('Unhandled error', { requestId, status, error: err.message, stack: status >= 500 ? err.stack : undefined });
  // Never leak internals for server errors in production.
  const message = status >= 500 && process.env.NODE_ENV === 'production' ? 'Internal server error.' : err.message || 'Internal server error.';
  res.status(status).json({ message, requestId });
});

export default app;
