import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { User } from '../models.js';
import { requireAuth, signToken, type AuthRequest, type AuthUser } from '../middleware/auth.js';
import { rateLimit, sendError } from '../guard.js';

export const authRouter = Router();

// At most 5 new accounts per visitor per hour: makes piles of fake voting accounts slower to create.
authRouter.post('/signup', rateLimit('signup', 5, 60 * 60_000), async (req, res) => {
  try {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const name = String(req.body?.name ?? '').trim();
    const password = String(req.body?.password ?? '');
    const inviteCode = String(req.body?.inviteCode ?? '').trim();

    if (!email || !password || !name) {
      res.status(400).json({ error: 'Name, email, and password are required.' });
      return;
    }
    if (email.length > 200 || name.length > 120 || password.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please check your name and email address.' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }

    const existing = await User.findOne({ email });
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    // First account created becomes admin automatically so initial setup is seamless.
    // Afterwards, an invite code (if configured) is required for admin role; otherwise role is 'user'.
    const adminCount = await User.countDocuments({ role: 'admin' });
    const configuredInvite = process.env.ADMIN_INVITE_CODE?.trim();
    const isAdmin = adminCount === 0 || Boolean(configuredInvite && inviteCode === configuredInvite);

    if (inviteCode && configuredInvite && inviteCode !== configuredInvite) {
      res.status(403).json({ error: 'Invalid admin invite code.' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const created = await User.create({
      email,
      name,
      passwordHash,
      role: isAdmin ? 'admin' : 'user',
    });

    const user: AuthUser = {
      id: String(created._id),
      email: String(created.email),
      name: String(created.name),
      role: created.role as 'admin' | 'user',
    };
    res.status(201).json({ token: signToken(user), user });
  } catch (err) {
    sendError(res, err, 'Signup failed');
  }
});

// At most 10 login attempts per visitor per 15 minutes: slows down password guessing.
authRouter.post('/login', rateLimit('login', 10, 15 * 60_000), async (req, res) => {
  try {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const found = await User.findOne({ email });
    if (!found) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const ok = await bcrypt.compare(password, String(found.passwordHash));
    if (!ok) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const user: AuthUser = {
      id: String(found._id),
      email: String(found.email),
      name: String(found.name),
      role: found.role as 'admin' | 'user',
    };
    res.json({ token: signToken(user), user });
  } catch (err) {
    sendError(res, err, 'Login failed');
  }
});

authRouter.get('/me', requireAuth, (req: AuthRequest, res) => {
  res.json({ user: req.user });
});
