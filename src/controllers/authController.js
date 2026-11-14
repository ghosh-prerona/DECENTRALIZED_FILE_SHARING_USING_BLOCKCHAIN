import bcrypt from 'bcryptjs';
import { User } from '../models/index.js';
import { signToken } from '../utils/jwt.js';
import { logAudit } from '../services/auditService.js';
import { publicUser } from '../utils/serializers.js';
import { EMAIL_RE } from '../utils/validate.js';

// Used to equalise timing when the account does not exist (prevents user enumeration).
const DUMMY_HASH = bcrypt.hashSync('timing-equaliser', 12);

export async function register(req, res, next) {
  try {
    const { name, email, password } = req.body || {};
    if (typeof name !== 'string' || typeof email !== 'string' || typeof password !== 'string' || !name.trim() || !email || !password) {
      return res.status(400).json({ message: 'name, email and password are required.' });
    }
    if (name.trim().length > 100) return res.status(400).json({ message: 'Name must be at most 100 characters.' });
    if (!EMAIL_RE.test(email) || email.length > 254) return res.status(400).json({ message: 'A valid email address is required.' });
    if (password.length < 8) return res.status(400).json({ message: 'Password must contain at least 8 characters.' });
    if (password.length > 128) return res.status(400).json({ message: 'Password must be at most 128 characters.' });

    const normalised = email.trim().toLowerCase();
    if (await User.findOne({ where: { email: normalised } })) {
      return res.status(409).json({ message: 'Email is already registered.' });
    }
    const user = await User.create({ name: name.trim(), email: normalised, passwordHash: await bcrypt.hash(password, 12) });
    await logAudit({ userId: user.id, action: 'USER_REGISTERED', details: { email: user.email } });
    res.status(201).json({ user: publicUser(user), token: signToken(user) });
  } catch (e) { next(e); }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body || {};
    const user = await User.findOne({ where: { email: String(email || '').trim().toLowerCase() } });
    const ok = await bcrypt.compare(String(password || ''), user ? user.passwordHash : DUMMY_HASH);
    if (!user || !ok) return res.status(401).json({ message: 'Invalid email or password.' });
    await logAudit({ userId: user.id, action: 'USER_LOGGED_IN' });
    res.json({ user: publicUser(user), token: signToken(user) });
  } catch (e) { next(e); }
}

export const me = (req, res) => res.json({ user: publicUser(req.user) });
