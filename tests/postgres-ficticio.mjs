import EmbeddedPostgres from 'embedded-postgres';
import { mkdtemp, readFile, readdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import assert from 'node:assert/strict';

const databaseDir = await mkdtemp(join(tmpdir(), 'civico-pg-ficticio-'));
const db = new EmbeddedPostgres({databaseDir, port: 25437, user:'postgres', password: randomUUID(), persistent:true, onLog(){}, onError(){}});
const clients = [];
async function connect() {
  const client = db.getPgClient();
  await client.connect();
  clients.push(client);
  return client;
}
async function disconnect() {
  await Promise.all(clients.splice(0).map(client => client.end()));
}
await db.initialise();
await db.start();
try {
  const a = await connect(), b = await connect();
  await a.query('create role anon; create role authenticated; create role service_role; create schema auth; create table auth.users(id uuid primary key)');
  for (const name of (await readdir('supabase/migrations')).filter(n => n.endsWith('.sql')).sort()) {
    await a.query(await readFile(join('supabase/migrations', name), 'utf8'));
  }
  const id = (await a.query("select public.create_occurrence('Fictício','Descrição','Outro','Marco','Rua fictícia') as id")).rows[0].id;
  const moderator = randomUUID();
  await a.query('insert into auth.users values ($1)', [moderator]);
  await a.query("insert into public.user_roles(user_id,role) values($1,'moderador')",[moderator]);
  await Promise.all([a,b].map((c,i)=>c.query('select public.add_occurrence_support($1,$2)', [id,'ficticio-'+i])));
  const status = (client, next) => client.query('select public.change_occurrence_status($1,$2,$3,$4,$5)', [id,next,'Justificativa fictícia',moderator,'moderador@example.invalid']);
  await status(a,'Em Análise');
  await Promise.all([status(a,'Em Execução'),status(b,'Em Revisão')]);
  const snapshot = async c => (await c.query('select current_status,(select count(*)::int from supports where occurrence_id=$1) as apoios,(select jsonb_agg(to_jsonb(h) order by id) from status_history h where occurrence_id=$1) as eventos from occurrences where id=$1',[id])).rows[0];
  const before = await snapshot(a);
  assert.equal(before.apoios,2);
  assert.equal(before.eventos.length,4);
  await assert.rejects(status(a,'Aberta'), {code:'P0001'});
  await assert.rejects(a.query("update public.status_history set observation='fictício' where occurrence_id=$1",[id]),{code:'55000'});
  await assert.rejects(a.query("select public.create_occurrence($1,'Descrição','Outro','Marco','Rua')",['A'.repeat(101)]),{code:'23514'});
  assert.equal((await a.query("select public.remove_occurrence_support($1,'outro') as ok",[id])).rows[0].ok,false);
  assert.equal((await a.query("select public.remove_occurrence_support($1,'ficticio-0') as ok",[id])).rows[0].ok,true);
  const alternate=(await a.query("select public.create_occurrence('Revisão fictícia','Descrição','Outro','Marco','Rua') as id")).rows[0].id;
  for(const next of ['Em Revisão','Rejeitada','Reaberta','Em Análise','Confirmada por responsável','Resolvida','Encerrada','Reaberta']) {
    await a.query('select public.change_occurrence_status($1,$2,$3,$4,$5)',[alternate,next,'Justificativa fictícia',moderator,'moderador@example.invalid']);
  }
  await assert.rejects(a.query('select public.change_occurrence_status($1,$2,$3,$4,$5)',[alternate,'Em Análise',' ',moderator,'moderador@example.invalid']),{code:'23514'});
  assert.equal((await a.query('select public.resolve_user_role($1,false) as role',[moderator])).rows[0].role,'moderador');
  const old={id:'legado-ficticio',titulo:'Título fictício',descricao:'Descrição',categoria:'Outro',bairro:'Marco',logradouro:'Rua fictícia',dataCriacao:new Date().toISOString(),statusAtual:'Aberta',
    historico:[{id:'evento-ficticio',statusAnterior:null,novoStatus:'Aberta',dataHora:new Date().toISOString(),observacao:'Importação fictícia'}],apoios:[]};
  const importRows=rows=>a.query('select public.import_legacy_occurrences($1) as total',[JSON.stringify(rows)]);
  assert.equal((await importRows([old])).rows[0].total,1);
  assert.equal((await importRows([old])).rows[0].total,0);
  await assert.rejects(importRows([{...old,id:'importacao-invalida'}]),{code:'23505'});
  assert.equal((await a.query("select id from occurrences where id='importacao-invalida'")).rowCount,0);
  const persisted = await snapshot(a);
  assert.equal(persisted.apoios,1);
  assert.deepEqual(before.eventos,persisted.eventos);
  await disconnect();
  await db.stop();
  await db.start();
  assert.deepEqual(await snapshot(await connect()), persisted);
  console.log('PostgreSQL fictício: concorrência, transição inválida, histórico imutável, limite, retirada e reinício aprovados.');
} finally {
  await disconnect();
  await db.stop();
}
