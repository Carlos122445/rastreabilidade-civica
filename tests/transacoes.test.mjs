import { test } from 'vitest';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

test('PostgreSQL fictício preserva escritas concorrentes e histórico após reinício e recusa transição inválida', async()=>{
  await promisify(execFile)(process.execPath,['tests/postgres-ficticio.mjs'],{timeout:85000});
},90000);
