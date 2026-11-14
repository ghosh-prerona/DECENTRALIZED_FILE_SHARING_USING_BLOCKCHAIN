#!/usr/bin/env node
// Creates (or promotes) an ADMIN user.
// Usage: ADMIN_EMAIL=admin@example.com ADMIN_NAME="Admin" ADMIN_PASSWORD='...' npm run create-admin
import dotenv from 'dotenv';
dotenv.config();
import bcrypt from 'bcryptjs';
import { sequelize } from '../src/config/database.js';
import { User } from '../src/models/index.js';

const email = String(process.env.ADMIN_EMAIL || '').trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD || '';
const name = process.env.ADMIN_NAME || 'Administrator';

if (!email || password.length < 12) {
  console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD (min 12 characters). Optional: ADMIN_NAME.');
  process.exit(1);
}

try {
  await sequelize.authenticate();
  const existing = await User.findOne({ where: { email } });
  if (existing) {
    await existing.update({ role: 'ADMIN', passwordHash: await bcrypt.hash(password, 12) });
    console.log(`Promoted existing user ${email} to ADMIN and reset the password.`);
  } else {
    await User.create({ name, email, passwordHash: await bcrypt.hash(password, 12), role: 'ADMIN' });
    console.log(`Created ADMIN user ${email}.`);
  }
} catch (e) {
  console.error('Failed:', e.message);
  process.exitCode = 1;
} finally {
  await sequelize.close();
}
