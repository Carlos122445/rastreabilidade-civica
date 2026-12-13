import { readFile } from 'node:fs/promises';
import path from 'node:path';

const baseUrl = process.env.SUPABASE_URL?.replace(/\/$/, '');
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!baseUrl || !serviceKey) {
  console.error('Configure SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY antes de importar.');
  process.exit(1);
}

const sourcePath = process.argv[2] ? path.resolve(process.argv[2]) : new URL('../data/ocorrencias.json', import.meta.url);
const occurrences = JSON.parse(await readFile(sourcePath, 'utf8'));
const request = async (table, rows) => {
  if (!rows.length) return;
  const response = await fetch(`${baseUrl}/rest/v1/${table}?on_conflict=id`, {
    method: 'POST',
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates,return=minimal',
    },
    body: JSON.stringify(rows),
  });
  if (!response.ok) throw new Error(`${table}: ${response.status} ${await response.text()}`);
};

await request('occurrences', occurrences.map((item) => ({
  id: item.id,
  title: item.titulo,
  description: item.descricao,
  category: item.categoria,
  neighborhood: item.bairro,
  street: item.logradouro,
  created_at: item.dataCriacao,
  current_status: item.statusAtual,
})));
await request('status_history', occurrences.flatMap((item) => item.historico.map((event) => ({
  id: event.id,
  occurrence_id: item.id,
  previous_status: event.statusAnterior,
  new_status: event.novoStatus,
  created_at: event.dataHora,
  observation: event.observacao,
}))));
await request('supports', occurrences.flatMap((item) => item.apoios.map((support) => ({
  id: support.id,
  occurrence_id: item.id,
  user_identifier: support.identificadorUsuario,
  created_at: support.dataHora,
}))));

console.log(`Importação concluída: ${occurrences.length} ocorrências, ${occurrences.reduce((sum, item) => sum + item.historico.length, 0)} eventos de histórico e ${occurrences.reduce((sum, item) => sum + item.apoios.length, 0)} apoios.`);
