# Estado do projeto

## Seção técnica

P1 em validação. Commits 839d89e (configuração local) e 7e305a5 (privacidade).
A autoria pública usa o rótulo Moderador. O e-mail continua registrado no banco.

| Verificação | Esperado | Observado |
|---|---|---|
| GET /auth/v1/settings no Supabase | confirmação ativa | HTTP 200, mailer_autoconfirm=false |
| npm run build | sucesso | saída 0 |
| Visitante altera status | 401, sem alteração | pendente |
| Cidadão altera status | 403, sem alteração | pendente |
| Moderador sem justificativa | 400, sem alteração | pendente |
| Moderador com justificativa | 200, histórico +1 com autoria | pendente |
| Visitante cria ou apoia | 401 em ambos | pendente |
| Cidadão cria e apoia | 201 em ambos | pendente |
| Apoio repetido | 409 | pendente |
| GET público | sem e-mail | pendente |

A chave de servidor está pendente no .env.local. O seed e os testes reais ainda não foram executados. Status e contagens antes e depois ainda não foram medidos. Hospedagem pendente.

Comandos de conferência: git ls-remote origin codex/p1-auth-authorization, git fetch origin, git pull --ff-only, GET /auth/v1/settings e npm run build.
