import { NextResponse } from 'next/server';
import { currentUser } from '@/lib/auth';
import { changeStatus, STATUSES } from '@/lib/store';
export const runtime = 'nodejs';
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'Faça login para alterar o status.' }, { status: 401 });
  if (user.role !== 'moderador') return NextResponse.json({ error: 'Somente moderadores podem alterar o status.' }, { status: 403 });
  const { id } = await params; const body = await request.json().catch(() => null);
  if (!body || !STATUSES.includes(body.status) || typeof body.observacao !== 'string' || (!body.observacao.trim() || body.observacao.trim().length > 300)) return NextResponse.json({ error: 'Informe um status válido e uma justificativa.' }, { status: 400 });
  try { const result = await changeStatus(id, body.status, body.observacao.trim(), user); return result ? NextResponse.json(result) : NextResponse.json({ error: 'Ocorrência não encontrada.' }, { status: 404 }); }
  catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : 'Não foi possível atualizar.' }, { status: 409 }); }
}
