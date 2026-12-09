import { fork } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, cp, symlink, readFile } from 'node:fs/promises';
import { parseEnv } from 'node:util';
import { tmpdir } from 'node:os';
import { join,resolve } from 'node:path';

export const base = 'http://127.0.0.1:3217';
export const accounts = parseEnv(await readFile('tests/contas-ficticias.env','utf8'));
let app, mock, dir;
let env = {...process.env,...accounts, SUPABASE_URL:'http://127.0.0.1:3218',FICTICIO_PORT:'3218',MODERATOR_EMAILS:'',NEXT_TELEMETRY_DISABLED:'1',NODE_ENV:'development'};
async function stop(child) {
  if (!child || child.exitCode !== null || child.signalCode) return;
  const exited=once(child,'exit');
  child.kill();
  await exited;
}
export async function startApp() {
  app=fork(join(dir,'app-ficticio.cjs'),[],{cwd:dir,env,execArgv:[],silent:true});
  app.stdout.resume(); app.stderr.resume();
  const signal=AbortSignal.timeout(35000);
  await Promise.race([once(app,'message',{signal}),once(app,'exit',{signal}).then(()=>{throw Error('Falha ao iniciar o app fictício');})]);
}
export async function start({real = false} = {}) {
  if (real) env={...process.env,NEXT_TELEMETRY_DISABLED:'1',NODE_ENV:'development'};
  else env.NEXT_PUBLIC_DEMO_FICTICIA='1';
  dir=await mkdtemp(join(tmpdir(),'civico-http-ficticio-'));
  for(const f of ['src','tsconfig.json','package.json','postcss.config.mjs','next.config.ts']) await cp(f,join(dir,f),{recursive:true});
  await cp('tests/app-ficticio.cjs',join(dir,'app-ficticio.cjs'));
  await symlink(resolve('node_modules'),join(dir,'node_modules'),process.platform==='win32'?'junction':'dir');
  if (real) {await startApp(); return;}
  mock=fork(resolve('scripts/supabase-ficticio.mjs'),[],{cwd:dir,env,execArgv:[],silent:true});
  mock.stdout.resume(); mock.stderr.resume();
  await once(mock,'message',{signal:AbortSignal.timeout(5000)});
  await startApp();
}
export async function restart(){await stop(app); await startApp();}
export async function finish(){await stop(app); await stop(mock);}

