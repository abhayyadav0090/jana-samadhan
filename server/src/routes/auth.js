import { Router } from 'express';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import User from '../models/User.js';
import { authenticate, signToken } from '../middleware/auth.js';
import { ApiError } from '../middleware/error.js';
import { ROLES, CATEGORIES, EXPERTISE } from '../constants.js';

const router = Router();
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: 'draft-7', legacyHeaders: false });

router.get('/meta', (req, res) => res.json({ roles: ROLES, categories: CATEGORIES, expertise: EXPERTISE }));

router.post('/register', limiter, async (req, res) => {
  const { name, email, password, role = 'citizen', organization = '', district = '', expertise = [], inviteCode = '' } = req.body;

  if (!name?.trim()) throw new ApiError(400, 'Name is required');
  if (!/^\S+@\S+\.\S+$/.test(email || '')) throw new ApiError(400, 'Enter a valid email address');
  if (typeof password !== 'string' || password.length < 8) throw new ApiError(400, 'Password must be at least 8 characters');
  if (!ROLES.includes(role)) throw new ApiError(400, 'Invalid account type');

  if (role === 'government' && (!process.env.GOVT_INVITE_CODE || inviteCode !== process.env.GOVT_INVITE_CODE)) {
    throw new ApiError(403, 'Government accounts need a valid invite code');
  }
  if ((role === 'university' || role === 'industry') && !String(organization).trim()) {
    throw new ApiError(400, 'Organization name is required');
  }
  const tags = role === 'university' ? [...new Set([].concat(expertise).filter((e) => EXPERTISE.includes(e)))] : [];
  if (role === 'university' && !tags.length) throw new ApiError(400, 'Select at least one area of expertise');

  if (await User.exists({ email: String(email).toLowerCase() })) throw new ApiError(409, 'An account with this email already exists');

  const user = await User.create({
    name,
    email,
    role,
    organization,
    district,
    expertise: tags,
    passwordHash: await bcrypt.hash(password, 10),
  });
  res.status(201).json({ token: signToken(user), user });
});

router.post('/login', limiter, async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: String(email || '').toLowerCase() }).select('+passwordHash');
  const ok = user && typeof password === 'string' && (await bcrypt.compare(password, user.passwordHash));
  if (!ok) throw new ApiError(401, 'Incorrect email or password');
  user.passwordHash = undefined;
  res.json({ token: signToken(user), user });
});

router.get('/me', authenticate, async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) throw new ApiError(401, 'Account no longer exists');
  res.json({ user });
});

export default router;
