import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/**
 * The Supabase client, or null when the site is running without a backend.
 * Every page works with the built-in content in src/data when this is null;
 * submissions and the admin dashboard need it.
 */
export const supabase: SupabaseClient | null = url && key ? createClient(url, key) : null;
export const isBackendConnected = supabase !== null;

export const PHOTO_BUCKET = 'photos';
export const VIDEO_BUCKET = 'videos';

/** Largest upload per kind. Supabase's free plan caps any single file at 50 MB. */
export const MAX_UPLOAD_MB = { image: 10, video: 50 } as const;

function publicUrl(bucket: string, path: string) {
  if (!supabase) return path;
  if (path.startsWith('http') || path.startsWith('/')) return path;
  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}

export const publicPhotoUrl = (path: string) => publicUrl(PHOTO_BUCKET, path);
export const publicVideoUrl = (path: string) => publicUrl(VIDEO_BUCKET, path);
