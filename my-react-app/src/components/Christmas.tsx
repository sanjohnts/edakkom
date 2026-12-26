import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useLang } from '../lib/i18n';
import { splitTime, useChristmas, useNewYear, useSeasonCountdown } from '../lib/season';
import { Container } from './ui';
import { useTickSound } from '../lib/tick';

/*
 * Christmas decorations, shown from 1 December to 6 January (see useChristmas):
 * the hero's fairy lights, Kerala paper-star lanterns (നക്ഷത്രവിളക്ക്) and
 * baubles, plus the drawings the Christmas card (ChristmasCard.tsx) reuses —
 * lanterns, bows, the wreath, jingle bells and gifts. All drawn in SVG, all
 * decorative (aria-hidden, no pointer events), and all still when the visitor
 * has asked for reduced motion.
 */

export const GOLD = '#f6d68a';

/** Repeatable pseudo-random numbers, so a decoration looks the same on every visit. */
export function random(seed: number) {
  let s = Math.abs(Math.floor(seed)) % 2147483647 || 1;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

/** A number for an SVG attribute, to one decimal place. */
export const f = (n: number) => n.toFixed(1);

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

/* ——— Fairy lights, hung in scallops across the top of the hero ——— */

type Swag = { x0: number; x1: number; y: number; cx: number; cy: number };

/** Scallops across `width`, each hung at height `y` and dipping `sag` px in the middle. */
function swags(width: number, span: number, y: number, sag: number): Swag[] {
  const n = Math.max(1, Math.round(width / span));
  const s = width / n;
  return Array.from({ length: n }, (_, i) => ({ x0: i * s, x1: (i + 1) * s, y, cx: (i + 0.5) * s, cy: y + 2 * sag }));
}
const along = (g: Swag, t: number) => ({
  x: (1 - t) ** 2 * g.x0 + 2 * (1 - t) * t * g.cx + t * t * g.x1,
  y: (1 - t) ** 2 * g.y + 2 * (1 - t) * t * g.cy + t * t * g.y,
});

const BULBS = ['#ffe9a8', '#ff6b57', '#ffd15a', '#8fe39a', '#7fc9ff'];

/** A string of fairy lights. Bulbs twinkle in three groups, each on its own beat. */
function FairyLights({ y = 0, sag = 40, span = 320, wire = '#1c2015' }: { y?: number; sag?: number; span?: number; wire?: string }) {
  const [ref, width] = useWidth();
  const segs = width ? swags(width, width < 640 ? span * 0.6 : span, y, sag) : [];
  const groups: ReactNode[][] = [[], [], []];
  let k = 0;
  for (const g of segs) {
    const count = Math.max(4, Math.round((g.x1 - g.x0) / 34));
    for (let i = 0; i < count; i++, k++) {
      const p = along(g, (i + 0.5) / count);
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
    <div ref={ref} aria-hidden className="pointer-events-none absolute inset-x-0 top-0" style={{ height: h }}>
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
export function starPoints(cx: number, cy: number, outer: number, inner: number) {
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
export function Lantern({ tone = 'red', ...hang }: HangProps & { tone?: keyof typeof LANTERNS }) {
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

/* ——— Bow, wreath, bells, gifts ——— */

/** A satin bow — two loops, a knot and two notched tails — in a 120×104 box. */
export function BowShape({ fill }: { fill: string }) {
  return (
    <>
      <path d="M55 46L30 98L41 92L47 102L64 50Z" fill={fill} />
      <path d="M65 46L90 98L79 92L73 102L56 50Z" fill={fill} />
      <path d="M60 42C38 8 4 12 8 38C11 58 40 56 60 42Z" fill={fill} />
      <path d="M60 42C82 8 116 12 112 38C109 58 80 56 60 42Z" fill={fill} />
      <path d="M60 42C44 22 20 22 20 36C26 46 44 47 60 42Z" fill="#7d1a12" opacity="0.45" />
      <path d="M60 42C76 22 100 22 100 36C94 46 76 47 60 42Z" fill="#7d1a12" opacity="0.45" />
      <rect x="50" y="31" width="20" height="22" rx="7" fill={fill} stroke="#8e2015" strokeWidth="1.2" />
    </>
  );
}

/** Red satin bow with a sheen. */
function RibbonBow({ className = '' }: { className?: string }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 120 104" className={className} aria-hidden>
      <defs>
        <linearGradient id={`r${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ef5d4d" />
          <stop offset="1" stopColor="#a3271b" />
        </linearGradient>
      </defs>
      <BowShape fill={`url(#r${id})`} />
      <path d="M14 30C20 18 34 16 44 24" stroke="#ff9b8a" strokeWidth="2.5" fill="none" strokeLinecap="round" opacity="0.6" />
      <path d="M106 30C100 18 86 16 76 24" stroke="#ff9b8a" strokeWidth="2.5" fill="none" strokeLinecap="round" opacity="0.6" />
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

/**
 * The wreath hung on a red ribbon: bow at the top, bells at the bottom.
 * `ribbon` sizes the ribbon (its height is the drop from the top).
 */
export function HangingWreath({ className = '', ribbon = 'h-[64px] w-[12px]' }: { className?: string; ribbon?: string }) {
  return (
    <div className={className}>
      <div className="sway-soft flex flex-col items-center">
        <span className={`block bg-[linear-gradient(90deg,#9e2619,#e2493c_45%,#b52f22)] ${ribbon}`} />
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

/** One tier of a Christmas tree: a triangle with a scalloped lower edge. */
export function tier(cx: number, top: number, bottom: number, half: number, n: number) {
  let d = `M${cx} ${top}L${cx + half} ${bottom}`;
  const step = (2 * half) / n;
  for (let i = 0; i < n; i++) {
    const x0 = cx + half - i * step;
    d += `Q${f(x0 - step / 2)} ${bottom + 9} ${f(x0 - step)} ${bottom}`;
  }
  return `${d}Z`;
}

/** A small wrapped gift with a ribbon and bow, for use inside an SVG. */
export function Gift({ x, y, w, h, box, ribbon }: { x: number; y: number; w: number; h: number; box: string; ribbon: string }) {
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

/* ——— What the homepage hero uses ——— */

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

/** Speaker button for the countdown's ticking: on by default, tap to mute. */
export function TickButton({ className = '' }: { className?: string }) {
  const { t } = useLang();
  const self = useRef<HTMLButtonElement>(null);
  const [on, toggle] = useTickSound(self); // watches this button, so the ticking stops when its countdown scrolls away
  return (
    <button
      ref={self}
      type="button"
      onClick={toggle}
      data-tick-button
      aria-pressed={on}
      aria-label={t({ en: 'Countdown ticking sound', ml: 'കൗണ്ട്ഡൗൺ ശബ്ദം' })}
      title={on ? t({ en: 'Mute the ticking', ml: 'ശബ്ദം നിർത്തൂ' }) : t({ en: 'Turn the ticking on', ml: 'കൗണ്ട്ഡൗൺ ശബ്ദം കേൾക്കൂ' })}
      className={`grid size-8 shrink-0 place-items-center rounded-full transition-colors ${on ? 'bg-[#f6d68a] text-[#5a1a10]' : 'text-current hover:bg-white/15'} ${className}`}
    >
      <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
        {on ? (
          <path className="xmas-pulse" d="M15.5 9a4 4 0 0 1 0 6M18.2 6.5a7.5 7.5 0 0 1 0 11" />
        ) : (
          <path d="M16 9.5l5 5M21 9.5l-5 5" />
        )}
      </svg>
    </button>
  );
}

/**
 * A slim countdown banner across the top of the home hero, just below the
 * fairy lights: "Christmas in 12d 02h 27m 21s" and a link to the contest.
 * From Christmas Day it counts down to the New Year instead ("New Year in …"),
 * and goes away at midnight on 1 January; the hero's chip carries the greeting.
 */
export function HeroCountdown() {
  const christmas = useChristmas();
  if (!christmas) return null;
  return <HeroCountdownBar start={christmas} />;
}

function HeroCountdownBar({ start }: { start: Date }) {
  const { t } = useLang();
  const { ms, kind } = useSeasonCountdown(start);
  if (ms <= 0) return null;
  const [d, h, m, sec] = splitTime(ms);
  const newYear = kind === 'newyear';
  const units = [
    [d, t({ en: 'd', ml: 'ദി' })],
    [h, t({ en: 'h', ml: 'മ' })],
    [m, t({ en: 'm', ml: 'മി' })],
    [sec, t({ en: 's', ml: 'സെ' })],
  ] as const;
  const contest = t({ en: 'Enter the Christmas contest', ml: 'ക്രിസ്മസ് മത്സരത്തിൽ പങ്കെടുക്കൂ' });

  return (
    // In the hero's flex column, before its content: mb-auto keeps it at the top,
    // and on short screens the hero grows instead of the two overlapping. The
    // content after it no longer needs its own room for the header.
    <div className="lantern-in relative z-[2] mb-auto pt-[120px] sm:pt-[136px] [&+*]:!pt-8">
      <Container>
        <div className="glass inline-flex items-center gap-3 rounded-full py-1.5 pr-1.5 pl-4 text-ivory sm:gap-4">
          <div
            role="timer"
            aria-label={t(newYear ? {
              en: `${d} days, ${h} hours and ${m} minutes to the New Year`,
              ml: `പുതുവത്സരത്തിന് ഇനി ${d} ദിവസം, ${h} മണിക്കൂർ, ${m} മിനിറ്റ്`,
            } : {
              en: `${d} days, ${h} hours and ${m} minutes to Christmas`,
              ml: `ക്രിസ്മസിന് ഇനി ${d} ദിവസം, ${h} മണിക്കൂർ, ${m} മിനിറ്റ്`,
            })}
            className="flex items-center gap-2.5 sm:gap-3"
          >
            <span aria-hidden className="label whitespace-nowrap text-ivory/80">
              <span className="text-[#f6d68a]">✦</span>
              <span className="hidden sm:inline"> {t(newYear ? { en: 'New Year in', ml: 'പുതുവത്സരത്തിന് ഇനി' } : { en: 'Christmas in', ml: 'ക്രിസ്മസിന് ഇനി' })}</span>
            </span>
            <span aria-hidden className="flex items-baseline gap-1.5 whitespace-nowrap tabular-nums">
              {units.map(([n, u], i) => (
                <span key={i}>
                  <span className="headline text-[1.15rem] sm:text-[1.3rem]">{String(n).padStart(2, '0')}</span>
                  <span className="ml-0.5 text-[0.7rem] text-ivory/65">{u}</span>
                </span>
              ))}
            </span>
          </div>
          <TickButton className="-mx-1" />
          <Link
            to="/christmas-contest"
            aria-label={contest}
            className="inline-flex items-center gap-2 rounded-full bg-[#b3141e] px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-[#9a0f18] sm:px-4"
          >
            <span className="hidden sm:inline">{t({ en: 'Christmas contest', ml: 'ക്രിസ്മസ് മത്സരം' })}</span>
            <span aria-hidden>→</span>
          </Link>
        </div>
      </Container>
    </div>
  );
}

/** "Merry Christmas" chip for the top row of the hero, beside the weather. */
export function ChristmasChip() {
  const { t } = useLang();
  const christmas = useChristmas();
  const newYear = useNewYear(); // 31 Dec – 7 Jan: the chip wishes a happy new year instead
  if (!christmas && !newYear) return null;
  return (
    <span className="glass lantern-in inline-flex items-center gap-2 rounded-full py-1.5 pr-4 pl-3 text-sm text-ivory">
      <span aria-hidden className="text-[#f6d68a]">✦</span>
      {newYear
        ? t({ en: `Happy New Year ${newYear}`, ml: `പുതുവത്സരാശംസകൾ ${newYear}` })
        : t({ en: 'Merry Christmas', ml: 'ക്രിസ്മസ് ആശംസകൾ' })}
    </span>
  );
}
