import '@fontsource/yellowtail/latin-400.css';
import { useEffect, useId, useMemo, useState, type CSSProperties, type FocusEvent } from 'react';
import { Link } from 'react-router-dom';
import { useLang, type L } from '../lib/i18n';
import { newYearOf, splitTime, useChristmas, useSeasonCountdown } from '../lib/season';
import { Container } from './ui';
import { BowShape, GOLD, Gift, HangingWreath, Lantern, TickButton, f, random, starPoints, tier } from './Christmas';

/*
 * The homepage's "Christmas in Edakkom" card (1 December – 6 January).
 *
 * A Christmas-red card with a forest of pine silhouettes drifting along the
 * bottom and snow falling. The word "Christmas" writes itself on in white
 * script, with a decorated tree standing in front of it. Three slides — the
 * tree, Kerala star lanterns, and the wreath with its bells — change every
 * 7 seconds, or with the Previous / Next buttons and the dots. The slides
 * pause while the card is off screen or under the pointer or keyboard focus,
 * and do not move at all for visitors who ask for reduced motion.
 */

const RED = '#b3141e';
const SLIDE_MS = 7000;

type Slide = { id: 'tree' | 'stars' | 'wreath'; kicker: L; title: L; body: L };
const SLIDES: Slide[] = [
  {
    id: 'tree',
    kicker: { en: 'Edakkom is ready for', ml: 'എടക്കോം ഒരുങ്ങുന്നു —' },
    title: { en: 'Lights on every tree.', ml: 'ഓരോ മരത്തിലും വെളിച്ചം.' },
    body: {
      en: 'Tinsel, baubles and fairy lights go up in homes, shops and churches — and the crib is ready by the 24th.',
      ml: 'വീടുകളിലും കടകളിലും പള്ളികളിലും തോരണങ്ങളും ബോളുകളും മിന്നുന്ന വിളക്കുകളും ഉയരുന്നു — 24-ന് പുൽക്കൂടും തയ്യാർ.',
    },
  },
  {
    id: 'stars',
    kicker: { en: 'Paper stars for', ml: 'നക്ഷത്രങ്ങളുമായി —' },
    title: { en: 'A star at every door.', ml: 'ഓരോ വാതിലിലും ഒരു നക്ഷത്രം.' },
    body: {
      en: 'The Kerala paper star hangs outside homes and churches from the first of December, lit every night until Epiphany.',
      ml: 'ഡിസംബർ ഒന്നു മുതൽ ദനഹാ വരെ വീടുകൾക്കും പള്ളികൾക്കും മുന്നിൽ എല്ലാ രാത്രിയും നക്ഷത്രവിളക്ക് തെളിയും.',
    },
  },
  {
    id: 'wreath',
    kicker: { en: 'Carols and cake for', ml: 'കരോളും കേക്കുമായി —' },
    title: { en: 'Carols through the night.', ml: 'രാവു നീളുന്ന കരോൾ.' },
    body: {
      en: 'Carol groups with Christmas Papa go from house to house with drums and songs, and every home has plum cake to share.',
      ml: 'ക്രിസ്മസ് പാപ്പയോടൊപ്പം കരോൾ സംഘങ്ങൾ പാട്ടും കൊട്ടുമായി വീടുതോറും എത്തും; എല്ലാ വീട്ടിലും പങ്കിടാൻ പ്ലം കേക്ക്.',
    },
  },
];

/** Shown once the New Year has come (1–6 January). */
function afterNewYear(now: Date): L {
  const y = newYearOf(now);
  return { en: `Happy New Year ${y}`, ml: `പുതുവത്സരാശംസകൾ ${y}` };
}

const UNITS: L[] = [
  { en: 'Days', ml: 'ദിവസം' },
  { en: 'Hours', ml: 'മണിക്കൂർ' },
  { en: 'Mins', ml: 'മിനിറ്റ്' },
  { en: 'Secs', ml: 'സെക്കൻഡ്' },
];

/**
 * A live clock to midnight on 25 December, then to midnight on 1 January, in
 * the visitor's own time zone. It keeps its own once-a-second state so only
 * the clock re-renders, not the whole card. From New Year's Day it shows a
 * greeting instead.
 */
function ChristmasCountdown({ start }: { start: Date }) {
  const { t } = useLang();
  const { ms, kind, now } = useSeasonCountdown(start);
  if (ms <= 0) return <p className="label text-white/85">✦ {t(afterNewYear(now))}</p>;
  const parts = splitTime(ms);
  const newYear = kind === 'newyear';
  const spoken = t(newYear ? {
    en: `${parts[0]} days, ${parts[1]} hours and ${parts[2]} minutes to the New Year`,
    ml: `പുതുവത്സരത്തിന് ഇനി ${parts[0]} ദിവസം, ${parts[1]} മണിക്കൂർ, ${parts[2]} മിനിറ്റ്`,
  } : {
    en: `${parts[0]} days, ${parts[1]} hours and ${parts[2]} minutes to Christmas`,
    ml: `ക്രിസ്മസിന് ഇനി ${parts[0]} ദിവസം, ${parts[1]} മണിക്കൂർ, ${parts[2]} മിനിറ്റ്`,
  });

  return (
    <div role="timer" aria-label={spoken} className="flex flex-col items-center lg:items-end">
      <div className="flex items-center gap-1.5">
        <p aria-hidden className="label text-white/85">✦ {t(newYear ? { en: 'New Year in', ml: 'പുതുവത്സരത്തിന് ഇനി' } : { en: 'Christmas in', ml: 'ക്രിസ്മസിന് ഇനി' })}</p>
        <TickButton className="-my-2" />
      </div>
      <ol aria-hidden className="mt-3 flex gap-1">
        {UNITS.map((u, i) => (
          <li key={u.en} className="flex w-16 flex-col items-center rounded-lg border border-white/25 bg-white/10 py-2 backdrop-blur-[2px]">
            <span className="headline text-[1.7rem] leading-none tabular-nums">{String(parts[i]).padStart(2, '0')}</span>
            <span className="mt-1.5 text-[0.6rem] whitespace-nowrap tracking-[0.08em] text-white/75 uppercase">{t(u)}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/* ——— Background: pine forest and snow ——— */

/** A pine silhouette standing on `base`: four tiers and a trunk. */
function pine(x: number, base: number, h: number, w: number) {
  const side = [1, 2, 3, 4].flatMap((k) => {
    const y = base - h + h * k * 0.21;
    const hw = (w / 2) * (0.35 + (0.65 * k) / 4);
    return k < 4 ? [[hw, y], [hw * 0.5, y]] : [[hw, y]];
  });
  const tw = w * 0.07;
  const yT = base - h * 0.16;
  const right = side.map(([dx, y]) => `L${f(x + dx)} ${f(y)}`).join('');
  const left = [...side].reverse().map(([dx, y]) => `L${f(x - dx)} ${f(y)}`).join('');
  return `M${f(x)} ${f(base - h)}${right}L${f(x + tw)} ${f(yT)}L${f(x + tw)} ${base}L${f(x - tw)} ${base}L${f(x - tw)} ${f(yT)}${left}Z`;
}

/** A repeating strip of pines as a CSS background image. */
function forest(w: number, h: number, count: number, minH: number, maxH: number, color: string, seed: number) {
  const rand = random(seed);
  let d = '';
  for (let i = 0; i < count; i++) {
    const x = (i + 0.5) * (w / count) + (rand() - 0.5) * (w / count) * 0.5;
    const th = minH + rand() * (maxH - minH);
    d += pine(x, h, th, th * (0.42 + rand() * 0.12));
  }
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'><path fill='${color}' d='${d}'/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

const FOREST_BACK = forest(640, 260, 9, 140, 250, '#7a0a14', 3);
const FOREST_FRONT = forest(520, 170, 8, 80, 160, '#6c0812', 11);

/** Pines drifting slowly to the left; the strip moves exactly one tile, so the loop is seamless. */
function Forest({ image, w, h, seconds, opacity }: { image: string; w: number; h: number; seconds: number; opacity: number }) {
  return (
    <div
      aria-hidden
      className="xmas-forest pointer-events-none absolute bottom-0 left-0"
      style={{ width: `calc(100% + ${w}px)`, height: h, backgroundImage: image, backgroundSize: `${w}px ${h}px`, opacity, animationDuration: `${seconds}s`, '--tile': `-${w}px` } as CSSProperties}
    />
  );
}

const FLAKES = (() => {
  const r = random(1224);
  return Array.from({ length: 44 }, () => ({ left: r() * 100, size: 2 + r() * 4, dur: 10 + r() * 12, delay: -r() * 22, drift: (r() - 0.5) * 90, o: 0.35 + r() * 0.55 }));
})();

function Snow() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      {FLAKES.map((s, i) => (
        <span
          key={i}
          className="snowflake absolute top-[-12px] rounded-full bg-white"
          style={{ left: `${s.left}%`, width: s.size, height: s.size, opacity: s.o, animationDuration: `${s.dur}s`, animationDelay: `${s.delay}s`, '--drift': `${s.drift}px` } as CSSProperties}
        />
      ))}
    </div>
  );
}

/* ——— The big tree ——— */

const CX = 180;
// Bottom tier first, so each tier above is drawn over the one below it.
const TREE = [
  { top: 262, bottom: 410, half: 150, n: 9 },
  { top: 214, bottom: 360, half: 132, n: 8 },
  { top: 166, bottom: 300, half: 112, n: 7 },
  { top: 122, bottom: 240, half: 90, n: 6 },
  { top: 82, bottom: 180, half: 66, n: 5 },
  { top: 46, bottom: 120, half: 44, n: 4 },
];
const TINSEL = ['#f6d68a', '#e9b949', '#fff3cf', '#c98d2a'];

type Pt = { x: number; y: number };
const inTree = (x: number, y: number, m = 0.84) =>
  TREE.some((t) => y >= t.top + 8 && y <= t.bottom - 4 && Math.abs(x - CX) <= t.half * ((y - t.top) / (t.bottom - t.top)) * m);
const quad = (a: Pt, c: Pt, b: Pt, t: number): Pt => ({
  x: (1 - t) ** 2 * a.x + 2 * (1 - t) * t * c.x + t * t * b.x,
  y: (1 - t) ** 2 * a.y + 2 * (1 - t) * t * c.y + t * t * b.y,
});

/** Points inside the tree, at least `gap` apart from each other and from `taken`. */
function scatter(rand: () => number, count: number, gap: number, taken: Pt[] = []) {
  const out: Pt[] = [];
  for (let tries = 0; out.length < count && tries < count * 300; tries++) {
    const p = { x: CX - 150 + rand() * 300, y: 60 + rand() * 340 };
    if (!inTree(p.x, p.y)) continue;
    if ([...taken, ...out].some((q) => (q.x - p.x) ** 2 + (q.y - p.y) ** 2 < gap * gap)) continue;
    out.push(p);
  }
  return out;
}

/** A tall decorated tree: tinsel garlands, fairy lights, gold and red baubles, bows, a star; gifts and a candy cane at its foot. */
function BigTree({ className = '' }: { className?: string }) {
  const id = useId().replace(/:/g, '');
  const art = useMemo(() => {
    const rand = random(2412);
    // Needles: short strokes pointing out and down, darker on the shaded left.
    const dark: string[] = [];
    const light: string[] = [];
    for (let i = 0; i < 520; i++) {
      const x = CX - 150 + rand() * 300;
      const y = 50 + rand() * 360;
      if (!inTree(x, y, 0.97)) continue;
      const side = x < CX ? -1 : 1;
      const a = ((20 + rand() * 40) * Math.PI) / 180;
      const len = 5 + rand() * 5;
      (side < 0 || rand() < 0.3 ? dark : light).push(`M${f(x)} ${f(y)}l${f(side * Math.sin(a) * len)} ${f(Math.cos(a) * len)}`);
    }
    // Tinsel garlands swooping down across the tiers.
    const strands = TINSEL.map(() => [] as string[]);
    const glints: Pt[] = [];
    for (const t of TREE.slice(1, 5)) {
      const a = { x: CX - t.half * 0.72, y: t.bottom - 22 };
      const c = { x: CX - 10, y: t.bottom + 4 };
      const b = { x: CX + t.half * 0.8, y: t.bottom - 42 };
      const steps = Math.round((t.half * 1.6) / 1.8);
      for (let i = 0; i <= steps; i++) {
        const p = quad(a, c, b, i / steps);
        for (let j = 0; j < 3; j++) {
          const ang = rand() * Math.PI * 2;
          const len = 2.5 + rand() * 4.5;
          strands[Math.floor(rand() * TINSEL.length)].push(`M${f(p.x)} ${f(p.y)}l${f(Math.cos(ang) * len)} ${f(Math.sin(ang) * len)}`);
        }
        if (i % 18 === 9) glints.push(p);
      }
    }
    const gold = scatter(rand, 13, 30);
    const red = scatter(rand, 10, 28, gold);
    const bows = scatter(rand, 7, 34, [...gold, ...red]);
    const lights = scatter(rand, 42, 12);
    return {
      dark: dark.join(''),
      light: light.join(''),
      strands: strands.map((s) => s.join('')),
      glints,
      gold: gold.map((p) => ({ ...p, r: 8 + rand() * 4 })),
      red: red.map((p) => ({ ...p, r: 6.5 + rand() * 2.5 })),
      bows,
      lights,
    };
  }, []);
  const sparkle = (p: Pt, i: number) => (
    <path key={i} d={`M${f(p.x)} ${f(p.y - 5)}L${f(p.x + 1.2)} ${f(p.y - 1.2)}L${f(p.x + 5)} ${f(p.y)}L${f(p.x + 1.2)} ${f(p.y + 1.2)}L${f(p.x)} ${f(p.y + 5)}L${f(p.x - 1.2)} ${f(p.y + 1.2)}L${f(p.x - 5)} ${f(p.y)}L${f(p.x - 1.2)} ${f(p.y - 1.2)}Z`} fill="#fffbea" />
  );
  return (
    <svg viewBox="0 0 360 460" preserveAspectRatio="xMidYMax meet" className={`overflow-visible ${className}`} aria-hidden>
      <defs>
        <linearGradient id={`t${id}`} x1="0" x2="1">
          <stop offset="0" stopColor="#173a19" />
          <stop offset="0.55" stopColor="#2f6a2c" />
          <stop offset="1" stopColor="#4f8f3c" />
        </linearGradient>
        <radialGradient id={`gb${id}`} cx="0.35" cy="0.32" r="0.75">
          <stop offset="0" stopColor="#fff3cf" />
          <stop offset="0.45" stopColor="#e7b24a" />
          <stop offset="1" stopColor="#7a5413" />
        </radialGradient>
        <radialGradient id={`rb${id}`} cx="0.35" cy="0.32" r="0.75">
          <stop offset="0" stopColor="#ff9a88" />
          <stop offset="0.5" stopColor="#d4302a" />
          <stop offset="1" stopColor="#6e130e" />
        </radialGradient>
        <linearGradient id={`bw${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f2604f" />
          <stop offset="1" stopColor="#a3271b" />
        </linearGradient>
        <radialGradient id={`sg${id}`}>
          <stop offset="0" stopColor="#ffe6a0" stopOpacity="0.95" />
          <stop offset="1" stopColor="#ffb85c" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`st${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff1c2" />
          <stop offset="1" stopColor="#e2a93a" />
        </linearGradient>
      </defs>
      <ellipse cx="180" cy="456" rx="172" ry="7" fill="#000" opacity="0.28" />
      <rect x="170" y="396" width="20" height="44" fill="#5a3b22" />
      {TREE.map((t, i) => (
        <path key={i} d={tier(CX, t.top, t.bottom, t.half, t.n)} fill={`url(#t${id})`} />
      ))}
      <path d={art.dark} stroke="#123015" strokeWidth="1.6" strokeLinecap="round" opacity="0.8" />
      <path d={art.light} stroke="#78b85a" strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
      {art.strands.map((d, i) => (
        <path key={i} d={d} stroke={TINSEL[i]} strokeWidth="1.3" strokeLinecap="round" fill="none" />
      ))}
      {[0, 1, 2].map((n) => (
        <g key={n} className="twinkle" style={{ animationDuration: `${2.1 + n * 0.6}s`, animationDelay: `-${n * 0.7}s` }}>
          {art.lights.filter((_, i) => i % 3 === n).map((p, i) => (
            <g key={i}>
              <circle cx={f(p.x)} cy={f(p.y)} r="6" fill="#ffe9a8" opacity="0.32" />
              <circle cx={f(p.x)} cy={f(p.y)} r="2.1" fill="#fff6d6" />
            </g>
          ))}
        </g>
      ))}
      {art.gold.map((p, i) => (
        <g key={i}>
          <circle cx={f(p.x)} cy={f(p.y)} r={f(p.r)} fill={`url(#gb${id})`} />
          <rect x={f(p.x - 2.5)} y={f(p.y - p.r - 2.5)} width="5" height="3.5" rx="1" fill="#c9a24a" />
        </g>
      ))}
      {art.red.map((p, i) => (
        <circle key={i} cx={f(p.x)} cy={f(p.y)} r={f(p.r)} fill={`url(#rb${id})`} />
      ))}
      {art.bows.map((p, i) => (
        <g key={i} transform={`translate(${f(p.x - 14.4)} ${f(p.y - 10)}) scale(0.24)`}>
          <BowShape fill={`url(#bw${id})`} />
        </g>
      ))}
      <g className="twinkle" style={{ animationDuration: '2.8s' }}>{art.glints.map(sparkle)}</g>
      {/* The star, with slowly turning rays */}
      <g transform="translate(180 38)">
        <g className="star-rays" opacity="0.6">
          {Array.from({ length: 8 }, (_, i) => (
            <polygon key={i} points="0,-50 3.5,-8 0,0 -3.5,-8" fill="#fff3cf" transform={`rotate(${i * 45})`} />
          ))}
        </g>
        <circle className="lantern-glow" r="34" fill={`url(#sg${id})`} />
        <polygon points={starPoints(0, 0, 24, 10)} fill={`url(#st${id})`} stroke="#fff8e0" strokeWidth="1.5" strokeLinejoin="round" />
      </g>
      {/* Gifts and a candy cane at the foot of the tree */}
      <Gift x={30} y={384} w={80} h={72} box="#c8372d" ribbon={GOLD} />
      <Gift x={96} y={410} w={58} h={46} box="#efe6c8" ribbon="#c8372d" />
      <Gift x={226} y={400} w={66} h={56} box="#3f7336" ribbon={GOLD} />
      <Gift x={282} y={420} w={50} h={36} box="#e2a93a" ribbon="#c8372d" />
      <path d="M210 456L214 394Q216 378 228 380Q238 384 234 396" stroke="#fffaf0" strokeWidth="7" strokeLinecap="round" fill="none" />
      <path d="M210 456L214 394Q216 378 228 380Q238 384 234 396" stroke="#d23a2e" strokeWidth="7" strokeDasharray="5 6" fill="none" />
    </svg>
  );
}

/** What stands in front of the word "Christmas" on each slide. */
function SlideArt({ id }: { id: Slide['id'] }) {
  if (id === 'tree') return <BigTree className="absolute inset-x-0 bottom-0 h-full w-full lg:h-[88%]" />;
  if (id === 'stars')
    return (
      <div className="flex h-full items-start justify-center gap-[5%]">
        <Lantern tone="ivory" drop="clamp(180px, 20vw, 290px)" duration={5.4} className="w-[24%]" />
        <Lantern tone="gold" drop="clamp(150px, 13vw, 190px)" duration={6.6} delay={1} className="w-[42%]" />
        <Lantern tone="red" drop="clamp(210px, 25vw, 350px)" duration={6} delay={2} className="w-[22%]" />
      </div>
    );
  // A long ribbon, so the bow hangs below the kicker line and the word shows above the wreath.
  return <HangingWreath className="mx-auto w-[78%] max-w-[300px]" ribbon="h-[80px] w-[11px] sm:h-[100px] lg:h-[230px] lg:w-[12px]" />;
}

/* ——— Controls ——— */

function useReducedMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduce(mq.matches);
    const on = () => setReduce(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return reduce;
}

/**
 * Whether the element is on screen. A callback ref, because the card mounts
 * only after the page has loaded and decided it is Christmas season.
 */
function useInView() {
  const [el, setEl] = useState<HTMLDivElement | null>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, [el]);
  return [setEl, inView] as const;
}

function NavButton({ dir, label, onClick, className = '' }: { dir: -1 | 1; label: string; onClick: () => void; className?: string }) {
  return (
    <button type="button" onClick={onClick} className={`group z-20 inline-flex items-center gap-3 text-[0.95rem] font-medium text-white ${dir > 0 ? 'flex-row-reverse' : ''} ${className}`}>
      <span className="grid size-12 place-items-center rounded-full border border-white/60 text-lg transition-colors group-hover:bg-white group-hover:text-[#b3141e]">
        <span aria-hidden className={`transition-transform ${dir < 0 ? 'group-hover:-translate-x-0.5' : 'group-hover:translate-x-0.5'}`}>
          {dir < 0 ? '←' : '→'}
        </span>
      </span>
      <span className="sr-only sm:not-sr-only">{label}</span>
    </button>
  );
}

/* ——— The card ——— */

export function ChristmasCard() {
  const { t } = useLang();
  const today = useChristmas();
  const reduce = useReducedMotion();
  const [ref, inView] = useInView();
  const [seen, setSeen] = useState(false);
  const [slide, setSlide] = useState(0);
  const [hold, setHold] = useState(false);
  const playing = inView && !hold && !reduce;

  useEffect(() => {
    if (inView) setSeen(true);
  }, [inView]);
  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => setSlide((s) => (s + 1) % SLIDES.length), SLIDE_MS);
    return () => window.clearTimeout(timer);
  }, [playing, slide]);

  if (!today) return null;
  const s = SLIDES[slide];
  const go = (d: number) => setSlide((n) => (n + d + SLIDES.length) % SLIDES.length);
  const release = (e: FocusEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setHold(false);
  };

  return (
    <section className="lantern-in px-3 pt-6 sm:px-4 sm:pt-10" aria-roledescription="carousel" aria-label={t({ en: 'Christmas in Edakkom', ml: 'എടക്കോമിലെ ക്രിസ്മസ്' })}>
      <Container className="!px-0 sm:!px-4 lg:!px-8">
        <div
          ref={ref}
          onMouseEnter={() => setHold(true)}
          onMouseLeave={() => setHold(false)}
          onFocus={() => setHold(true)}
          onBlur={release}
          className="xmas-red relative overflow-hidden rounded-[var(--radius-card)] text-white"
        >
          <Forest image={FOREST_BACK} w={640} h={260} seconds={110} opacity={0.32} />
          <Forest image={FOREST_FRONT} w={520} h={170} seconds={70} opacity={0.45} />
          <Snow />

          <h2 className="sr-only">{t({ en: 'Christmas in Edakkom', ml: 'എടക്കോമിലെ ക്രിസ്മസ്' })}</h2>
          <div className="relative flex flex-col items-center px-6 pt-9 pb-8 text-center sm:px-10 lg:block lg:h-[640px] lg:p-0 lg:text-left">
            {/* Top-right on wide screens: the slide's kicker and script word fill the top left. */}
            <div className="relative z-20 lg:absolute lg:top-9 lg:right-[4%]">
              <ChristmasCountdown start={today} />
            </div>

            {/* Kicker and the big script word, behind the art */}
            {/* On wide screens the word sits a little left of centre and the art a little right, as the tree's star clears the kicker. */}
            <div className="relative z-0 mt-6 text-left lg:absolute lg:top-[10%] lg:left-[46%] lg:mt-0 lg:-translate-x-1/2 xl:left-[47%]">
              <p key={`k${slide}`} className="xmas-rise headline pl-[0.4em] text-[clamp(1.2rem,2.4vw,2.1rem)] text-white/95">
                {t(s.kicker)}
              </p>
              <p aria-hidden className={`xmas-script whitespace-nowrap px-[0.15em] text-[clamp(4.1rem,12.5vw,10.5rem)] leading-[1.02] ${seen ? 'write-on' : 'xmas-unwritten'}`}>
                Christmas
              </p>
            </div>

            {/* The slide's art, in front of the word */}
            <div className="relative z-10 mt-1 h-[360px] w-full max-w-[340px] sm:-mt-20 sm:h-[430px] sm:max-w-[400px] lg:absolute lg:top-0 lg:bottom-0 lg:left-1/2 lg:mt-0 lg:h-auto lg:w-[440px] lg:max-w-none lg:-translate-x-1/2 xl:left-[55%]">
              <div key={`a${slide}`} className="xmas-pop absolute inset-0">
                <SlideArt id={s.id} />
              </div>
            </div>

            {/* The slide's story */}
            <div className="relative z-20 mt-6 max-w-md lg:absolute lg:top-[52%] lg:right-[4%] lg:mt-0 lg:w-[240px] xl:w-[280px]">
              <div key={`t${slide}`} className="xmas-rise">
                <h3 className="headline text-[clamp(1.8rem,3vw,2.5rem)] leading-[1.08]">{t(s.title)}</h3>
                <p className="mt-4 text-[0.95rem] leading-relaxed text-white/80">{t(s.body)}</p>
              </div>
              <Link to="/churches" className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-white underline-offset-4 hover:underline">
                {t({ en: 'Churches of Edakkom', ml: 'എടക്കോമിലെ ദേവാലയങ്ങൾ' })} <span aria-hidden>→</span>
              </Link>
            </div>

            {/* Speech-bubble button: opens the Christmas contest entry form */}
            <Link
              to="/christmas-contest#enter"
              className="xmas-bob relative z-20 mt-8 inline-flex items-center gap-2.5 rounded-full bg-white px-5 py-3 text-[0.95rem] font-medium shadow-[0_12px_30px_-12px_rgb(60_0_0/0.7)] lg:absolute lg:top-[62%] lg:left-[3%] lg:mt-0 xl:left-[7%]"
              style={{ color: RED }}
            >
              {t({ en: 'Share Christmas photos', ml: 'ക്രിസ്മസ് ചിത്രങ്ങൾ അയക്കൂ' })}
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <rect x="3.5" y="9" width="17" height="11.5" rx="1.5" />
                <path d="M2.5 9h19M12 9v11.5M12 9C10 5 6.5 5 7 7.5 7.4 9 12 9 12 9zM12 9c2-4 5.5-4 5-1.5C16.6 9 12 9 12 9z" />
              </svg>
              <span aria-hidden className="absolute right-7 -bottom-1.5 size-4 rotate-45 rounded-[3px] bg-white" />
            </Link>

            {/* Previous · dots · Next (a row on phones; spread around the card on wide screens) */}
            <div className="mt-10 flex w-full items-center justify-between lg:contents">
              <NavButton dir={-1} label={t({ en: 'Previous', ml: 'മുമ്പത്തെ' })} onClick={() => go(-1)} className="lg:absolute lg:top-[40%] lg:left-[3%]" />
              <div className="flex items-center gap-2 lg:absolute lg:bottom-9 lg:left-[7%]">
                {SLIDES.map((d, i) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setSlide(i)}
                    aria-label={`${i + 1} / ${SLIDES.length}: ${t(d.title)}`}
                    aria-current={i === slide}
                    className="relative h-1.5 overflow-hidden rounded-full bg-white/30 transition-[width] duration-500"
                    style={{ width: i === slide ? 44 : 14 }}
                  >
                    {i === slide && <span key={`${slide}${playing}`} className={`absolute inset-y-0 left-0 rounded-full bg-white ${playing ? 'xmas-progress' : 'w-full'}`} style={{ animationDuration: `${SLIDE_MS}ms` }} />}
                  </button>
                ))}
              </div>
              <NavButton dir={1} label={t({ en: 'Next', ml: 'അടുത്തത്' })} onClick={() => go(1)} className="lg:absolute lg:top-[40%] lg:right-[3%]" />
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
