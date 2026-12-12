import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { apiFetch, clearToken, getToken, setToken, SITE_URL, type AuthUser } from './api';
import {
  deleteSubmission,
  deleteTable,
  hasRealDb,
  insertTable,
  listSubmissions,
  listTable,
  photoUrl,
  updateSubmission,
  updateTable,
  uploadAdminMedia,
  videoUrl,
} from './db';
import { CATEGORIES } from './constants';
import { ImageEditor } from './ImageEditor';
import { ContestAdmin } from './ContestAdmin';
import { Bin } from './Bin';
import { card, Chip, danger, Empty, field, light, Meta, primary, quiet, SectionHead, Tab, timeAgo } from './ui';

type Field = {
  key: string;
  label: string;
  type?: 'text' | 'textarea' | 'date' | 'number' | 'select' | 'image' | 'video' | 'checkbox';
  options?: { value: string; label: string }[];
  required?: boolean;
  list?: boolean;
};

type TableConfig = { table: string; title: string; fields: Field[]; order: string; ascending?: boolean };

const TABLES: TableConfig[] = [
  {
    table: 'gallery_items',
    title: 'Gallery',
    order: 'created_at',
    fields: [
      { key: 'storage_path', label: 'Photo', type: 'image', required: true, list: true },
      { key: 'title_en', label: 'Title (English)', required: true, list: true },
      { key: 'title_ml', label: 'Title (Malayalam)' },
      { key: 'caption_en', label: 'Caption (English)', type: 'textarea' },
      { key: 'caption_ml', label: 'Caption (Malayalam)', type: 'textarea' },
      { key: 'category', label: 'Category', type: 'select', options: CATEGORIES.map((c) => ({ value: c.id, label: c.label.en })), required: true, list: true },
      { key: 'era', label: 'Era', type: 'select', options: [{ value: 'old', label: 'Historical' }, { value: 'new', label: 'Present day' }], required: true, list: true },
      { key: 'year', label: 'Year / decade', list: true },
      { key: 'credit', label: 'Photo credit' },
      { key: 'published', label: 'Published', type: 'checkbox', list: true },
    ],
  },
  {
    table: 'video_items',
    title: 'Videos',
    order: 'created_at',
    fields: [
      { key: 'storage_path', label: 'Video (MP4, up to 50 MB)', type: 'video', required: true, list: true },
      { key: 'poster_path', label: 'Cover image', type: 'image', list: true },
      { key: 'title_en', label: 'Title (English)', required: true, list: true },
      { key: 'title_ml', label: 'Title (Malayalam)' },
      { key: 'caption_en', label: 'Caption (English)' },
      { key: 'caption_ml', label: 'Caption (Malayalam)' },
      { key: 'credit', label: 'Video credit' },
      { key: 'published', label: 'Published (shown with the homepage reels)', type: 'checkbox', list: true },
    ],
  },
  {
    table: 'news_posts',
    title: 'News',
    order: 'date',
    fields: [
      { key: 'date', label: 'Date', type: 'date', required: true, list: true },
      { key: 'title_en', label: 'Title (English)', required: true, list: true },
      { key: 'title_ml', label: 'Title (Malayalam)' },
      { key: 'tag_en', label: 'Tag (English)', list: true },
      { key: 'tag_ml', label: 'Tag (Malayalam)' },
      { key: 'body_en', label: 'Text (English)', type: 'textarea', required: true },
      { key: 'body_ml', label: 'Text (Malayalam)', type: 'textarea' },
      { key: 'photo_url', label: 'Photo', type: 'image' },
      { key: 'published', label: 'Published', type: 'checkbox', list: true },
    ],
  },
  {
    table: 'timeline_events',
    title: 'Timeline',
    order: 'sort_year',
    ascending: true,
    fields: [
      { key: 'sort_year', label: 'Sort year (number)', type: 'number', required: true, list: true },
      { key: 'when_label', label: 'Date label (e.g. “1962” or “1970s”)', required: true, list: true },
      { key: 'title_en', label: 'Title (English)', required: true, list: true },
      { key: 'title_ml', label: 'Title (Malayalam)' },
      { key: 'body_en', label: 'Text (English)', type: 'textarea', required: true },
      { key: 'body_ml', label: 'Text (Malayalam)', type: 'textarea' },
      { key: 'source', label: 'Source / reference' },
      { key: 'photo_url', label: 'Photo', type: 'image' },
      { key: 'published', label: 'Published', type: 'checkbox', list: true },
    ],
  },
  {
    table: 'people',
    title: 'People',
    order: 'created_at',
    fields: [
      { key: 'name', label: 'Name', required: true, list: true },
      { key: 'role_en', label: 'Role (English)', list: true },
      { key: 'role_ml', label: 'Role (Malayalam)' },
      { key: 'story_en', label: 'Story (English)', type: 'textarea' },
      { key: 'story_ml', label: 'Story (Malayalam)', type: 'textarea' },
      { key: 'photo_url', label: 'Photo', type: 'image' },
      { key: 'consent_confirmed', label: 'Consent received from the person / family', type: 'checkbox', list: true },
      { key: 'published', label: 'Published', type: 'checkbox', list: true },
    ],
  },
];

async function capturePoster(src: string): Promise<Blob | null> {
  const v = document.createElement('video');
  v.crossOrigin = 'anonymous';
  v.muted = true;
  v.playsInline = true;
  v.preload = 'auto';
  const timeout = new Promise<null>((r) => setTimeout(() => r(null), 20000));
  const grab = (async () => {
    v.src = src;
    await new Promise((res, rej) => {
      v.onloadeddata = res;
      v.onerror = rej;
    });
    v.currentTime = Math.min(1, (v.duration || 2) / 2);
    await new Promise((res) => (v.onseeked = res));
    const scale = Math.min(1, 960 / Math.max(v.videoWidth, v.videoHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(v.videoWidth * scale);
    c.height = Math.round(v.videoHeight * scale);
    c.getContext('2d')!.drawImage(v, 0, 0, c.width, c.height);
    return new Promise<Blob | null>((res) => c.toBlob(res, 'image/jpeg', 0.85));
  })().catch(() => null);
  const blob = await Promise.race([grab, timeout]);
  v.removeAttribute('src');
  v.load();
  return blob;
}

/* ——— Email & Password Auth (Login only) ——— */
function AuthCard({ onAuth }: { onAuth: (u: AuthUser) => void }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      const d = new FormData(e.currentTarget);
      const email = String(d.get('email') ?? '').trim();
      const password = String(d.get('password') ?? '');
      const res = await apiFetch<{ token: string; user: AuthUser }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setToken(res.token);
      onAuth(res.user);
    } catch (x) {
      setErr(x instanceof Error ? x.message : String(x));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={`${card} mx-auto max-w-md p-8`}>
      <h2 className="headline text-3xl text-ivory">Admin sign in</h2>
      <p className="mt-2 text-sm text-ivory/55">Sign in with your email and password to manage Edakkom.</p>
      <form onSubmit={submit} className="mt-6 space-y-4">
        <label className="block">
          <span className="text-xs text-ivory/55">Email *</span>
          <input name="email" type="email" required className={`${field} mt-1.5`} placeholder="you@example.com" />
        </label>
        <label className="block">
          <span className="text-xs text-ivory/55">Password *</span>
          <input name="password" type="password" minLength={6} required className={`${field} mt-1.5`} placeholder="Password" />
        </label>
        {err && <p className="rounded-2xl bg-[#f3a28c]/10 p-3 text-sm text-[#f3a28c]">{err}</p>}
        <div className="pt-2">
          <button disabled={busy} className={light}>{busy ? 'Please wait…' : 'Sign in'}</button>
        </div>
      </form>
    </div>
  );
}

/* ——— Submissions review ——— */
type Submission = {
  id: string; created_at: string; type: string; name: string; contact: string; title: string; description: string;
  year: string; location: string; credit_name: boolean; storage_path: string | null; public_id?: string | null;
  media_type: 'image' | 'video' | null; status: string; admin_note: string | null;
};

const isVideoRow = (r: Submission) =>
  r.media_type === 'video' || (!r.media_type && /\.(mp4|mov|webm|m4v|3gp)$/i.test(r.storage_path ?? ''));

function Submissions() {
  const [rows, setRows] = useState<Submission[]>([]);
  const [status, setStatus] = useState('pending');
  const [media, setMedia] = useState<'all' | 'image' | 'video'>('all');
  const [busy, setBusy] = useState(false);
  const [editingImage, setEditingImage] = useState<Submission | null>(null);

  const load = useCallback(async () => {
    const data = await listSubmissions();
    setRows((data as Submission[]) ?? []);
  }, []);

  const ofMedia = rows.filter((r) => media === 'all' || (r.storage_path && (media === 'video') === isVideoRow(r)));
  const shown = ofMedia.filter((r) => status === 'all' || r.status === status);
  const count = (s: string) => ofMedia.filter((r) => s === 'all' || r.status === s).length;

  async function saveEditedImage(r: Submission, blob: Blob) {
    const up = await uploadAdminMedia(blob, 'edakkom/edited');
    await updateSubmission(r.id, { storage_path: up.url, public_id: up.publicId, media_type: 'image' });
    setEditingImage(null);
    load();
  }

  async function publishToReels(r: Submission) {
    if (!r.storage_path || !window.confirm('Publish this video with the homepage reels? You can change its title and caption later in the Videos tab.')) return;
    setBusy(true);
    try {
      const poster = await capturePoster(videoUrl(r.storage_path));
      const posterUp = poster ? await uploadAdminMedia(poster, 'edakkom/posters') : null;
      const caption = [r.location, r.year].filter(Boolean).join(' · ') || null;
      await insertTable('video_items', {
        storage_path: r.storage_path,
        public_id: r.public_id ?? null,
        poster_path: posterUp?.url ?? null,
        poster_public_id: posterUp?.publicId ?? null,
        title_en: r.title,
        title_ml: r.title,
        caption_en: caption,
        caption_ml: caption,
        credit: r.credit_name ? r.name : null,
        published: true,
        submission_id: r.id,
      });
      await updateSubmission(r.id, { status: 'approved' });
    } catch (x) {
      alert(x instanceof Error ? x.message : String(x));
    }
    setBusy(false);
    load();
  }
  useEffect(() => void load(), [load]);

  async function remove(r: Submission) {
    if (!window.confirm(`Move “${r.title}” to the bin? You can restore it from the Bin for 30 days.`)) return;
    setBusy(true);
    try {
      await deleteSubmission(r.id);
    } catch (x) {
      alert(x instanceof Error ? x.message : String(x));
    }
    setBusy(false);
    load();
  }

  async function setRowStatus(id: string, s: string) {
    setBusy(true);
    await updateSubmission(id, { status: s });
    setBusy(false);
    load();
  }

  async function publishToGallery(r: Submission) {
    if (!r.storage_path) return;
    const category = window.prompt('Gallery category (historical, village, education, religious, festivals, people, development, nature):', 'historical');
    if (!category) return;
    setBusy(true);
    try {
      const era = /^\d{4}/.test(r.year) && Number(r.year.slice(0, 4)) >= 2005 ? 'new' : 'old';
      await insertTable('gallery_items', {
        storage_path: r.storage_path,
        public_id: r.public_id ?? null,
        title_en: r.title,
        title_ml: r.title,
        caption_en: r.description,
        caption_ml: r.description,
        category,
        era,
        year: r.year,
        credit: r.credit_name ? r.name : null,
        published: true,
        submission_id: r.id,
      });
      await updateSubmission(r.id, { status: 'approved' });
    } catch (x) {
      alert(x instanceof Error ? x.message : String(x));
    }
    setBusy(false);
    load();
  }

  return (
    <div>
      <SectionHead
        title="Submissions"
        stats={[
          ['Waiting', rows.filter((r) => r.status === 'pending').length],
          ['Approved', rows.filter((r) => r.status === 'approved').length],
          ['In all', rows.length],
        ]}
      >
        <p className="mt-2 text-sm text-ivory/55">Photos, videos and stories people sent from the website.</p>
      </SectionHead>

      <div className="mt-8 flex flex-wrap items-center gap-2">
        {['pending', 'approved', 'rejected', 'all'].map((s) => (
          <Tab key={s} on={status === s} onClick={() => setStatus(s)} n={count(s)}>
            {s[0].toUpperCase() + s.slice(1)}
          </Tab>
        ))}
        <span className="mx-2 h-6 w-px bg-white/15" />
        {(['all', 'image', 'video'] as const).map((m) => (
          <Tab key={m} on={media === m} onClick={() => setMedia(m)}>
            {m === 'all' ? 'All types' : m === 'image' ? 'Photos' : 'Videos'}
          </Tab>
        ))}
      </div>

      {shown.length === 0 && <Empty>Nothing here. New submissions show up as “Pending”.</Empty>}
      <div className="mt-6 space-y-5">
        {shown.map((r) => {
          const video = Boolean(r.storage_path) && isVideoRow(r);
          return (
            <article key={r.id} className={`${card} grid gap-6 p-5 md:grid-cols-[240px_1fr] md:p-6`}>
              <div className="overflow-hidden rounded-2xl bg-coal">
                {!r.storage_path ? (
                  <div className="flex aspect-[4/5] flex-col items-center justify-center gap-2 p-6 text-center text-ivory/40">
                    <span className="headline text-5xl">“</span>
                    <span className="text-sm">Story, no file</span>
                  </div>
                ) : video ? (
                  <video src={videoUrl(r.storage_path)} controls playsInline preload="metadata" className="aspect-[9/14] w-full bg-black object-contain" />
                ) : (
                  <a href={photoUrl(r.storage_path)} target="_blank" rel="noreferrer">
                    <img src={photoUrl(r.storage_path)} alt="" className="aspect-[4/5] w-full object-cover transition-transform duration-500 hover:scale-105" />
                  </a>
                )}
              </div>
              <div className="flex flex-col">
                <div className="flex flex-wrap items-center gap-2 text-xs text-ivory/50">
                  <Chip kind={r.status} />
                  <span>{video ? '▶ Video' : r.storage_path ? 'Photo' : 'Story'}</span>
                  <span>·</span>
                  <span title={new Date(r.created_at).toLocaleString()}>{timeAgo(r.created_at)}</span>
                </div>
                <h3 className="headline mt-3 text-3xl text-ivory">{r.title}</h3>
                {r.description && <p className="mt-2 text-sm leading-relaxed whitespace-pre-wrap text-ivory/70">{r.description}</p>}
                <div className="mt-5 grid grid-cols-2 gap-4 border-t border-white/10 pt-4 sm:grid-cols-4">
                  <Meta label="Sent by">{r.name}</Meta>
                  <Meta label="Contact (private)">{r.contact || '—'}</Meta>
                  <Meta label="Year · place">{[r.year, r.location].filter(Boolean).join(' · ') || '—'}</Meta>
                  <Meta label="Credit">{r.credit_name ? 'By name' : 'No name'}</Meta>
                </div>
                <div className="mt-auto flex flex-wrap gap-2 pt-5">
                  {r.storage_path && !video && (
                    <>
                      <button disabled={busy} onClick={() => publishToGallery(r)} className={primary}>Publish to gallery ↗</button>
                      <button disabled={busy} onClick={() => setEditingImage(r)} className={quiet}>Edit image</button>
                    </>
                  )}
                  {video && (
                    <>
                      <button disabled={busy} onClick={() => publishToReels(r)} className={primary}>{busy ? 'Publishing…' : 'Publish to homepage ↗'}</button>
                      <a href={videoUrl(r.storage_path!)} target="_blank" rel="noreferrer" download className={quiet}>Download</a>
                    </>
                  )}
                  {r.status !== 'approved' && <button disabled={busy} onClick={() => setRowStatus(r.id, 'approved')} className={light}>Approve</button>}
                  {r.status !== 'rejected' && <button disabled={busy} onClick={() => setRowStatus(r.id, 'rejected')} className={danger}>Reject</button>}
                  {r.status !== 'pending' && <button disabled={busy} onClick={() => setRowStatus(r.id, 'pending')} className={quiet}>Back to pending</button>}
                  <button disabled={busy} onClick={() => remove(r)} className={`${danger} sm:ml-auto`}>Delete</button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
      {editingImage?.storage_path && (
        <ImageEditor
          src={photoUrl(editingImage.storage_path)}
          onCancel={() => setEditingImage(null)}
          onSave={(blob) => saveEditedImage(editingImage, blob)}
        />
      )}
    </div>
  );
}

/* ——— Generic table editor ——— */
type AnyRow = Record<string, unknown> & { id?: string; public_id?: string | null };

function Editor({ cfg }: { cfg: TableConfig }) {
  const [rows, setRows] = useState<AnyRow[]>([]);
  const [editing, setEditing] = useState<AnyRow | null>(null);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');
  const [imageEdit, setImageEdit] = useState<{ key: string; path: string; row?: AnyRow } | null>(null);

  async function saveEditedImage(blob: Blob) {
    if (!imageEdit) return;
    const up = await uploadAdminMedia(blob, 'edakkom/edited');
    if (imageEdit.row?.id) {
      await updateTable(cfg.table, imageEdit.row.id, { [imageEdit.key]: up.url, public_id: up.publicId });
      load();
    } else {
      setEditing((e) => (e ? { ...e, [imageEdit.key]: up.url, public_id: up.publicId } : e));
    }
    setImageEdit(null);
  }

  const load = useCallback(async () => {
    const data = await listTable(cfg.table, cfg.order, cfg.ascending ?? false);
    setRows((data as AnyRow[]) ?? []);
  }, [cfg]);
  useEffect(() => {
    setEditing(null);
    load();
  }, [load]);

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setErr('');
    try {
      const d = new FormData(e.currentTarget);
      const row: AnyRow = {};
      for (const f of cfg.fields) {
        if (f.type === 'image' || f.type === 'video') {
          const file = d.get(f.key) as File | null;
          if (file && file.size > 0) {
            const up = await uploadAdminMedia(file, `edakkom/${cfg.table}`);
            row[f.key] = up.url;
            if (f.key === 'poster_path') row.poster_public_id = up.publicId;
            else row.public_id = up.publicId;
          } else if (editing?.[f.key]) {
            row[f.key] = editing[f.key];
          } else if (f.required) {
            throw new Error(`${f.label} is required`);
          }
        } else if (f.type === 'checkbox') row[f.key] = d.get(f.key) === 'on';
        else if (f.type === 'number') row[f.key] = Number(d.get(f.key));
        else row[f.key] = String(d.get(f.key) ?? '') || null;
      }
      if (editing?.id) await updateTable(cfg.table, editing.id, row);
      else await insertTable(cfg.table, row);
      setEditing(null);
      load();
    } catch (x) {
      setErr(x instanceof Error ? x.message : String(x));
    } finally {
      setSaving(false);
    }
  }

  async function remove(r: AnyRow) {
    if (!r.id || !window.confirm('Move this item to the bin? It disappears from the site, and you can restore it from the Bin for 30 days.')) return;
    try {
      await deleteTable(cfg.table, r.id);
    } catch (x) {
      alert(x instanceof Error ? x.message : String(x));
    }
    load();
  }

  const listed = cfg.fields.filter((f) => f.list);
  const imageField = cfg.fields.find((f) => f.type === 'image');
  const hasPublished = cfg.fields.some((f) => f.key === 'published');

  return (
    <div>
      <SectionHead
        title={cfg.title}
        stats={[
          ['Items', rows.length],
          ...(hasPublished ? ([['Live', rows.filter((r) => r.published).length]] as [string, number][]) : []),
        ]}
      >
        <button onClick={() => setEditing({ published: true })} className={`${primary} mt-4`}>+ Add new</button>
      </SectionHead>

      {editing && (
        <form onSubmit={save} className={`${card} mt-8 grid gap-5 p-6 md:grid-cols-2`}>
          <p className="headline text-2xl text-ivory md:col-span-2">{editing.id ? 'Edit item' : 'New item'}</p>
          {cfg.fields.map((f) => (
            <label key={f.key} className={`block ${f.type === 'textarea' ? 'md:col-span-2' : ''}`}>
              <span className="text-xs text-ivory/55">{f.label}{f.required ? ' *' : ''}</span>
              <div className="mt-1.5">
                {f.type === 'textarea' ? (
                  <textarea name={f.key} rows={4} defaultValue={(editing[f.key] as string) ?? ''} required={f.required} className={field} />
                ) : f.type === 'select' ? (
                  <select name={f.key} defaultValue={(editing[f.key] as string) ?? f.options?.[0]?.value} className={field}>
                    {f.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                ) : f.type === 'checkbox' ? (
                  <input type="checkbox" name={f.key} defaultChecked={Boolean(editing[f.key])} className="size-5 accent-[#cfd3a6]" />
                ) : f.type === 'image' ? (
                  <div className="flex flex-wrap items-center gap-3">
                    {typeof editing[f.key] === 'string' && (
                      <>
                        <img src={photoUrl(editing[f.key] as string)} alt="" className="size-14 max-w-none shrink-0 rounded-xl object-cover" />
                        <button type="button" onClick={() => setImageEdit({ key: f.key, path: editing[f.key] as string })} className={quiet}>
                          Edit image
                        </button>
                      </>
                    )}
                    <input type="file" name={f.key} accept="image/*" className="text-sm text-ivory/70 file:mr-3 file:rounded-full file:border-0 file:bg-ivory file:px-3 file:py-1.5 file:text-coal" />
                  </div>
                ) : f.type === 'video' ? (
                  <div className="space-y-2">
                    {typeof editing[f.key] === 'string' && (
                      <video src={videoUrl(editing[f.key] as string)} controls preload="metadata" className="max-h-64 rounded-xl bg-black" />
                    )}
                    <input type="file" name={f.key} accept="video/*" className="text-sm text-ivory/70 file:mr-3 file:rounded-full file:border-0 file:bg-ivory file:px-3 file:py-1.5 file:text-coal" />
                  </div>
                ) : (
                  <input name={f.key} type={f.type ?? 'text'} defaultValue={(editing[f.key] as string) ?? ''} required={f.required} className={field} />
                )}
              </div>
            </label>
          ))}
          {err && <p className="rounded-2xl bg-[#f3a28c]/10 p-3 text-sm text-[#f3a28c] md:col-span-2">{err}</p>}
          <div className="flex gap-2 md:col-span-2">
            <button disabled={saving} className={light}>{saving ? 'Saving…' : 'Save'}</button>
            <button type="button" onClick={() => setEditing(null)} className={quiet}>Cancel</button>
          </div>
        </form>
      )}

      {rows.length === 0 ? (
        <Empty>No items yet. Click “+ Add new”.</Empty>
      ) : (
        <div className={`${card} mt-8 overflow-x-auto`}>
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="text-xs text-ivory/45">
                {listed.map((f) => <th key={f.key} className="border-b border-white/10 px-4 py-3 font-normal">{f.label}</th>)}
                <th className="border-b border-white/10" />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-b border-white/5 align-middle last:border-0 hover:bg-white/[0.03]">
                  {listed.map((f) => (
                    <td key={f.key} className="px-4 py-3 text-ivory/85">
                      {f.type === 'image' && r[f.key] ? (
                        <img src={photoUrl(r[f.key] as string)} alt="" className="size-14 max-w-none shrink-0 rounded-xl object-cover" />
                      ) : f.type === 'video' && r[f.key] ? (
                        <video src={videoUrl(r[f.key] as string)} controls preload="metadata" className="h-24 rounded-xl bg-black" />
                      ) : f.type === 'checkbox' ? (
                        r[f.key] ? <Chip kind="approved">Yes</Chip> : <Chip kind="none">No</Chip>
                      ) : (
                        String(r[f.key] ?? '')
                      )}
                    </td>
                  ))}
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <div className="inline-flex gap-2">
                      <button onClick={() => setEditing(r)} className={quiet}>Edit</button>
                      {imageField && typeof r[imageField.key] === 'string' && (
                        <button onClick={() => setImageEdit({ key: imageField.key, path: r[imageField.key] as string, row: r })} className={quiet}>
                          Edit image
                        </button>
                      )}
                      <button onClick={() => remove(r)} className={danger}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {imageEdit && <ImageEditor src={photoUrl(imageEdit.path)} onCancel={() => setImageEdit(null)} onSave={saveEditedImage} />}
    </div>
  );
}

/* ——— Shell ——— */
const SECTIONS = [
  { id: 'submissions', title: 'Submissions' },
  { id: 'contest', title: '🎄 Christmas contest' },
  ...TABLES.map((x) => ({ id: x.table, title: x.title })),
  { id: 'bin', title: '🗑 Bin' },
];

export default function Admin() {
  const [tab, setTab] = useState(() => (typeof window !== 'undefined' && SECTIONS.some((s) => `#${s.id}` === window.location.hash) ? window.location.hash.slice(1) : 'submissions'));
  const [user, setUser] = useState<AuthUser | null>(null);
  const [checking, setChecking] = useState(() => hasRealDb && Boolean(getToken()));

  useEffect(() => {
    if (!hasRealDb || !getToken()) return;
    apiFetch<{ user: AuthUser }>('/api/auth/me')
      .then((r) => setUser(r.user))
      .catch(() => clearToken())
      .finally(() => setChecking(false));
  }, []);

  function open(id: string) {
    setTab(id);
    history.replaceState(null, '', `${window.location.pathname}#${id}`);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function signOut() {
    clearToken();
    setUser(null);
  }

  const ready = hasRealDb && user?.role === 'admin';

  return (
    <div className="min-h-screen bg-coal text-ivory">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-coal/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:gap-4 sm:px-5">
          <a href={SITE_URL} className="flex shrink-0 items-baseline gap-2">
            <span className="headline text-xl min-[360px]:text-2xl">Edakkom</span>
            <span className="hidden rounded-full bg-lime/15 px-2 py-0.5 text-xs text-lime min-[360px]:inline">admin</span>
          </a>
          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            {user && (
              <>
                <span className="hidden text-xs text-ivory/50 sm:inline">{user.email}</span>
                <button type="button" onClick={signOut} className={quiet}>Sign out</button>
              </>
            )}
            <a href={SITE_URL} target="_blank" rel="noreferrer" className={quiet}><span className="hidden sm:inline">View site</span><span className="sm:hidden">Site</span> ↗</a>
          </div>
        </div>
        {ready && (
          <nav aria-label="Admin sections" className="no-scrollbar mx-auto flex max-w-6xl gap-2 overflow-x-auto px-5 pt-2 pb-3.5">
            {SECTIONS.map((s) => (
              <Tab key={s.id} on={tab === s.id} onClick={() => open(s.id)}>{s.title}</Tab>
            ))}
          </nav>
        )}
      </header>

      <div className="mx-auto max-w-6xl px-5 pt-10 pb-24">
        {!hasRealDb ? (
          <div className={`${card} mx-auto max-w-2xl p-8 leading-relaxed`}>
            <p className="headline text-3xl">Connect your backend</p>
            <p className="mt-3 text-ivory/70">Set <code className="text-lime">VITE_API_URL</code> in <code className="text-lime">admin-app/.env</code> (for example <code className="text-lime">http://localhost:5050</code>), start the backend server, and restart <code className="text-lime">npm run dev</code>.</p>
          </div>
        ) : checking ? (
          <p className="text-ivory/55">Checking session…</p>
        ) : !user ? (
          <AuthCard onAuth={setUser} />
        ) : user.role !== 'admin' ? (
          <div className={`${card} mx-auto max-w-md p-8`}>
            <p className="headline text-2xl text-ivory">Admin access required</p>
            <p className="mt-2 text-sm text-ivory/65">Signed in as {user.email}, which has a standard voter role. Update <code className="text-lime">role: "admin"</code> in MongoDB or sign in with an admin account.</p>
            <button type="button" onClick={signOut} className={`${quiet} mt-5`}>Sign out</button>
          </div>
        ) : tab === 'submissions' ? (
          <Submissions />
        ) : tab === 'contest' ? (
          <ContestAdmin />
        ) : tab === 'bin' ? (
          <Bin />
        ) : (
          <Editor key={tab} cfg={TABLES.find((x) => x.table === tab)!} />
        )}
      </div>
    </div>
  );
}
