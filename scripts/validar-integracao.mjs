import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFile, mkdtemp, writeFile, rm } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { start, finish, restart, base, accounts } from '../tests/ambiente-ficticio.mjs';

const real=process.argv.includes('--real');
const env=real ? process.env : accounts;
const roles=['CITIZEN','SECOND_CITIZEN','MODERATOR'];
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',timeout:30000}).trim();
git('fetch','origin');
const head=git('rev-parse','HEAD');
assert.ok(git('ls-remote','origin','refs/pull/6/head').startsWith(head+'\t'), 'Atualize o checkout do PR de entrega.');
assert.equal(git('status','--porcelain'),'','O checkout deve estar limpo.');
if (real && !(env.SUPABASE_URL && env.SUPABASE_ANON_KEY && env.SUPABASE_SERVICE_ROLE_KEY)) throw Error('Preencha a configuração Supabase de teste.');
for(const key of roles) if(!env['TEST_'+key+'_EMAIL']||!env['TEST_'+key+'_PASSWORD']) throw Error('Preencha as contas de teste no .env.local.');
console.log(real?'SUPABASE DE TESTE — cria uma ocorrência fictícia':'ENSAIO FICTÍCIO LOCAL',head.slice(0,7));
const dir=await mkdtemp(join(tmpdir(),'civico-sessao-'));
async function request(route,method='GET',body,role){
  const headers={'Content-Type':'application/json'};
  if(role) headers.Cookie=await readFile(join(dir,role),'utf8');
  return fetch(base+'/api'+route,{method,headers,body:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(30000)});
}
async function json(route){
  const r=await request(route); assert.equal(r.status,200); return r.json();
}
try {
  await start({real});
  for(const role of roles){
    const res=await request('/auth/sign-in','POST',{email:env['TEST_'+role+'_EMAIL'],password:env['TEST_'+role+'_PASSWORD']});
    assert.equal(res.status,200,'Login de '+role);
    await writeFile(join(dir,role),res.headers.getSetCookie().map(c=>c.split(';')[0]).join('; '),{mode:0o600});
    const me=await(await request('/auth/me','GET',undefined,role)).json();
    assert.ok(me.user?.role === (role==='MODERATOR'?'moderador':'cidadao'),'Papel da conta incorreto');
  }
  const fixture=JSON.parse(await readFile('tests/ficticios.json','utf8'));
  fixture.titulo='Fictício '+fixture.titulo.slice(0,76)+' '+randomUUID().slice(0,8);
  const created=await request('/ocorrencias','POST',fixture,'CITIZEN');
  assert.equal(created.status,201);
  const {id}=await created.json(); assert.ok(id);
  const path='/ocorrencias/'+encodeURIComponent(id);
  const status=(s,role='MODERATOR')=>request(path+'/status','PATCH',{status:s,observacao:'Ensaio de concorrência fictício'},role);
  const supports=await Promise.all(roles.slice(0,2).map(r=>request(path+'/apoios','POST',{},r)));
  assert.deepEqual(supports.map(r=>r.status),[201,201]);
  assert.equal((await status('Em Análise')).status,200);
  const changes=await Promise.all([status('Em Revisão'),status('Em Execução')]);
  assert.deepEqual(changes.map(r=>r.status),[200,200]);
  const before=await json(path);
  assert.equal(before.apoios.length,2);
  assert.equal(before.historico.length,4);
  assert.equal(new Set(before.historico.map(h=>h.novoStatus)).size,4);
  for(const [i,event] of before.historico.entries()){
    if(i){assert.equal(event.statusAnterior,before.historico[i-1].novoStatus);assert.ok(event.autor==='Moderador');}
  }
  assert.equal(before.statusAtual,before.historico.at(-1).novoStatus);
  await restart();
  assert.deepEqual(await json(path),before);
  console.log('Dois apoios, duas mudanças concorrentes, quatro eventos em sequência e snapshot idêntico após reinício do app.');
} catch(error) {
  console.error('Falha na integração:',error instanceof assert.AssertionError ? error.message.split('\n')[0] : error.name);
  process.exitCode=1;
} finally {
  try { await finish(); } finally {await rm(dir,{recursive:true,force:true});}
}
