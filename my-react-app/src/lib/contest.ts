import { CONTEST, type ContestCategory } from '../data/contest';
import { apiFetch, clearToken, getToken, isBackendConnected, MAX_UPLOAD_MB, uploadToCloudinary, type AuthUser } from './api';

export type PublicEntry = {
  id: string;
  created_at: string;
  category: ContestCategory;
  title: string;
  description: string | null;
  name: string;
  place: string;
  photo_paths: string[];
  video_path: string | null;
  votes: number;
  prize: 1 | 2 | null;
};

export type ContestEntry = Omit<PublicEntry, 'votes' | 'prize'> & {
  phone: string;
  status: 'pending' | 'approved' | 'rejected';
  score: number | null;
  prize: 1 | 2 | null;
};

export type ContestSettings = { entries_close: string; votes_close: string; results_published: boolean; auto_approve?: boolean };

export const DEFAULT_SETTINGS: ContestSettings = {
  entries_close: CONTEST.entriesClose,
  votes_close: CONTEST.entriesClose,
  results_published: false,
};

export type MyVotes = Partial<Record<ContestCategory, string>>;

export async function loadSettings(): Promise<ContestSettings> {
  if (!isBackendConnected) return DEFAULT_SETTINGS;
  try {
    return await apiFetch<ContestSettings>('/api/contest/settings');
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function loadPublicEntries(): Promise<PublicEntry[]> {
  if (!isBackendConnected) return [];
  return apiFetch<PublicEntry[]>('/api/contest/entries');
}

/* ——— The visitor's own entries, remembered in this browser until they are approved ——— */
const MINE_KEY = 'edakkom-my-entries';

function readMine(): PublicEntry[] {
  try {
    const v = JSON.parse(localStorage.getItem(MINE_KEY) ?? '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

function writeMine(list: PublicEntry[]) {
  try {
    localStorage.setItem(MINE_KEY, JSON.stringify(list.slice(0, 20)));
  } catch {
    /* storage is off: the entry still reached the server */
  }
}

/** This visitor's entries still waiting for approval; ones since approved, rejected or deleted are dropped. */
export async function loadMyWaiting(): Promise<PublicEntry[]> {
  const mine = readMine();
  if (!isBackendConnected || !mine.length) return [];
  try {
    const waiting = await apiFetch<string[]>(`/api/contest/waiting?ids=${mine.map((e) => e.id).join(',')}`);
    const left = mine.filter((e) => waiting.includes(e.id));
    writeMine(left);
    return left;
  } catch {
    return mine;
  }
}

export function peoplesChoice<T extends { category: ContestCategory; votes: number; created_at: string }>(list: T[], cat: ContestCategory) {
  return list
    .filter((e) => e.category === cat && e.votes > 0)
    .sort((a, b) => b.votes - a.votes || a.created_at.localeCompare(b.created_at))[0];
}

/* ——— Voting ——— */
export type Voter = { email: string; name: string };

export async function loadVoter(): Promise<Voter | null> {
  if (!isBackendConnected || !getToken()) return null;
  try {
    const { user } = await apiFetch<{ user: AuthUser }>('/api/auth/me');
    return { email: user.email, name: user.name };
  } catch {
    return null;
  }
}

export async function loadMyVotes(): Promise<MyVotes> {
  if (!isBackendConnected || !getToken()) return {};
  try {
    return await apiFetch<MyVotes>('/api/contest/my-votes');
  } catch {
    return {};
  }
}

export async function signOutVoter() {
  clearToken();
}

export async function castVote(entryId: string) {
  if (!isBackendConnected) throw new Error('Not connected');
  await apiFetch('/api/contest/vote', { method: 'POST', body: JSON.stringify({ entryId }) });
}

export async function removeVote(cat: ContestCategory) {
  if (!isBackendConnected) throw new Error('Not connected');
  await apiFetch(`/api/contest/vote/${cat}`, { method: 'DELETE' });
}

/* ——— Entering ——— */
export type NewEntry = {
  category: ContestCategory;
  title: string;
  description: string;
  name: string;
  phone: string;
  place: string;
  language: string;
  photos: File[];
  video: File | null;
};

const MB = 1024 * 1024;

export function checkFiles(photos: File[], video: File | null) {
  if (!photos.length) return 'no-photo';
  if (photos.length > CONTEST.maxPhotos) return 'too-many';
  if (photos.some((f) => !f.type.startsWith('image/') || f.size > MAX_UPLOAD_MB.image * MB)) return 'photo-size';
  if (video && (!video.type.startsWith('video/') || video.size > MAX_UPLOAD_MB.video * MB)) return 'video-size';
  return null;
}

export async function submitEntry(e: NewEntry, onStep?: (done: number, total: number) => void) {
  if (!isBackendConnected) throw new Error('Not connected');
  const total = e.photos.length + (e.video ? 1 : 0);
  let done = 0;
  const photo_paths: string[] = [];
  const photo_public_ids: string[] = [];
  for (const f of e.photos) {
    const up = await uploadToCloudinary(f, 'edakkom/contest');
    photo_paths.push(up.url);
    photo_public_ids.push(up.publicId);
    onStep?.(++done, total);
  }
  const videoUp = e.video ? await uploadToCloudinary(e.video, 'edakkom/contest') : null;
  if (e.video) onStep?.(++done, total);

  const saved = await apiFetch<{ id: string; status: ContestEntry['status'] }>('/api/contest/entries', {
    method: 'POST',
    body: JSON.stringify({
      category: e.category,
      title: e.title,
      description: e.description || null,
      name: e.name,
      phone: e.phone,
      place: e.place,
      photo_paths,
      photo_public_ids,
      video_path: videoUp?.url ?? null,
      video_public_id: videoUp?.publicId ?? null,
      language: e.language,
    }),
  });
  if (saved.status === 'pending') {
    const own: PublicEntry = {
      id: saved.id, created_at: new Date().toISOString(), category: e.category, title: e.title, description: e.description || null,
      name: e.name, place: e.place, photo_paths, video_path: videoUp?.url ?? null, votes: 0, prize: null,
    };
    writeMine([own, ...readMine()]);
  }
  return saved.status;
}
