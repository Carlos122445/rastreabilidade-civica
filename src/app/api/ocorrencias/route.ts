import { limits } from '@/lib/regras';
import { NextResponse } from 'next/server';
import { currentUser } from '@/lib/auth';
import { createOccurrence, listOccurrences } from '@/lib/store';

export const runtime = 'nodejs';
export async function GET() { return NextResponse.json(await listOccurrences()); }
export async function POST(request: Request) {
  if (!await currentUser()) return NextResponse.json({ error: 'Faça login para registrar uma ocorrência.' }, { status: 401 });
  const body = await request.json().catch(() => null);
  const fields = ['titulo','descricao','categoria','bairro','logradouro'] as const;
  if (!body || fields.some(field => typeof body[field] !== 'string' || (!body[field].trim() || body[field].trim().length > limits[field]))) return NextResponse.json({ error: 'Confira os campos obrigatórios e seus limites.' }, { status: 400 });
  const created = await createOccurrence(Object.fromEntries(fields.map(field => [field, body[field].trim()])) as Record<typeof fields[number], string>);
  return NextResponse.json(created, { status: 201 });
}
