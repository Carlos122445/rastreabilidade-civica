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

### Reexecução real em 09/12/2026

Comando `npm run validar:p1`, checkout limpo no commit `cc301ad` confirmado em refs/pull/2/head. As quatro variáveis das contas estavam preenchidas.

| Verificação | Ensaio fictício | Ambiente real (Supabase de teste) |
|---|---|---|
| Visitante altera status | 401 | 401. Aberta → Aberta, histórico 1 → 1, apoios 1 → 1 |
| Visitante cria ou apoia | 401 em ambas | 401 em ambas. Em cada tentativa, controle Aberta → Aberta, histórico 1 → 1, apoios 1 → 1. Quantidade de ocorrências inalterada |
| Cinco casos autenticados e autoria pública | Passaram na rodada fictícia anterior | Pendentes. Login de cidadão pela API retornou 401. A rodada foi interrompida antes do GET final |

Diagnóstico separado: o endpoint de configurações do Supabase Auth respondeu HTTP 401 por chave de API inválida com a SUPABASE_ANON_KEY local. Os logins diretos de cidadão e moderador também receberam 401. As senhas e os papéis ainda não foram verificados.

### Para o Carlos ajustar

- Corrigir somente SUPABASE_ANON_KEY no .env.local, usando a chave pública anon ou publishable do mesmo projeto de teste indicado em SUPABASE_URL. Manter a chave de serviço separada. Após salvar, repetir `npm run validar:p1` na ponta do PR #2 e registrar os resultados.
