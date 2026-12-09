import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', timeout: 30000 }).trim();
git('fetch', 'origin');
assert.equal(git('status', '--porcelain'), '', 'O checkout precisa estar limpo.');
assert.equal(git('rev-parse', 'HEAD'), git('ls-remote', 'origin', 'refs/pull/2/head').split(/\s/)[0], 'Verifique a ponta do PR #2.');
console.log('Commit:', git('rev-parse', '--short', 'HEAD'));

const simulado = process.argv.includes('--simulado');
const base = simulado ? 'http://127.0.0.1:3197/api' : 'http://127.0.0.1:3187/api';
if (simulado) console.log('SIMULAÇÃO LOCAL COM DADOS FICTÍCIOS');
const dir = await mkdtemp(join(tmpdir(), 'p1-api-'));
const path = '/ocorrencias';
const fixture = { titulo: 'Teste fictício P1 ' + randomUUID(), descricao: 'Validação da API em ambiente de teste.', bairro: 'Marco', logradouro: 'Rua fictícia', categoria: 'Outros' };
const change = { status: 'Em Análise', observacao: 'Justificativa fictícia para validação P1.' };

async function request(route, method = 'GET', body, role) {
  const headers = {};
  if (role) headers.Cookie = await readFile(join(dir, role), 'utf8');
  if (body) headers['Content-Type'] = 'application/json';
  return fetch(base + route, { method, headers, body: JSON.stringify(body), redirect: 'error', signal: AbortSignal.timeout(25000) });
}
async function get(route, role) {
  const res = await request(route, 'GET', undefined, role);
  assert.equal(res.status, 200, 'Falha na consulta');
  return res.json();
}
async function login(key, role) {
  const email = process.env['TEST_' + key + '_EMAIL'];
  const password = process.env['TEST_' + key + '_PASSWORD'];
  if (!email || !password) return false;
  const res = await request('/auth/sign-in', 'POST', { email, password });
  assert.equal(res.status, 200, 'Falha no login de ' + role);
  const cookies = res.headers.getSetCookie().map(value => value.split(';')[0]).join('; ');
  await writeFile(join(dir, role), cookies, { mode: 0o600 });
  assert.ok((await get('/auth/me', role)).user?.role === role, 'Papel incorreto');
  return true;
}
function state(item) {
  return [item?.statusAtual ?? 'inexistente', item?.historico.length ?? 0, item?.apoios.length ?? 0];
}
async function attempt(label, target, action, expected, delta = {}) {
  const before = state(await get(target));
  const res = await action();
  const after = state(await get(target));
  console.log(label, res.status, before.join('/'), '→', after.join('/'));
  assert.equal(res.status, expected, label);
  assert.deepEqual(after, [delta.status ?? before[0], before[1] + (delta.history ?? 0), before[2] + (delta.support ?? 0)], label);
}
try {
  const list = await get(path);
  assert.ok(list.length, 'Requer uma ocorrência de controle na base de teste.');
  let target = path + '/' + encodeURIComponent(list[0].id);
  const patch = (role, body = change) => request(target + '/status', 'PATCH', body, role);
  const support = role => request(target + '/apoios', 'POST', {}, role);
  await attempt('Visitante altera status', target, () => patch(), 401);
  await attempt('Visitante cria', target, () => request(path, 'POST', fixture), 401);
  const afterCreate = await get(path);
  assert.equal(afterCreate.length, list.length);
  assert.ok(!afterCreate.some(item => item.titulo === fixture.titulo));
  await attempt('Visitante apoia', target, () => support(), 401);

  const citizen = await login('CITIZEN', 'cidadao');
  const moderator = await login('MODERATOR', 'moderador');
  if (citizen) {
    const created = await request(path, 'POST', fixture, 'cidadao');
    assert.equal(created.status, 201);
    const { id } = await created.json();
    assert.ok(typeof id === 'string' && id.length);
    target = path + '/' + encodeURIComponent(id);
    const fresh = await get(target);
    console.log('Cidadão cria', created.status, 'inexistente/0/0 →', state(fresh).join('/'));
    assert.ok(fresh.titulo === fixture.titulo);
    assert.deepEqual(state(fresh), ['Aberta', 1, 0]);
    await attempt('Cidadão apoia', target, () => support('cidadao'), 201, { support: 1 });
    await attempt('Apoio repetido', target, () => support('cidadao'), 409);
    await attempt('Cidadão altera status', target, () => patch('cidadao'), 403);
  }
  if (citizen && moderator) {
    await attempt('Moderador sem justificativa', target, () => patch('moderador', { ...change, observacao: '' }), 400);
    await attempt('Moderador com justificativa', target, () => patch('moderador'), 200, { status: change.status, history: 1 });
  }
  const before = state(await get(target));
  const publicList = await get(path);
  const detail = await get(target);
  const after = state(detail);
  console.log('GET público', 200, before.join('/'), '→', after.join('/'));
  assert.deepEqual(after, before);
  assert.ok(!/[\w.+-]+@[\w.-]+\.[a-z]{2,}/i.test(JSON.stringify([publicList, detail])), 'E-mail no conteúdo público');
  if (citizen && moderator) {
    for (const item of [detail, publicList.find(row => row.id === detail.id)]) {
      assert.ok(item?.historico.some(event => event.autor === 'Moderador' && event.observacao === change.observacao && event.novoStatus === change.status), 'Autoria pública incorreta');
    }
    console.log('Oito casos passaram.');
  } else {
    console.log('Rodada parcial. A validação completa requer as duas contas de teste.');
    process.exitCode = 2;
  }
} catch (error) {
  console.error('Rodada interrompida:', error instanceof assert.AssertionError ? error.message.split('\n')[0] : error.name);
  process.exitCode = 1;
} finally {
  await rm(dir, { recursive: true, force: true });
}
