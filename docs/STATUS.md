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

### P5 — apresentação, revisão e hospedagem

| Verificação | Ensaio fictício | Ambiente real (Supabase de teste) |
|---|---|---|
| Versão de estudo e entrega, `2ced67e` | `npm test` passou em 15/15. Prévia antes de gravar, dois cenários de quatro eventos, atualização da outra sessão, acessibilidade básica e importação transacional verificados | Pendente |
| Concorrência de ponta a ponta, `2ced67e` | `npm run validar:integracao:ficticia` passou. Dois apoios, duas mudanças simultâneas, quatro eventos em sequência; conteúdo idêntico após reiniciar o app | Aguardando três contas |
| Compilação de produção, `2ced67e` | `npm run build` passou em uma exportação do commit sem arquivo de segredos. Rota /estudo gerada | Hospedagem pendente |

A revisão corrigiu contraste, nome exibido, atualização do detalhe, gravação dos papéis e importação de registros antigos. Uma falha no lote de importação reverte as gravações dessa transação; repetir o lote preserva ocorrências existentes. Os testes SQL usaram PostgreSQL local. A tag `estudo-ficticio-2026-12-09` identifica a versão de apresentação. A revisão do ambiente hospedado e a tag de entrega final dependem do aceite.

### Fechamento antes da apresentação

| Verificação | Ensaio fictício | Ambiente real (Supabase de teste) |
|---|---|---|
| P1 | Oito casos aprovados | Oito casos aprovados no commit 3af4c52. Build aprovado, PR #2 integrado à main em 2177c5c. |
| Integração P3 e rotinas | Rodada anterior aprovada em 2ced67e | Não executada. O comando de vínculo do CLI parou em AccessTokenRequiredError, antes da listagem do histórico remoto. |
| Hospedagem Vercel | Demonstração local disponível | Não executada |

Na revisão do commit be67011, a rota validou o papel da sessão e a chamada RPC foi conferida no código: o cliente do servidor usa SUPABASE_SERVICE_ROLE_KEY. O diff adicionou somente REVOKE e GRANT explícitos ao final da P3. Nenhuma migração foi aplicada nesta rodada. Para retomar, autenticar o CLI, vincular o projeto de teste e verificar se somente as duas migrações previstas estão pendentes antes de qualquer push ao banco.

### Para o Carlos ajustar

- No checkout do PR #2, preencher TEST_CITIZEN_EMAIL, TEST_CITIZEN_PASSWORD, TEST_MODERATOR_EMAIL e TEST_MODERATOR_PASSWORD no arquivo local .env.local com contas confirmadas do Supabase de teste. Executar `npm run validar:p1`. O script inicia o app na porta local 3187. Essa porta precisa estar disponível. Conferir a tabela e registrar o hash após a execução.
- P2/P3: revisar a migração P3 com o responsável pelo Supabase de teste. Após aplicação autorizada pelo Carlos, repetir a validação de concorrência e regras no projeto de teste. O comando `npm run test:p2` sempre usa um banco descartável local.
- Na versão de entrega, revisar também 20261212000000_rotinas_servidor.sql antes da aplicação autorizada no Supabase de teste. Preencher TEST_SECOND_CITIZEN_EMAIL e TEST_SECOND_CITIZEN_PASSWORD no .env.local, além das quatro variáveis da P1. Depois, executar `npm run validar:integracao` no checkout da ponta do PR #6. As contas de cidadão precisam ser distintas.
- Revisar os PRs encadeados pela ordem #2, #3, #4, #5, #6 e conferir a base de cada PR antes de integrar. Para a hospedagem autorizada, configurar o projeto Vercel e as variáveis do servidor conforme README, executar `npm run build` e conferir os fluxos na URL de destino antes da tag final.
