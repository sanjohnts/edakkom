const rawUrl = (import.meta.env.VITE_API_URL as string | undefined)?.trim() ?? '';
export const API_URL = rawUrl.replace(/\/+$/, '');
export const isBackendConnected = API_URL.length > 0;
export const GOOGLE_CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim() ?? '';

export const MAX_UPLOAD_MB = { image: 10, video: 50 } as const;

const TOKEN_KEY = 'edakkom-auth-token';

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(TOKEN_KEY);
}

/** Fired on window whenever someone signs in or out, so every part of the page can update. */
export const AUTH_EVENT = 'edakkom-auth';

export function setToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
  window.dispatchEvent(new Event(AUTH_EVENT));
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
  window.dispatchEvent(new Event(AUTH_EVENT));
}

export type AuthUser = { id: string; email: string; name: string; role: 'admin' | 'user'; avatar?: string };

export async function apiFetch<T = unknown>(path: string, init: RequestInit = {}): Promise<T> {
  if (!API_URL) throw new Error('Backend is not connected');
  const token = getToken();
  const headers = new Headers(init.headers);
  if (!headers.has('Content-Type') && init.body && !(init.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) headers.set('Authorization', `Bearer ${token}`);

  // Never reuse a saved reply: www and admin share the browser's cache, and a reply saved by one is refused on the other (CORS).
  const options: RequestInit = { cache: 'no-store', ...init, headers };
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, options).catch(async (e) => {
      // A server that was asleep can drop the first request: try reading once more.
      if ((init.method ?? 'GET').toUpperCase() !== 'GET') throw e;
      await new Promise((r) => setTimeout(r, 1200));
      return fetch(`${API_URL}${path}`, options);
    });
  } catch {
    // The browser's own "Failed to fetch": offline, server down, or the server refused this site.
    throw new Error('Could not reach the server. Check your internet connection and try again.');
  }
  const text = await res.text();
  let data: { error?: string; message?: string } | null = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    /* not JSON, such as a hosting error page */
  }
  if (!res.ok) {
    throw new Error(data?.error || data?.message || `Something went wrong on the server (${res.status}). Please try again.`);
  }
  return data as T;
}

export async function signInWithGoogleCredential(credential: string): Promise<AuthUser> {
  const res = await apiFetch<{ token: string; user: AuthUser }>('/api/auth/google', {
    method: 'POST',
    body: JSON.stringify({ credential }),
  });
  setToken(res.token);
  return res.user;
}

export async function uploadToCloudinary(
  file: Blob,
  folder = 'edakkom/submissions',
): Promise<{ url: string; publicId: string }> {
  const sign = await apiFetch<{
    timestamp: number;
    signature: string;
    cloudName: string;
    apiKey: string;
    folder: string;
    params?: Record<string, string | number>;
  }>('/api/media/sign', {
    method: 'POST',
    body: JSON.stringify({ folder }),
  });

  const form = new FormData();
  form.append('file', file);
  form.append('api_key', sign.apiKey);
  form.append('signature', sign.signature);
  // Send every signed value exactly as the server signed it (folder, timestamp, allowed formats).
  const signed = sign.params ?? { folder: sign.folder, timestamp: sign.timestamp };
  for (const [k, v] of Object.entries(signed)) form.append(k, String(v));

  const res = await fetch(`https://api.cloudinary.com/v1_1/${sign.cloudName}/auto/upload`, {
    method: 'POST',
    body: form,
  });
  const data = (await res.json()) as { secure_url?: string; public_id?: string; error?: { message?: string } };
  if (!res.ok || !data.secure_url || !data.public_id) {
    throw new Error(data.error?.message || 'Cloudinary upload failed');
  }
  return { url: data.secure_url, publicId: data.public_id };
}

export function publicPhotoUrl(path: string) {
  return path;
}

export function publicVideoUrl(path: string) {
  return path;
}

/**
 * A Cloudinary photo resized for the screen, in a format the browser can show:
 * phone originals can be many MB, or HEIC, which Chrome cannot display.
 */
export function sizedPhoto(url: string, width: number) {
  return url.startsWith('https://res.cloudinary.com/') ? url.replace('/image/upload/', `/image/upload/f_auto,q_auto,c_limit,w_${width}/`) : url;
}
