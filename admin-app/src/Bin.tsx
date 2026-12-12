import { useCallback, useEffect, useState } from 'react';
import { deleteForever, emptyBin, listBin, photoUrl, restoreFromBin, type BinItem } from './db';
import { card, danger, Empty, light, SectionHead, Tab, timeAgo } from './ui';

/*
 * The admin's bin: everything deleted from Submissions, the Christmas contest
 * and the content sections. Restore puts an item back exactly as it was;
 * "Delete forever" erases it (and its photos and videos, unless something
 * else still uses them). Items are erased automatically after 30 days.
 */
export function Bin() {
  const [items, setItems] = useState<BinItem[]>([]);
  const [days, setDays] = useState(30);
  const [kind, setKind] = useState('all');
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const load = useCallback(async () => {
    try {
      const r = await listBin();
      setItems(r.items);
      setDays(r.days);
      setErr('');
    } catch (x) {
      setErr(x instanceof Error ? x.message : String(x));
    }
    setLoaded(true);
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

  const restore = (i: BinItem) => run(() => restoreFromBin(i.kind, i.id));
  const forever = (i: BinItem) => {
    if (!window.confirm(`Delete “${i.title}” forever? Its photos and videos are erased too. This cannot be undone.`)) return;
    void run(() => deleteForever(i.kind, i.id));
  };
  const empty = () => {
    if (!window.confirm(`Empty the bin? All ${items.length} item${items.length === 1 ? '' : 's'} and their photos and videos are erased forever. This cannot be undone.`)) return;
    void run(() => emptyBin());
  };

  const kinds = [...new Set(items.map((i) => i.label))];
  const shown = items.filter((i) => kind === 'all' || i.label === kind);
  const left = (iso: string) => {
    const d = Math.ceil((new Date(iso).getTime() + days * 86_400_000 - Date.now()) / 86_400_000);
    return d <= 1 ? 'erased within a day' : `erased in ${d} days`;
  };

  return (
    <div>
      <SectionHead title="Bin" stats={[['Items', items.length]]}>
        <p className="mt-2 text-sm text-ivory/55">
          Deleted items wait here for {days} days, then are erased for good. Restore puts an item back exactly as it was.
        </p>
        {items.length > 0 && (
          <button disabled={busy} onClick={empty} className={`${danger} mt-4`}>Empty bin</button>
        )}
      </SectionHead>

      {kinds.length > 1 && (
        <div className="mt-8 flex flex-wrap items-center gap-2">
          <Tab on={kind === 'all'} onClick={() => setKind('all')} n={items.length}>All</Tab>
          {kinds.map((k) => (
            <Tab key={k} on={kind === k} onClick={() => setKind(k)} n={items.filter((i) => i.label === k).length}>{k}</Tab>
          ))}
        </div>
      )}
      {err && <p className="mt-4 rounded-2xl bg-[#f3a28c]/10 p-4 text-sm text-[#f3a28c]">{err}</p>}

      {!loaded ? (
        <p className="mt-6 text-ivory/55">Loading…</p>
      ) : shown.length === 0 ? (
        <Empty>The bin is empty. Anything you delete shows up here, ready to restore.</Empty>
      ) : (
        <ul className={`${card} mt-6 divide-y divide-white/5`}>
          {shown.map((i) => (
            <li key={`${i.kind}:${i.id}`} className="flex flex-wrap items-center gap-4 px-4 py-3 sm:flex-nowrap">
              <div className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-xl bg-coal text-xs text-ivory/40">
                {i.thumb ? <img src={photoUrl(i.thumb)} alt="" className="size-full object-cover opacity-80" /> : i.video ? '▶' : '“'}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-ivory">{i.title}</p>
                <p className="mt-0.5 text-xs text-ivory/50">
                  {i.label}
                  {i.video && ' · video'}
                  {i.by && ` · from ${i.by}`} · deleted <span title={new Date(i.deleted_at).toLocaleString()}>{timeAgo(i.deleted_at)}</span> · {left(i.deleted_at)}
                </p>
              </div>
              <div className="flex shrink-0 gap-2">
                <button disabled={busy} onClick={() => restore(i)} className={light}>Restore</button>
                <button disabled={busy} onClick={() => forever(i)} className={danger}>Delete forever</button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {items.length > 0 && <p className="mt-4 text-xs text-ivory/40">Restored items go back to their own section with the same status they had.</p>}
    </div>
  );
}
