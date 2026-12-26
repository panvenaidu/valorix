'use client';

import { AuthError, SUPABASE_KEY, SUPABASE_URL, getSession } from '@/lib/auth';

const BUCKET = 'lineups';

async function token() {
  const session = await getSession();
  if (!session) throw new AuthError('Sign in again to continue.');
  return session;
}

/** Uploads one file to the player's own folder, reporting progress from 0 to 1. */
export async function uploadFile(path: string, file: Blob, onProgress?: (done: number) => void) {
  const session = await token();
  if (!path.startsWith(`${session.user.id}/`)) throw new AuthError('That upload path is not yours.');
  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${SUPABASE_URL}/storage/v1/object/${BUCKET}/${path}`);
    xhr.setRequestHeader('apikey', SUPABASE_KEY);
    xhr.setRequestHeader('Authorization', `Bearer ${session.access_token}`);
    xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
    xhr.setRequestHeader('x-upsert', 'false');
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress?.(event.loaded / event.total);
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) return resolve();
      let message = 'Upload failed. Try again.';
      if (xhr.status === 413) message = 'That file is too big. Keep it under 25 MB.';
      else if (xhr.status === 400 || xhr.status === 403) message = 'Storage is full or this file type is not allowed.';
      reject(new AuthError(message));
    };
    xhr.onerror = () => reject(new AuthError('Upload failed. Check your connection and try again.'));
    xhr.send(file);
  });
}

/** Returns viewable links for files in the player's folder. Links last six hours. */
export async function signedUrls(paths: string[]): Promise<Record<string, string>> {
  if (!paths.length) return {};
  const session = await token();
  const response = await fetch(`${SUPABASE_URL}/storage/v1/object/sign/${BUCKET}`, {
    method: 'POST',
    headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ expiresIn: 21600, paths }),
  });
  if (!response.ok) throw new AuthError('Could not load your lineup files.');
  const rows = (await response.json()) as Array<{ path?: string; signedURL?: string | null; error?: string | null }>;
  const out: Record<string, string> = {};
  for (const row of rows) if (row.path && row.signedURL) out[row.path] = `${SUPABASE_URL}/storage/v1${row.signedURL}`;
  return out;
}

export async function removeFiles(paths: string[]) {
  if (!paths.length) return;
  const session = await token();
  await fetch(`${SUPABASE_URL}/storage/v1/object/${BUCKET}`, {
    method: 'DELETE',
    headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ prefixes: paths }),
  }).catch(() => undefined);
}
