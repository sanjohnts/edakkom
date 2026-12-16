import express from 'express';
import cors from 'cors';
import { connectDb } from './db.js';
import { authRouter } from './routes/auth.js';
import { mediaRouter } from './routes/media.js';
import { publicRouter } from './routes/public.js';
import { adminRouter } from './routes/admin.js';

export const app = express();

const origins = (process.env.CORS_ORIGIN ?? 'http://localhost:5173')
  .split(',')
  // Tolerate quotes, spaces and trailing slashes pasted into the env value.
  .map((s) => s.trim().replace(/^["']|["']$/g, '').replace(/\/+$/, ''))
  .filter(Boolean);

app.use(
  cors({
    origin: origins.includes('*') ? true : origins,
    credentials: true,
  }),
);
// Vercel sits in front of the app: trust its x-forwarded-for, so rate limits see each visitor's real address.
app.set('trust proxy', true);
// Replies name the one site allowed to read them, so browsers must not save them:
// www and admin share a cache, and a 304 would bring back the other site's permission.
app.set('etag', false);
app.use((_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
});
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.use(async (_req, res, next) => {
  try {
    await connectDb();
    next();
  } catch (err) {
    console.error('Database connection failed', err);
    res.status(503).json({ error: 'The server could not reach the database. Please try again in a minute.' });
  }
});

app.use('/api/auth', authRouter);
app.use('/api/media', mediaRouter);
app.use('/api', publicRouter);
app.use('/api/admin', adminRouter);
