import { beforeAll, afterAll, test, expect } from 'vitest';
import { chromium } from 'playwright';
import { AxeBuilder } from '@axe-core/playwright';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { start, finish, restart, base, accounts } from './ambiente-ficticio.mjs';

let browser,first,second,mod,page,id;
const fixture=JSON.parse(await readFile('tests/ficticios.json','utf8'));
const path='/api/ocorrencias';
const url=()=>path+'/'+id;
async function actor(key) {
  const context=await browser.newContext({baseURL:base});
  const r=await context.request.post('/api/auth/sign-in',{data:{email:accounts['TEST_'+key+'_EMAIL'],password:accounts['TEST_'+key+'_PASSWORD']}});
  expect(r.status()).toBe(200);
  return context;
}
beforeAll(async()=>{
  await start();
  const edge='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
  browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || (existsSync(edge)?edge:undefined)});
  first=await actor('CITIZEN'); second=await actor('SECOND_CITIZEN'); mod=await actor('MODERATOR');
  page=await first.newPage();
},90000);
afterAll(async()=>{try{await browser?.close();}finally{await finish();}},30000);
test('CT-01 lista ocorrências fictícias',async()=>{
  await page.goto(base);
  await page.getByRole('heading',{name:'Controle fictício P1'}).waitFor();
});
test('CT-02 busca e filtro',async()=>{
  const search=page.getByPlaceholder('Buscar por título, bairro ou categoria');
  await search.fill('Marco');
  expect(await page.locator('.occurrence-card').count()).toBe(1);
  await page.getByLabel('Filtrar por status').selectOption('Resolvida');
  await page.getByText('Nenhuma ocorrência por aqui').waitFor();
  await page.getByLabel('Filtrar por status').selectOption('Todas'); await search.fill('');
});
test('CT-03 cidadão cadastra por formulário e recebe identificador',async()=>{
  await page.getByRole('button',{name:'+ Registrar ocorrência'}).click();
  for(const [key,value] of Object.entries(fixture)){
    const field=page.locator('[name="'+key+'"]');
    if(key==='categoria') await field.selectOption(value); else await field.fill(value);
  }
  await page.getByRole('button',{name:'Pré-visualizar'}).click();
  await page.getByRole('region',{name:'Prévia da ocorrência'}).waitFor();
  expect((await(await first.request.get(path)).json()).some(x=>x.titulo===fixture.titulo)).toBe(false);
  await page.getByRole('button',{name:'Registrar ocorrência',exact:true}).click();
  await page.getByRole('heading',{name:fixture.titulo}).waitFor();
  const list=await (await first.request.get(path)).json(); id=list.find(x=>x.titulo===fixture.titulo).id;
  expect(await page.locator('article').innerText()).toContain(id);
});
test('CT-04 validação de campos',async()=>{expect((await first.request.post(path,{data:{...fixture,titulo:''}})).status()).toBe(400);});
test('CT-05 detalhe inclui histórico inicial',async()=>{const item=await(await first.request.get(url())).json();expect(item.historico).toHaveLength(1);expect(item.descricao).toBe(fixture.descricao);});
test('CT-06 outro cidadão encontra e apoia pela interface',async()=>{
  const other=await second.newPage(); await other.goto(base); await other.getByRole('heading',{name:fixture.titulo}).click();
  await other.getByRole('button',{name:/Apoiar ocorrência/}).click(); await other.getByRole('button',{name:'Retirar meu apoio'}).waitFor();
});
test('CT-07 apoio repetido',async()=>{expect((await second.request.post(url()+'/apoios')).status()).toBe(409);});
test('CT-08 moderador atualiza e dois navegadores exibem o evento',async()=>{
  const m=await mod.newPage(); await m.goto(base); await m.getByRole('heading',{name:fixture.titulo}).click();
  await m.getByLabel('Novo status').selectOption('Em Análise'); await m.getByLabel('Observação').fill('Justificativa fictícia'); await m.getByRole('button',{name:'Atualizar',exact:true}).click();
  await m.locator('.history').getByText('Justificativa fictícia').waitFor();
  await page.reload(); await page.getByRole('heading',{name:fixture.titulo}).click(); await page.locator('.history').getByText('Moderador').waitFor();
});
test('acessibilidade básica do conteúdo da página',async()=>{
  await page.goto(base);await page.getByRole('heading',{name:fixture.titulo}).waitFor();
  const audit=await new AxeBuilder({page}).include('main').withTags(['wcag2a','wcag2aa']).analyze();
  expect(audit.violations.map(v=>[v.id,v.nodes.map(n=>n.target)])).toEqual([]);
});
test('estudo exibe apenas o status atual para dois cenários fictícios equivalentes',async()=>{
  const cases=JSON.parse(await readFile('src/app/estudo/cenarios-ficticios.json','utf8'));
  expect(cases).toHaveLength(2);
  expect(cases[0].historico).toHaveLength(4);
  expect(cases[0].historico).toEqual(cases[1].historico);
  const study=await first.newPage(); await study.goto(base+'/estudo');
  for(const item of cases) {
    const card=study.getByRole('article').filter({hasText:item.titulo});
    expect(await card.innerText()).toContain(item.historico.at(-1).status);
    expect(await card.innerText()).not.toContain(item.historico[0].justificativa);
  }
  await study.close();
});
test('CT-09 reinício do servidor da aplicação preserva os dados',async()=>{
  const before=await(await first.request.get(url())).json();await restart();const after=await(await first.request.get(url())).json();expect(after).toEqual(before);
},60000);
test('CT-10 ID inexistente',async()=>{expect((await first.request.get(path+'/ausente')).status()).toBe(404);});
test('API anônima não altera status e cidadão recebe 403',async()=>{
  const data={status:'Em Execução',observacao:'Teste fictício'};
  expect((await fetch(base+url()+'/status',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})).status).toBe(401);
  expect((await first.request.patch(url()+'/status',{data})).status()).toBe(403);
});
test('retirada do próprio apoio e transição inválida',async()=>{
  expect((await first.request.delete(url()+'/apoios')).status()).toBe(404);
  expect((await second.request.delete(url()+'/apoios')).status()).toBe(204);
  const before=await(await first.request.get(url())).json();
  expect(before.apoios).toHaveLength(0);
  expect((await mod.request.patch(url()+'/status',{data:{status:'Aberta',observacao:'Transição fictícia inválida'}})).status()).toBe(409);
  expect(await(await first.request.get(url())).json()).toEqual(before);
});
