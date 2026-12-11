import type { L } from '../lib/i18n';

/**
 * The Christmas contest: best Christmas tree and best pulkoodu (crib).
 * Edit the prizes here. The dates shown before the backend answers come from
 * here too; the real deadlines are in Supabase (contest_settings).
 */
export type ContestCategory = 'tree' | 'crib';

export const CONTEST = {
  year: 2026,
  entriesClose: '2026-12-24T23:59:00+05:30',
  resultsDay: { en: '27 December', ml: 'ഡിസംബർ 27' } as L,
  closeLabel: { en: '24 Dec, 11:59 pm', ml: 'ഡിസം. 24, രാത്രി 11:59' } as L,
  maxPhotos: 3,
};

export const CONTEST_CATEGORIES: { id: ContestCategory; label: L }[] = [
  { id: 'tree', label: { en: 'Christmas tree', ml: 'ക്രിസ്മസ് ട്രീ' } },
  { id: 'crib', label: { en: 'Pulkoodu', ml: 'പുൽക്കൂട്' } },
];

export const categoryLabel = (c: ContestCategory) => CONTEST_CATEGORIES.find((x) => x.id === c)!.label;

/**
 * The three prizes in each category. The gifts are a surprise, so the page
 * shows a gift box picture instead of saying what they are; the box colour
 * marks the prize. Add `gift` text to a prize to name it after all.
 */
export type Prize = { title: L; colour: 'red' | 'green' | 'blue'; gift?: L };
const TIERS: Prize[] = [
  { title: { en: "Judges' first prize", ml: 'വിധികർത്താക്കളുടെ ഒന്നാം സമ്മാനം' }, colour: 'red' },
  { title: { en: "Judges' second prize", ml: 'വിധികർത്താക്കളുടെ രണ്ടാം സമ്മാനം' }, colour: 'green' },
  { title: { en: "People's choice (most votes)", ml: 'ജനപ്രിയ സമ്മാനം (ഏറ്റവും കൂടുതൽ വോട്ട്)' }, colour: 'blue' },
];
export const PRIZES: Record<ContestCategory, Prize[]> = { tree: TIERS, crib: TIERS };
