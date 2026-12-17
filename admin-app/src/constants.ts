export const CATEGORIES = [
  { id: 'historical', label: { en: 'Historical' } },
  { id: 'village', label: { en: 'Village' } },
  { id: 'education', label: { en: 'Education' } },
  { id: 'religious', label: { en: 'Religious' } },
  { id: 'festivals', label: { en: 'Festivals' } },
  { id: 'people', label: { en: 'People' } },
  { id: 'development', label: { en: 'Development' } },
  { id: 'nature', label: { en: 'Nature' } },
] as const;

export type ContestCategory = 'tree' | 'crib';

export const CONTEST_CATEGORIES: { id: ContestCategory; label: { en: string } }[] = [
  { id: 'tree', label: { en: 'Christmas tree' } },
  { id: 'crib', label: { en: 'Pulkoodu' } },
];

export const categoryLabel = (c: ContestCategory) => CONTEST_CATEGORIES.find((x) => x.id === c)!.label;

export type ContestEntry = {
  id: string;
  created_at: string;
  category: ContestCategory;
  title: string;
  description: string | null;
  name: string;
  phone: string;
  place: string;
  photo_paths: string[];
  video_path: string | null;
  status: 'pending' | 'approved' | 'rejected';
  score: number | null;
  prize: 1 | 2 | null;
};

export type ContestSettings = { entries_close: string; votes_close: string; results_published: boolean; auto_approve?: boolean };

export function peoplesChoice<T extends { category: ContestCategory; votes: number; created_at: string }>(list: T[], cat: ContestCategory) {
  return list
    .filter((e) => e.category === cat && e.votes > 0)
    .sort((a, b) => b.votes - a.votes || a.created_at.localeCompare(b.created_at))[0];
}
