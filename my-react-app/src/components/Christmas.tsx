import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { useLang, type L } from '../lib/i18n';
import { daysToChristmas, useChristmas } from '../lib/season';
import { Container, Headline, Pill } from './ui';

/*
 * Christmas decorations, shown from 1 December to 6 January (see useChristmas):
 * Kerala paper-star lanterns (നക്ഷത്രവിളക്ക്), baubles, fairy lights, gold
 * tinsel, and a wreath hung on a red ribbon with a bow. All drawn in SVG, all
 * decorative (aria-hidden, no pointer events), and all still when the visitor
 * has asked for reduced motion.
 */

const GOLD = '#f6d68a';

/** Repeatable pseudo-random numbers, so a decoration looks the same on every visit. */
function random(seed: number) {
  let s = Math.abs(Math.floor(seed)) % 2147483647 || 1;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

/** Width of an element in px, kept up to date as it resizes. */
function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

/* ——— Swags: garlands hung in scallops across the top of a card ——— */

type Swag = { x0: number; x1: number; y: number; cx: number; cy: number };

/** Scallops across `width`, each hung at height `y` and dipping `sag` px in the middle. */
function swags(width: number, span: number, y: number, sag: number, shift = 0): Swag[] {
  const n = Math.max(1, Math.round(width / span));
  const s = width / n;
  const out: Swag[] = [];
  for (let i = -1; i <= n; i++) {
    const x0 = (i + shift) * s;
    const x1 = x0 + s;
    if (x1 > 0 && x0 < width) out.push({ x0, x1, y, cx: (x0 + x1) / 2, cy: y + 2 * sag });
  }
  return out;
}
const along = (g: Swag, t: number) => ({
  x: (1 - t) ** 2 * g.x0 + 2 * (1 - t) * t * g.cx + t * t * g.x1,
  y: (1 - t) ** 2 * g.y + 2 * (1 - t) * t * g.cy + t * t * g.y,
});
const f = (n: number) => n.toFixed(1);

type SwagProps = { y?: number; sag?: number; span?: number; shift?: number; className?: string };

const BULBS = ['#ffe9a8', '#ff6b57', '#ffd15a', '#8fe39a', '#7fc9ff'];

/** A string of fairy lights. Bulbs twinkle in three groups, each on its own beat. */
function FairyLights({ y = 0, sag = 40, span = 320, shift = 0, wire = '#1c2015', className = '' }: SwagProps & { wire?: string }) {
  const [ref, width] = useWidth();
  const segs = width ? swags(width, width < 640 ? span * 0.6 : span, y, sag, shift) : [];
  const groups: ReactNode[][] = [[], [], []];
  let k = 0;
  for (const g of segs) {
    const count = Math.max(4, Math.round((g.x1 - g.x0) / 34));
    for (let i = 0; i < count; i++, k++) {
      const p = along(g, (i + 0.5) / count);
      if (p.x < -12 || p.x > width + 12) continue;
      const c = BULBS[k % BULBS.length];
      groups[k % 3].push(
        <g key={k} transform={`translate(${f(p.x)} ${f(p.y)}) rotate(${((k * 37) % 30) - 15})`}>
          <circle cy="8" r="11" fill={c} opacity="0.3" />
          <rect x="-2" y="-1" width="4" height="4.5" rx="1" fill="#2b2e22" />
          <ellipse cy="8.5" rx="3.6" ry="5.6" fill={c} />
          <ellipse cx="-1.1" cy="6.6" rx="1" ry="1.8" fill="#fff" opacity="0.75" />
        </g>,
      );
    }
  }
  const h = y + sag + 30;
  return (
    <div ref={ref} aria-hidden className={`pointer-events-none absolute inset-x-0 top-0 ${className}`} style={{ height: h }}>
      {width > 0 && (
        <svg width={width} height={h} className="overflow-visible">
          <path d={segs.map((g) => `M${f(g.x0)} ${g.y}Q${f(g.cx)} ${g.cy} ${f(g.x1)} ${g.y}`).join('')} stroke={wire} strokeWidth="1.5" fill="none" />
          {groups.map((g, i) => (
            <g key={i} className="twinkle" style={{ animationDelay: `-${i * 0.8}s`, animationDuration: `${2.2 + i * 0.5}s` }}>
              {g}
            </g>
          ))}
        </svg>
      )}
    </div>
  );
}

const TINSEL = ['#f6d68a', '#e9b949', '#fff3cf', '#c98d2a'];

/** Fluffy gold tinsel garland with a few twinkling glints. */
function Tinsel({ y = 0, sag = 30, span = 300, shift = 0, className = '' }: SwagProps) {
  const [ref, width] = useWidth();
  const { strands, glints, h } = useMemo(() => {
    const segs = width ? swags(width, width < 640 ? span * 0.6 : span, y, sag, shift) : [];
    const rand = random(width * 31 + 7);
    const strands = TINSEL.map(() => [] as string[]);
    const glints: { x: number; y: number }[] = [];
    for (const g of segs) {
      const steps = Math.round((g.x1 - g.x0) / 2.2);
      for (let i = 0; i <= steps; i++) {
        const p = along(g, i / steps);
        for (let j = 0; j < 3; j++) {
          const a = rand() * Math.PI * 2;
          const len = 5 + rand() * 9;
          strands[Math.floor(rand() * TINSEL.length)].push(`M${f(p.x)} ${f(p.y)}l${f(Math.cos(a) * len)} ${f(Math.sin(a) * len)}`);
        }
        if (i % 24 === 12) glints.push({ x: p.x + (rand() - 0.5) * 12, y: p.y + (rand() - 0.5) * 12 });
      }
    }
    return { strands, glints, h: y + sag + 24 };
  }, [width, y, sag, span, shift]);
  const glint = (p: { x: number; y: number }, i: number) => (
    <path key={i} d={`M${f(p.x)} ${f(p.y - 6)}L${f(p.x + 1.4)} ${f(p.y - 1.4)}L${f(p.x + 6)} ${f(p.y)}L${f(p.x + 1.4)} ${f(p.y + 1.4)}L${f(p.x)} ${f(p.y + 6)}L${f(p.x - 1.4)} ${f(p.y + 1.4)}L${f(p.x - 6)} ${f(p.y)}L${f(p.x - 1.4)} ${f(p.y - 1.4)}Z`} fill="#fffbea" />
  );
  return (
    <div ref={ref} aria-hidden className={`pointer-events-none absolute inset-x-0 top-0 ${className}`} style={{ height: h }}>
      {width > 0 && (
        <svg width={width} height={h} className="overflow-visible">
          {strands.map((d, i) => (
            <path key={i} d={d.join('')} stroke={TINSEL[i]} strokeWidth="1.4" strokeLinecap="round" fill="none" />
          ))}
          <g className="twinkle" style={{ animationDuration: '2.6s' }}>{glints.filter((_, i) => i % 2 === 0).map(glint)}</g>
          <g className="twinkle" style={{ animationDuration: '3.3s', animationDelay: '-1.2s' }}>{glints.filter((_, i) => i % 2 === 1).map(glint)}</g>
        </svg>
      )}
    </div>
  );
}

/* ——— Hanging things: lanterns, baubles ——— */

type HangProps = { drop: string; className?: string; duration?: number; delay?: number };

/** Something on a string that swings gently from the top. */
function Hanging({ drop, className = '', duration = 6, delay = 0, children }: HangProps & { children: ReactNode }) {
  return (
    <div className={className}>
      <div className="lantern flex flex-col items-center" style={{ animationDuration: `${duration}s`, animationDelay: `-${delay}s` }}>
        <span className="w-px bg-gradient-to-b from-ivory/10 to-ivory/70" style={{ height: drop }} />
        {children}
      </div>
    </div>
  );
}

/** Points of a five-pointed star centred on (cx, cy), first point straight up. */
function starPoints(cx: number, cy: number, outer: number, inner: number) {
  return Array.from({ length: 10 }, (_, i) => {
    const r = i % 2 ? inner : outer;
    const a = ((-90 + i * 36) * Math.PI) / 180;
    return `${f(cx + r * Math.cos(a))},${f(cy + r * Math.sin(a))}`;
  }).join(' ');
}

type Palette = { top: string; bottom: string; edge: string; fringe: [string, string] };
const LANTERNS: Record<'red' | 'gold' | 'ivory', Palette> = {
  red: { top: '#e8604a', bottom: '#9c2f22', edge: GOLD, fringe: [GOLD, '#e8604a'] },
  gold: { top: '#f7d27a', bottom: '#c98d2a', edge: '#fff3cf', fringe: ['#fff3cf', '#f2b84b'] },
  ivory: { top: '#fbf6e6', bottom: '#d6caa4', edge: GOLD, fringe: [GOLD, '#fbf6e6'] },
};

/** Kerala paper-star lantern with its fringe of paper strips. */
function Lantern({ tone = 'red', ...hang }: HangProps & { tone?: keyof typeof LANTERNS }) {
  const id = useId().replace(/:/g, '');
  const p = LANTERNS[tone];
  // The two lower arms end at 54° and 126°: the fringe hangs from there.
  const arms = [54, 126].map((deg) => {
    const a = (deg * Math.PI) / 180;
    return { x: 60 + 50 * Math.cos(a), y: 62 + 50 * Math.sin(a) };
  });
  return (
    <Hanging {...hang}>
      <svg viewBox="0 0 120 175" className="-mt-1 w-full overflow-visible" aria-hidden>
        <defs>
          <radialGradient id={`g${id}`}>
            <stop offset="0" stopColor="#ffd98a" stopOpacity="0.85" />
            <stop offset="0.45" stopColor="#ffb85c" stopOpacity="0.28" />
            <stop offset="1" stopColor="#ffb85c" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`b${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={p.top} />
            <stop offset="1" stopColor={p.bottom} />
          </linearGradient>
        </defs>
        <circle className="lantern-glow" cx="60" cy="62" r="66" fill={`url(#g${id})`} />
        {arms.map((arm, k) =>
          [-7, -3.5, 0, 3.5, 7].map((dx, j) => (
            <path
              key={`${k}${j}`}
              d={`M${f(arm.x + dx * 0.6)} ${f(arm.y - 2)}q${f(dx * 0.5)} 24 ${f(dx * 0.9)} ${48 + ((j * 7 + k * 5) % 14)}`}
              stroke={p.fringe[j % 2]}
              strokeWidth="2.2"
              strokeLinecap="round"
              fill="none"
              opacity="0.9"
            />
          )),
        )}
        <polygon points={starPoints(60, 62, 50, 21)} fill={`url(#b${id})`} stroke={p.edge} strokeWidth="2.5" strokeLinejoin="round" />
        <polygon points={starPoints(60, 62, 27, 11.5)} fill="#ffe9ad" opacity="0.92" />
        <circle cx="60" cy="62" r="5" fill="#fffaf0" />
      </svg>
    </Hanging>
  );
}

const BAUBLES = {
  red: ['#ff8a73', '#c8372d', '#5e1510'],
  gold: ['#fff1c2', '#e2a93a', '#6e4a10'],
  green: ['#b5d486', '#4f7a34', '#1a2e13'],
  ivory: ['#ffffff', '#ebe4c9', '#8f876b'],
} as const;

/** Glass bauble with a gold cap and a dotted band. */
function Bauble({ tone = 'red', ...hang }: HangProps & { tone?: keyof typeof BAUBLES }) {
  const id = useId().replace(/:/g, '');
  const [hi, mid, lo] = BAUBLES[tone];
  const dots = [24, 55, 90, 125, 156].map((deg) => {
    const a = (deg * Math.PI) / 180;
    return { x: 50 + 45.5 * Math.cos(a), y: 62 + 10 * Math.sin(a) };
  });
  return (
    <Hanging {...hang}>
      <svg viewBox="0 0 100 112" className="-mt-0.5 w-full overflow-visible" aria-hidden>
        <defs>
          <radialGradient id={`o${id}`} cx="0.38" cy="0.34" r="0.75">
            <stop offset="0" stopColor={hi} />
            <stop offset="0.45" stopColor={mid} />
            <stop offset="1" stopColor={lo} />
          </radialGradient>
          <linearGradient id={`c${id}`} x1="0" x2="1">
            <stop offset="0" stopColor="#8a6a22" />
            <stop offset="0.5" stopColor={GOLD} />
            <stop offset="1" stopColor="#8a6a22" />
          </linearGradient>
        </defs>
        <circle cx="50" cy="62" r="46" fill={`url(#o${id})`} />
        <path d="M4.5 62A45.5 10 0 0 0 95.5 62" stroke={GOLD} strokeWidth="2.6" fill="none" opacity="0.8" />
        {dots.map((d, i) => (
          <circle key={i} cx={f(d.x)} cy={f(d.y)} r="2.3" fill="#fffbea" opacity="0.85" />
        ))}
        <ellipse cx="33" cy="40" rx="11" ry="6.5" transform="rotate(-35 33 40)" fill="#fff" opacity="0.5" />
        <path d="M44 7q6-10 12 0" stroke={GOLD} strokeWidth="2" fill="none" />
        <rect x="40" y="6" width="20" height="13" rx="2.5" fill={`url(#c${id})`} />
      </svg>
    </Hanging>
  );
}

/* ——— Wreath, ribbon and bow ——— */

/** Red satin bow: two loops, a knot and two notched tails. */
function RibbonBow({ className = '' }: { className?: string }) {
  const id = useId().replace(/:/g, '');
  const fill = `url(#r${id})`;
  return (
    <svg viewBox="0 0 120 104" className={className} aria-hidden>
      <defs>
        <linearGradient id={`r${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ef5d4d" />
          <stop offset="1" stopColor="#a3271b" />
        </linearGradient>
      </defs>
      <path d="M55 46L30 98L41 92L47 102L64 50Z" fill={fill} />
      <path d="M65 46L90 98L79 92L73 102L56 50Z" fill={fill} />
      <path d="M60 42C38 8 4 12 8 38C11 58 40 56 60 42Z" fill={fill} />
      <path d="M60 42C82 8 116 12 112 38C109 58 80 56 60 42Z" fill={fill} />
      <path d="M60 42C44 22 20 22 20 36C26 46 44 47 60 42Z" fill="#7d1a12" opacity="0.45" />
      <path d="M60 42C76 22 100 22 100 36C94 46 76 47 60 42Z" fill="#7d1a12" opacity="0.45" />
      <path d="M14 30C20 18 34 16 44 24" stroke="#ff9b8a" strokeWidth="2.5" fill="none" strokeLinecap="round" opacity="0.6" />
      <path d="M106 30C100 18 86 16 76 24" stroke="#ff9b8a" strokeWidth="2.5" fill="none" strokeLinecap="round" opacity="0.6" />
      <rect x="50" y="31" width="20" height="22" rx="7" fill={fill} stroke="#8e2015" strokeWidth="1.2" />
    </svg>
  );
}

const GREENS = ['#1f3d1d', '#2c5426', '#3a6b30', '#4d843c', '#5f9a46'];

/** Evergreen wreath with red berries, small gold baubles and tiny twinkling lights. */
function Wreath({ className = '' }: { className?: string }) {
  const id = useId().replace(/:/g, '');
  const parts = useMemo(() => {
    const rand = random(2512);
    const at = (a: number, r: number) => ({ x: 120 + r * Math.cos(a), y: 120 + r * Math.sin(a) });
    const leaves = [];
    for (let layer = 0; layer < 3; layer++) {
      for (let i = 0; i < 64; i++) {
        const a = ((i + rand() * 0.8) / 64) * Math.PI * 2;
        const p = at(a, 66 + layer * 13 + (rand() - 0.5) * 8);
        leaves.push({ ...p, rot: (a * 180) / Math.PI + 90 + (rand() - 0.5) * 80, rx: 12 + rand() * 6, ry: 3.6 + rand() * 1.6, c: GREENS[Math.min(4, Math.floor(rand() * 3) + layer)] });
      }
    }
    const berries = Array.from({ length: 10 }, (_, i) => at(((i + 0.2 + rand() * 0.5) / 10) * Math.PI * 2, 79 + (rand() - 0.5) * 18));
    const balls = Array.from({ length: 7 }, (_, i) => at(((i + 0.7 + rand() * 0.3) / 7) * Math.PI * 2, 78 + (rand() - 0.5) * 22));
    const lights = Array.from({ length: 22 }, (_, i) => at(((i + rand()) / 22) * Math.PI * 2, 70 + rand() * 24));
    return { leaves, berries, balls, lights };
  }, []);
  return (
    <svg viewBox="0 0 240 240" className={className} aria-hidden>
      <defs>
        <radialGradient id={`w${id}`} cx="0.35" cy="0.35">
          <stop offset="0" stopColor="#ff8f80" />
          <stop offset="0.5" stopColor="#d23a2e" />
          <stop offset="1" stopColor="#7c1810" />
        </radialGradient>
        <radialGradient id={`y${id}`} cx="0.35" cy="0.35">
          <stop offset="0" stopColor="#fff3cf" />
          <stop offset="0.5" stopColor="#e2a93a" />
          <stop offset="1" stopColor="#7a5413" />
        </radialGradient>
      </defs>
      <circle cx="120" cy="120" r="80" fill="none" stroke="#0d1a0b" strokeWidth="44" opacity="0.55" />
      {parts.leaves.map((l, i) => (
        <ellipse key={i} cx={f(l.x)} cy={f(l.y)} rx={f(l.rx)} ry={f(l.ry)} transform={`rotate(${f(l.rot)} ${f(l.x)} ${f(l.y)})`} fill={l.c} />
      ))}
      {parts.balls.map((b, i) => (
        <circle key={i} cx={f(b.x)} cy={f(b.y)} r="5.5" fill={`url(#y${id})`} />
      ))}
      {parts.berries.map((b, i) => (
        <g key={i} fill={`url(#w${id})`}>
          <circle cx={f(b.x - 4)} cy={f(b.y + 1)} r="4.4" />
          <circle cx={f(b.x + 4)} cy={f(b.y + 2)} r="4.4" />
          <circle cx={f(b.x)} cy={f(b.y - 4)} r="4.4" />
        </g>
      ))}
      {[0, 1].map((n) => (
        <g key={n} className="twinkle" style={{ animationDuration: `${2.4 + n * 0.7}s`, animationDelay: `-${n}s` }}>
          {parts.lights.filter((_, i) => i % 2 === n).map((p, i) => (
            <g key={i}>
              <circle cx={f(p.x)} cy={f(p.y)} r="6" fill="#ffe9a8" opacity="0.3" />
              <circle cx={f(p.x)} cy={f(p.y)} r="2.2" fill="#fff6d6" />
            </g>
          ))}
        </g>
      ))}
    </svg>
  );
}

/** A pair of gold jingle bells tied with a small red bow. */
function JingleBells({ className = '' }: { className?: string }) {
  const id = useId().replace(/:/g, '');
  const bell = (x: number, tilt: number) => (
    <g transform={`translate(${x} 44) rotate(${tilt})`}>
      <circle cy="-15" r="3.5" stroke={GOLD} strokeWidth="2" fill="none" />
      <path d="M-14 16C-14 2-10-11 0-12C10-11 14 2 14 16L18 22H-18Z" fill={`url(#j${id})`} />
      <path d="M-7 10C-7 0-5-6 0-8" stroke="#fff8dc" strokeWidth="2.4" strokeLinecap="round" fill="none" opacity="0.7" />
      <rect x="-19" y="20" width="38" height="5" rx="2.5" fill="#c98d2a" />
      <circle cy="28" r="4" fill="#7a5413" />
    </g>
  );
  return (
    <svg viewBox="0 0 90 84" className={className} aria-hidden>
      <defs>
        <linearGradient id={`j${id}`} x1="0" x2="1">
          <stop offset="0" stopColor="#a8761c" />
          <stop offset="0.45" stopColor="#ffe08a" />
          <stop offset="1" stopColor="#b9862a" />
        </linearGradient>
      </defs>
      <path d="M45 14L30 27M45 14L60 27" stroke="#c8372d" strokeWidth="3" strokeLinecap="round" />
      {bell(29, 14)}
      {bell(61, -14)}
      <path d="M45 14C38 2 26 4 29 11C31 16 39 16 45 14Z" fill="#d8443a" />
      <path d="M45 14C52 2 64 4 61 11C59 16 51 16 45 14Z" fill="#d8443a" />
      <circle cx="45" cy="14" r="4" fill="#b52f22" />
    </svg>
  );
}

/** The wreath hanging from the top of the card on a red ribbon: bow at the top, bells at the bottom. */
function HangingWreath({ className = '' }: { className?: string }) {
  return (
    <div className={className}>
      <div className="sway-soft flex flex-col items-center">
        <span className="block h-[52px] w-[11px] bg-[linear-gradient(90deg,#9e2619,#e2493c_45%,#b52f22)] sm:h-[64px] sm:w-[12px] lg:h-[84px]" />
        {/* The ring's top edge is 9% down the wreath: the ribbon ends there, under the bow. */}
        <div className="relative -mt-[9%] w-full">
          <Wreath className="w-full" />
          <RibbonBow className="absolute top-[-7%] left-1/2 w-[46%] -translate-x-1/2 drop-shadow-[0_3px_4px_rgb(0_0_0/0.35)]" />
          <div className="absolute top-[83%] left-1/2 w-[34%] -translate-x-1/2">
            <div className="bell-swing">
              <JingleBells className="w-full drop-shadow-[0_3px_4px_rgb(0_0_0/0.35)]" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** One tier of the tree: a triangle with a scalloped lower edge. */
function tier(cx: number, top: number, bottom: number, half: number, n: number) {
  let d = `M${cx} ${top}L${cx + half} ${bottom}`;
  const step = (2 * half) / n;
  for (let i = 0; i < n; i++) {
    const x0 = cx + half - i * step;
    d += `Q${f(x0 - step / 2)} ${bottom + 9} ${f(x0 - step)} ${bottom}`;
  }
  return `${d}Z`;
}

/** A small wrapped gift with a ribbon and bow. */
function Gift({ x, y, w, h, box, ribbon }: { x: number; y: number; w: number; h: number; box: string; ribbon: string }) {
  const cx = x + w / 2;
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="3" fill={box} />
      <rect x={x + w * 0.72} y={y} width={w * 0.28} height={h} fill="#000" opacity="0.14" />
      <rect x={cx - w * 0.08} y={y} width={w * 0.16} height={h} fill={ribbon} />
      <rect x={x} y={y + h * 0.38} width={w} height={h * 0.14} fill={ribbon} />
      <path d={`M${cx} ${y}c-7-13-23-13-21-3c2 8 14 6 21 3z`} fill={ribbon} />
      <path d={`M${cx} ${y}c7-13 23-13 21-3c-2 8-14 6-21 3z`} fill={ribbon} />
      <circle cx={cx} cy={y - 1} r="3.8" fill={ribbon} />
    </g>
  );
}

const TIERS = [
  { top: 98, bottom: 204, half: 74, n: 6 },
  { top: 70, bottom: 164, half: 60, n: 5 },
  { top: 44, bottom: 124, half: 46, n: 4 },
  { top: 22, bottom: 86, half: 32, n: 3 },
];
const TREE_BAUBLES: [number, number, string][] = [
  [214, 190, '#d23a2e'], [262, 182, '#e2a93a'], [298, 196, '#f4f0de'], [236, 150, '#f4f0de'],
  [278, 146, '#d23a2e'], [222, 112, '#e2a93a'], [266, 108, '#f4f0de'], [248, 74, '#d23a2e'],
];

/** Decorated Christmas tree in a pot, a stack of gifts and a candy cane. */
function ChristmasScene({ className = '' }: { className?: string }) {
  const id = useId().replace(/:/g, '');
  const lights = useMemo(() => {
    const rand = random(1225);
    return TIERS.flatMap((t) =>
      Array.from({ length: 6 }, () => {
        const y = t.top + 14 + rand() * (t.bottom - t.top - 18);
        const spread = ((y - t.top) / (t.bottom - t.top)) * t.half * 0.85;
        return { x: 250 + (rand() * 2 - 1) * spread, y };
      }),
    );
  }, []);
  return (
    <svg viewBox="0 0 360 232" className={`overflow-visible ${className}`} aria-hidden>
      <defs>
        <linearGradient id={`t${id}`} x1="0" x2="1">
          <stop offset="0" stopColor="#1f3d1d" />
          <stop offset="0.55" stopColor="#3f7336" />
          <stop offset="1" stopColor="#5f9a46" />
        </linearGradient>
        <radialGradient id={`s${id}`}>
          <stop offset="0" stopColor="#ffd98a" stopOpacity="0.9" />
          <stop offset="1" stopColor="#ffb85c" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="180" cy="229" rx="168" ry="6" fill="#000" opacity="0.35" />
      {/* Tree */}
      <rect x="243" y="194" width="14" height="16" fill="#5a3b22" />
      {TIERS.map((t, i) => (
        <path key={i} d={tier(250, t.top, t.bottom, t.half, t.n)} fill={`url(#t${id})`} />
      ))}
      {TIERS.map((t, i) => (
        <path
          key={i}
          d={`M${f(250 - t.half * 0.78)} ${t.bottom - 14}Q250 ${t.bottom + 2} ${f(250 + t.half * 0.78)} ${t.bottom - 26}`}
          stroke={GOLD}
          strokeWidth="2.6"
          strokeDasharray="0.1 5.5"
          strokeLinecap="round"
          fill="none"
        />
      ))}
      {TREE_BAUBLES.map(([x, y, c], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r="5.5" fill={c} />
          <circle cx={x - 1.8} cy={y - 1.8} r="1.6" fill="#fff" opacity="0.7" />
        </g>
      ))}
      {[0, 1].map((n) => (
        <g key={n} className="twinkle" style={{ animationDuration: `${2.3 + n * 0.8}s`, animationDelay: `-${n * 1.1}s` }}>
          {lights.filter((_, i) => i % 2 === n).map((p, i) => (
            <g key={i}>
              <circle cx={f(p.x)} cy={f(p.y)} r="5" fill="#ffe9a8" opacity="0.3" />
              <circle cx={f(p.x)} cy={f(p.y)} r="1.9" fill="#fff6d6" />
            </g>
          ))}
        </g>
      ))}
      <circle className="lantern-glow" cx="250" cy="20" r="26" fill={`url(#s${id})`} />
      <polygon points={starPoints(250, 20, 15, 6.5)} fill="#f7d27a" stroke="#fff3cf" strokeWidth="1.5" strokeLinejoin="round" />
      {/* Pot */}
      <path d="M224 206H276L270 229H230Z" fill="#a5482f" />
      <rect x="224" y="206" width="52" height="6" fill={GOLD} opacity="0.85" />
      {/* Gifts */}
      <Gift x={36} y={150} w={84} h={79} box="#c8372d" ribbon={GOLD} />
      <Gift x={52} y={110} w={54} h={40} box="#3f7336" ribbon="#f4f0de" />
      <Gift x={118} y={174} w={68} h={55} box="#efe6c8" ribbon="#c8372d" />
      {/* Candy cane, leaning on the gifts */}
      <path d="M198 229L203 160Q205 141 219 144Q229 148 225 161" stroke="#fffaf0" strokeWidth="7" strokeLinecap="round" fill="none" />
      <path d="M198 229L203 160Q205 141 219 144Q229 148 225 161" stroke="#d23a2e" strokeWidth="7" strokeDasharray="5 6" fill="none" />
    </svg>
  );
}

/* ——— What the pages use ——— */

/** Fairy lights, lanterns and baubles hanging from the top of the homepage hero photo. */
export function HeroDecor() {
  if (!useChristmas()) return null;
  return (
    <div aria-hidden className="lantern-in pointer-events-none absolute inset-0 z-[1]">
      <Lantern tone="red" drop="clamp(96px, 14vh, 150px)" duration={6.4} className="absolute right-[7%] w-[68px] sm:w-[96px]" />
      <Bauble tone="red" drop="clamp(70px, 10vh, 110px)" duration={5.6} delay={2.2} className="absolute right-[14%] hidden w-[44px] sm:block" />
      <Lantern tone="gold" drop="clamp(150px, 22vh, 230px)" duration={5.2} delay={1.4} className="absolute right-[30%] w-[50px] sm:right-[20%] sm:w-[66px]" />
      <Bauble tone="gold" drop="clamp(80px, 12vh, 120px)" duration={6.2} delay={0.6} className="absolute right-[20%] w-[30px] sm:right-[26%] sm:w-[38px]" />
      <Lantern tone="ivory" drop="clamp(110px, 16vh, 170px)" duration={7.1} delay={3} className="absolute right-[31%] hidden w-[56px] sm:block" />
      {/* Strung just below the floating header (64px tall), so no bulb sits on a button. */}
      <FairyLights y={74} sag={30} span={380} wire="#141710" />
    </div>
  );
}

/** "Merry Christmas" chip for the top row of the hero, beside the weather. */
export function ChristmasChip() {
  const { t } = useLang();
  if (!useChristmas()) return null;
  return (
    <span className="glass lantern-in inline-flex items-center gap-2 rounded-full py-1.5 pr-4 pl-3 text-sm text-ivory">
      <span aria-hidden className="text-[#f6d68a]">✦</span>
      {t({ en: 'Merry Christmas', ml: 'ക്രിസ്മസ് ആശംസകൾ' })}
    </span>
  );
}

function countdown(now: Date): L {
  const days = daysToChristmas(now);
  if (days > 1) return { en: `${days} days to Christmas`, ml: `ക്രിസ്മസിന് ഇനി ${days} ദിവസം` };
  if (days === 1) return { en: 'Christmas Eve', ml: 'ക്രിസ്മസ് തലേന്ന്' };
  if (days === 0) return { en: 'Today is Christmas', ml: 'ഇന്ന് ക്രിസ്മസ്' };
  return { en: 'Merry Christmas & a happy new year', ml: 'ക്രിസ്മസ് — പുതുവത്സര ആശംസകൾ' };
}

/** Night-sky card for the homepage: decorations, countdown and a call for Christmas photos. */
export function ChristmasCard() {
  const { t } = useLang();
  const today = useChristmas();
  if (!today) return null;
  return (
    <section className="lantern-in px-3 pt-6 sm:px-4 sm:pt-10">
      <Container className="!px-0 sm:!px-4 lg:!px-8">
        <div className="xmas-night relative overflow-hidden rounded-[var(--radius-card)] text-ivory">
          <div aria-hidden className="xmas-sky absolute inset-0" />
          {/* Decorations: across the top on phones, in the right-hand column on wide screens. */}
          <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[330px] sm:h-[400px] lg:inset-y-0 lg:left-auto lg:h-auto lg:w-[40%]">
            <Bauble tone="red" drop="58px" duration={5.4} className="absolute left-[5%] w-[38px] sm:w-[46px]" />
            <Lantern tone="gold" drop="104px" duration={6.6} delay={1.5} className="absolute left-[12%] w-[46px] sm:left-[15%] sm:w-[62px] lg:left-[10%]" />
            <HangingWreath className="absolute top-0 left-1/2 w-[170px] -translate-x-1/2 sm:w-[210px] lg:w-[240px]" />
            <Bauble tone="gold" drop="86px" duration={6} delay={0.8} className="absolute left-[79%] w-[32px] sm:w-[40px]" />
            <Bauble tone="green" drop="44px" duration={5} delay={2.4} className="absolute left-[89%] w-[34px] sm:w-[42px]" />
          </div>
          <Tinsel y={-6} sag={26} span={300} />
          <FairyLights y={-2} sag={40} span={300} shift={0.5} wire="rgb(244 240 222 / 0.28)" />
          <div className="relative p-8 pt-[16rem] sm:p-12 sm:pt-[19rem] lg:max-w-[58%] lg:p-16 lg:pt-24">
            <p className="label text-[#f6d68a]">✦ {t(countdown(today))}</p>
            <Headline
              plain={{ en: 'Christmas in', ml: 'എടക്കോമിലെ' }}
              italic={{ en: 'Edakkom.', ml: 'ക്രിസ്മസ്.' }}
              className="mt-4 text-[clamp(2.4rem,5.4vw,4.6rem)] [&_em]:text-[#f6d68a]"
            />
            <p className="mt-6 max-w-lg leading-relaxed text-ivory/75">
              {t({
                en: 'Paper stars on every porch, carol groups through the night, the crib, midnight Mass and plum cake. Share your Christmas photos — this year’s or from long ago — and they join the town’s archive.',
                ml: 'വീടുകൾക്കു മുന്നിൽ നക്ഷത്രവിളക്കുകൾ, രാത്രി നീളുന്ന കരോൾ, പുൽക്കൂട്, പാതിരാ കുർബാന, പ്ലം കേക്ക്. ഈ വർഷത്തെയോ പണ്ടത്തെയോ ക്രിസ്മസ് ചിത്രങ്ങൾ പങ്കുവെക്കൂ — അവ നാടിന്റെ ആർക്കൈവിൽ ചേരും.',
              })}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Pill to="/contribute" tone="ivory">{t({ en: 'Share Christmas photos', ml: 'ക്രിസ്മസ് ചിത്രങ്ങൾ അയക്കൂ' })}</Pill>
              <Pill to="/religious-places" tone="outline-light">{t({ en: 'Churches of Edakkom', ml: 'എടക്കോമിലെ ദേവാലയങ്ങൾ' })}</Pill>
            </div>
          </div>
          {/* Tree and gifts stand on the card's bottom edge: below the buttons on
              phones, in the bottom-right corner under the wreath on wide screens. */}
          <div aria-hidden className="pointer-events-none relative -mt-4 mr-5 ml-auto w-[250px] sm:-mt-8 sm:mr-10 sm:w-[300px] lg:absolute lg:right-[3%] lg:bottom-0 lg:m-0 lg:w-[300px]">
            <ChristmasScene className="block w-full" />
          </div>
        </div>
      </Container>
    </section>
  );
}
