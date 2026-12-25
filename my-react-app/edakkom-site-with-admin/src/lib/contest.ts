import { CONTEST, type ContestCategory } from '../data/contest';
import { MAX_UPLOAD_MB, PHOTO_BUCKET, supabase, VIDEO_BUCKET } from './supabase';

/** An approved entry as visitors see it (the contest_entries_public view). */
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

/** A full entry as judges see it (the contest_entries table). */
export type ContestEntry = Omit<PublicEntry, 'votes' | 'prize'> & {
  phone: string;
  status: 'pending' | 'approved' | 'rejected';
  score: number | null;
  prize: 1 | 2 | null;
};

export type ContestSettings = { entries_close: string; votes_close: string; results_published: boolean };

export const DEFAULT_SETTINGS: ContestSettings = {
  entries_close: CONTEST.entriesClose,
  votes_close: CONTEST.entriesClose,
  results_published: false,
};

export type MyVotes = Partial<Record<ContestCategory, string>>;

export async function loadSettings(): Promise<ContestSettings> {
  if (!supabase) return DEFAULT_SETTINGS;
  const { data } = await supabase.from('contest_settings').select('entries_close, votes_close, results_published').eq('id', 1).maybeSingle();
  return (data as ContestSettings | null) ?? DEFAULT_SETTINGS;
}

export async function loadPublicEntries(): Promise<PublicEntry[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.from('contest_entries_public').select('*').order('votes', { ascending: false });
  if (error) throw error;
  return (data as PublicEntry[]) ?? [];
}

/** The entry with the most votes in a category (ties go to the earlier entry). */
export function peoplesChoice<T extends { category: ContestCategory; votes: number; created_at: string }>(list: T[], cat: ContestCategory) {
  return list
    .filter((e) => e.category === cat && e.votes > 0)
    .sort((a, b) => b.votes - a.votes || a.created_at.localeCompare(b.created_at))[0];
}

/* ——— Voting ——— */

/** The Google account a visitor votes with; anonymous sessions do not count. */
export type Voter = { email: string; name: string };

export async function loadVoter(): Promise<Voter | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  const u = data.session?.user;
  if (!u || u.is_anonymous) return null;
  const m = u.user_metadata ?? {};
  return { email: u.email ?? '', name: (m.full_name as string) || (m.name as string) || u.email || '' };
}

/** The visitor's votes, if they are signed in with Google. */
export async function loadMyVotes(): Promise<MyVotes> {
  if (!supabase) return {};
  const { data: s } = await supabase.auth.getSession();
  if (!s.session || s.session.user.is_anonymous) return {};
  const { data } = await supabase.from('contest_votes').select('category, entry_id').eq('voter', s.session.user.id);
  const out: MyVotes = {};
  for (const r of (data ?? []) as { category: ContestCategory; entry_id: string }[]) out[r.category] = r.entry_id;
  return out;
}

/** The entry a visitor tapped Vote on before going to Google; cast once they are back. */
const PENDING_VOTE = 'contest-pending-vote';
export const takePendingVote = () => {
  const id = sessionStorage.getItem(PENDING_VOTE);
  sessionStorage.removeItem(PENDING_VOTE);
  return id;
};

/** Sends the visitor to Google and back to the entries; `entryId` is voted for on return. */
export async function signInWithGoogle(entryId?: string) {
  if (!supabase) throw new Error('Not connected');
  if (entryId) sessionStorage.setItem(PENDING_VOTE, entryId);
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: `${window.location.origin}/christmas-contest` },
  });
  if (error) {
    sessionStorage.removeItem(PENDING_VOTE);
    throw new Error('Google sign-in is not switched on yet. Please try again later.');
  }
}

export async function signOutVoter() {
  await supabase?.auth.signOut();
}

export async function castVote(entryId: string) {
  if (!supabase) throw new Error('Not connected');
  const { error } = await supabase.rpc('contest_vote', { entry: entryId });
  if (error) throw error;
}

export async function removeVote(cat: ContestCategory) {
  if (!supabase) throw new Error('Not connected');
  const { error } = await supabase.rpc('contest_unvote', { cat });
  if (error) throw error;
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

/** Checks sizes before anything is uploaded; returns a problem in English, or null. */
export function checkFiles(photos: File[], video: File | null) {
  if (!photos.length) return 'no-photo';
  if (photos.length > CONTEST.maxPhotos) return 'too-many';
  if (photos.some((f) => !f.type.startsWith('image/') || f.size > MAX_UPLOAD_MB.image * MB)) return 'photo-size';
  if (!video) return 'no-video';
  if (!video.type.startsWith('video/') || video.size > MAX_UPLOAD_MB.video * MB) return 'video-size';
  return null;
}

async function upload(file: File, bucket: string) {
  const ext = file.name.split('.').pop()?.toLowerCase() || (bucket === VIDEO_BUCKET ? 'mp4' : 'jpg');
  const path = `submissions/contest/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase!.storage.from(bucket).upload(path, file, { contentType: file.type });
  if (error) throw error;
  return path;
}

export async function submitEntry(e: NewEntry, onStep?: (done: number, total: number) => void) {
  if (!supabase) throw new Error('Not connected');
  const total = e.photos.length + (e.video ? 1 : 0);
  let done = 0;
  const photo_paths: string[] = [];
  for (const f of e.photos) {
    photo_paths.push(await upload(f, PHOTO_BUCKET));
    onStep?.(++done, total);
  }
  const video_path = e.video ? await upload(e.video, VIDEO_BUCKET) : null;
  if (e.video) onStep?.(++done, total);
  const { error } = await supabase.from('contest_entries').insert({
    category: e.category,
    title: e.title,
    description: e.description || null,
    name: e.name,
    phone: e.phone,
    place: e.place,
    photo_paths,
    video_path,
    language: e.language,
  });
  if (error) throw error;
}
