import { useEffect, useSyncExternalStore } from 'react';
import { christmasStart } from './season';

/*
 * The Christmas countdown's ticking clock sound.
 *
 * On by default while a countdown is on screen. Browsers only let a page play
 * sound once the visitor has interacted with it, so the ticking starts the
 * moment the browser allows: at once where it already does, otherwise on the
 * visitor's first tap, click or key press anywhere on the page. The speaker
 * button mutes it, and a visitor who mutes stays muted on later visits.
 * One shared switch, so the hero banner and the Christmas card can both show
 * the button without ever playing twice.
 *
 * The sound is a recorded clock (public/sounds/clock-tick-dragon.m4a,
 * "Clock ticking SFX" by Dragon Studio on Pixabay): 7.7 seconds with a tick
 * exactly every second from 0.72 s. Six of those seconds are looped with Web
 * Audio, which loops without a gap, and each start is timed so a tick lands
 * just as the clock's seconds change on screen.
 *
 * It goes quiet while the tab is hidden, once Christmas Day starts, and when
 * the visitor leaves the page (no countdown left on screen).
 */

const SRC = '/sounds/clock-tick-dragon.m4a';
const FIRST_TICK = 0.72; // seconds into the file of its first tick
const LOOP_START = FIRST_TICK - 0.02; // loop from just before a tick…
const LOOP_END = LOOP_START + 6; // …for six whole ticks
const VOLUME = 0.6;
const KEY = 'edakkom-xmas-tick'; // "off" once the visitor has muted it
const UNLOCK = ['pointerdown', 'keydown', 'touchend'] as const;

let wanted: boolean | null = null; // read from storage on first use
let active = false; // a countdown is on screen, so sound may play
let ctx: AudioContext | null = null;
let out: GainNode | null = null;
let buffer: Promise<AudioBuffer | null> | null = null;
let source: AudioBufferSourceNode | null = null;
let endTimer: number | undefined;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

function isWanted() {
  if (wanted === null) {
    try {
      wanted = localStorage.getItem(KEY) !== 'off';
    } catch {
      wanted = true;
    }
  }
  return wanted;
}

function remember(on: boolean) {
  wanted = on;
  try {
    if (on) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, 'off');
  } catch {
    /* private mode: just for this visit */
  }
}

function load(c: AudioContext) {
  buffer ??= fetch(SRC)
    .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
    .then((data) => c.decodeAudioData(data))
    .catch(() => null);
  return buffer;
}

const audible = () => active && !!wanted && !document.hidden && ctx?.state === 'running';

/** Start the recording so its next tick lands as the clock's next second begins. */
async function play() {
  if (!ctx || !out) return;
  const buf = await load(ctx);
  if (!buf || !audible() || source) return; // not loaded, muted, hidden, locked or already playing
  const s = ctx.createBufferSource();
  s.buffer = buf;
  s.loop = true;
  s.loopStart = LOOP_START;
  s.loopEnd = Math.min(LOOP_END, buf.duration);
  s.connect(out);
  // x seconds into the current second, the next tick (at FIRST_TICK + 1) is 1 - x away.
  s.start(0, FIRST_TICK + (Date.now() % 1000) / 1000);
  source = s;
}

function silence() {
  try {
    source?.stop();
  } catch {
    /* already stopped */
  }
  source?.disconnect();
  source = null;
}

/** Resume audio (allowed inside a tap or key press) and play if it should. */
async function wake() {
  if (!ctx || !active || !isWanted()) return;
  try {
    await ctx.resume();
  } catch {
    /* still locked */
  }
  if (ctx.state === 'running') {
    UNLOCK.forEach((e) => window.removeEventListener(e, onFirstInput, true));
    void play();
  }
}

function onFirstInput(e: Event) {
  // A first tap on the mute button itself should not start the sound for a moment.
  if ((e.target as Element | null)?.closest?.('[data-tick-button]')) return;
  void wake();
}

function onVisibility() {
  if (document.hidden) silence();
  else void play(); // back in step with the clock, from the current second
}

/** A countdown is on screen: get ready to tick, and tick as soon as the browser allows. */
function arm() {
  const msLeft = christmasStart(new Date()) - Date.now();
  if (msLeft <= 0) return;
  const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return;
  active = true;
  if (!ctx) {
    ctx = new Ctx();
    out = ctx.createGain();
    out.gain.value = VOLUME;
    out.connect(ctx.destination);
  }
  void load(ctx); // fetch the file now, so the first tap ticks straight away
  document.addEventListener('visibilitychange', onVisibility);
  UNLOCK.forEach((e) => window.addEventListener(e, onFirstInput, true));
  endTimer = window.setTimeout(disarm, Math.min(msLeft, 2_147_000_000));
  void wake();
}

/** No countdown on screen (or Christmas has come): go quiet and stop listening. */
function disarm() {
  active = false;
  silence();
  window.clearTimeout(endTimer);
  document.removeEventListener('visibilitychange', onVisibility);
  UNLOCK.forEach((e) => window.removeEventListener(e, onFirstInput, true));
  void ctx?.suspend();
}

/** The speaker button: mute, or unmute (which also unlocks sound, being a tap). */
export function toggleTick() {
  if (isWanted()) {
    remember(false);
    silence();
  } else {
    remember(true);
    void wake();
  }
  emit();
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

let mounted = 0;

/** Whether the countdown's ticking is on (not muted), and the switch. */
export function useTickSound() {
  useEffect(() => {
    if (mounted++ === 0) arm();
    emit(); // the stored choice is only known in the browser
    return () => {
      if (--mounted === 0) disarm();
    };
  }, []);
  return [useSyncExternalStore(subscribe, () => wanted ?? false, () => false), toggleTick] as const;
}

// While editing (Vite hot reload), stop this copy's sound before the new code takes over.
import.meta.hot?.dispose(() => {
  disarm();
  void ctx?.close();
});
