#!/usr/bin/env node
// Creates .env from .env.example and fills JWT_SECRET / LOCAL_MASTER_KEY with random values.
import fs from 'fs';
import crypto from 'crypto';

if (fs.existsSync('.env')) {
  console.log('.env already exists - not overwriting.');
  process.exit(0);
}
let env = fs.readFileSync('.env.example', 'utf8');
env = env
  .replace(/^JWT_SECRET=.*$/m, `JWT_SECRET=${crypto.randomBytes(48).toString('hex')}`)
  .replace(/^LOCAL_MASTER_KEY=.*$/m, `LOCAL_MASTER_KEY=${crypto.randomBytes(32).toString('base64')}`);
fs.writeFileSync('.env', env, { mode: 0o600 });
console.log('Created .env with freshly generated JWT_SECRET and LOCAL_MASTER_KEY.');
console.log('Back up LOCAL_MASTER_KEY: without it, files encrypted under it cannot be decrypted.');
