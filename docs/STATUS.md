# Estado do projeto

## Seção técnica

P1 em validação. Rodada de 09/12/2026 na ponta do PR #2, commit `36d1b62`, com checkout limpo e stash fora do teste. Commits 839d89e (configuração local) e 7e305a5 (privacidade).
A autoria pública usa o rótulo Moderador. O e-mail continua registrado no banco.

| Verificação | Esperado | Observado |
|---|---|---|
| GET /auth/v1/settings no Supabase | confirmação ativa | HTTP 200, mailer_autoconfirm=false |
| npm run build | sucesso | saída 0 |
| Visitante altera status | 401, sem alteração | Passou. HTTP 401, Aberta → Aberta, histórico 1 → 1. |
| Cidadão altera status | 403, sem alteração | aguardando contas de teste |
| Moderador sem justificativa | 400, sem alteração | aguardando contas de teste |
| Moderador com justificativa | 200, histórico +1 com autoria | aguardando contas de teste |
| Visitante cria ou apoia | 401 em ambos | Passou. Criação e apoio retornaram 401. Em cada tentativa, Aberta → Aberta e histórico 1 → 1 na ocorrência de controle. Total de ocorrências 11 → 11 e apoios 1 → 1. |
| Cidadão cria e apoia | 201 em ambos | aguardando contas de teste |
| Apoio repetido | 409 | aguardando contas de teste |
| GET público | autoria Moderador e nenhum e-mail | Parcial. HTTP 200. Nenhum endereço de e-mail encontrado entre as 11 ocorrências. Conferência do rótulo Moderador aguardando contas de teste e uma mudança de status com autoria. Na ocorrência de controle, Aberta → Aberta e histórico 1 → 1. |

Os cinco casos autenticados aguardam as credenciais de teste no arquivo local. As variáveis TEST_CITIZEN_EMAIL, TEST_CITIZEN_PASSWORD, TEST_MODERATOR_EMAIL e TEST_MODERATOR_PASSWORD estavam ausentes. A verificação de autoria exige consultar o histórico público após uma mudança feita pelo moderador.

Comandos e método da rodada:

1. Conferir a versão com `git fetch origin`, `git ls-remote origin refs/pull/2/head`, `git rev-parse HEAD` e `git status --short`.
2. Iniciar o Next.js em localhost na porta 3187. Usar `Invoke-RestMethod` para consultar a lista e os detalhes da ocorrência de controle antes e depois de cada tentativa.
3. Usar `Invoke-WebRequest -SkipHttpErrorCheck` sem cookies para enviar `PATCH /api/ocorrencias/{id}/status` com status e justificativa, `POST /api/ocorrencias` com os campos preenchidos e `POST /api/ocorrencias/{id}/apoios` com objeto vazio.
4. Consultar `GET /api/ocorrencias` sem cookies e verificar a presença do rótulo e de endereços de e-mail no JSON público.

As linhas sobre configuração de e-mail e build reproduzem verificações anteriores. Hospedagem pendente.

### Reexecução da P1 no commit `5d85e55`

Com o app do checkout na porta 3187, executar `node --env-file=.env.local scripts/validar-p1.mjs`. O script confere o hash do PR, usa as contas locais disponíveis e remove os cookies temporários ao terminar. Cada rodada autenticada com cidadão cria uma ocorrência identificada como fictícia na base de teste.

| Tentativa | Esperado | Observado em 09/12/2026 |
|---|---|---|
| Visitante altera status | 401 e histórico intacto | 401, Aberta → Aberta, histórico 1 → 1 |
| Visitante cria | 401 e nenhuma criação | 401, total inalterado, controle Aberta → Aberta, histórico 1 → 1 |
| Visitante apoia | 401 e nenhum apoio | 401, apoios 1 → 1, Aberta → Aberta, histórico 1 → 1 |
| Consulta pública | 200, autoria Moderador e ausência de e-mail | 200, nenhum e-mail na lista ou no detalhe, Aberta → Aberta, histórico 1 → 1. Autoria pendente. |
| Cinco casos autenticados | Resultados da tabela acima | Aguardando as duas contas locais |

Duas tentativas iniciais atingiram o limite de 25 segundos da consulta. Após reiniciar o app com cache de compilação novo, a rodada terminou com código 2 (parcial). O código 0 exige a aprovação dos oito casos.
