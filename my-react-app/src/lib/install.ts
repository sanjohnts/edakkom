// "Install the app" support. Chrome/Edge/Android fire `beforeinstallprompt`
// once the site is installable; we keep that event so our own button can show
// the install dialog later. iPhones have no such event: there the visitor adds
// the site from Safari's Share menu, so we show them the steps instead.
import { useEffect, useState } from 'react';

type PromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> };

let deferred: PromptEvent | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

/** Call once at startup (main.tsx), before the event can fire. */
export function setupInstall() {
  if (typeof window === 'undefined') return;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault(); // keep it for our own button
    deferred = e as PromptEvent;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    notify();
  });
  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}), { once: true });
  }
}

function isStandalone() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function isIos() {
  const ua = navigator.userAgent;
  return /iphone|ipad|ipod/i.test(ua) || (ua.includes('Macintosh') && navigator.maxTouchPoints > 1);
}

/**
 * mode: 'prompt' (browser can install now), 'ios' (show Share → Add to Home
 * Screen steps) or null (already installed, or not offered by this browser).
 */
export function useInstall() {
  const [, force] = useState(0);
  const [ready, setReady] = useState(false); // false during prerender/hydration
  useEffect(() => {
    setReady(true);
    const l = () => force((n) => n + 1);
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, []);

  let mode: 'prompt' | 'ios' | null = null;
  if (ready && !isStandalone()) mode = deferred ? 'prompt' : isIos() ? 'ios' : null;

  async function install() {
    if (!deferred) return;
    const e = deferred;
    deferred = null;
    await e.prompt();
    await e.userChoice.catch(() => undefined);
    notify();
  }
  return { mode, install };
}
