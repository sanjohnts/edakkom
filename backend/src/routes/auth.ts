import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { OAuth2Client } from 'google-auth-library';
import { User } from '../models.js';
import { requireAuth, signToken, type AuthRequest, type AuthUser } from '../middleware/auth.js';

export const authRouter = Router();

function toAuthUser(doc: Record<string, unknown>): AuthUser {
  return {
    id: String(doc._id ?? doc.id),
    email: String(doc.email),
    name: String(doc.name),
    role: doc.role as 'admin' | 'user',
    ...(doc.avatar ? { avatar: String(doc.avatar) } : {}),
  };
}

authRouter.post('/signup', async (req, res) => {
  try {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const name = String(req.body?.name ?? '').trim();
    const password = String(req.body?.password ?? '');
    const inviteCode = String(req.body?.inviteCode ?? '').trim();

    if (!email || !password || !name) {
      res.status(400).json({ error: 'Name, email, and password are required.' });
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

    const user = toAuthUser(created);
    res.status(201).json({ token: signToken(user), user });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Signup failed' });
  }
});

authRouter.post('/login', async (req, res) => {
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
    if (!found.passwordHash) {
      res.status(401).json({ error: 'This account uses Google Sign-In. Please continue with Google.' });
      return;
    }

    const ok = await bcrypt.compare(password, String(found.passwordHash));
    if (!ok) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const user = toAuthUser(found);
    res.json({ token: signToken(user), user });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Login failed' });
  }
});

authRouter.post('/google', async (req, res) => {
  try {
    const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
    if (!clientId) {
      res.status(500).json({ error: 'Google Sign-In is not configured on the server.' });
      return;
    }
    const credential = String(req.body?.credential ?? '').trim();
    if (!credential) {
      res.status(400).json({ error: 'Missing Google credential.' });
      return;
    }

    const client = new OAuth2Client(clientId);
    const ticket = await client.verifyIdToken({ idToken: credential, audience: clientId });
    const payload = ticket.getPayload();
    if (!payload?.email || !payload.email_verified) {
      res.status(401).json({ error: 'Could not verify Google account email.' });
      return;
    }

    const email = payload.email.toLowerCase();
    const name = payload.name || email.split('@')[0];
    const googleId = payload.sub;
    const avatar = payload.picture || null;

    let doc = await User.findOne({ email });
    if (!doc) {
      doc = await User.create({ email, name, googleId, avatar, role: 'user' });
    } else if (!doc.googleId || (!doc.avatar && avatar)) {
      doc.googleId = doc.googleId || googleId;
      if (avatar) doc.avatar = avatar;
      await doc.save();
    }

    const user = toAuthUser(doc);
    res.json({ token: signToken(user), user });
  } catch (err) {
    res.status(401).json({ error: err instanceof Error ? err.message : 'Google sign-in failed' });
  }
});

authRouter.get('/me', requireAuth, (req: AuthRequest, res) => {
  res.json({ user: req.user });
});
