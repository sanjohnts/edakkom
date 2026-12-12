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

/** Moves the item to the bin. Its files stay until it is deleted forever from the bin. */
export async function deleteTable(table: string, id: string) {
  await apiFetch(`/api/admin/content/${table}/${id}`, { method: 'DELETE' });
}

/** Moves a visitor submission to the bin. */
export async function deleteSubmission(id: string) {
  await apiFetch(`/api/admin/submissions/${id}`, { method: 'DELETE' });
}

/** Moves a contest entry to the bin (its votes come back if it is restored). */
export async function deleteContestEntry(id: string) {
  await apiFetch(`/api/admin/contest/entries/${id}`, { method: 'DELETE' });
}

/* ——— Bin ——— */
export type BinItem = {
  kind: string;
  label: string;
  id: string;
  title: string;
  by: string | null;
  thumb: string | null;
  video: boolean;
  deleted_at: string;
};

export async function listBin(): Promise<{ days: number; items: BinItem[] }> {
  return apiFetch('/api/admin/bin');
}

export async function restoreFromBin(kind: string, id: string) {
  await apiFetch(`/api/admin/bin/${kind}/${id}/restore`, { method: 'POST' });
}

export async function deleteForever(kind: string, id: string) {
  await apiFetch(`/api/admin/bin/${kind}/${id}`, { method: 'DELETE' });
}

export async function emptyBin() {
  return apiFetch<{ deleted: number }>('/api/admin/bin', { method: 'DELETE' });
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
