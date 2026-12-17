import { Router } from 'express';
import {
  CONTENT_MODELS,
  ContestEntry,
  ContestSettings,
  ContestVote,
  Submission,
} from '../models.js';
import { requireAdmin } from '../middleware/auth.js';
import { sendError } from '../guard.js';
import { configureCloudinary } from './media.js';
import { v2 as cloudinary } from 'cloudinary';
import type { Model } from 'mongoose';

export const adminRouter = Router();
adminRouter.use(requireAdmin);

/* ——— Submissions ——— */
adminRouter.get('/submissions', async (_req, res) => {
  try {
    const rows = await Submission.find({ deleted_at: null }).sort({ created_at: -1 });
    res.json(rows.map((r) => r.toJSON()));
  } catch (err) {
    sendError(res, err, 'Failed to load submissions');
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
    sendError(res, err, 'Update failed');
  }
});

// Moves it to the bin (see /bin below); nothing is erased yet.
adminRouter.delete('/submissions/:id', async (req, res) => {
  try {
    await Submission.findByIdAndUpdate(req.params.id, { deleted_at: new Date() });
    res.json({ ok: true });
  } catch (err) {
    sendError(res, err, 'Delete failed');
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
    const rows = await model.find({ deleted_at: null }).sort({ [allowedSort]: ascending ? 1 : -1 });
    res.json(rows.map((r) => r.toJSON()));
  } catch (err) {
    sendError(res, err, 'Failed to load items');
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
    sendError(res, err, 'Create failed');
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
    sendError(res, err, 'Update failed');
  }
});

adminRouter.delete('/content/:table/:id', async (req, res) => {
  try {
    const model = CONTENT_MODELS[req.params.table];
    if (!model) {
      res.status(404).json({ error: 'Unknown content table' });
      return;
    }
    await model.findByIdAndUpdate(req.params.id, { deleted_at: new Date() }); // to the bin
    res.json({ ok: true });
  } catch (err) {
    sendError(res, err, 'Delete failed');
  }
});

/* ——— Contest Moderation ——— */
adminRouter.get('/contest/entries', async (_req, res) => {
  try {
    const [entries, agg] = await Promise.all([
      ContestEntry.find({ deleted_at: null }).sort({ created_at: -1 }),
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
    sendError(res, err, 'Failed to load contest entries');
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
    sendError(res, err, 'Update failed');
  }
});

adminRouter.delete('/contest/entries/:id', async (req, res) => {
  try {
    // To the bin. Its votes are kept, so restoring it brings them back.
    await ContestEntry.findByIdAndUpdate(req.params.id, { deleted_at: new Date(), prize: null });
    res.json({ ok: true });
  } catch (err) {
    sendError(res, err, 'Delete failed');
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
      auto_approve: Boolean(updated.auto_approve),
    });
  } catch (err) {
    sendError(res, err, 'Settings update failed');
  }
});

/* ——— Bin ———
 * Deleted items wait here for 30 days. Restore puts an item back as it was;
 * "delete forever" erases it, and its photos and videos on Cloudinary too,
 * unless another item still uses the same file (a submission published to the
 * gallery shares its photo with the gallery item, for example).
 */
const BIN_DAYS = 30;
type Doc = Record<string, unknown> & { _id: unknown };

const BIN_KINDS: Record<string, { model: Model<Record<string, unknown>>; label: string }> = {
  submissions: { model: Submission, label: 'Submission' },
  contest_entries: { model: ContestEntry, label: 'Contest entry' },
  gallery_items: { model: CONTENT_MODELS.gallery_items, label: 'Gallery' },
  video_items: { model: CONTENT_MODELS.video_items, label: 'Video' },
  news_posts: { model: CONTENT_MODELS.news_posts, label: 'News' },
  timeline_events: { model: CONTENT_MODELS.timeline_events, label: 'Timeline' },
  people: { model: CONTENT_MODELS.people, label: 'People' },
};

const str = (v: unknown) => (typeof v === 'string' && v ? v : null);

/** A video item, or a video submission (older ones have no media_type, so go by the file name, as the admin page does). */
const isVideo = (kind: string, d: Doc) =>
  kind === 'video_items' ||
  (kind === 'submissions' && (d.media_type === 'video' || (!d.media_type && /\.(mp4|mov|webm|m4v|3gp)$/i.test(String(d.storage_path ?? '')))));

/** What the bin list shows for an item: a title, a picture if there is one, and whether it is a video. */
function summary(kind: string, d: Doc) {
  const video = isVideo(kind, d);
  const photos = Array.isArray(d.photo_paths) ? (d.photo_paths as string[]) : [];
  const thumb = video
    ? str(d.poster_path)
    : str(d.storage_path) ?? str(d.photo_url) ?? photos[0] ?? null;
  return {
    kind,
    label: BIN_KINDS[kind].label,
    id: String(d._id),
    title: str(d.title) ?? str(d.title_en) ?? str(d.name) ?? '(untitled)',
    by: kind === 'submissions' || kind === 'contest_entries' ? str(d.name) : null,
    thumb,
    video,
    deleted_at: d.deleted_at,
  };
}

/** The Cloudinary files an item owns, with their type. */
function filesOf(kind: string, d: Doc): { id: string; type: 'image' | 'video' }[] {
  const out: { id: string; type: 'image' | 'video' }[] = [];
  const add = (v: unknown, type: 'image' | 'video') => {
    if (typeof v === 'string' && v) out.push({ id: v, type });
  };
  if (kind === 'contest_entries') {
    for (const p of Array.isArray(d.photo_public_ids) ? d.photo_public_ids : []) add(p, 'image');
    add(d.video_public_id, 'video');
  } else {
    const video = isVideo(kind, d);
    add(d.public_id, video ? 'video' : 'image');
    add(d.poster_public_id, 'image');
  }
  return out;
}

/** Whether any item still stored (in use or in the bin) uses this Cloudinary file. */
async function fileInUse(publicId: string) {
  const checks: Promise<unknown>[] = [
    Submission.exists({ public_id: publicId }),
    ContestEntry.exists({ $or: [{ photo_public_ids: publicId }, { video_public_id: publicId }] }),
    ...Object.values(CONTENT_MODELS).map((m) => m.exists({ $or: [{ public_id: publicId }, { poster_public_id: publicId }] })),
  ];
  return (await Promise.all(checks)).some(Boolean);
}

/** Erase one binned item for good, then any of its files nothing else uses. */
async function purge(kind: string, d: Doc) {
  await BIN_KINDS[kind].model.deleteOne({ _id: d._id });
  if (kind === 'contest_entries') await ContestVote.deleteMany({ entry_id: String(d._id) });
  let cloud = true;
  try {
    configureCloudinary();
  } catch {
    cloud = false; // not configured: keep the files
  }
  if (!cloud) return;
  for (const f of filesOf(kind, d)) {
    if (await fileInUse(f.id)) continue;
    await cloudinary.uploader.destroy(f.id, { resource_type: f.type }).catch((err) => console.error('Cloudinary delete failed', f.id, err));
  }
}

/** Everything in the bin, newest first; anything older than 30 days is erased first. */
adminRouter.get('/bin', async (_req, res) => {
  try {
    const cutoff = new Date(Date.now() - BIN_DAYS * 86_400_000);
    const items: ReturnType<typeof summary>[] = [];
    for (const [kind, { model }] of Object.entries(BIN_KINDS)) {
      const docs = (await model.find({ deleted_at: { $ne: null } }).lean()) as Doc[];
      for (const d of docs) {
        if (new Date(d.deleted_at as string) < cutoff) await purge(kind, d);
        else items.push(summary(kind, d));
      }
    }
    items.sort((a, b) => new Date(b.deleted_at as string).getTime() - new Date(a.deleted_at as string).getTime());
    res.json({ days: BIN_DAYS, items });
  } catch (err) {
    sendError(res, err, 'Failed to load the bin');
  }
});

async function binned(kind: string, id: string) {
  const k = BIN_KINDS[kind];
  if (!k) return null;
  return (await k.model.findOne({ _id: id, deleted_at: { $ne: null } }).lean()) as Doc | null;
}

adminRouter.post('/bin/:kind/:id/restore', async (req, res) => {
  try {
    const d = await binned(req.params.kind, req.params.id);
    if (!d) {
      res.status(404).json({ error: 'Not in the bin' });
      return;
    }
    await BIN_KINDS[req.params.kind].model.updateOne({ _id: d._id }, { deleted_at: null });
    res.json({ ok: true });
  } catch (err) {
    sendError(res, err, 'Restore failed');
  }
});

adminRouter.delete('/bin/:kind/:id', async (req, res) => {
  try {
    const d = await binned(req.params.kind, req.params.id);
    if (!d) {
      res.status(404).json({ error: 'Not in the bin' });
      return;
    }
    await purge(req.params.kind, d);
    res.json({ ok: true });
  } catch (err) {
    sendError(res, err, 'Delete failed');
  }
});

/** Empty the bin: erase everything in it for good. */
adminRouter.delete('/bin', async (_req, res) => {
  try {
    let n = 0;
    for (const [kind, { model }] of Object.entries(BIN_KINDS)) {
      const docs = (await model.find({ deleted_at: { $ne: null } }).lean()) as Doc[];
      for (const d of docs) {
        await purge(kind, d);
        n++;
      }
    }
    res.json({ ok: true, deleted: n });
  } catch (err) {
    sendError(res, err, 'Emptying the bin failed');
  }
});
