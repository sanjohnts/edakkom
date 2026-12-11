import { apiFetch, isBackendConnected, uploadToCloudinary } from './api';

export type Row = Record<string, unknown>;
export const hasRealDb = isBackendConnected;

export const photoUrl = (p: string) => p;
export const videoUrl = (p: string) => p;

export async function uploadAdminMedia(file: Blob, folder = 'edakkom/admin'): Promise<{ url: string; publicId: string }> {
  return uploadToCloudinary(file, folder);
}

export async function listSubmissions(): Promise<Row[]> {
  return apiFetch<Row[]>('/api/admin/submissions');
}

export async function updateSubmission(id: string, patch: Row) {
  return apiFetch(`/api/admin/submissions/${id}`, { method: 'PATCH', body: JSON.stringify(patch) });
}

export async function listTable(table: string, orderBy: string, ascending = false): Promise<Row[]> {
  return apiFetch<Row[]>(`/api/admin/content/${table}?orderBy=${encodeURIComponent(orderBy)}&ascending=${ascending}`);
}

export async function insertTable(table: string, body: Row) {
  return apiFetch(`/api/admin/content/${table}`, { method: 'POST', body: JSON.stringify(body) });
}

export async function updateTable(table: string, id: string, patch: Row) {
  return apiFetch(`/api/admin/content/${table}/${id}`, { method: 'PATCH', body: JSON.stringify(patch) });
}

export async function deleteTable(table: string, id: string, publicId?: string | null, resourceType: 'image' | 'video' = 'image') {
  await apiFetch(`/api/admin/content/${table}/${id}`, { method: 'DELETE' });
  if (publicId) {
    await apiFetch('/api/media/delete', { method: 'POST', body: JSON.stringify({ publicId, resourceType }) }).catch(() => {});
  }
}

export async function listContestEntries(): Promise<Row[]> {
  return apiFetch<Row[]>('/api/admin/contest/entries');
}

export async function getContestSettings() {
  return apiFetch('/api/contest/settings');
}

export async function updateContestEntry(id: string, patch: Row) {
  return apiFetch(`/api/admin/contest/entries/${id}`, { method: 'PATCH', body: JSON.stringify(patch) });
}

export async function updateContestSettings(patch: Row) {
  return apiFetch('/api/admin/contest/settings', { method: 'PATCH', body: JSON.stringify(patch) });
}
