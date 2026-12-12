import type { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';

/*
 * Small safety helpers shared by the routes: a per-visitor rate limit and an
 * error reply that never shows visitors internal details.
 */

/** The visitor's IP address (Vercel and most proxies put it first in x-forwarded-for). */
export function clientIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  const first = (Array.isArray(fwd) ? fwd[0] : fwd)?.split(',')[0]?.trim();
  return first || req.ip || req.socket.remoteAddress || 'unknown';
}

type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();

/**
 * Allow at most `max` requests per visitor (IP address) per `windowMs` for one
 * kind of request, answering 429 after that.
 *
 * The counts live in this server instance's memory. On Vercel each instance
 * keeps its own counts and loses them when it is recycled, so this stops
 * bursts and simple scripts rather than a determined attacker spreading
 * requests over time.
 */
export function rateLimit(name: string, max: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    if (buckets.size > 5000) {
      for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
    }
    const key = `${name}:${clientIp(req)}`;
    const b = buckets.get(key);
    if (!b || b.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }
    if (b.count >= max) {
      res.setHeader('Retry-After', String(Math.ceil((b.resetAt - now) / 1000)));
      res.status(429).json({ error: 'Too many requests. Please wait a few minutes and try again.' });
      return;
    }
    b.count++;
    next();
  };
}

/**
 * Reply to a failed request. Invalid input (a wrong id, a value the database
 * rejects) gets a 400 with a short reason; anything else is logged on the
 * server and the visitor only sees `fallback`.
 */
export function sendError(res: Response, err: unknown, fallback: string) {
  if (err instanceof mongoose.Error.CastError) {
    res.status(400).json({ error: 'Invalid id or value.' });
    return;
  }
  if (err instanceof mongoose.Error.ValidationError) {
    const first = Object.values(err.errors)[0];
    res.status(400).json({ error: first ? `Invalid ${first.path}.` : 'Invalid data.' });
    return;
  }
  console.error(fallback, err);
  res.status(500).json({ error: fallback });
}

/** A trimmed string from a request value, cut to `max` characters. */
export function text(v: unknown, max: number): string {
  return String(v ?? '').trim().slice(0, max);
}
