import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { publicPhotoUrl, publicVideoUrl } from '../lib/supabase';
import { sampleClient, sampleFiles } from './sample';

/** Set by vite.config.ts from SUPABASE_SERVICE_ROLE_KEY, on the dev server only. */
declare const __ADMIN_KEY__: string;

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;

/**
 * The admin page's database client. It uses the service-role key, which skips
 * row level security, so no sign-in is needed. It exists only on the local dev
 * server: the published site has no /admin page and never contains the key.
 */
const real: SupabaseClient | null =
  import.meta.env.DEV && url && __ADMIN_KEY__
    ? createClient(url, __ADMIN_KEY__, { auth: { persistSession: false, autoRefreshToken: false, storageKey: 'edakkom-admin' } })
    : null;

/** /admin?sample shows the dashboard with sample data (nothing is saved). */
export const isSample = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('sample');
export const hasRealDb = real !== null;
export const db: SupabaseClient | null = isSample ? sampleClient : real;

/** File URLs that also work for sample data and sample uploads. */
const local = (p: string) => sampleFiles.get(p) ?? (/^(data|blob):/.test(p) ? p : null);
export const photoUrl = (p: string) => local(p) ?? publicPhotoUrl(p);
export const videoUrl = (p: string) => local(p) ?? publicVideoUrl(p);
