import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { setTimeout as wait } from 'node:timers/promises';
import net from 'node:net';

const keys = ['TEST_CITIZEN_EMAIL','TEST_CITIZEN_PASSWORD','TEST_MODERATOR_EMAIL','TEST_MODERATOR_PASSWORD'];
if (keys.some(key => !process.env[key])) throw new Error('Preencha as quatro variáveis TEST_* no .env.local.');
const probe = net.createServer();
probe.listen(3187, '127.0.0.1');
await once(probe, 'listening');
await new Promise(resolve => probe.close(resolve));
const app = spawn(process.execPath, ['node_modules/next/dist/bin/next','dev','--hostname','127.0.0.1','--port','3187'], {stdio:'inherit'});
try {
  let ready = false;
  for (let i = 0; i < 45 && app.exitCode === null; i++) {
    try { ready = (await fetch('http://127.0.0.1:3187/api/auth/me',{signal:AbortSignal.timeout(1000)})).ok; } catch {}
    if (ready) break;
    await wait(500);
  }
  if (!ready) throw new Error('O app não iniciou.');
  const test = spawn(process.execPath,['scripts/validar-p1.mjs'],{stdio:'inherit'});
  process.exitCode = (await once(test,'exit'))[0] ?? 1;
} finally {
  if (process.platform === 'win32' && app.exitCode === null) await once(spawn('taskkill',['/PID',String(app.pid),'/T','/F'],{stdio:'ignore'}),'exit');
  else app.kill();
}
