import { AuthError, type AuthErrorCode } from './accountTypes';

/**
 * Minimal Supabase client over the documented REST endpoints:
 *   - GoTrue  (/auth/v1/*)  sign up, password login, token refresh, logout
 *   - PostgREST (/rest/v1/*) table access, always sent with the user's JWT so
 *     Row Level Security applies
 *
 * Why not supabase-js: it is not a dependency of this project yet and this keeps
 * the bundle small. The UserDataStore interface lets you swap it in later.
 *
 * Only the public anon key belongs in the browser (RLS protects the data).
 * NEVER put the service_role key in a VITE_* variable.
 */

const SESSION_KEY = 'pg_supabase_session_v1';

export interface SupabaseConfig {
  url: string;
  anonKey: string;
}

let override: SupabaseConfig | null = null;

/** For tests / custom setups. */
export function setSupabaseConfig(cfg: SupabaseConfig | null) {
  override = cfg;
}

export function getSupabaseConfig(): SupabaseConfig {
  if (override) return override;
  const env = (import.meta as any).env ?? {};
  return {
    url: String(env.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, ''),
    anonKey: String(env.VITE_SUPABASE_ANON_KEY || '').trim(),
  };
}

export function isSupabaseConfigured(): boolean {
  const c = getSupabaseConfig();
  return !!c.url && !!c.anonKey;
}

export interface SupabaseSession {
  access_token: string;
  refresh_token: string;
  /** unix seconds */
  expires_at: number;
  user: {
    id: string;
    email?: string;
    created_at?: string;
    user_metadata?: { full_name?: string };
  };
}

export function loadSession(): SupabaseSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as SupabaseSession) : null;
  } catch {
    return null;
  }
}

export function saveSession(s: SupabaseSession | null) {
  try {
    if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s));
    else localStorage.removeItem(SESSION_KEY);
  } catch {
    // storage unavailable: the session just will not survive a reload
  }
}

function toSession(body: any): SupabaseSession | null {
  if (!body?.access_token) return null;
  const expiresAt = body.expires_at ?? Math.floor(Date.now() / 1000) + (body.expires_in ?? 3600);
  return { access_token: body.access_token, refresh_token: body.refresh_token, expires_at: expiresAt, user: body.user };
}

function mapAuthError(status: number, body: any): AuthError {
  const raw = String(body?.error_code || body?.code || '');
  const msg = String(body?.msg || body?.message || body?.error_description || body?.error || '');
  const lower = msg.toLowerCase();
  let code: AuthErrorCode = 'unknown';
  let text = msg || `Request failed (${status}).`;

  if (raw === 'invalid_credentials' || lower.includes('invalid login credentials')) {
    code = 'invalid_credentials';
    text = 'Incorrect email or password.';
  } else if (raw === 'user_already_exists' || lower.includes('already registered') || lower.includes('already been registered')) {
    code = 'user_already_exists';
    text = 'An account with this email already exists. Try logging in instead.';
  } else if (raw === 'weak_password' || lower.includes('password should') || lower.includes('weak password')) {
    code = 'weak_password';
    text = msg || 'Choose a stronger password.';
  } else if (raw === 'email_not_confirmed' || lower.includes('email not confirmed')) {
    code = 'email_not_confirmed';
    text = 'Please confirm your email address first (check your inbox), then log in.';
  } else if (status === 429) {
    text = 'Too many attempts. Please wait a moment and try again.';
  }
  return new AuthError(code, text);
}

async function doFetch(url: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(url, init);
  } catch {
    throw new AuthError('network', 'Could not reach the server. Check your internet connection and try again.');
  }
}

async function readBody(res: Response): Promise<any> {
  const text = await res.text().catch(() => '');
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return { message: text };
  }
}

/** POST to a GoTrue endpoint. */
export async function authPost(path: string, body: unknown, accessToken?: string): Promise<any> {
  const { url, anonKey } = getSupabaseConfig();
  const res = await doFetch(`${url}/auth/v1/${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: anonKey,
      Authorization: `Bearer ${accessToken || anonKey}`,
    },
    body: JSON.stringify(body ?? {}),
  });
  const data = await readBody(res);
  if (!res.ok) throw mapAuthError(res.status, data);
  return data;
}

export function sessionFromAuthResponse(body: any): SupabaseSession | null {
  return toSession(body);
}

let refreshing: Promise<SupabaseSession | null> | null = null;

/** Exchanges the refresh token for a new session. Shared if several calls race. */
export function refreshSession(current: SupabaseSession): Promise<SupabaseSession | null> {
  if (!refreshing) {
    refreshing = (async () => {
      try {
        const body = await authPost('token?grant_type=refresh_token', { refresh_token: current.refresh_token });
        const next = toSession(body);
        saveSession(next);
        return next;
      } catch (e) {
        if (e instanceof AuthError && e.code === 'network') throw e; // keep the session, try again later
        saveSession(null);
        return null;
      } finally {
        refreshing = null;
      }
    })();
  }
  return refreshing;
}

/** A valid access token, refreshing it shortly before it expires. */
export async function getAccessToken(): Promise<string> {
  let s = loadSession();
  if (!s) throw new AuthError('session_expired', 'Your session has expired. Please log in again.');
  if (s.expires_at - 60 <= Math.floor(Date.now() / 1000)) {
    s = await refreshSession(s);
    if (!s) throw new AuthError('session_expired', 'Your session has expired. Please log in again.');
  }
  return s.access_token;
}

export interface RestOptions {
  query?: string;
  body?: unknown;
  /** value of the PostgREST Prefer header */
  prefer?: string;
}

/** Call PostgREST as the signed-in user. Returns parsed JSON (or null for empty bodies). */
export async function rest(method: 'GET' | 'POST' | 'PATCH', table: string, opts: RestOptions = {}): Promise<any> {
  const { url, anonKey } = getSupabaseConfig();
  const send = async (token: string) =>
    doFetch(`${url}/rest/v1/${table}${opts.query ? `?${opts.query}` : ''}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        apikey: anonKey,
        Authorization: `Bearer ${token}`,
        ...(opts.prefer ? { Prefer: opts.prefer } : {}),
      },
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
    });

  let res = await send(await getAccessToken());
  if (res.status === 401) {
    // token rejected: refresh once and retry
    const s = loadSession();
    const next = s ? await refreshSession(s) : null;
    if (!next) throw new AuthError('session_expired', 'Your session has expired. Please log in again.');
    res = await send(next.access_token);
  }
  const data = await readBody(res);
  if (!res.ok) {
    const message = data?.message || data?.hint || `Database request failed (${res.status}).`;
    const err = new Error(message) as Error & { status?: number };
    err.status = res.status;
    throw err;
  }
  return data;
}
