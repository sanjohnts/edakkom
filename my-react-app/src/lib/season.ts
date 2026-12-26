import { useEffect, useState } from 'react';

/** Christmas season on the site: 1 December to 6 January (Epiphany). */
export function isChristmasSeason(d: Date) {
  return d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 6);
}

/**
 * Today's date while it is Christmas season, otherwise null.
 *
 * Decided in the browser after the page loads, never in the prerendered HTML:
 * the HTML is built once, so a build made in December would otherwise keep
 * showing Christmas into February. Add ?xmas=1 to a URL to preview the
 * Christmas look at any time of year, or ?xmas=0 to hide it.
 */
export function useChristmas(): Date | null {
  const [today, setToday] = useState<Date | null>(null);
  useEffect(() => {
    const now = new Date();
    const force = new URLSearchParams(window.location.search).get('xmas');
    const on = force === '1' ? true : force === '0' ? false : isChristmasSeason(now);
    setToday(on ? now : null);
  }, []);
  return today;
}

/** Whole days from `now` to this season's 25 December (negative after it). */
export function daysToChristmas(now: Date) {
  const year = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((Date.UTC(year, 11, 25) - today) / 86_400_000);
}

/** Midnight starting this season's 25 December, in the visitor's own time zone. */
export function christmasStart(now: Date) {
  const year = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
  return new Date(year, 11, 25).getTime();
}

export type CountdownKind = 'christmas' | 'newyear';

/**
 * What the countdown counts to: Christmas until Christmas Day starts, then
 * midnight on 1 January, in the visitor's own time zone. In January both have
 * passed, so the time left is zero or less.
 */
export function countdownTarget(now: Date): { kind: CountdownKind; at: number } {
  const xmas = christmasStart(now);
  if (now.getTime() < xmas) return { kind: 'christmas', at: xmas };
  return { kind: 'newyear', at: new Date(newYearOf(now), 0, 1).getTime() };
}

/**
 * Milliseconds to Christmas, then to the New Year, updated every second until
 * the New Year arrives. At midnight on 25 December it switches over by itself.
 * `start` is the date useChristmas gave, so it only runs in the browser.
 */
export function useSeasonCountdown(start: Date) {
  const [now, setNow] = useState(() => start.getTime());
  const { kind, at } = countdownTarget(new Date(now));
  const ms = at - now;
  const running = ms > 0;
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [running]);
  return { ms, kind, now: new Date(now) };
}

/** Days, hours, minutes and seconds in `ms`. */
export function splitTime(ms: number): [number, number, number, number] {
  const s = Math.max(0, Math.floor(ms / 1000));
  return [Math.floor(s / 86_400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60];
}

/** New Year on the site: 31 December to 7 January. */
export function isNewYearSeason(d: Date) {
  return (d.getMonth() === 11 && d.getDate() === 31) || (d.getMonth() === 0 && d.getDate() <= 7);
}

/** The year being welcomed: next year on 31 December, this year in January. */
export const newYearOf = (d: Date) => (d.getMonth() === 11 ? d.getFullYear() + 1 : d.getFullYear());

/**
 * The year to welcome while it is New Year season, otherwise null. Decided in
 * the browser, like useChristmas. Add ?newyear=1 to a URL to preview it at any
 * time of year (as next 1 January), or ?newyear=0 to hide it.
 */
export function useNewYear(): number | null {
  const [year, setYear] = useState<number | null>(null);
  useEffect(() => {
    const now = new Date();
    const force = new URLSearchParams(window.location.search).get('newyear');
    if (force === '1') setYear(now.getMonth() === 0 ? now.getFullYear() : now.getFullYear() + 1);
    else if (force !== '0' && isNewYearSeason(now)) setYear(newYearOf(now));
  }, []);
  return year;
}
