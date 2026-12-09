import { readFile } from 'node:fs/promises';
import path from 'node:path';

const url = process.env.SUPABASE_URL?.replace(/\/$/, '');
const apikey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !apikey) throw Error('Configure o Supabase de destino no .env.local.');
const source = process.argv[2] ? path.resolve(process.argv[2]) : new URL('../data/ocorrencias.json', import.meta.url);
const rows = JSON.parse(await readFile(source,'utf8'));
if (!Array.isArray(rows)) throw Error('A importação requer uma lista de ocorrências.');
const response = await fetch(url + '/rest/v1/rpc/import_legacy_occurrences',{
  method:'POST',redirect:'error',headers:{apikey,Authorization:'Bearer '+apikey,'Content-Type':'application/json'},
  body:JSON.stringify({p_rows:rows})
});
if (!response.ok) throw Error('Importação recusada. HTTP '+response.status);
console.log('Novas ocorrências importadas:',await response.json());
