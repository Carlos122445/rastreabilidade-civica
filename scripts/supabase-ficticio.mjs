// Serviço fictício para o ensaio P1. Todos os registros vivem na memória.
import { createServer } from 'node:http';
import { TRANSITIONS } from '../src/lib/regras.ts';
import { randomUUID } from 'node:crypto';

const accounts = ['CITIZEN', 'MODERATOR', 'SECOND_CITIZEN'].filter(key => process.env['TEST_' + key + '_EMAIL'] && process.env['TEST_' + key + '_PASSWORD']).map(key => ({
  id: randomUUID(), email: process.env['TEST_' + key + '_EMAIL'],
  password: process.env['TEST_' + key + '_PASSWORD'],
  role: key === 'MODERATOR' ? 'moderador' : 'cidadao',
}));
const sessions = new Map();
const occurrences = [], history = [], supports = [];
const now = () => new Date().toISOString();
function create(input) {
  const id = randomUUID();
  occurrences.push({ id, title: input.p_title, description: input.p_description, category: input.p_category,
    neighborhood: input.p_neighborhood, street: input.p_street, created_at: now(), current_status: 'Aberta' });
  history.push({ id: randomUUID(), occurrence_id: id, previous_status: null, new_status: 'Aberta', created_at: now() });
  return id;
}
create({ p_title: 'Controle fictício P1', p_neighborhood:'Marco', p_description:'Descrição fictícia', p_category:'Outro', p_street:'Rua fictícia' });

const server = createServer(async (req, res) => {
  const reply = (code, data) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(data)); };
  try {
    const url = new URL(req.url, 'http://localhost');
    let raw = '';
    for await (const chunk of req) raw += chunk;
    const body = raw ? JSON.parse(raw) : {};
    if (url.pathname === '/auth/v1/token' && req.method === 'POST') {
      const user = accounts.find(a => a.email === body.email && a.password === body.password);
      if (!user) return reply(401, {});
      const token = randomUUID();
      sessions.set(token, user);
      return reply(200, { access_token: token, refresh_token: randomUUID() });
    }
    if (url.pathname === '/auth/v1/user') {
      const user = sessions.get(req.headers.authorization?.slice(7));
      return user ? reply(200, { id: user.id, email: user.email }) : reply(401, {});
    }
    if (req.headers.apikey !== process.env.SUPABASE_SERVICE_ROLE_KEY) return reply(403, {});
    if (req.method === 'GET') {
      const tables = { '/rest/v1/occurrences': occurrences, '/rest/v1/status_history': history, '/rest/v1/supports': supports };
      if (tables[url.pathname]) return reply(200, tables[url.pathname]);
      if (url.pathname === '/rest/v1/user_roles') {
        const user = accounts.find(a => 'eq.' + a.id === url.searchParams.get('user_id'));
        return reply(200, user ? [{ role: user.role }] : []);
      }
    }
    if (url.pathname === '/rest/v1/rpc/resolve_user_role' && req.method === 'POST') {
      const user=accounts.find(a=>a.id===body.p_user_id);
      return user ? reply(200,user.role) : reply(404,{});
    }
    if (req.method !== 'POST') return reply(404, {});
    if (url.pathname === '/rest/v1/rpc/create_occurrence') return reply(200, create(body));
    const item = occurrences.find(row => row.id === body.p_occurrence_id);
    if (!item) return reply(404, { code: 'P0002' });
    if (url.pathname === '/rest/v1/rpc/add_occurrence_support') {
      if (supports.some(s => s.occurrence_id === item.id && s.user_identifier === body.p_user_identifier)) return reply(409, { code: '23505' });
      supports.push({ id: randomUUID(), occurrence_id: item.id, user_identifier: body.p_user_identifier, created_at: now() });
      return reply(200, true);
    }
    if (url.pathname === '/rest/v1/rpc/remove_occurrence_support') {
      const i = supports.findIndex(s=>s.occurrence_id===item.id && s.user_identifier===body.p_user_identifier);
      if(i>=0) supports.splice(i,1);
      return reply(200,i>=0);
    }
    if (url.pathname === '/rest/v1/rpc/change_occurrence_status') {
      if (!TRANSITIONS[item.current_status]?.includes(body.p_new_status)) return reply(409,{code:'P0001'});
      history.push({ id: randomUUID(), occurrence_id: item.id, previous_status: item.current_status, new_status: body.p_new_status,
        observation: body.p_observation, author_email: body.p_author_email, author_id: body.p_author_id, created_at: now() });
      item.current_status = body.p_new_status;
      return reply(200, true);
    }
    reply(404, {});
  } catch { reply(400, {}); }
});
server.listen(Number(process.env.FICTICIO_PORT || 3198), '127.0.0.1',()=>process.send?.('pronto'));
