import { useCallback, useEffect, useState } from 'react';
import { deleteContestEntry, getContestSettings, listContestEntries, updateContestEntry, updateContestSettings, videoUrl } from './db';
import { sizedPhoto } from './api';
import { CONTEST_CATEGORIES, categoryLabel, peoplesChoice, type ContestCategory, type ContestEntry, type ContestSettings } from './constants';
import { GiftBox } from './ContestArt';
import { card, Chip, danger, Empty, light, Meta, pill, primary, quiet, SectionHead, Tab, timeAgo } from './ui';

type Row = ContestEntry & { votes: number };
const fmt = (iso: string) => new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
const gold = `${pill} bg-[#e2a93a] text-[#2a1800] hover:bg-[#ecba55]`;

/** An ISO date as the "2026-12-26T23:59" a datetime box shows, in India time. */
const toIst = (iso: string) => {
  const t = new Date(iso).getTime();
  return Number.isFinite(t) ? new Date(t + 330 * 60_000).toISOString().slice(0, 16) : '';
};
/** Back from the datetime box to an ISO date in India time. */
const fromIst = (v: string) => `${v}:00+05:30`;

export function ContestAdmin() {
  const [rows, setRows] = useState<Row[]>([]);
  const [settings, setSettings] = useState<ContestSettings | null>(null);
  const [cat, setCat] = useState<'all' | ContestCategory>('all');
  const [status, setStatus] = useState<ContestEntry['status']>('approved');
  const [closeAt, setCloseAt] = useState({ entries: '', votes: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  // Loading failures are kept apart: until the first load works, "0 entries" would be wrong.
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadErr, setLoadErr] = useState('');
  const [big, setBig] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [e, s] = await Promise.all([listContestEntries(), getContestSettings()]);
      setRows((e as Row[]) ?? []);
      setSettings((s as ContestSettings | null) ?? null);
      if (s) setCloseAt({ entries: toIst((s as ContestSettings).entries_close), votes: toIst((s as ContestSettings).votes_close) });
      setLoaded(true);
      setLoadErr('');
    } catch (x) {
      setLoadErr(x instanceof Error ? x.message : String(x));
    }
    setLoading(false);
  }, []);
  useEffect(() => void load(), [load]);

  async function run(fn: () => Promise<unknown>) {
    setBusy(true);
    setErr('');
    try {
      await fn();
    } catch (x) {
      setErr(x instanceof Error ? x.message : String(x));
    }
    setBusy(false);
    await load();
  }

  const update = (id: string, patch: Partial<ContestEntry>) => run(() => updateContestEntry(id, patch as Record<string, unknown>));

  async function setPrize(r: Row, prize: 1 | 2) {
    await update(r.id, { prize: r.prize === prize ? null : prize });
  }

  function remove(r: Row) {
    const votes = r.votes ? ` Its ${r.votes} vote${r.votes === 1 ? '' : 's'} come back if you restore it.` : '';
    if (!window.confirm(`Move “${r.title}” to the bin? It disappears from the contest page.${votes} You can restore it from the Bin for 30 days.`)) return;
    run(() => deleteContestEntry(r.id));
  }

  function togglePublish() {
    if (!settings) return;
    const next = !settings.results_published;
    if (next && !window.confirm('Publish the results? Winners will show on the contest page straight away.')) return;
    run(() => updateContestSettings({ results_published: next }));
  }

  function saveDeadlines() {
    if (!closeAt.entries || !closeAt.votes) return;
    run(() => updateContestSettings({ entries_close: fromIst(closeAt.entries), votes_close: fromIst(closeAt.votes) }));
  }

  const approved = rows.filter((r) => r.status === 'approved');
  const shown = rows
    .filter((r) => (cat === 'all' || r.category === cat) && r.status === status)
    .sort((a, b) => (status === 'approved' ? (b.score ?? 0) - (a.score ?? 0) || b.votes - a.votes : 0));
  const count = (s: ContestEntry['status']) => rows.filter((r) => (cat === 'all' || r.category === cat) && r.status === s).length;
  const winner = (colour: 'red' | 'green' | 'blue', label: string, r: Row | undefined, extra = '') => (
    <div className="flex items-center gap-3">
      <GiftBox colour={colour} className="size-9 shrink-0" />
      <p className="text-sm text-white/75">
        {label}: {r ? <><strong className="font-medium text-white">{r.title}</strong> · {r.name}{extra}</> : <span className="text-white/50">{loaded ? 'not picked yet' : '…'}</span>}
      </p>
    </div>
  );

  return (
    <div>
      <SectionHead
        title="Christmas contest"
        stats={!loaded ? [] : [
          ['Entries', rows.length],
          ['Waiting', rows.filter((r) => r.status === 'pending').length],
          ['Votes', approved.reduce((n, r) => n + r.votes, 0)],
        ]}
      >
        <p className="mt-2 text-sm text-ivory/55">Best Christmas tree and best pulkoodu. New entries go live at once: reject any that don't belong, score them and pick the winners.</p>
      </SectionHead>

      <section className="xmas-red relative mt-8 overflow-hidden rounded-3xl p-6 text-white md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="xmas-script text-4xl text-[#ffd98a]">Results</p>
            <p className="mt-1 text-sm text-white/75">
              {!loaded ? 'Not loaded yet.' : settings?.results_published ? 'Published: winners are showing on the contest page.' : 'Not published yet: only you can see this.'}
            </p>
          </div>
          {settings && (
            <button disabled={busy} onClick={togglePublish} className={settings.results_published ? `${pill} bg-white/15 text-white ring-1 ring-white/30 hover:bg-white/25` : `${pill} bg-white text-[#b3141e] hover:bg-[#fff4e0]`}>
              {settings.results_published ? 'Hide results' : 'Publish results on the contest page ↗'}
            </button>
          )}
        </div>
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          {CONTEST_CATEGORIES.map((c) => {
            const pc = peoplesChoice(approved, c.id);
            return (
              <div key={c.id} className="space-y-3 rounded-2xl bg-black/20 p-4">
                <p className="headline text-2xl">{c.label.en}</p>
                {winner('red', "Judges' first", approved.find((r) => r.category === c.id && r.prize === 1))}
                {winner('green', "Judges' second", approved.find((r) => r.category === c.id && r.prize === 2))}
                {winner('blue', "People's choice", pc, pc ? ` · ${pc.votes} votes` : '')}
              </div>
            );
          })}
        </div>
        {settings && (
          <div className="mt-6 rounded-2xl bg-black/20 p-4">
            <p className="text-sm text-white/75">
              Now: entries close {fmt(settings.entries_close)} · voting closes {fmt(settings.votes_close)} (India time).
              {new Date(settings.entries_close).getTime() <= Date.now() && <strong className="ml-1 text-[#ffd98a]">Entries are closed.</strong>}
            </p>
            <div className="mt-3 flex flex-wrap items-end gap-3">
              <label className="text-xs text-white/70">
                Entries close
                <input type="datetime-local" value={closeAt.entries} onChange={(e) => setCloseAt((c) => ({ ...c, entries: e.target.value }))} className="mt-1 block rounded-xl bg-white px-3 py-2 text-sm text-[#2a1800]" />
              </label>
              <label className="text-xs text-white/70">
                Voting closes
                <input type="datetime-local" value={closeAt.votes} onChange={(e) => setCloseAt((c) => ({ ...c, votes: e.target.value }))} className="mt-1 block rounded-xl bg-white px-3 py-2 text-sm text-[#2a1800]" />
              </label>
              <button disabled={busy || !closeAt.entries || !closeAt.votes} onClick={saveDeadlines} className={gold}>Save dates</button>
            </div>
          </div>
        )}
      </section>

      <div className="mt-8 flex flex-wrap items-center gap-2">
        {(['all', 'tree', 'crib'] as const).map((k) => (
          <Tab key={k} on={cat === k} onClick={() => setCat(k)}>
            {k === 'all' ? 'All' : k === 'tree' ? '🎄 Trees' : '⭐ Pulkoodu'}
          </Tab>
        ))}
        <span className="mx-2 h-6 w-px bg-white/15" />
        {(['pending', 'approved', 'rejected'] as const).map((s) => (
          <Tab key={s} on={status === s} onClick={() => setStatus(s)} n={loaded ? count(s) : undefined}>
            {s[0].toUpperCase() + s.slice(1)}
          </Tab>
        ))}
      </div>
      {err && <p className="mt-4 rounded-2xl bg-[#f3a28c]/10 p-4 text-sm text-[#f3a28c]">{err}</p>}

      {loadErr && (
        <div role="alert" className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#f3a28c]/10 p-4">
          <p className="text-sm text-[#f3a28c]">{loadErr}{loaded ? ' The list below may be out of date.' : ''}</p>
          <button disabled={loading} onClick={() => void load()} className={light}>{loading ? 'Trying…' : 'Try again'}</button>
        </div>
      )}
      {!loaded && !loadErr && <Empty>Loading entries…</Empty>}

      {loaded && shown.length === 0 && <Empty>{status === 'pending' ? 'No entries waiting. New entries show up here.' : 'Nothing here.'}</Empty>}
      <div className="mt-6 space-y-5">
        {shown.map((r) => (
          <article key={r.id} className={`${card} grid gap-6 p-5 md:grid-cols-[260px_1fr] md:p-6 ${r.prize ? 'ring-[#e2a93a]/60' : ''}`}>
            <div className="grid grid-cols-3 gap-2">
              {r.photo_paths.map((p, i) => (
                <button key={p} type="button" onClick={() => setBig(p)} className={`overflow-hidden rounded-2xl bg-coal ${i === 0 ? 'col-span-3' : ''}`}>
                  <img src={sizedPhoto(p, 800)} alt="" className={`w-full object-cover transition-transform duration-500 hover:scale-105 ${i === 0 ? 'aspect-[4/5]' : 'aspect-square'}`} />
                </button>
              ))}
              {r.video_path && <video src={videoUrl(r.video_path)} controls playsInline preload="metadata" className="col-span-3 max-h-80 w-full rounded-2xl bg-black" />}
            </div>
            <div className="flex flex-col">
              <div className="flex flex-wrap items-center gap-2 text-xs text-ivory/50">
                <Chip kind={r.status} />
                <span>{categoryLabel(r.category).en}</span>
                <span>·</span>
                <span title={fmt(r.created_at)}>{timeAgo(r.created_at)}</span>
                {r.prize && <span className="rounded-full bg-[#e2a93a] px-2.5 py-1 font-medium text-[#2a1800]">{r.prize === 1 ? '★ First prize' : '★ Second prize'}</span>}
              </div>
              <h3 className="headline mt-3 text-3xl text-ivory">{r.title}</h3>
              {r.description && <p className="mt-2 text-sm leading-relaxed whitespace-pre-wrap text-ivory/70">{r.description}</p>}
              <div className="mt-5 grid grid-cols-2 gap-4 border-t border-white/10 pt-4 sm:grid-cols-4">
                <Meta label="Sent by">{r.name}</Meta>
                <Meta label="Phone (private)">{r.phone || '—'}</Meta>
                <Meta label="Place">{r.place}</Meta>
                <Meta label="Votes">{r.status === 'approved' ? r.votes : '—'}</Meta>
              </div>

              {r.status === 'approved' && (
                <div className="mt-5">
                  <p className="text-xs text-ivory/45">Judges' score</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                      <button
                        key={n}
                        disabled={busy}
                        onClick={() => update(r.id, { score: r.score === n ? null : n })}
                        aria-pressed={r.score === n}
                        className={`size-9 rounded-full text-sm font-medium transition-colors disabled:opacity-50 ${r.score === n ? 'bg-[#e2a93a] text-[#2a1800]' : r.score && n < r.score ? 'bg-[#e2a93a]/25 text-[#f1c977]' : 'text-ivory/60 ring-1 ring-white/15 hover:ring-white/40'}`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-auto flex flex-wrap gap-2 pt-5">
                {r.status === 'approved' &&
                  ([1, 2] as const).map((p) => (
                    <button key={p} disabled={busy} onClick={() => setPrize(r, p)} className={r.prize === p ? gold : quiet}>
                      {r.prize === p ? '★ ' : ''}{p === 1 ? 'First prize' : 'Second prize'}
                    </button>
                  ))}
                {r.status === 'pending' && <button disabled={busy} onClick={() => update(r.id, { status: 'approved' })} className={primary}>Approve and show ↗</button>}
                {r.status !== 'rejected' && <button disabled={busy} onClick={() => update(r.id, { status: 'rejected', prize: null })} className={danger}>Reject</button>}
                {r.status !== 'pending' && <button disabled={busy} onClick={() => update(r.id, { status: 'pending', prize: null })} className={quiet}>Back to pending</button>}
                <button disabled={busy} onClick={() => remove(r)} className={`${danger} sm:ml-auto`}>Delete</button>
              </div>
            </div>
          </article>
        ))}
      </div>

      {big && (
        <div role="dialog" aria-modal="true" onClick={() => setBig(null)} className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-6">
          <img src={sizedPhoto(big, 1600)} alt="" className="max-h-full max-w-full rounded-2xl" />
          <button className={`${light} absolute top-5 right-5`}>Close ✕</button>
        </div>
      )}
    </div>
  );
}
