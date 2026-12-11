import { useEffect, useRef, useState, type PointerEvent } from 'react';

/* ————————————————————————————————————————————————
   Image editor for the admin dashboard: rotate, flip, crop
   (free or fixed ratio) and brightness / contrast / colour.
   The edited picture is saved as a new JPEG; the original
   file is never overwritten.
   ———————————————————————————————————————————————— */

type Crop = { x: number; y: number; w: number; h: number }; // fractions (0–1) of the rotated image
const FULL: Crop = { x: 0, y: 0, w: 1, h: 1 };

const ASPECTS = [
  { label: 'Free', value: 0 },
  { label: '1:1', value: 1 },
  { label: '4:3', value: 4 / 3 },
  { label: '3:2', value: 3 / 2 },
  { label: '16:9', value: 16 / 9 },
  { label: '3:4', value: 3 / 4 },
];

const PREVIEW_MAX = 1100; // px, long edge of the on-screen preview
const OUTPUT_MAX = 2400; // px, long edge of the saved image

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not open this image. HEIC photos from iPhones only open in Safari — try there, or ask for a JPG.'));
    // Cache-buster so a copy cached without CORS headers can't taint the canvas.
    img.src = src.startsWith('http') ? `${src}${src.includes('?') ? '&' : '?'}edit=${Date.now()}` : src;
  });
}

/** Draws the image rotated (degrees, multiple of 90) and optionally mirrored, scaled to fit maxSide. */
function orient(img: HTMLImageElement, rotation: number, flip: boolean, maxSide = Infinity) {
  const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.round(img.naturalWidth * scale);
  const h = Math.round(img.naturalHeight * scale);
  const sideways = rotation % 180 !== 0;
  const c = document.createElement('canvas');
  c.width = sideways ? h : w;
  c.height = sideways ? w : h;
  const ctx = c.getContext('2d')!;
  ctx.translate(c.width / 2, c.height / 2);
  if (flip) ctx.scale(-1, 1);
  ctx.rotate((rotation * Math.PI) / 180);
  ctx.drawImage(img, -w / 2, -h / 2, w, h);
  return c;
}

/** Same maths as the CSS filters brightness() contrast() saturate() used for the preview. */
function applyAdjustments(px: Uint8ClampedArray, brightness: number, contrast: number, saturation: number) {
  const s = saturation;
  const m = [
    0.213 + 0.787 * s, 0.715 - 0.715 * s, 0.072 - 0.072 * s,
    0.213 - 0.213 * s, 0.715 + 0.285 * s, 0.072 - 0.072 * s,
    0.213 - 0.213 * s, 0.715 - 0.715 * s, 0.072 + 0.928 * s,
  ];
  const c255 = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v);
  for (let i = 0; i < px.length; i += 4) {
    let r = c255(px[i] * brightness);
    let g = c255(px[i + 1] * brightness);
    let b = c255(px[i + 2] * brightness);
    r = c255((r - 127.5) * contrast + 127.5);
    g = c255((g - 127.5) * contrast + 127.5);
    b = c255((b - 127.5) * contrast + 127.5);
    px[i] = m[0] * r + m[1] * g + m[2] * b;
    px[i + 1] = m[3] * r + m[4] * g + m[5] * b;
    px[i + 2] = m[6] * r + m[7] * g + m[8] * b;
  }
}

/** Largest centred crop with the given width/height ratio, for an image of size W×H. */
function centredCrop(aspect: number, W: number, H: number): Crop {
  if (!aspect) return FULL;
  const r = W / (H * aspect); // h = w * r (in fractions)
  let w = 1;
  let h = r;
  if (h > 1) {
    h = 1;
    w = 1 / r;
  }
  return { x: (1 - w) / 2, y: (1 - h) / 2, w, h };
}

type Props = {
  src: string;
  onCancel: () => void;
  /** Receives the edited JPEG; should upload it and update the record. */
  onSave: (blob: Blob) => Promise<void>;
};

export function ImageEditor({ src, onCancel, onSave }: Props) {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [loadError, setLoadError] = useState('');
  const [rotation, setRotation] = useState(0);
  const [flip, setFlip] = useState(false);
  const [aspect, setAspect] = useState(0);
  const [crop, setCrop] = useState<Crop>(FULL);
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturation, setSaturation] = useState(100);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const size = useRef({ W: 1, H: 1 });
  const drag = useRef<{ mode: 'new' | 'move'; ax: number; ay: number } | null>(null);

  useEffect(() => {
    loadImage(src).then(setImg, (e: Error) => setLoadError(e.message));
  }, [src]);

  // Redraw the preview whenever the orientation changes.
  useEffect(() => {
    if (!img || !canvasRef.current) return;
    const o = orient(img, rotation, flip, PREVIEW_MAX);
    const c = canvasRef.current;
    c.width = o.width;
    c.height = o.height;
    c.getContext('2d')!.drawImage(o, 0, 0);
    size.current = { W: o.width, H: o.height };
    setCrop(centredCrop(aspect, o.width, o.height));
    // aspect is applied separately by chooseAspect; only orientation resets the crop here
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [img, rotation, flip]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !saving && onCancel();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel, saving]);

  function chooseAspect(value: number) {
    setAspect(value);
    setCrop(centredCrop(value, size.current.W, size.current.H));
  }

  function pointAt(e: PointerEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: clamp01((e.clientX - r.left) / r.width), y: clamp01((e.clientY - r.top) / r.height) };
  }

  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = pointAt(e);
    const inside = p.x > crop.x && p.x < crop.x + crop.w && p.y > crop.y && p.y < crop.y + crop.h;
    const isFull = crop.w > 0.999 && crop.h > 0.999;
    drag.current = inside && !isFull ? { mode: 'move', ax: p.x - crop.x, ay: p.y - crop.y } : { mode: 'new', ax: p.x, ay: p.y };
  }

  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d) return;
    const p = pointAt(e);
    if (d.mode === 'move') {
      setCrop((c) => ({ ...c, x: Math.min(1 - c.w, Math.max(0, p.x - d.ax)), y: Math.min(1 - c.h, Math.max(0, p.y - d.ay)) }));
      return;
    }
    const dx = p.x - d.ax;
    const dy = p.y - d.ay;
    const maxW = dx >= 0 ? 1 - d.ax : d.ax;
    const maxH = dy >= 0 ? 1 - d.ay : d.ay;
    let w = Math.min(Math.abs(dx), maxW);
    let h = Math.min(Math.abs(dy), maxH);
    if (aspect) {
      const r = size.current.W / (size.current.H * aspect); // h = w * r
      w = Math.min(Math.max(Math.abs(dx), Math.abs(dy) / r), maxW);
      h = w * r;
      if (h > maxH) {
        h = maxH;
        w = h / r;
      }
    }
    setCrop({ x: dx >= 0 ? d.ax : d.ax - w, y: dy >= 0 ? d.ay : d.ay - h, w, h });
  }

  function onPointerUp() {
    drag.current = null;
    setCrop((c) => (c.w < 0.02 || c.h < 0.02 ? centredCrop(aspect, size.current.W, size.current.H) : c));
  }

  function reset() {
    setRotation(0);
    setFlip(false);
    setBrightness(100);
    setContrast(100);
    setSaturation(100);
    chooseAspect(0);
  }

  async function save() {
    if (!img) return;
    setSaving(true);
    setSaveError('');
    try {
      const full = orient(img, rotation, flip);
      const sx = Math.round(crop.x * full.width);
      const sy = Math.round(crop.y * full.height);
      const sw = Math.max(1, Math.round(crop.w * full.width));
      const sh = Math.max(1, Math.round(crop.h * full.height));
      const scale = Math.min(1, OUTPUT_MAX / Math.max(sw, sh));
      const out = document.createElement('canvas');
      out.width = Math.round(sw * scale);
      out.height = Math.round(sh * scale);
      const ctx = out.getContext('2d')!;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(full, sx, sy, sw, sh, 0, 0, out.width, out.height);
      if (brightness !== 100 || contrast !== 100 || saturation !== 100) {
        const data = ctx.getImageData(0, 0, out.width, out.height);
        applyAdjustments(data.data, brightness / 100, contrast / 100, saturation / 100);
        ctx.putImageData(data, 0, 0);
      }
      const blob = await new Promise<Blob>((resolve, reject) =>
        out.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not create the image.'))), 'image/jpeg', 0.9),
      );
      await onSave(blob);
    } catch (x) {
      setSaveError(x instanceof Error ? x.message : String(x));
      setSaving(false);
    }
  }

  const btn = 'label rounded-full border px-3 py-1.5 transition-colors';
  const chip = (on: boolean) => `${btn} ${on ? 'border-ink bg-ink text-bone' : 'border-ink/20 hover:border-ink'}`;
  const isFull = crop.w > 0.999 && crop.h > 0.999;
  const sliders = [
    { label: 'Brightness', value: brightness, set: setBrightness, min: 50, max: 150 },
    { label: 'Contrast', value: contrast, set: setContrast, min: 50, max: 150 },
    { label: 'Colour', value: saturation, set: setSaturation, min: 0, max: 200 },
  ];

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-coal/80 p-3 sm:p-6" role="dialog" aria-modal aria-label="Edit image">
      <div className="grid max-h-full w-full max-w-6xl gap-6 overflow-y-auto rounded-2xl bg-bone p-5 lg:grid-cols-[1fr_280px]">
        <div className="flex min-h-[40vh] items-center justify-center rounded-xl bg-coal/90 p-3">
          {loadError ? (
            <p className="max-w-sm text-center text-sm text-bone">{loadError}</p>
          ) : !img ? (
            <p className="label text-bone/70">Loading…</p>
          ) : (
            <div
              className="relative inline-block cursor-crosshair touch-none select-none overflow-hidden"
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
            >
              <canvas
                ref={canvasRef}
                className="block max-h-[70vh] max-w-full"
                style={{ filter: `brightness(${brightness / 100}) contrast(${contrast / 100}) saturate(${saturation / 100})` }}
              />
              {!isFull && (
                <div
                  className="pointer-events-none absolute cursor-move border-2 border-white shadow-[0_0_0_9999px_rgba(0,0,0,0.55)]"
                  style={{ left: `${crop.x * 100}%`, top: `${crop.y * 100}%`, width: `${crop.w * 100}%`, height: `${crop.h * 100}%` }}
                >
                  <div className="absolute inset-0 grid grid-cols-3 grid-rows-3">
                    {Array.from({ length: 9 }, (_, i) => <span key={i} className="border border-white/25" />)}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="space-y-6 text-sm">
          <div>
            <p className="headline text-2xl">Edit image</p>
            <p className="mt-1 text-xs text-ink-faint">Drag on the picture to crop; drag inside the box to move it. A new copy is saved — the original file is kept.</p>
          </div>

          <div>
            <p className="label text-ink-faint">Rotate & flip</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" onClick={() => setRotation((r) => (r + 270) % 360)} className={chip(false)}>Rotate left</button>
              <button type="button" onClick={() => setRotation((r) => (r + 90) % 360)} className={chip(false)}>Rotate right</button>
              <button type="button" onClick={() => setFlip((f) => !f)} className={chip(flip)}>Mirror</button>
            </div>
          </div>

          <div>
            <p className="label text-ink-faint">Crop</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {ASPECTS.map((a) => (
                <button type="button" key={a.label} onClick={() => chooseAspect(a.value)} className={chip(aspect === a.value)}>{a.label}</button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            {sliders.map((s) => (
              <label key={s.label} className="block">
                <span className="label flex justify-between text-ink-faint">
                  {s.label} <span>{s.value}%</span>
                </span>
                <input type="range" min={s.min} max={s.max} value={s.value} onChange={(e) => s.set(Number(e.target.value))} className="mt-1 w-full accent-ink" />
              </label>
            ))}
          </div>

          {saveError && <p className="rounded-xl bg-laterite/10 p-3 text-laterite">{saveError}</p>}

          <div className="flex flex-wrap gap-2 border-t border-ink/15 pt-5">
            <button type="button" disabled={!img || saving} onClick={save} className={`${btn} border-coal bg-coal text-bone disabled:opacity-40`}>
              {saving ? 'Saving…' : 'Save copy ↗'}
            </button>
            <button type="button" disabled={saving} onClick={reset} className={chip(false)}>Reset</button>
            <button type="button" disabled={saving} onClick={onCancel} className={chip(false)}>Cancel</button>
          </div>
        </div>
      </div>
    </div>
  );
}
