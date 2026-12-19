const rawUrl = (import.meta.env.VITE_API_URL as string | undefined)?.trim() ?? '';
export const API_URL = rawUrl.replace(/\/+$/, '');
export const isBackendConnected = API_URL.length > 0;
export const GOOGLE_CLIENT_ID = ((import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim() ?? '');

export const MAX_UPLOAD_MB = { image: 10, video: 50 } as const;

const TOKEN_KEY = 'edakkom-auth-token';
export const AUTH_EVENT = 'edakkom-auth';

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(TOKEN_KEY);
}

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

  const res = await fetch(`${API_URL}${path}`, { ...init, headers });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) {
    throw new Error((data && (data.error || data.message)) || `Request failed (${res.status})`);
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
  }>('/api/media/sign', {
    method: 'POST',
    body: JSON.stringify({ folder }),
  });

  const form = new FormData();
  form.append('file', file);
  form.append('api_key', sign.apiKey);
  form.append('timestamp', String(sign.timestamp));
  form.append('signature', sign.signature);
  form.append('folder', sign.folder);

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

export function sizedPhoto(path: string, width = 800) {
  if (path.includes('res.cloudinary.com') && path.includes('/upload/')) {
    return path.replace('/upload/', `/upload/w_${width},q_auto,f_auto/`);
  }
  return path;
}

export function publicVideoUrl(path: string) {
  return path;
}
