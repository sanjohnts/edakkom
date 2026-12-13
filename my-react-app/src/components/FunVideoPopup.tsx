import { useEffect, useRef, useState } from 'react';
import { useLang } from '../lib/i18n';

/*
 * Fun video popup.
 *
 * Plays a short vertical video over the page once per browser. The close
 * button only appears when the video has finished (or after MAX_WAIT seconds,
 * in case it cannot play), so visitors watch it but are never stuck.
 *
 * To use: put the video at public/videos/fun-popup.mp4. If that file is not
 * there, the popup never shows. Delete the file to turn it off.
 * ?fun=1 shows it every time (for previewing).
 */

const SRC = '/videos/fun-popup.mp4';
const KEY = 'edakkom-fun-popup';
const MAX_WAIT = 60; // seconds

export function FunVideoPopup() {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const [canClose, setCanClose] = useState(false);
  const [muted, setMuted] = useState(true);
  const [src, setSrc] = useState(SRC);
  const [needsPick, setNeedsPick] = useState(false); // preview with no site video: let the viewer choose one
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const preview = new URLSearchParams(window.location.search).get('fun') === '1';
    try {
      if (!preview && localStorage.getItem(KEY) === '1') return;
    } catch {
      /* ignore */
    }
    let cancelled = false;
    // Only show if the video file exists.
    fetch(SRC, { method: 'HEAD' })
      .then((r) => {
        const type = r.headers.get('content-type') ?? '';
        if (cancelled) return;
        if (!r.ok || !type.startsWith('video/')) {
          // No site video. With ?fun=1, open anyway and let the viewer pick a
          // video from their own device (it plays only in their browser).
          if (preview) {
            setNeedsPick(true);
            setOpen(true);
          }
          return;
        }
        setOpen(true);
        try {
          if (!preview) localStorage.setItem(KEY, '1');
        } catch {
          /* ignore */
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = 'hidden';
    const timer = window.setTimeout(() => setCanClose(true), MAX_WAIT * 1000);
    return () => {
      document.body.style.overflow = '';
      window.clearTimeout(timer);
    };
  }, [open]);

  useEffect(() => {
    if (!open || !canClose) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, canClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[65] flex items-center justify-center bg-coal/85 p-4" role="dialog" aria-modal="true" aria-label="Video">
      <div className="install-sheet-in relative w-full max-w-[360px]">
        {needsPick ? (
          <label className="flex aspect-[9/16] w-full cursor-pointer flex-col items-center justify-center gap-3 rounded-[var(--radius-card)] border-2 border-dashed border-ivory/40 bg-black/40 p-6 text-center text-ivory">
            <span className="text-4xl">🎬</span>
            <span className="text-base font-medium">{t({ en: 'Choose a video', ml: 'ഒരു വീഡിയോ തിരഞ്ഞെടുക്കൂ' })}</span>
            <span className="text-xs text-ivory/70">{t({ en: 'Plays only on this device — nothing is uploaded.', ml: 'ഈ ഉപകരണത്തിൽ മാത്രം — ഒന്നും അപ്‌ലോഡ് ചെയ്യില്ല.' })}</span>
            <input
              type="file"
              accept="video/*"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                setSrc(URL.createObjectURL(f));
                setNeedsPick(false);
                setCanClose(false);
              }}
            />
          </label>
        ) : (
        <video
          ref={video}
          src={src}
          autoPlay
          muted={muted}
          playsInline
          onEnded={() => setCanClose(true)}
          onError={() => setCanClose(true)}
          className="aspect-[9/16] w-full rounded-[var(--radius-card)] bg-black object-cover shadow-2xl"
        />
        )}
        {muted && !needsPick && (
          <button
            type="button"
            onClick={() => {
              setMuted(false);
              video.current?.play().catch(() => {});
            }}
            className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-ivory px-5 py-2.5 text-sm font-medium text-coal shadow-lg"
          >
            🔊 {t({ en: 'Tap for sound', ml: 'ശബ്ദത്തിന് ടാപ്പ് ചെയ്യൂ' })}
          </button>
        )}
        {canClose || needsPick ? (
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="absolute -top-3 -right-3 flex size-10 items-center justify-center rounded-full bg-ivory text-coal shadow-lg"
            aria-label={t({ en: 'Close', ml: 'അടയ്ക്കുക' })}
          >
            ✕
          </button>
        ) : (
          <span className="absolute top-3 right-3 rounded-full bg-black/60 px-3 py-1 text-xs text-ivory">
            {t({ en: 'Watch till the end 😄', ml: 'അവസാനം വരെ കാണൂ 😄' })}
          </span>
        )}
      </div>
    </div>
  );
}
