/** Server-only access to Supabase's PostgREST API. Never import this module in client components. */
export function supabaseConfigured() {
  const hasUrl = Boolean(process.env.SUPABASE_URL);
  const hasKey = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
  if ((process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_SECRET_KEY || hasUrl || hasKey) && !(hasUrl && hasKey)) throw new Error('Configure SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY juntos; ou remova ambos para usar JSON local.');
  return hasUrl && hasKey;
}

export async function supabaseRequest<T = unknown>(path: string, init: RequestInit = {}): Promise<T> {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('Configure SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY para usar o banco Supabase.');

  const response = await fetch(`${url.replace(/\/$/, '')}/rest/v1${path}`, {
    ...init,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      ...init.headers,
    },
    cache: 'no-store',
  });
  const responseText = await response.text();
  let data: unknown = null;
  if (responseText) {
    try { data = JSON.parse(responseText); }
    catch { data = responseText; }
  }
  if (!response.ok) {
    const detail = data && typeof data === 'object' ? data as { code?: string; message?: string; details?: string } : {};
    throw new Error(`${detail.code ? `${detail.code}: ` : ''}${detail.message ?? response.statusText}${detail.details ? ` (${detail.details})` : ''}`);
  }
  return data as T;
}
