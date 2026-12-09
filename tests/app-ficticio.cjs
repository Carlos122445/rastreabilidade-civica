// Executado dentro de uma cópia temporária sem .env.local.
const next = require('next');
const http = require('node:http');
(async () => {
  const app = next({dev:true, hostname:'127.0.0.1',port:3217});
  await app.prepare();
  http.createServer(app.getRequestHandler()).listen(3217,'127.0.0.1',()=>process.send('pronto'));
})().catch(()=>process.exit(1));
