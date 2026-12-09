import { NextResponse } from 'next/server';
import { setSessionCookies, signIn } from '@/lib/auth';
export const runtime = 'nodejs';
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body.email !== 'string' || typeof body.password !== 'string') return NextResponse.json({ error: 'Informe e-mail e senha.' }, { status: 400 });
  try {
    const session = await signIn(body.email.trim(), body.password);
    const response = NextResponse.json({ ok: true });
    if (!setSessionCookies(response, session)) return NextResponse.json({ error: 'Confirme seu e-mail antes de entrar.' }, { status: 401 });
    return response;
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : 'Não foi possível entrar.' }, { status: 401 }); }
}
