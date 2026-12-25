import { useCallback, useEffect, useState } from 'react';
import { publicPhotoUrl, publicVideoUrl, supabase } from '../lib/supabase';
import { CONTEST_CATEGORIES, categoryLabel, type ContestCategory } from '../data/contest';
import { peoplesChoice, type ContestEntry, type ContestSettings } from '../lib/contest';

/* ————————————————————————————————————————————————
   Christmas contest: review entries, score them, pick prizes, publish results.
   ———————————————————————————————————————————————— */

const btn = 'label rounded-full px-3.5 py-2 transition-colors disabled:opacity-50';
type Row = ContestEntry & { votes: number };
const fmt = (iso: string) => new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });

export function ContestAdmin() {
  const [rows, setRows] = useState<Row[]>([]);
  const [settings, setSettings] = useState<ContestSettings | null>(null);
  const [cat, setCat] = useState<'all' | ContestCategory>('all');
  const [status, setStatus] = useState<ContestEntry['status']>('approved');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const load = useCallback(async () => {
    const [e, v, s] = await Promise.all([
      supabase!.from('contest_entries').select('*').order('created_at', { ascending: false }),
      supabase!.from('contest_entries_public').select('id, votes'),
      supabase!.from('contest_settings').select('entries_close, votes_close, results_published').eq('id', 1).maybeSingle(),
    ]);
    if (e.error) setErr(e.error.message);
    const votes = new Map(((v.data ?? []) as { id: string; votes: number }[]).map((x) => [x.id, x.votes]));
    setRows(((e.data ?? []) as ContestEntry[]).map((x) => ({ ...x, votes: votes.get(x.id) ?? 0 })));
    setSettings((s.data as ContestSettings | null) ?? null);
  }, []);
  useEffect(() => void load(), [load]);

  async function run(fn: () => PromiseLike<{ error: { message: string } | null }>) {
    setBusy(true);
    setErr('');
    const { error } = await fn();
    if (error) setErr(error.message);
    setBusy(false);
    await load();
  }

  const update = (id: string, patch: Partial<ContestEntry>) => run(() => supabase!.from('contest_entries').update(patch).eq('id', id));

  async function setPrize(r: Row, prize: 1 | 2) {
    setBusy(true);
    setErr('');
    // Only one first and one second prize per category: clear the current holder first.
    const holder = rows.find((x) => x.category === r.category && x.prize === prize && x.id !== r.id);
    if (holder) await supabase!.from('contest_entries').update({ prize: null }).eq('id', holder.id);
    const { error } = await supabase!.from('contest_entries').update({ prize: r.prize === prize ? null : prize }).eq('id', r.id);
    if (error) setErr(error.message);
    setBusy(false);
    await load();
  }

  function togglePublish() {
    if (!settings) return;
    const next = !settings.results_published;
    if (next && !window.confirm('Publish the results? Winners will show on the contest page straight away.')) return;
    run(() => supabase!.from('contest_settings').update({ results_published: next }).eq('id', 1));
  }

  const approved = rows.filter((r) => r.status === 'approved');
  const shown = rows
    .filter((r) => (cat === 'all' || r.category === cat) && r.status === status)
    .sort((a, b) => (status === 'approved' ? (b.score ?? 0) - (a.score ?? 0) || b.votes - a.votes : 0));
  const count = (s: ContestEntry['status']) => rows.filter((r) => (cat === 'all' || r.category === cat) && r.status === s).length;
  const line = (label: string, r: Row | undefined, extra = '') => (
    <p className="text-sm text-ink-soft">
      {label}: {r ? <><strong className="text-ink">{r.title}</strong> · {r.name}{extra}</> : <strong className="text-ink">not picked yet</strong>}
    </p>
  );

  return (
    <div>
      <div className="flex flex-wrap gap-8">
        {[
          ['Entries', rows.length],
          ['Waiting for review', rows.filter((r) => r.status === 'pending').length],
          ['Votes', approved.reduce((n, r) => n + r.votes, 0)],
        ].map(([l, n]) => (
          <div key={l}>
            <p className="headline text-4xl">{n}</p>
            <p className="text-sm text-ink-faint">{l}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 rounded-2xl bg-paper p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="headline text-2xl">Results</p>
          {settings && (
            <button disabled={busy} onClick={togglePublish} className={`${btn} ${settings.results_published ? 'border border-ink/20' : 'bg-coal text-bone'}`}>
              {settings.results_published ? 'Hide results from the contest page' : 'Publish results on the contest page ↗'}
            </button>
          )}
        </div>
        <div className="mt-4 grid gap-5 md:grid-cols-2">
          {CONTEST_CATEGORIES.map((c) => {
            const pc = peoplesChoice(approved, c.id);
            return (
              <div key={c.id} className="space-y-1">
                <p className="font-medium">{c.label.en}</p>
                {line("Judges' first", approved.find((r) => r.category === c.id && r.prize === 1))}
                {line("Judges' second", approved.find((r) => r.category === c.id && r.prize === 2))}
                {line("People's choice", pc, pc ? ` · ${pc.votes} votes` : '')}
              </div>
            );
          })}
        </div>
        {settings && (
          <p className="mt-4 text-xs text-ink-faint">
            Entries close {fmt(settings.entries_close)} · voting closes {fmt(settings.votes_close)}. Change these in Supabase → Table Editor → contest_settings.
          </p>
        )}
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        {(['all', 'tree', 'crib'] as const).map((k) => (
          <button key={k} onClick={() => setCat(k)} className={`${btn} border ${cat === k ? 'border-ink bg-ink text-bone' : 'border-ink/20'}`}>
            {k === 'all' ? 'All' : categoryLabel(k).en}
          </button>
        ))}
        <span className="mx-1 w-px self-stretch bg-ink/15" />
        {(['pending', 'approved', 'rejected'] as const).map((s) => (
          <button key={s} onClick={() => setStatus(s)} className={`${btn} border ${status === s ? 'border-ink bg-ink text-bone' : 'border-ink/20'}`}>
            {s} <span className="opacity-60">{count(s)}</span>
          </button>
        ))}
      </div>
      {err && <p className="mt-4 rounded-2xl bg-laterite/10 p-4 text-sm text-laterite">{err}</p>}

      {shown.length === 0 && <p className="mt-10 text-ink-faint">Nothing here.</p>}
      <div className="mt-6 space-y-4">
        {shown.map((r) => (
          <article key={r.id} className="grid gap-5 rounded-2xl bg-paper p-5 md:grid-cols-[260px_1fr]">
            <div className="grid grid-cols-3 gap-2">
              {r.photo_paths.map((p, i) => (
                <a key={p} href={publicPhotoUrl(p)} target="_blank" rel="noreferrer" className={i === 0 ? 'col-span-3' : ''}>
                  <img src={publicPhotoUrl(p)} alt="" className={`w-full rounded-xl object-cover ${i === 0 ? 'aspect-[4/5]' : 'aspect-square'}`} />
                </a>
              ))}
              {r.video_path && <video src={publicVideoUrl(r.video_path)} controls playsInline preload="metadata" className="col-span-3 max-h-80 w-full rounded-xl bg-coal" />}
            </div>
            <div>
              <p className="label text-ink-faint">
                {categoryLabel(r.category).en} · {r.status} · {fmt(r.created_at)}
                {r.prize ? ` · ${r.prize === 1 ? 'FIRST' : 'SECOND'} PRIZE` : ''}
              </p>
              <p className="headline mt-2 text-2xl">{r.title}</p>
              {r.description && <p className="mt-2 text-sm leading-relaxed whitespace-pre-wrap text-ink-soft">{r.description}</p>}
              <p className="mt-3 text-sm">
                <strong>{r.name}</strong> · <span className="text-ink-soft">{r.phone}</span> · {r.place}
                {r.status === 'approved' && <> · <strong>{r.votes}</strong> votes</>}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                {r.status === 'approved' && (
                  <>
                    <label className="flex items-center gap-2 text-sm">
                      Judges' score
                      <select
                        disabled={busy}
                        value={r.score ?? ''}
                        onChange={(e) => update(r.id, { score: e.target.value ? Number(e.target.value) : null })}
                        className="rounded-xl border border-ink/20 bg-white px-2 py-1.5"
                      >
                        <option value="">–</option>
                        {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
                      </select>
                    </label>
                    {([1, 2] as const).map((p) => (
                      <button key={p} disabled={busy} onClick={() => setPrize(r, p)} className={`${btn} ${r.prize === p ? 'bg-[#e2a93a] text-[#2a1800]' : 'border border-ink/20'}`}>
                        {p === 1 ? 'First prize' : 'Second prize'}
                      </button>
                    ))}
                  </>
                )}
                {r.status === 'pending' && <button disabled={busy} onClick={() => update(r.id, { status: 'approved' })} className={`${btn} bg-lime`}>Approve and show ↗</button>}
                {r.status !== 'rejected' && <button disabled={busy} onClick={() => update(r.id, { status: 'rejected', prize: null })} className={`${btn} border border-ink/20 text-laterite`}>Reject</button>}
                {r.status !== 'pending' && <button disabled={busy} onClick={() => update(r.id, { status: 'pending', prize: null })} className={`${btn} border border-ink/20`}>Back to pending</button>}
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
