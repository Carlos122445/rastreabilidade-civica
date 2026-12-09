import { NextResponse } from 'next/server';
import { setSessionCookies, signUp } from '@/lib/auth';
export const runtime = 'nodejs';
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body.email !== 'string' || typeof body.password !== 'string' || body.password.length < 8) return NextResponse.json({ error: 'Informe um e-mail e uma senha de pelo menos 8 caracteres.' }, { status: 400 });
  try {
    const session = await signUp(body.email.trim(), body.password);
    const response = NextResponse.json({ ok: true, confirmationRequired: !session.access_token }, { status: 201 });
    setSessionCookies(response, session);
    return response;
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : 'Não foi possível criar a conta.' }, { status: 400 }); }
}
