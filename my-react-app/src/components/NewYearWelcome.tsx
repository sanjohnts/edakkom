import '@fontsource/yellowtail/latin-400.css';
import { useEffect, useRef, useState } from 'react';
import { useLang } from '../lib/i18n';
import { useNewYear } from '../lib/season';

/*
 * The New Year welcome popup (31 December – 7 January).
 *
 * Opens once per browser for each new year, over whichever page the visitor
 * lands on: fireworks behind a midnight card that says "Happy New Year" and
 * the year. Closes with the button, Escape, or a click outside the card.
 * ?newyear=1 shows it every time (for previewing); ?newyear=0 hides it.
 */

const GOLD = '#f6d68a';
const COLOURS = ['#f6d68a', '#ff6b6b', '#7ee0ff', '#b9a6ff', '#ffffff', '#ffb36b', '#8bf0a8'];

type Spark = { x: number; y: number; vx: number; vy: number; life: number; max: number; colour: string };
type Rocket = { x: number; y: number; vy: number; top: number; colour: string };

/** Fireworks on a full-screen canvas, until `stop` is called. Nothing moves for reduced-motion visitors. */
function fireworks(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d');
  if (!ctx || matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const size = () => {
    canvas.width = canvas.clientWidth * dpr;
    canvas.height = canvas.clientHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  size();
  window.addEventListener('resize', size);

  const rockets: Rocket[] = [];
  const sparks: Spark[] = [];
  let next = 0;
  let frame = 0;
  let last = performance.now();

  const launch = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    rockets.push({
      x: w * (0.12 + Math.random() * 0.76),
      y: h,
      vy: -(h * 0.95 + Math.random() * h * 0.3),
      top: h * (0.12 + Math.random() * 0.3),
      colour: COLOURS[Math.floor(Math.random() * COLOURS.length)],
    });
  };

  const burst = (r: Rocket) => {
    const n = 60 + Math.floor(Math.random() * 40);
    const speed = 140 + Math.random() * 120;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.1;
      const s = speed * (0.55 + Math.random() * 0.45);
      const max = 1.1 + Math.random() * 0.8;
      sparks.push({ x: r.x, y: r.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: max, max, colour: Math.random() < 0.2 ? '#ffffff' : r.colour });
    }
  };

  const tick = (t: number) => {
    const dt = Math.min((t - last) / 1000, 0.05);
    last = t;
    // Fade the last frame instead of clearing it, which leaves short trails.
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(0, 0, canvas.clientWidth, canvas.clientHeight);
    ctx.globalCompositeOperation = 'lighter';

    if (t > next) {
      launch();
      if (Math.random() < 0.35) launch();
      next = t + 450 + Math.random() * 700;
    }

    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.y += r.vy * dt;
      r.vy *= 0.985;
      ctx.fillStyle = r.colour;
      ctx.fillRect(r.x - 1.5, r.y, 3, 10);
      if (r.y <= r.top) {
        burst(r);
        rockets.splice(i, 1);
      }
    }

    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.life -= dt;
      if (s.life <= 0) {
        sparks.splice(i, 1);
        continue;
      }
      s.vx *= 0.975;
      s.vy = s.vy * 0.975 + 90 * dt; // gravity
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      ctx.globalAlpha = Math.max(0, s.life / s.max);
      ctx.fillStyle = s.colour;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);

  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener('resize', size);
  };
}

export function NewYearWelcome() {
  const { t } = useLang();
  const year = useNewYear();
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const key = `edakkom-newyear-${year}`;

  // Once per browser per year, unless previewing with ?newyear=1.
  useEffect(() => {
    if (!year) return;
    const preview = new URLSearchParams(window.location.search).get('newyear') === '1';
    if (!preview && localStorage.getItem(key)) return;
    const id = setTimeout(() => setOpen(true), 600);
    return () => clearTimeout(id);
  }, [year, key]);

  useEffect(() => {
    if (!open || !canvas.current) return;
    const stop = fireworks(canvas.current);
    button.current?.focus();
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    document.addEventListener('keydown', onKey);
    return () => {
      stop();
      document.body.style.overflow = '';
      document.removeEventListener('keydown', onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  function close() {
    localStorage.setItem(key, '1');
    setClosing(true);
    setTimeout(() => setOpen(false), 350);
  }

  if (!open || !year) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="newyear-title"
      onClick={(e) => e.target === e.currentTarget && close()}
      className={`fixed inset-0 z-[60] flex items-center justify-center bg-[#050816]/80 p-4 transition-opacity duration-300 ${closing ? 'opacity-0' : 'ny-fade-in'}`}
    >
      <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 size-full" />

      <div
        className={`ny-card relative w-full max-w-md overflow-hidden rounded-[var(--radius-card)] px-7 pt-10 pb-8 text-center text-ivory shadow-2xl ring-1 ring-white/10 sm:px-10 ${closing ? '' : 'ny-pop'}`}
        style={{ background: 'radial-gradient(ellipse 90% 70% at 50% 0%, #1d2a5c 0%, #0b1230 55%, #070b1d 100%)' }}
      >
        <button
          type="button"
          onClick={close}
          aria-label={t({ en: 'Close', ml: 'അടയ്ക്കുക' })}
          className="absolute top-4 right-4 flex size-9 items-center justify-center rounded-full text-ivory/70 transition-colors hover:bg-white/10 hover:text-ivory"
        >
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>

        <p className="label text-ivory/60">{t({ en: 'Welcome to Edakkom', ml: 'എടക്കോമിലേക്ക് സ്വാഗതം' })}</p>

        <h2 id="newyear-title" className="mt-4">
          <span className="block font-['Yellowtail',cursive] text-[clamp(2.8rem,11vw,3.8rem)] leading-none" style={{ color: GOLD, textShadow: '0 0 28px rgb(246 214 138 / 0.45)' }}>
            {t({ en: 'Happy New Year', ml: 'പുതുവത്സരാശംസകൾ' })}
          </span>
          <span className="ny-year headline mt-3 block text-[clamp(4.5rem,20vw,6.5rem)] leading-none tracking-tight">{year}</span>
        </h2>

        <p className="mx-auto mt-5 max-w-xs leading-relaxed text-ivory/80">
          {t({
            en: 'Wishing every home in Edakkom a year of health, peace and good harvests.',
            ml: 'എടക്കോമിലെ എല്ലാ വീടുകൾക്കും ആരോഗ്യവും സമാധാനവും നല്ല വിളവും നിറഞ്ഞ ഒരു വർഷം ആശംസിക്കുന്നു.',
          })}
        </p>

        <button
          ref={button}
          type="button"
          onClick={close}
          className="mt-8 inline-flex items-center gap-2 rounded-full px-6 py-3 font-medium text-[#1a1203] transition-transform hover:scale-[1.03]"
          style={{ background: GOLD }}
        >
          {t({ en: 'Enter the site', ml: 'സൈറ്റിലേക്ക് കടക്കാം' })} <span aria-hidden>→</span>
        </button>
      </div>
    </div>
  );
}
