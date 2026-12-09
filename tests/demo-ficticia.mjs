import { start, finish, base } from './ambiente-ficticio.mjs';
let closing = false;
async function close() {
  if (closing) return;
  closing = true;
  await finish();
}
process.on('SIGINT',close);
process.on('SIGTERM',close);
try {
  await start();
  console.log('Demonstração fictícia em '+base+'. Contas editáveis em tests/contas-ficticias.env. Ctrl+C encerra.');
} catch(error) {
  console.error('A demonstração fictícia não iniciou:',error.message);
  await close();
  process.exitCode=1;
}
