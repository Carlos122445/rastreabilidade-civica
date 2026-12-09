# Estado do projeto

## Seção técnica

P1. Execução fictícia `6fdf4a3` e execução real parcial `5d85e55`. As consultas antes e depois mediram o status e o tamanho do histórico.

| Caso | Esperado | Ensaio fictício | Ambiente real (Supabase de teste) |
|---|---|---|---|
| Visitante altera status | 401 | 401, Aberta, 1 → 1 | 401, Aberta, 1 → 1 |
| Cidadão altera status | 403 | 403, Aberta, 1 → 1 | Pendente |
| Moderador sem justificativa | 400 | 400, Aberta, 1 → 1 | Pendente |
| Moderador com justificativa | 200 e histórico +1 | 200, Aberta → Em Análise, 1 → 2 | Pendente |
| Visitante cria ou apoia | 401 nas duas tentativas | 401 em ambas, controle Aberta, 1 → 1 | 401 em ambas, controle Aberta, 1 → 1 |
| Cidadão cria e apoia | 201 em ambas | 201 em ambas, inexistente → Aberta, 0 → 1 → 1 | Pendente |
| Apoio repetido | 409 | 409, Aberta, histórico e apoios 1 → 1 | Pendente |
| GET público | 200, Moderador e nenhum e-mail | 200, Em Análise, 2 → 2, autoria e privacidade passaram | 200, Aberta, 1 → 1, sem e-mail. Falta evento com autoria |

Build anterior com saída 0. Configuração real de confirmação de e-mail verificada anteriormente por GET /auth/v1/settings (200). Comandos do ensaio: `git fetch origin`, `git ls-remote origin refs/pull/2/head` e `node scripts/validar-p1.mjs --simulado` com app local na porta 3197 e serviço fictício na 3198. Na rodada real anterior duas consultas expiraram em 25 segundos. A reexecução com cache de compilação novo terminou parcial.

### P2 — persistência transacional

| Verificação | Ensaio fictício | Ambiente real (Supabase de teste) |
|---|---|---|
| Dois clientes PostgreSQL simultâneos | Passou. Dois apoios distintos e duas mudanças concorrentes preservadas, quatro eventos no total | Pendente |
| Reinício do servidor PostgreSQL | Passou. Status, dois apoios e conteúdo integral dos quatro eventos idênticos | Pendente |

Comando: `npm run test:p2`. O teste cria um cluster PostgreSQL local isolado e aplica as migrações somente ali. A aplicação encaminha criação, apoio e status para RPCs quando o Supabase está configurado. Configurações incompletas geram erro antes do acesso ao JSON.

### P3 — regras e autoria

| Verificação | Ensaio fictício | Ambiente real (Supabase de teste) |
|---|---|---|
| Migração, limite de título, transição inválida e histórico imutável | Passaram em PostgreSQL isolado por `npm run test:p2` | Migração pendente |
| Retirada do próprio apoio | Apoio inexistente preservou os demais; retirada válida reduziu 2 → 1 | Pendente |
| Interface e regras | TypeScript passou com `npx tsc --noEmit`. Login, justificativa, rótulos e retirada integrados à UI | Pendente |

Transições em `src/lib/regras.ts` e na migração P3. O rótulo de confirmação corresponde somente ao estado explícito de confirmação por responsável.

### P4 — suíte automatizada

| Verificação | Ensaio fictício | Ambiente real (Supabase de teste) |
|---|---|---|
| CT-01 a CT-10, API, permissões e acessibilidade | 13 testes de interface/API aprovados, incluindo troca de perfil, retirada e reinício do app | Pendente |
| PostgreSQL isolado | 1 teste integrado aprovado com concorrência, reinício, reabertura e transição inválida | Pendente |

`npm test` no commit `3794c13` do PR #5: 14/14, saída 0. Vitest usa Playwright em contextos independentes e axe na página principal. Ajustamos contraste e a ordem da verificação de acessibilidade após falha transitória do navegador ao navegar logo após reinício. Uma execução paralela anterior atingiu o limite interno de 85 s do PostgreSQL. A suíte final é sequencial.
Reexecuções individuais com `npm run test:p2` nos commits dos PRs #3 (`d03282c`) e #4 (`54179ce`) também passaram.

### Para o Carlos ajustar

- No checkout do PR #2, preencher TEST_CITIZEN_EMAIL, TEST_CITIZEN_PASSWORD, TEST_MODERATOR_EMAIL e TEST_MODERATOR_PASSWORD no arquivo local .env.local com contas confirmadas do Supabase de teste. Executar `npm run validar:p1`. O script inicia o app na porta local 3187. Essa porta precisa estar disponível. Conferir a tabela e registrar o hash após a execução.
- P2/P3: revisar a migração P3 com o responsável pelo Supabase de teste. Após aplicação autorizada pelo Carlos, repetir a validação de concorrência e regras no projeto de teste. O comando `npm run test:p2` sempre usa um banco descartável local.
