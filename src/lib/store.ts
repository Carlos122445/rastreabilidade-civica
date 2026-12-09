import { promises as fs } from 'node:fs';
import path from 'node:path';
import { supabaseConfigured, supabaseRequest } from './supabase-server';
import type { SessionUser } from './auth';

import { TRANSITIONS, type Status } from './regras';
export { STATUSES, type Status } from './regras';
export type History = { id: string; statusAnterior: Status | null; novoStatus: Status; dataHora: string; observacao: string; autor?: 'Moderador' };
export type Support = { id: string; identificadorUsuario: string; dataHora: string };
export type Occurrence = { id: string; titulo: string; descricao: string; categoria: string; bairro: string; logradouro: string; dataCriacao: string; statusAtual: Status; historico: History[]; apoios: Support[] };
const dataFile = path.join(process.cwd(), 'data', 'ocorrencias.json');
const initial: Occurrence[] = [
  { id: 'oc-001', titulo: 'Buraco na via próximo à praça', descricao: 'Há um buraco grande na pista, dificultando a passagem de carros e bicicletas.', categoria: 'Vias e calçadas', bairro: 'Marco', logradouro: 'Av. Duque de Caxias, próximo à Praça do Operário', dataCriacao: '2026-09-25T12:00:00.000Z', statusAtual: 'Em Análise', historico: [{ id: 'hist-001', statusAnterior: null, novoStatus: 'Aberta', dataHora: '2026-09-25T12:00:00.000Z', observacao: 'Ocorrência registrada.' }, { id: 'hist-002', statusAnterior: 'Aberta', novoStatus: 'Em Análise', dataHora: '2026-09-27T15:30:00.000Z', observacao: 'Relato encaminhado para análise comunitária.' }], apoios: [{ id: 'apo-001', identificadorUsuario: 'morador-01', dataHora: '2026-09-26T12:00:00.000Z' }] },
  { id: 'oc-002', titulo: 'Lâmpada apagada em poste', descricao: 'O poste permanece apagado durante a noite no trecho informado.', categoria: 'Iluminação pública', bairro: 'Guamá', logradouro: 'Rua Barão de Igarapé Miri, próximo à passagem São Pedro', dataCriacao: '2026-09-28T12:00:00.000Z', statusAtual: 'Aberta', historico: [{ id: 'hist-003', statusAnterior: null, novoStatus: 'Aberta', dataHora: '2026-09-28T12:00:00.000Z', observacao: 'Ocorrência registrada.' }], apoios: [] },
];

async function read(): Promise<Occurrence[]> {
  try { return JSON.parse(await fs.readFile(dataFile, 'utf8')) as Occurrence[]; }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    await fs.mkdir(path.dirname(dataFile), { recursive: true });
    await fs.writeFile(dataFile, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
}

function mapDatabaseRows(occurrences: Record<string, unknown>[], histories: Record<string, unknown>[], supports: Record<string, unknown>[]): Occurrence[] {
  return occurrences.map((row) => {
    const occurrenceId = String(row.id);
    const history: History[] = histories.filter((entry) => entry.occurrence_id === occurrenceId)
      .map((entry) => ({
        id: String(entry.id),
        statusAnterior: entry.previous_status as Status | null,
        novoStatus: entry.new_status as Status,
        dataHora: String(entry.created_at),
        observacao: String(entry.observation ?? ''),
        autor: entry.author_id || entry.author_email ? 'Moderador' as const : undefined,
      }));
    const support: Support[] = supports.filter((entry) => entry.occurrence_id === occurrenceId)
      .map((entry) => ({ id: String(entry.id), identificadorUsuario: String(entry.user_identifier), dataHora: String(entry.created_at) }));
    return {
      id: occurrenceId,
      titulo: String(row.title),
      descricao: String(row.description),
      categoria: String(row.category),
      bairro: String(row.neighborhood),
      logradouro: String(row.street),
      dataCriacao: String(row.created_at),
      statusAtual: row.current_status as Status,
      historico: history.sort((a, b) => a.dataHora.localeCompare(b.dataHora)),
      apoios: support.sort((a, b) => a.dataHora.localeCompare(b.dataHora)),
    };
  });
}

async function listSupabaseOccurrences(): Promise<Occurrence[]> {
  const [occurrences, histories, supports] = await Promise.all([
    supabaseRequest<Record<string, unknown>[]>('/occurrences?select=*&order=created_at.desc'),
    supabaseRequest<Record<string, unknown>[]>('/status_history?select=*&order=created_at.asc'),
    supabaseRequest<Record<string, unknown>[]>('/supports?select=*&order=created_at.asc'),
  ]);
  return mapDatabaseRows(occurrences, histories, supports);
}
async function write(rows: Occurrence[]) {
  await fs.mkdir(path.dirname(dataFile), { recursive: true });
  const temporaryFile = `${dataFile}.${process.pid}.${crypto.randomUUID()}.tmp`;
  try {
    await fs.writeFile(temporaryFile, JSON.stringify(rows, null, 2), 'utf8');
    await fs.rename(temporaryFile, dataFile);
  } catch (error) {
    await fs.rm(temporaryFile, { force: true }).catch(() => undefined);
    throw error;
  }
}
export async function listOccurrences() { return supabaseConfigured() ? listSupabaseOccurrences() : (await read()).sort((a,b) => b.dataCriacao.localeCompare(a.dataCriacao)); }
export async function getOccurrence(id: string) {
  if (!supabaseConfigured()) return (await read()).find(row => row.id === id) ?? null;
  const rows = await listSupabaseOccurrences();
  return rows.find(row => row.id === id) ?? null;
}
export async function createOccurrence(input: Omit<Occurrence, 'id'|'dataCriacao'|'statusAtual'|'historico'|'apoios'>) {
  if (supabaseConfigured()) {
    const id = await supabaseRequest<string>('/rpc/create_occurrence', {
      method: 'POST',
      body: JSON.stringify({ p_title: input.titulo, p_description: input.descricao, p_category: input.categoria, p_neighborhood: input.bairro, p_street: input.logradouro }),
    });
    return (await getOccurrence(id))!;
  }
  const rows = await read(); const now = new Date().toISOString();
  const created: Occurrence = { ...input, id: crypto.randomUUID(), dataCriacao: now, statusAtual: 'Aberta', apoios: [], historico: [{ id: crypto.randomUUID(), statusAnterior: null, novoStatus: 'Aberta', dataHora: now, observacao: 'Ocorrência registrada.' }] };
  rows.push(created); await write(rows); return created;
}
export async function changeStatus(id: string, status: Status, observacao: string, actor?: SessionUser) {
  if (supabaseConfigured()) {
    if (!actor) throw new Error('A alteração exige um moderador autenticado.');
    try {
      await supabaseRequest('/rpc/change_occurrence_status', { method: 'POST', body: JSON.stringify({ p_occurrence_id: id, p_new_status: status, p_observation: observacao.trim(), p_author_id: actor.id, p_author_email: actor.email }) });
    } catch (error) {
      if (error instanceof Error && error.message.includes('P0002')) return null;
      if (error instanceof Error && error.message.includes('P0001')) throw new Error('Transição de status inválida.');
      throw error;
    }
    return getOccurrence(id);
  }
  const rows = await read(); const row = rows.find(item => item.id === id); if (!row) return null;
  if (!(TRANSITIONS[row.statusAtual] as readonly Status[]).includes(status)) throw new Error('Transição de status inválida.');
  const now = new Date().toISOString();
  row.historico.push({ id: crypto.randomUUID(), statusAnterior: row.statusAtual, novoStatus: status, dataHora: now, observacao: observacao.trim() || `Status alterado para ${status}.` });
  row.statusAtual = status; await write(rows); return row;
}
export async function addSupport(id: string, identificadorUsuario: string) {
  if (supabaseConfigured()) {
    try {
      await supabaseRequest('/rpc/add_occurrence_support', { method: 'POST', body: JSON.stringify({ p_occurrence_id: id, p_user_identifier: identificadorUsuario }) });
    } catch (error) {
      if (error instanceof Error && error.message.includes('P0002')) return null;
      if (error instanceof Error && error.message.includes('23505')) throw new Error('Este identificador já apoiou a ocorrência.');
      throw error;
    }
    return getOccurrence(id);
  }
  const rows = await read(); const row = rows.find(item => item.id === id); if (!row) return null;
  if (row.apoios.some(item => item.identificadorUsuario === identificadorUsuario)) throw new Error('Este identificador já apoiou a ocorrência.');
  row.apoios.push({ id: crypto.randomUUID(), identificadorUsuario, dataHora: new Date().toISOString() }); await write(rows); return row;
}

export async function removeSupport(id: string, userId: string) {
  if (supabaseConfigured()) return supabaseRequest<boolean>('/rpc/remove_occurrence_support', {
    method: 'POST', body: JSON.stringify({p_occurrence_id:id,p_user_identifier:userId}),
  });
  const rows = await read();
  const row = rows.find(item => item.id === id);
  if (!row?.apoios.some(item => item.identificadorUsuario === userId)) return false;
  row.apoios = row.apoios.filter(item => item.identificadorUsuario !== userId);
  await write(rows);
  return true;
}
