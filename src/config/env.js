/**
 * Validates runtime configuration. Throws on fatal misconfiguration and
 * returns a list of non-fatal warnings for the caller to log.
 */
export function validateEnv(env = process.env) {
  const warnings = [];
  const required = ['DB_HOST', 'DB_NAME', 'DB_USER', 'DB_PASSWORD', 'JWT_SECRET'];
  const missing = required.filter((key) => !env[key]);
  if (missing.length) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}. Run "npm run setup" to generate a .env file.`);
  }

  const kmsProvider = (env.KMS_PROVIDER || 'local').toLowerCase();
  if (!['local', 'aws-kms', 'vault'].includes(kmsProvider)) {
    throw new Error(`Unsupported KMS_PROVIDER: ${kmsProvider}. Must be local, aws-kms, or vault.`);
  }
  const storageProvider = (env.STORAGE_PROVIDER || 'local').toLowerCase();
  if (!['local', 's3', 'storj', 'filebase', 'ipfs'].includes(storageProvider)) {
    throw new Error(`Unsupported STORAGE_PROVIDER: ${storageProvider}.`);
  }
  if (kmsProvider === 'aws-kms' && !env.AWS_KMS_KEY_ID) throw new Error('AWS_KMS_KEY_ID is required when KMS_PROVIDER=aws-kms.');
  if (kmsProvider === 'vault' && !(env.VAULT_ADDR && env.VAULT_TOKEN && env.VAULT_TRANSIT_KEY)) {
    throw new Error('VAULT_ADDR, VAULT_TOKEN and VAULT_TRANSIT_KEY are required when KMS_PROVIDER=vault.');
  }
  if (['s3', 'storj', 'filebase'].includes(storageProvider) && !env.STORAGE_BUCKET) {
    throw new Error('STORAGE_BUCKET is required for S3-compatible storage.');
  }
  if (kmsProvider === 'local' && env.LOCAL_MASTER_KEY && Buffer.from(env.LOCAL_MASTER_KEY, 'base64').length !== 32) {
    throw new Error('LOCAL_MASTER_KEY must be base64 for exactly 32 bytes (openssl rand -base64 32).');
  }

  if (env.NODE_ENV === 'production') {
    if (kmsProvider === 'local') throw new Error('KMS_PROVIDER=local is not allowed in production. Use aws-kms or vault.');
    if (storageProvider === 'local') throw new Error('STORAGE_PROVIDER=local is not allowed in production. Use s3, storj, filebase or ipfs.');
    if (String(env.JWT_SECRET).length < 32) throw new Error('JWT_SECRET must be at least 32 characters in production.');
    if (!env.CLIENT_URL) throw new Error('CLIENT_URL is required in production (CORS allow-list).');
    for (const key of ['BLOCKCHAIN_RPC_URL', 'BLOCKCHAIN_CONTRACT_ADDRESS', 'BLOCKCHAIN_PRIVATE_KEY']) {
      if (!env[key]) throw new Error(`${key} is required in production.`);
    }
    if (env.MALWARE_SCAN_ENABLED !== 'true') warnings.push('MALWARE_SCAN_ENABLED is not "true": uploads are NOT scanned for malware.');
    if (!env.METRICS_TOKEN) warnings.push('METRICS_TOKEN is not set: /metrics is unauthenticated.');
  }
  return warnings;
}
