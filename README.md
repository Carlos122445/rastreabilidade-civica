# Plataforma de Rastreabilidade Cívica Territorial

MVP acadêmico web para registrar ocorrências urbanas em Belém/PA e acompanhar seu ciclo de vida por status, apoios comunitários e histórico cronológico.

## Stack

- Next.js 15.5.27 e React 19
- TypeScript 5.9
- Tailwind CSS 4
- Persistência em JSON local ou Supabase/PostgreSQL configurado no servidor

## Requisitos

Node.js 20.9 ou superior e npm.

## Instalação e execução local

```bash
npm install
npm run dev
```

Acesse [http://localhost:3000](http://localhost:3000). Na primeira execução, a aplicação cria `data/ocorrencias.json` com ocorrências fictícias para demonstração. O diretório `data/` é local e não deve ser versionado.

Para compilar e executar a versão de produção:

```bash
npm run build
npm start
```

## Supabase/PostgreSQL (opcional)

Sem configuração, a aplicação continua usando o JSON local. Para usar Supabase:

1. Aplique [`supabase/migrations/20261113000000_initial_schema.sql`](supabase/migrations/20261113000000_initial_schema.sql) em um projeto Supabase.
2. Copie `.env.example` para `.env.local` e preencha `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY`.
3. Mantenha a chave somente no servidor: não use prefixo `NEXT_PUBLIC_` nem a publique.
4. Para importar o JSON desta cópia, execute a aplicação uma vez para criar `data/ocorrencias.json` e então rode `npm run db:import-json`. Para importar o arquivo de outra cópia, passe o caminho: `npm run db:import-json -- "C:\caminho\para\data\ocorrencias.json"`.

O importador mantém os identificadores, histórico e apoios, e pode ser executado novamente sem duplicar os registros com os mesmos IDs. A integração foi preparada para uma instância Supabase real; a validação de conexão e a criação das tabelas dependem da configuração do projeto e das variáveis no servidor.

## Funcionalidades implementadas

- Listagem de ocorrências com busca textual e filtro por status.
- Cadastro com título, descrição, categoria, bairro e logradouro.
- Detalhes da ocorrência e histórico cronológico das mudanças.
- Registro de apoio e prevenção de apoio duplicado por identificador local do navegador.
- Alteração entre Aberta, Em Análise, Em Execução, Resolvida e Encerrada, com observação obrigatória e autoria no histórico para moderadores autenticados.
- API REST pelas rotas Next.js em `/api/ocorrencias`.

## Limitações conhecidas

- O arquivo JSON é apropriado para demonstração local e uma instância; não oferece concorrência transacional nem armazenamento compartilhado para hospedagem com múltiplas instâncias.
- Visitantes podem consultar ocorrências e histórico; criação e apoio exigem sessão autenticada; alteração de status exige o papel de moderador validado no servidor.
- A chave administrativa continua somente no servidor. Ela não substitui a autorização da API e ignora RLS, por isso as rotas verificam sessão e papel antes de gravar.
- Relatos e apoios não são verificados oficialmente.
- O login Supabase/Auth e os perfis mínimos de cidadão e moderador estão implementados nas rotas; a configuração do projeto, confirmação de e-mail e criação do primeiro moderador continuam dependentes do ambiente.
- Não há mapa/GPS, chat, integração com órgãos públicos ou IA.
- `sources/` contém documentos de referência sincronizados e dados acadêmicos locais; não faz parte do código publicado.

## Testes realizados

Os casos CT-01 a CT-10 foram exercitados manualmente pela interface e API: listagem, filtros, cadastro, validação, detalhes, apoio, bloqueio de duplicidade, alteração de status, histórico, persistência e resposta 404. O resultado detalhado está em [`docs/casos-de-teste.md`](docs/casos-de-teste.md). A instalação e a compilação de produção também foram verificadas.

## Documentação

- [Arquitetura](docs/arquitetura.md)
- [Modelo de dados](docs/modelo-dados.md)
- [Backlog](docs/backlog.md)
- [Casos de teste](docs/casos-de-teste.md)

Acompanhe a validação de P1 em [Estado técnico](docs/STATUS.md). Para autenticação no ambiente de teste, aplique a migração P1 após o schema inicial e configure também SUPABASE_ANON_KEY no arquivo local. O histórico público identifica a autoria como Moderador.

### Dados de demonstração e credenciais locais

Edite `tests/ficticios.json` para alterar título, descrição, categoria, bairro e logradouro da próxima ocorrência de teste. Cada rodada acrescenta um identificador ao título. As duas contas de demonstração ficam em `tests/contas-ficticias.env`. Use esse arquivo apenas com o serviço fictício de loopback. Para o ambiente real, copie apenas os campos ausentes de `.env.example` para o seu `.env.local`, preserve as chaves já configuradas e execute `npm run validar:p1` no checkout da P1. Valores reais ficam no arquivo local ignorado pelo Git.

### Apresentação local com dados fictícios

Com Node.js 24 e as dependências instaladas por `npm ci`, execute `npm run demo:ficticia` e abra http://127.0.0.1:3217. O serviço fictício ocupa a porta 3218 e guarda os dados em memória durante a demonstração. Use janelas com perfis separados para entrar como cidadão, segundo cidadão e moderador. Os valores editáveis estão em `tests/contas-ficticias.env`. Para trocar o exemplo usado pela suíte, edite `tests/ficticios.json`. Reinicie a demonstração para carregar novos valores de contas. A demonstração e a suíte utilizam as mesmas portas, portanto encerre a demonstração antes de executar os testes.

`npm test` executa CT-01 a CT-10 em Vitest, fluxos de interface com Playwright, uma verificação básica de acessibilidade com axe e testes de transação com PostgreSQL local descartável. O Windows usa o Edge instalado. Nos demais ambientes, instale o navegador com `npx playwright install chromium` ou indique o executável do Chromium em PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH.
