import { Router } from 'express';
import {
  CONTENT_MODELS,
  ContestEntry,
  ContestSettings,
  ContestVote,
  Submission,
} from '../models.js';
import { requireAdmin } from '../middleware/auth.js';

export const adminRouter = Router();
adminRouter.use(requireAdmin);

/* ——— Submissions ——— */
adminRouter.get('/submissions', async (_req, res) => {
  try {
    const rows = await Submission.find().sort({ created_at: -1 });
    res.json(rows.map((r) => r.toJSON()));
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load submissions' });
  }
});

adminRouter.patch('/submissions/:id', async (req, res) => {
  try {
    const updated = await Submission.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!updated) {
      res.status(404).json({ error: 'Submission not found' });
      return;
    }
    res.json(updated.toJSON());
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Update failed' });
  }
});

adminRouter.delete('/submissions/:id', async (req, res) => {
  try {
    await Submission.findByIdAndDelete(req.params.id);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Delete failed' });
  }
});

/* ——— Content CRUD (Gallery, Videos, News, Timeline, People) ——— */
adminRouter.get('/content/:table', async (req, res) => {
  try {
    const model = CONTENT_MODELS[req.params.table];
    if (!model) {
      res.status(404).json({ error: 'Unknown content table' });
      return;
    }
    const orderBy = String(req.query.orderBy ?? 'created_at');
    const ascending = req.query.ascending === 'true';
    const allowedSort = ['created_at', 'date', 'sort_year'].includes(orderBy) ? orderBy : 'created_at';
    const rows = await model.find().sort({ [allowedSort]: ascending ? 1 : -1 });
    res.json(rows.map((r) => r.toJSON()));
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load items' });
  }
});

adminRouter.post('/content/:table', async (req, res) => {
  try {
    const model = CONTENT_MODELS[req.params.table];
    if (!model) {
      res.status(404).json({ error: 'Unknown content table' });
      return;
    }
    const created = await model.create(req.body);
    res.status(201).json(created.toJSON());
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Create failed' });
  }
});

adminRouter.patch('/content/:table/:id', async (req, res) => {
  try {
    const model = CONTENT_MODELS[req.params.table];
    if (!model) {
      res.status(404).json({ error: 'Unknown content table' });
      return;
    }
    const updated = await model.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!updated) {
      res.status(404).json({ error: 'Item not found' });
      return;
    }
    res.json(updated.toJSON());
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Update failed' });
  }
});

adminRouter.delete('/content/:table/:id', async (req, res) => {
  try {
    const model = CONTENT_MODELS[req.params.table];
    if (!model) {
      res.status(404).json({ error: 'Unknown content table' });
      return;
    }
    await model.findByIdAndDelete(req.params.id);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Delete failed' });
  }
});

/* ——— Contest Moderation ——— */
adminRouter.get('/contest/entries', async (_req, res) => {
  try {
    const [entries, agg] = await Promise.all([
      ContestEntry.find().sort({ created_at: -1 }),
      ContestVote.aggregate<{ _id: string; count: number }>([{ $group: { _id: '$entry_id', count: { $sum: 1 } } }]),
    ]);
    const votes = new Map(agg.map((a) => [a._id, a.count]));
    res.json(
      entries.map((e) => {
        const obj = e.toJSON() as Record<string, unknown>;
        return { ...obj, votes: votes.get(String(obj.id)) ?? 0 };
      }),
    );
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load contest entries' });
  }
});

adminRouter.patch('/contest/entries/:id', async (req, res) => {
  try {
    const patch = req.body ?? {};
    // Only one 1st and one 2nd prize per category: clear previous holder if assigning a prize.
    if (patch.prize === 1 || patch.prize === 2) {
      const target = await ContestEntry.findById(req.params.id);
      if (target) {
        await ContestEntry.updateMany(
          { category: target.category, prize: patch.prize, _id: { $ne: target._id } },
          { $set: { prize: null } },
        );
      }
    }
    const updated = await ContestEntry.findByIdAndUpdate(req.params.id, patch, { new: true });
    if (!updated) {
      res.status(404).json({ error: 'Entry not found' });
      return;
    }
    res.json(updated.toJSON());
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Update failed' });
  }
});

adminRouter.delete('/contest/entries/:id', async (req, res) => {
  try {
    await Promise.all([
      ContestEntry.findByIdAndDelete(req.params.id),
      ContestVote.deleteMany({ entry_id: req.params.id }),
    ]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Delete failed' });
  }
});

adminRouter.patch('/contest/settings', async (req, res) => {
  try {
    const updated = await ContestSettings.findOneAndUpdate(
      { key: 'default' },
      { $set: req.body },
      { upsert: true, new: true },
    );
    res.json({
      entries_close: updated.entries_close,
      votes_close: updated.votes_close,
      results_published: updated.results_published,
    });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Settings update failed' });
  }
});
