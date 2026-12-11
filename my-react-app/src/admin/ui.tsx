import type { ReactNode } from 'react';

/* ————————————————————————————————————————————————
   Dark admin look (same as the demo): olive-black page, ivory text,
   rounded cards, pill buttons and status chips.
   ———————————————————————————————————————————————— */

export const pill = 'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50';
export const pillOn = `${pill} bg-ivory text-coal`;
export const pillOff = `${pill} text-ivory/75 ring-1 ring-white/15 hover:text-ivory hover:ring-white/40`;
export const primary = `${pill} bg-forest text-ivory ring-1 ring-lime/25 hover:bg-lime-ink`;
export const light = `${pill} bg-ivory text-coal hover:bg-white`;
export const quiet = `${pill} text-ivory/80 ring-1 ring-white/15 hover:text-ivory hover:ring-white/40`;
export const danger = `${pill} text-[#f3a28c] ring-1 ring-[#f3a28c]/40 hover:bg-[#f3a28c]/10`;
export const card = 'rounded-3xl bg-coal-2 ring-1 ring-white/10';
export const field = 'w-full rounded-2xl border border-white/15 bg-coal px-3.5 py-2.5 text-sm text-ivory outline-none placeholder:text-ivory/30 focus:border-lime/60';

/** A filter pill with an optional count. */
export function Tab({ on, onClick, children, n }: { on: boolean; onClick: () => void; children: ReactNode; n?: number }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on} className={on ? pillOn : pillOff}>
      {children}
      {n !== undefined && <span className={on ? 'text-coal/50' : 'text-ivory/40'}>{n}</span>}
    </button>
  );
}

const CHIP: Record<string, string> = {
  pending: 'bg-[#e2a93a]/15 text-[#f1c977]',
  approved: 'bg-[#8fbf6a]/15 text-[#b9dc98]',
  rejected: 'bg-[#f3a28c]/15 text-[#f3a28c]',
  live: 'bg-lime/15 text-lime',
};
export function Chip({ kind, children }: { kind: string; children?: ReactNode }) {
  return <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${CHIP[kind] ?? 'bg-white/10 text-ivory/70'}`}>{children ?? kind}</span>;
}

/** Big serif section title with numbers on the right. */
export function SectionHead({ title, stats, children }: { title: string; stats: [string, number][]; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-6">
      <div>
        <h2 className="headline text-4xl text-ivory md:text-5xl">{title}</h2>
        {children}
      </div>
      <dl className="flex gap-8">
        {stats.map(([l, n]) => (
          <div key={l} className="text-right">
            <dd className="headline text-4xl text-ivory">{n}</dd>
            <dt className="text-xs text-ivory/50">{l}</dt>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** A small label above a value, as in "Sent by / Anu Joseph". */
export function Meta({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <p className="text-xs text-ivory/45">{label}</p>
      <p className="mt-0.5 text-sm text-ivory">{children}</p>
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className={`${card} mt-6 p-10 text-center text-ivory/50`}>{children}</div>;
}

export function timeAgo(iso: string) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 3600) return `${Math.max(1, Math.round(s / 60))} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  const d = Math.round(s / 86400);
  return d === 1 ? 'yesterday' : `${d} days ago`;
}
