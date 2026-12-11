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
