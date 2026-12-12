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
