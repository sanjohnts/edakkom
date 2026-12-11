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
