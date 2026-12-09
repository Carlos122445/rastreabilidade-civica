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
  await Promise.all([status(a,'Em Execução'),status(b,'Resolvida')]);
  const snapshot = async c => (await c.query('select current_status,(select count(*)::int from supports where occurrence_id=$1) as apoios,(select jsonb_agg(to_jsonb(h) order by id) from status_history h where occurrence_id=$1) as eventos from occurrences where id=$1',[id])).rows[0];
  const before = await snapshot(a);
  assert.equal(before.apoios,2);
  assert.equal(before.eventos.length,4);
  await disconnect();
  await db.stop();
  await db.start();
  assert.deepEqual(await snapshot(await connect()), before);
  console.log('PostgreSQL fictício: dois clientes, dois apoios, quatro eventos; snapshot idêntico após reinício.');
} finally {
  await disconnect();
  await db.stop();
}
