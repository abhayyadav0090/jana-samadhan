import { Router } from 'express';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import User from '../models/User.js';
import { firebaseAuth } from '../services/firebaseAdmin.js';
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
  const ok = user && typeof password === 'string' && user.passwordHash && (await bcrypt.compare(password, user.passwordHash));
  if (!ok) throw new ApiError(401, 'Incorrect email or password');
  user.passwordHash = undefined;
  res.json({ token: signToken(user), user });
});

router.post('/firebase', limiter, async (req, res) => {
  const { idToken, profile } = req.body;
  if (typeof idToken !== 'string' || !idToken) throw new ApiError(400, 'idToken is required');

  let decoded;
  try {
    decoded = await firebaseAuth.verifyIdToken(idToken);
  } catch {
    throw new ApiError(401, 'Invalid or expired sign-in. Please try again.');
  }
  if (!decoded.email) throw new ApiError(400, 'Your account has no email address');

  const email = decoded.email.toLowerCase();
  const verified = decoded.email_verified === true;

  let user = await User.findOne({ $or: [{ firebaseUid: decoded.uid }, { email }] }).select('+firebaseUid');

  if (!user) {
    if (!profile) {
      return res.status(404).json({ code: 'PROFILE_REQUIRED', message: 'Please complete your profile to register' });
    }
    const { role = 'citizen', organization = '', district = '', expertise = [], inviteCode = '' } = profile;
    const name = String(profile.name || decoded.name || '').trim();

    if (!name) throw new ApiError(400, 'Name is required');
    if (!ROLES.includes(role)) throw new ApiError(400, 'Invalid account type');
    if (role === 'government' && (!process.env.GOVT_INVITE_CODE || inviteCode !== process.env.GOVT_INVITE_CODE)) {
      throw new ApiError(403, 'Government accounts need a valid invite code');
    }
    if ((role === 'university' || role === 'industry') && !String(organization).trim()) {
      throw new ApiError(400, 'Organization name is required');
    }
    const tags = role === 'university' ? [...new Set([].concat(expertise).filter((e) => EXPERTISE.includes(e)))] : [];
    if (role === 'university' && !tags.length) throw new ApiError(400, 'Select at least one area of expertise');

    user = await User.create({ name, email, role, organization, district, expertise: tags, firebaseUid: decoded.uid });
  } else if (!user.firebaseUid && verified) {
    // Old password-based account: link it to Firebase once the email is verified
    await User.updateOne({ _id: user._id }, { firebaseUid: decoded.uid });
  }

  // No login session until the email is verified
  if (!verified) return res.status(202).json({ pendingVerification: true });

  res.json({ token: signToken(user), user });
});

const DEMO_ACCOUNTS = {
  citizen: { name: 'Aarav Citizen (Demo)', email: 'demo.citizen@jansamadhan.in', role: 'citizen', district: 'Ranchi' },
  university: { name: 'Dr. Priya (Demo)', email: 'demo.university@jansamadhan.in', role: 'university', organization: 'NIT Innovation Lab', district: 'Ranchi', expertise: ['water resources', 'civil engineering', 'computer science'] },
  industry: { name: 'Rohan CSR Lead (Demo)', email: 'demo.industry@jansamadhan.in', role: 'industry', organization: 'Bharat CSR Foundation', district: 'Ranchi' },
  government: { name: 'District Nodal Officer (Demo)', email: 'demo.govt@jansamadhan.in', role: 'government', organization: 'State Command Center', district: 'Ranchi' },
};

router.post('/demo', limiter, async (req, res) => {
  if (process.env.DISABLE_DEMO_LOGIN === 'true') {
    throw new ApiError(403, 'Demo login is disabled in this environment');
  }
  const role = String(req.body?.role || 'citizen');
  const template = DEMO_ACCOUNTS[role];
  if (!template) throw new ApiError(400, 'Invalid demo role');

  let user = await User.findOne({ email: template.email });
  if (!user) {
    user = await User.create({
      ...template,
      passwordHash: await bcrypt.hash('DemoPass#2026', 10),
    });
  }
  res.json({ token: signToken(user), user });
});

router.get('/me', authenticate, async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) throw new ApiError(401, 'Account no longer exists');
  res.json({ user });
});

export default router;