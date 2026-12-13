# Rastreador Cívico Belém

**Território em Foco** é o nome exibido na interface. Neste protótipo acadêmico, moradores de Belém (PA) podem registrar problemas urbanos, apoiar relatos e acompanhar cada mudança de status. Os registros são demonstrativos e não geram protocolos na prefeitura.

A demonstração funciona localmente com JSON, sem conta ou credenciais. A integração opcional com Supabase não foi validada nesta rodada de testes. Não há implantação em nuvem.

## Stack

- Next.js 15.5.27 e React 19
- TypeScript 5.9
- Tailwind CSS 4
- Persistência em JSON local ou Supabase/PostgreSQL configurado no servidor

## Requisitos

Node.js 20.9 ou superior e npm.

## Instalação e execução local

```bash
git clone https://github.com/Carlos122445/rastreabilidade-civica.git
cd rastreabilidade-civica
npm ci
npm run dev
```

Se baixou o ZIP, extraia os arquivos e execute apenas os dois comandos npm na pasta que contém `package.json`. Para usar JSON, deixe as duas variáveis do Supabase sem definir. Mantenha uma única instância em execução.

Acesse [http://localhost:3000](http://localhost:3000). Na primeira execução, a aplicação cria `data/ocorrencias.json` com ocorrências fictícias para demonstração. O diretório `data/` é local e não deve ser versionado.

Para compilar e executar a versão de produção:

```bash
npm run build
npm start
```

## Como avaliar o MVP

1. Busque **Marco** e filtre por **Em Análise**. Na base inicial, abra o relato sobre o buraco na via e confira o histórico.
2. Volte à lista, limpe os filtros e clique em **Registrar ocorrência**. Preencha os cinco campos com dados fictícios. Confira o status inicial **Aberta**.
3. Clique em **Apoiar ocorrência**. Confira a contagem e o bloqueio de um segundo apoio com o mesmo identificador.
4. Em **Atualizar status**, escolha **Em Análise** e registre uma observação. Confira o novo evento no histórico.
5. Recarregue a página e localize o relato pelo título para verificar se as alterações foram mantidas.

## Organização do código

A interface e a API fazem parte da mesma aplicação Next.js. A interface envia requisições HTTP às rotas da API, que usam o módulo de persistência para consultar e gravar dados.

| Responsabilidade | Arquivos |
| --- | --- |
| Lista, formulário e detalhes | [Página React](src/app/page.tsx) |
| Consulta, cadastro, apoio e mudança de status | [Rotas da API](src/app/api/ocorrencias) |
| Ocorrências, histórico e seleção do armazenamento | [store.ts](src/lib/store.ts) |
| Comunicação com o Supabase no servidor | [supabase-server.ts](src/lib/supabase-server.ts) |

## Supabase/PostgreSQL (opcional)

Sem configuração, a aplicação continua usando o JSON local. Para usar Supabase:

1. Aplique [`supabase/migrations/20261113000000_initial_schema.sql`](supabase/migrations/20261113000000_initial_schema.sql) em um projeto Supabase.
2. Copie `.env.example` para `.env.local` e preencha `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY`.
3. Mantenha a chave somente no servidor: não use prefixo `NEXT_PUBLIC_` nem a publique.
4. Para importar o JSON desta cópia, execute a aplicação uma vez para criar `data/ocorrencias.json` e então rode `npm run db:import-json`. Para importar o arquivo de outra cópia, passe o caminho: `npm run db:import-json -- "C:\caminho\para\data\ocorrencias.json"`.

O importador mantém os identificadores, histórico e apoios, e pode ser executado novamente sem duplicar os registros com os mesmos IDs. A migração foi preparada, mas a conexão com uma instância real ainda depende da configuração de um projeto Supabase e não foi validada com credenciais.

## Funcionalidades implementadas

- Listagem de ocorrências com busca textual e filtro por status.
- Cadastro com título, descrição, categoria, bairro e logradouro.
- Detalhes da ocorrência e histórico cronológico das mudanças.
- Registro de apoio e prevenção de apoio duplicado por identificador local do navegador.
- Alteração entre Aberta, Em Análise, Em Execução, Resolvida e Encerrada, com observação opcional.
- API REST pelas rotas Next.js em `/api/ocorrencias`.

## Limitações conhecidas

- O arquivo JSON é apropriado para demonstração local e uma instância; não oferece concorrência transacional nem armazenamento compartilhado para hospedagem com múltiplas instâncias.
- No modo Supabase, as rotas continuam públicas e usam uma chave administrativa apenas no servidor. Como não há autenticação, configure controles adicionais antes de uma implantação pública.
- O identificador usado no apoio não é autenticação e fica no navegador.
- Relatos e apoios não são verificados oficialmente.
- Não há login, mapa/GPS, chat, integração com órgãos públicos ou IA. Supabase/PostgreSQL é um modo opcional preparado, dependente de configuração externa.

## Testes realizados

Na validação local do commit [97f3501](https://github.com/Carlos122445/rastreabilidade-civica/commit/97f3501afdc26322772c530c958ecbbe70816e96), os dez cenários passaram com JSON, incluindo a persistência após reiniciar o servidor. O documento de [casos de teste](docs/casos-de-teste.md) contém os passos e o registro de uma execução manual anterior.

## Documentação

- [Arquitetura](docs/arquitetura.md)
- [Modelo de dados](docs/modelo-dados.md)
- [Backlog](docs/backlog.md)
- [Casos de teste](docs/casos-de-teste.md)
