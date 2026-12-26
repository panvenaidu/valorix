'use client';

import { useEffect, useState } from 'react';

export const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://loepkbtbbtjfsfrwwnas.supabase.co';
export const SUPABASE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_V0sShRK3RlYyZ3stX9tqNA_f9N-s7uh';

const STORE = 'valorix-session-v1';
const VERIFIER = 'valorix-pkce-verifier';
const EVENT = 'valorix-auth';

export interface AuthUser {
  id: string;
  email?: string;
  user_metadata?: { display_name?: string; full_name?: string; name?: string; avatar_url?: string };
}
export interface Session {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  user: AuthUser;
}

export class AuthError extends Error {}

function read(): Session | null {
  try {
    const raw = window.localStorage.getItem(STORE);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

function write(session: Session | null) {
  if (session) window.localStorage.setItem(STORE, JSON.stringify(session));
  else window.localStorage.removeItem(STORE);
  window.dispatchEvent(new Event(EVENT));
}

function toSession(body: Record<string, unknown>): Session {
  const expiresIn = Number(body.expires_in ?? 3600);
  return {
    access_token: String(body.access_token),
    refresh_token: String(body.refresh_token),
    expires_at: Number(body.expires_at ?? Math.floor(Date.now() / 1000) + expiresIn),
    user: body.user as AuthUser,
  };
}

const FRIENDLY: Record<string, string> = {
  invalid_credentials: 'That email and password do not match.',
  email_not_confirmed: 'Confirm your email first. Check your inbox for the link.',
  user_already_exists: 'An account with this email already exists. Try signing in.',
  weak_password: 'Pick a stronger password: at least 8 characters with letters and numbers.',
  over_email_send_rate_limit: 'Too many emails sent. Wait a minute and try again.',
  over_request_rate_limit: 'Too many tries. Wait a minute and try again.',
  validation_failed: 'Check the details and try again.',
};

async function auth(path: string, init: RequestInit & { token?: string } = {}) {
  const response = await fetch(`${SUPABASE_URL}/auth/v1/${path}`, {
    ...init,
    headers: {
      apikey: SUPABASE_KEY,
      'Content-Type': 'application/json',
      ...(init.token ? { Authorization: `Bearer ${init.token}` } : {}),
    },
  });
  const body = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (!response.ok) {
    const code = String(body.error_code ?? body.error ?? '');
    const message = String(body.msg ?? body.error_description ?? body.message ?? 'Something went wrong.');
    if (/provider is not enabled/i.test(message)) throw new AuthError('Google sign-in is not switched on yet.');
    throw new AuthError(FRIENDLY[code] ?? message);
  }
  return body;
}

let refreshing: Promise<Session | null> | null = null;

export async function getSession(): Promise<Session | null> {
  const session = read();
  if (!session) return null;
  if (session.expires_at - 60 > Date.now() / 1000) return session;
  refreshing ??= auth('token?grant_type=refresh_token', {
    method: 'POST',
    body: JSON.stringify({ refresh_token: session.refresh_token }),
  })
    .then((body) => {
      const next = toSession(body);
      write(next);
      return next;
    })
    .catch(() => {
      write(null);
      return null;
    })
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

export async function signIn(email: string, password: string) {
  write(toSession(await auth('token?grant_type=password', { method: 'POST', body: JSON.stringify({ email, password }) })));
}

/** Returns true when the account is ready, false when an email link must be confirmed first. */
export async function signUp(email: string, password: string, displayName: string) {
  const redirect = encodeURIComponent(`${window.location.origin}/auth/callback`);
  const body = await auth(`signup?redirect_to=${redirect}`, {
    method: 'POST',
    body: JSON.stringify({ email, password, data: { display_name: displayName } }),
  });
  if (body.access_token) {
    write(toSession(body));
    return true;
  }
  return false;
}

/** Sends the sign-up confirmation email again. */
export async function resendConfirmation(email: string) {
  const redirect = encodeURIComponent(`${window.location.origin}/auth/callback`);
  await auth(`resend?redirect_to=${redirect}`, { method: 'POST', body: JSON.stringify({ type: 'signup', email }) });
}

export async function sendReset(email: string) {
  const redirect = encodeURIComponent(`${window.location.origin}/auth/reset`);
  await auth(`recover?redirect_to=${redirect}`, { method: 'POST', body: JSON.stringify({ email }) });
}

export async function updatePassword(password: string) {
  const session = await getSession();
  if (!session) throw new AuthError('Your reset link has expired. Ask for a new one.');
  await auth('user', { method: 'PUT', token: session.access_token, body: JSON.stringify({ password }) });
}

function base64url(bytes: Uint8Array) {
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function signInWithGoogle(next = '/account') {
  const enabled = await fetch(`${SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: SUPABASE_KEY } })
    .then((response) => (response.ok ? response.json() : null))
    .then((settings: { external?: Record<string, boolean> } | null) => settings?.external?.google ?? true)
    .catch(() => true);
  if (!enabled) throw new AuthError('Google sign-in is not switched on yet. Use your email for now.');
  const verifier = base64url(crypto.getRandomValues(new Uint8Array(48)));
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
  window.sessionStorage.setItem(VERIFIER, verifier);
  window.sessionStorage.setItem('valorix-next', next.startsWith('/') && !next.startsWith('//') ? next : '/account');
  const params = new URLSearchParams({
    provider: 'google',
    redirect_to: `${window.location.origin}/auth/callback`,
    code_challenge: base64url(digest),
    code_challenge_method: 's256',
  });
  window.location.assign(`${SUPABASE_URL}/auth/v1/authorize?${params}`);
}

/** Finishes Google sign-in, email confirmation or a password-reset link. */
export async function completeRedirect(): Promise<string> {
  const url = new URL(window.location.href);
  const hash = new URLSearchParams(url.hash.slice(1));
  const failure = url.searchParams.get('error_description') ?? hash.get('error_description');
  if (failure) throw new AuthError(failure.replace(/\+/g, ' '));
  const code = url.searchParams.get('code');
  if (code) {
    const verifier = window.sessionStorage.getItem(VERIFIER);
    if (!verifier) throw new AuthError('This sign-in link was opened in a different browser. Try again here.');
    write(toSession(await auth('token?grant_type=pkce', { method: 'POST', body: JSON.stringify({ auth_code: code, code_verifier: verifier }) })));
    window.sessionStorage.removeItem(VERIFIER);
  } else if (hash.get('access_token') && hash.get('refresh_token')) {
    const token = hash.get('access_token')!;
    const user = (await auth('user', { token })) as unknown as AuthUser;
    write(toSession({ access_token: token, refresh_token: hash.get('refresh_token'), expires_in: hash.get('expires_in'), user }));
  } else {
    throw new AuthError('This link is missing its sign-in details. Try again.');
  }
  window.history.replaceState(null, '', url.pathname);
  const next = window.sessionStorage.getItem('valorix-next') ?? '/account';
  window.sessionStorage.removeItem('valorix-next');
  return next;
}

export async function signOut() {
  const session = read();
  write(null);
  if (session) await auth('logout', { method: 'POST', token: session.access_token }).catch(() => undefined);
}

export function displayName(user: AuthUser | undefined | null) {
  const meta = user?.user_metadata;
  return meta?.display_name || meta?.full_name || meta?.name || user?.email?.split('@')[0] || 'Player';
}

/** Calls the database as the signed-in player. Row level security limits every call to their own rows. */
export async function db<T>(path: string, init: RequestInit = {}): Promise<T> {
  const session = await getSession();
  if (!session) throw new AuthError('Sign in again to continue.');
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${session.access_token}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
      ...init.headers,
    },
  });
  if (!response.ok) throw new AuthError('Could not reach your account data. Try again.');
  const text = await response.text();
  return (text ? JSON.parse(text) : null) as T;
}

export function useSession() {
  const [state, setState] = useState<{ session: Session | null; ready: boolean }>({ session: null, ready: false });
  useEffect(() => {
    let alive = true;
    const sync = () => {
      void getSession().then((session) => alive && setState({ session, ready: true }));
    };
    sync();
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORE || event.key === null) sync();
    };
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', onStorage);
    return () => {
      alive = false;
      window.removeEventListener(EVENT, sync);
      window.removeEventListener('storage', onStorage);
    };
  }, []);
  return state;
}

export function passwordIssues(password: string) {
  const issues: string[] = [];
  if (password.length < 8) issues.push('8+ characters');
  if (!/[a-z]/i.test(password)) issues.push('a letter');
  if (!/\d/.test(password)) issues.push('a number');
  return issues;
}
