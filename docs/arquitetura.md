# Arquitetura do MVP

## Objetivo

O Rastreador Cívico Belém acompanha cada demanda urbana desde o registro. O histórico preserva o status anterior, o novo status, a data, a hora e as observações de cada mudança. Os relatos e apoios são comunitários e não representam validação oficial nem consenso da população.

## Componentes

- **Interface:** Next.js com React, TypeScript e Tailwind CSS; tela responsiva de listagem, cadastro e detalhes.
- **API:** rotas REST no próprio Next.js (`/api/ocorrencias`, `/api/ocorrencias/:id`, `PATCH /api/ocorrencias/:id/status` e `POST /api/ocorrencias/:id/apoios`).
- **Persistência:** JSON local em `data/ocorrencias.json` quando as variáveis Supabase não estão definidas; Supabase/PostgreSQL quando `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` estão configuradas. O JSON é criado com dois exemplos fictícios e fica fora do controle de versão.
- **Operações transacionais no Supabase:** funções SQL criam ocorrência com histórico inicial, mudam status com evento correspondente e registram apoio com restrição contra duplicidade.
- **Identidade de apoio:** identificador anônimo gerado e mantido no navegador. Serve apenas para impedir apoio repetido no protótipo; não é autenticação.

## Execução

Requer Node.js 20.9 ou superior. Execute `npm ci` e depois `npm run dev`; acesse `http://localhost:3000`. Sem variáveis Supabase, o MVP mantém o modo JSON local. Para usar PostgreSQL, aplique `supabase/migrations/20261113000000_initial_schema.sql` em um projeto Supabase, copie `.env.example` para `.env.local` e preencha as credenciais no servidor. Para migrar os dados locais já existentes, gere `data/ocorrencias.json` (execute a aplicação uma vez) e rode `npm run db:import-json`. Para produção, use `npm run build` e `npm start` com as mesmas variáveis configuradas.

## Limites e evolução

O modo JSON é apenas local e não oferece concorrência segura, cópias de segurança ou compartilhamento entre instâncias. O caminho Supabase usa uma chave administrativa apenas no servidor, com RLS habilitado e sem acesso direto dos papéis públicos. Como o MVP não tem autenticação, a chave administrativa é a fronteira de segurança e as rotas da aplicação ficam públicas; isso serve para prototipagem, não para uma implantação pública sem controles adicionais. A integração foi preparada, mas depende de um projeto Supabase, execução da migração SQL e configuração de segredos. Não há mapa, GPS, chat, integração institucional ou IA no produto.
