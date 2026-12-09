import { NextResponse } from 'next/server';
import { currentUser } from '@/lib/auth';
import { addSupport, removeSupport } from '@/lib/store';
export const runtime = 'nodejs';
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'Faça login para apoiar uma ocorrência.' }, { status: 401 });
  const { id } = await params; const body = await request.json().catch(() => null);
  if (body && Object.keys(body).length) return NextResponse.json({ error: 'O apoio é vinculado à conta autenticada.' }, { status: 400 });
  try { const result = await addSupport(id, user.id); return result ? NextResponse.json(result, { status: 201 }) : NextResponse.json({ error: 'Ocorrência não encontrada.' }, { status: 404 }); }
  catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : 'Não foi possível registrar.' }, { status: 409 }); }
}

export async function DELETE(_request: Request, {params}: {params:Promise<{id:string}>}) {
  const user = await currentUser();
  if (!user) return NextResponse.json({error:'Faça login para retirar seu apoio.'},{status:401});
  const removed = await removeSupport((await params).id, user.id);
  return removed ? new Response(null,{status:204}) : NextResponse.json({error:'Apoio não encontrado.'},{status:404});
}
