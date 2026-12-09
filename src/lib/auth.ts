import { cookies } from 'next/headers';
import { supabaseConfigured, supabaseRequest } from './supabase-server';

const ACCESS_COOKIE = 'rastreador-access-token';
const REFRESH_COOKIE = 'rastreador-refresh-token';
export type Role = 'cidadao' | 'moderador';
export type SessionUser = { id: string; email: string; role: Role };

function authConfigured() {
  return supabaseConfigured() && Boolean(process.env.SUPABASE_ANON_KEY);
}

function authHeaders(accessToken?: string) {
  const key = process.env.SUPABASE_ANON_KEY;
  if (!key) throw new Error('Configure SUPABASE_ANON_KEY para usar autenticação.');
  return { apikey: key, 'Content-Type': 'application/json', ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}) };
}

async function authRequest<T>(path: string, init: RequestInit = {}) {
  const url = process.env.SUPABASE_URL;
  if (!url || !authConfigured()) throw new Error('Autenticação Supabase não está configurada.');
  const response = await fetch(`${url.replace(/\/$/, '')}/auth/v1${path}`, { ...init, headers: { ...authHeaders(), ...init.headers }, cache: 'no-store' });
  const payload = await response.json().catch(() => null);
  if (!response.ok) throw new Error(payload?.msg ?? payload?.message ?? 'Não foi possível autenticar.');
  return payload as T;
}

type AuthResponse = { access_token?: string; refresh_token?: string; user?: { id: string; email?: string } };

export async function signIn(email: string, password: string) {
  return authRequest<AuthResponse>('/token?grant_type=password', { method: 'POST', body: JSON.stringify({ email, password }) });
}

export async function signUp(email: string, password: string) {
  return authRequest<AuthResponse>('/signup', { method: 'POST', body: JSON.stringify({ email, password }) });
}

export function setSessionCookies(response: Response, session: AuthResponse) {
  if (!session.access_token || !session.refresh_token) return false;
  const secure = process.env.NODE_ENV === 'production';
  response.headers.append('Set-Cookie', `${ACCESS_COOKIE}=${encodeURIComponent(session.access_token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=3600${secure ? '; Secure' : ''}`);
  response.headers.append('Set-Cookie', `${REFRESH_COOKIE}=${encodeURIComponent(session.refresh_token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000${secure ? '; Secure' : ''}`);
  return true;
}

export function clearSessionCookies(response: Response) {
  response.headers.append('Set-Cookie', `${ACCESS_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
  response.headers.append('Set-Cookie', `${REFRESH_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
}

async function userRole(id: string, email: string): Promise<Role> {
  const moderators = new Set((process.env.MODERATOR_EMAILS ?? '').split(',').map(value => value.trim().toLowerCase()).filter(Boolean));
  return supabaseRequest<Role>('/rpc/resolve_user_role', {
    method: 'POST',
    body: JSON.stringify({p_user_id:id, p_promote:moderators.has(email.trim().toLowerCase())}),
  });
}

export async function currentUser(): Promise<SessionUser | null> {
  if (!authConfigured()) return null;
  const token = (await cookies()).get(ACCESS_COOKIE)?.value;
  if (!token) return null;
  const url = process.env.SUPABASE_URL!;
  const response = await fetch(`${url.replace(/\/$/, '')}/auth/v1/user`, { headers: authHeaders(decodeURIComponent(token)), cache: 'no-store' });
  const user = await response.json().catch(() => null) as { id?: string; email?: string } | null;
  if (!response.ok || !user?.id || !user.email) return null;
  return { id: user.id, email: user.email, role: await userRole(user.id, user.email) };
}

export function isAuthConfigured() { return authConfigured(); }
