import { Router } from 'express';
import {
  CONTENT_MODELS,
  ContestEntry,
  ContestSettings,
  ContestVote,
  Submission,
} from '../models.js';
import { requireAuth, type AuthRequest } from '../middleware/auth.js';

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
      .find({ published: true })
      .sort({ [allowedSort]: ascending ? 1 : -1 });
    res.json(docs.map((d) => d.toJSON()));
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load content' });
  }
});

/* ——— Public Visitor Submissions (/contribute) ——— */
publicRouter.post('/submissions', async (req, res) => {
  try {
    const b = req.body ?? {};
    if (!b.type || !b.name || !b.title) {
      res.status(400).json({ error: 'Type, name, and title are required.' });
      return;
    }
    const doc = await Submission.create({
      type: String(b.type),
      name: String(b.name),
      contact: String(b.contact ?? ''),
      title: String(b.title),
      description: String(b.description ?? ''),
      year: String(b.year ?? ''),
      location: String(b.location ?? ''),
      credit_name: Boolean(b.credit_name),
      storage_path: b.storage_path ? String(b.storage_path) : null,
      public_id: b.public_id ? String(b.public_id) : null,
      media_type: b.media_type === 'video' ? 'video' : b.media_type === 'image' ? 'image' : null,
      language: String(b.language ?? 'en'),
      status: 'pending',
    });
    res.status(201).json(doc.toJSON());
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Submission failed' });
  }
});

/* ——— Christmas Contest (Public + Authenticated Voting) ——— */
publicRouter.get('/contest/settings', async (_req, res) => {
  try {
    const doc = await ContestSettings.findOne({ key: 'default' });
    if (!doc) {
      res.json({
        entries_close: '2026-12-24T23:59:00+05:30',
        votes_close: '2026-12-24T23:59:00+05:30',
        results_published: false,
      });
      return;
    }
    res.json({
      entries_close: doc.entries_close,
      votes_close: doc.votes_close,
      results_published: doc.results_published,
    });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load settings' });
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
      ContestEntry.find({ status: 'approved' }).sort({ created_at: -1 }),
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
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load entries' });
  }
});

publicRouter.post('/contest/entries', async (req, res) => {
  try {
    const b = req.body ?? {};
    if (!b.category || !b.title || !b.name || !b.phone || !b.place || !Array.isArray(b.photo_paths) || b.photo_paths.length === 0) {
      res.status(400).json({ error: 'Missing required contest entry fields.' });
      return;
    }
    const doc = await ContestEntry.create({
      category: b.category,
      title: String(b.title),
      description: b.description ? String(b.description) : null,
      name: String(b.name),
      phone: String(b.phone),
      place: String(b.place),
      photo_paths: b.photo_paths.map(String),
      photo_public_ids: Array.isArray(b.photo_public_ids) ? b.photo_public_ids.map(String) : [],
      video_path: b.video_path ? String(b.video_path) : null,
      video_public_id: b.video_public_id ? String(b.video_public_id) : null,
      language: String(b.language ?? 'ml'),
      status: 'pending',
    });
    res.status(201).json(doc.toJSON());
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to submit contest entry' });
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
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load votes' });
  }
});

publicRouter.post('/contest/vote', requireAuth, async (req: AuthRequest, res) => {
  try {
    const entryId = String(req.body?.entryId ?? '');
    if (!entryId) {
      res.status(400).json({ error: 'entryId is required' });
      return;
    }
    const entry = await ContestEntry.findById(entryId);
    if (!entry || entry.status !== 'approved') {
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
    res.status(500).json({ error: err instanceof Error ? err.message : 'Vote failed' });
  }
});

publicRouter.delete('/contest/vote/:category', requireAuth, async (req: AuthRequest, res) => {
  try {
    const cat = req.params.category;
    if (cat !== 'tree' && cat !== 'crib') {
      res.status(400).json({ error: 'Invalid category' });
      return;
    }
    await ContestVote.deleteOne({ voter_id: req.user!.id, category: cat });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Unvote failed' });
  }
});
