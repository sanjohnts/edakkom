import { Router } from 'express';
import {
  CONTENT_MODELS,
  ContestEntry,
  ContestSettings,
  ContestVote,
  Submission,
} from '../models.js';
import { requireAuth, type AuthRequest } from '../middleware/auth.js';
import { rateLimit, sendError, text } from '../guard.js';

export const publicRouter = Router();

/* ——— Public Content (Gallery, Videos, News, Timeline, People) ——— */
publicRouter.get('/content/:table', async (req, res) => {
  try {
    const model = CONTENT_MODELS[req.params.table];
    if (!model) {
      res.status(404).json({ error: 'Unknown content table' });
      return;
    }
    const orderBy = String(req.query.orderBy ?? 'created_at');
    const ascending = req.query.ascending === 'true';
    const allowedSort = ['created_at', 'date', 'sort_year'].includes(orderBy) ? orderBy : 'created_at';
    const docs = await model
      .find({ published: true, deleted_at: null })
      .sort({ [allowedSort]: ascending ? 1 : -1 });
    res.json(docs.map((d) => d.toJSON()));
  } catch (err) {
    sendError(res, err, 'Failed to load content');
  }
});

/* ——— Public Visitor Submissions (/contribute) ——— */
publicRouter.post('/submissions', rateLimit('submission', 10, 60 * 60_000), async (req, res) => {
  try {
    const b = req.body ?? {};
    if (!b.type || !b.name || !b.title) {
      res.status(400).json({ error: 'Type, name, and title are required.' });
      return;
    }
    const doc = await Submission.create({
      type: text(b.type, 40),
      name: text(b.name, 120),
      contact: text(b.contact, 200),
      title: text(b.title, 200),
      description: text(b.description, 4000),
      year: text(b.year, 20),
      location: text(b.location, 200),
      credit_name: Boolean(b.credit_name),
      storage_path: b.storage_path && isOurUpload(String(b.storage_path)) ? String(b.storage_path) : null,
      public_id: b.public_id ? text(b.public_id, 300) : null,
      media_type: b.media_type === 'video' ? 'video' : b.media_type === 'image' ? 'image' : null,
      language: b.language === 'ml' ? 'ml' : 'en',
      status: 'pending',
    });
    // Only confirm it arrived: the submission holds the sender's contact details.
    res.status(201).json({ id: String(doc._id), status: 'pending' });
  } catch (err) {
    sendError(res, err, 'Submission failed');
  }
});

/* ——— Christmas Contest (Public + Authenticated Voting) ——— */
const DEFAULT_CLOSE = '2026-12-26T23:59:00+05:30';

/** The contest's dates, from the admin's settings or the defaults. */
async function contestSettings() {
  const doc = await ContestSettings.findOne({ key: 'default' });
  return {
    entries_close: String(doc?.entries_close ?? DEFAULT_CLOSE),
    votes_close: String(doc?.votes_close ?? DEFAULT_CLOSE),
    results_published: Boolean(doc?.results_published ?? false),
  };
}

/** True once `iso` has passed (an unreadable date counts as still open). */
const hasPassed = (iso: string) => {
  const t = new Date(iso).getTime();
  return Number.isFinite(t) && Date.now() >= t;
};

publicRouter.get('/contest/settings', async (_req, res) => {
  try {
    res.json(await contestSettings());
  } catch (err) {
    sendError(res, err, 'Failed to load settings');
  }
});

async function getVoteCountsMap() {
  const agg = await ContestVote.aggregate<{ _id: string; count: number }>([
    { $group: { _id: '$entry_id', count: { $sum: 1 } } },
  ]);
  return new Map(agg.map((a) => [a._id, a.count]));
}

publicRouter.get('/contest/entries', async (_req, res) => {
  try {
    const [entries, votesMap] = await Promise.all([
      ContestEntry.find({ status: 'approved', deleted_at: null }).sort({ created_at: -1 }),
      getVoteCountsMap(),
    ]);
    const list = entries.map((e) => {
      const obj = e.toJSON() as Record<string, unknown>;
      return {
        id: obj.id,
        created_at: obj.created_at,
        category: obj.category,
        title: obj.title,
        description: obj.description,
        name: obj.name,
        place: obj.place,
        photo_paths: obj.photo_paths,
        video_path: obj.video_path,
        prize: obj.prize,
        votes: votesMap.get(String(obj.id)) ?? 0,
      };
    });
    list.sort((a, b) => (b.votes as number) - (a.votes as number));
    res.json(list);
  } catch (err) {
    sendError(res, err, 'Failed to load entries');
  }
});

/** Which of these entries (?ids=a,b) are still waiting for approval: lets a sender's browser keep showing their own entry. */
publicRouter.get('/contest/waiting', async (req, res) => {
  try {
    const ids = String(req.query.ids ?? '').split(',').filter((x) => /^[a-f0-9]{24}$/.test(x)).slice(0, 20);
    const docs = ids.length ? await ContestEntry.find({ _id: { $in: ids }, status: 'pending', deleted_at: null }).select('_id') : [];
    res.json(docs.map((d) => String(d._id)));
  } catch (err) {
    sendError(res, err, 'Failed to check entries');
  }
});

const MAX_PHOTOS = 3;
const MAX_ENTRIES_PER_PHONE = 5;

/** A link to a file in this site's own Cloudinary account. */
function isOurUpload(url: string) {
  const cloud = process.env.CLOUDINARY_CLOUD_NAME;
  const prefix = cloud ? `https://res.cloudinary.com/${cloud}/` : 'https://res.cloudinary.com/';
  return url.startsWith(prefix) && url.length <= 500;
}

publicRouter.post('/contest/entries', rateLimit('entry', 5, 60 * 60_000), async (req, res) => {
  try {
    if (hasPassed((await contestSettings()).entries_close)) {
      res.status(403).json({ error: 'Entries for the contest have closed.' });
      return;
    }
    const b = req.body ?? {};
    const category = b.category === 'tree' || b.category === 'crib' ? b.category : null;
    const title = text(b.title, 120);
    const name = text(b.name, 120);
    const place = text(b.place, 120);
    const description = text(b.description, 2000) || null;
    const phone = text(b.phone, 30);
    const digits = phone.replace(/[\s()+-]/g, '');
    const photos: string[] = Array.isArray(b.photo_paths) ? b.photo_paths.map((x: unknown) => String(x)) : [];
    const photoIds: string[] = Array.isArray(b.photo_public_ids) ? b.photo_public_ids.map((x: unknown) => text(x, 300)) : [];
    const video = b.video_path ? String(b.video_path) : null;

    if (!category || !title || !name || !place || !phone || photos.length === 0) {
      res.status(400).json({ error: 'Missing required contest entry fields.' });
      return;
    }
    if (!video) {
      res.status(400).json({ error: 'Please add a short video of your entry.' });
      return;
    }
    if (!/^\d{7,15}$/.test(digits)) {
      res.status(400).json({ error: 'Please enter a valid phone number.' });
      return;
    }
    if (photos.length > MAX_PHOTOS || !photos.every(isOurUpload) || (video && !isOurUpload(video))) {
      res.status(400).json({ error: 'Please upload your photos and video with the form.' });
      return;
    }
    if ((await ContestEntry.countDocuments({ phone })) >= MAX_ENTRIES_PER_PHONE) {
      res.status(429).json({ error: 'This phone number has already sent the most entries allowed.' });
      return;
    }

    const doc = await ContestEntry.create({
      category,
      title,
      description,
      name,
      phone,
      place,
      photo_paths: photos,
      photo_public_ids: photoIds.slice(0, MAX_PHOTOS),
      video_path: video,
      video_public_id: b.video_public_id ? text(b.video_public_id, 300) : null,
      language: b.language === 'en' ? 'en' : 'ml',
      status: 'approved', // entries go live at once; admins can still reject or bin them
    });
    // Only confirm it arrived: the entry holds the sender's phone number.
    res.status(201).json({ id: String(doc._id), status: 'approved' });
  } catch (err) {
    sendError(res, err, 'Failed to submit contest entry');
  }
});

publicRouter.get('/contest/my-votes', requireAuth, async (req: AuthRequest, res) => {
  try {
    const rows = await ContestVote.find({ voter_id: req.user!.id });
    const out: Record<string, string> = {};
    for (const r of rows) {
      out[String(r.category)] = String(r.entry_id);
    }
    res.json(out);
  } catch (err) {
    sendError(res, err, 'Failed to load votes');
  }
});

publicRouter.post('/contest/vote', rateLimit('vote', 60, 10 * 60_000), requireAuth, async (req: AuthRequest, res) => {
  try {
    if (hasPassed((await contestSettings()).votes_close)) {
      res.status(403).json({ error: 'Voting has closed.' });
      return;
    }
    const entryId = String(req.body?.entryId ?? '');
    if (!entryId) {
      res.status(400).json({ error: 'entryId is required' });
      return;
    }
    const entry = await ContestEntry.findById(entryId);
    if (!entry || entry.status !== 'approved' || entry.deleted_at) {
      res.status(404).json({ error: 'Entry not found or not approved' });
      return;
    }
    await ContestVote.findOneAndUpdate(
      { voter_id: req.user!.id, category: entry.category },
      { voter_id: req.user!.id, category: entry.category, entry_id: entryId },
      { upsert: true, new: true },
    );
    res.json({ ok: true });
  } catch (err) {
    sendError(res, err, 'Vote failed');
  }
});

publicRouter.delete('/contest/vote/:category', requireAuth, async (req: AuthRequest, res) => {
  try {
    if (hasPassed((await contestSettings()).votes_close)) {
      res.status(403).json({ error: 'Voting has closed.' });
      return;
    }
    const cat = req.params.category;
    if (cat !== 'tree' && cat !== 'crib') {
      res.status(400).json({ error: 'Invalid category' });
      return;
    }
    await ContestVote.deleteOne({ voter_id: req.user!.id, category: cat });
    res.json({ ok: true });
  } catch (err) {
    sendError(res, err, 'Unvote failed');
  }
});
