# Estado do projeto

## Seção técnica

**P1** — Validado no Supabase de teste em 09/12/2026, commit `3af4c52` (PR #2). Oito casos aprovados: 401, 401, 201/201, 409, 403, 400, 200 e consulta pública sem e-mail.

| Caso | Ensaio fictício (6fdf4a3) | Ambiente real (Supabase de teste, 3af4c52) |
|---|---|---|
| Visitante altera status | 401 | 401, Aberta, histórico 1 → 1 |
| Visitante cria ou apoia | 401 em ambas | 401 em ambas, controle Aberta, histórico 1 → 1 em cada tentativa |
| Cidadão cria e apoia | 201/201 | 201/201, inexistente → Aberta, histórico 0 → 1 → 1, apoios 0 → 1 |
| Apoio repetido | 409 | 409, Aberta, histórico 1 → 1, apoios 1 → 1 |
| Cidadão altera status | 403 | 403, Aberta, histórico 1 → 1 |
| Moderador sem justificativa | 400 | 400, Aberta, histórico 1 → 1 |
| Moderador com justificativa | 200 | 200, Aberta → Em Análise, histórico 1 → 2 |
| Consulta pública | 200, Moderador sem e-mail | 200, Em Análise, histórico 2 → 2. Lista e detalhe mostraram Moderador sem e-mail. |

A rodada anterior em cc301ad foi interrompida porque o Supabase recusou a chave pública. Após sua correção, a primeira tentativa em 3af4c52 identificou os pares de contas trocados no .env.local. A consulta a public.user_roles confirmou a conta moderadora antes da rodada aprovada. O roteiro da P1 (scripts/p1-real.mjs e scripts/validar-p1.mjs) usou os pares invertidos apenas no processo de teste e terminou com saída 0. Os nomes no .env.local foram depois alinhados aos papéis para a próxima execução de `npm run validar:p1`.

**Build da P1:** `npm run build` no checkout limpo de `3af4c52`, após `git fetch origin` e conferência da ponta do PR #2, terminou com saída 0. Os 15 testes automatizados da apresentação foram executados separadamente em `2ced67e`.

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

- Revisar, nessa ordem, 20261211000000_p3_regras.sql e 20261212000000_rotinas_servidor.sql. A aplicação no Supabase de teste aguarda autorização.
- Depois das migrações, conferir dois cidadãos distintos e um moderador no .env.local do projeto de teste. Rodar `npm run validar:integracao` no checkout do PR #6 e registrar o hash e os resultados. A integração dos PRs #3 a #6 no ambiente real segue pendente.
- A hospedagem na Vercel é uma etapa posterior.
- P2/P3: revisar a migração P3 com o responsável pelo Supabase de teste. Após aplicação autorizada pelo Carlos, repetir a validação de concorrência e regras no projeto de teste. O comando `npm run test:p2` sempre usa um banco descartável local.
- Na versão de entrega, revisar também 20261212000000_rotinas_servidor.sql antes da aplicação autorizada no Supabase de teste. Preencher TEST_SECOND_CITIZEN_EMAIL e TEST_SECOND_CITIZEN_PASSWORD no .env.local, além das quatro variáveis da P1. Depois, executar `npm run validar:integracao` no checkout da ponta do PR #6. As contas de cidadão precisam ser distintas.
- Revisar os PRs encadeados pela ordem #2, #3, #4, #5, #6 e conferir a base de cada PR antes de integrar. Para a hospedagem autorizada, configurar o projeto Vercel e as variáveis do servidor conforme README, executar `npm run build` e conferir os fluxos na URL de destino antes da tag final.
