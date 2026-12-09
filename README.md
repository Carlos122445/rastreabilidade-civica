# Rastreador Cívico Belém

Protótipo acadêmico para registrar ocorrências urbanas, apoiar relatos e acompanhar mudanças justificadas. Os relatos e apoios representam participação comunitária. A autoria pública de uma mudança de status aparece como **Moderador**.

## Apresentação local

Com Node.js 24 e npm, na raiz do projeto:

```sh
npm ci
npm run demo:ficticia
```

Abra [a demonstração](http://127.0.0.1:3217) em três perfis de navegador. As contas de cidadão, segundo cidadão e moderador estão em [contas fictícias](tests/contas-ficticias.env). O serviço local usa as portas 3217 e 3218. Ctrl+C encerra a demonstração. Os registros da demonstração ficam em memória até seu encerramento.

1. Entre como cidadão. Abra **Registrar ocorrência**, preencha os campos e use **Pré-visualizar** para conferir os dados antes de registrar. O detalhe mostra o identificador.
2. Em outro perfil, entre como segundo cidadão. Busque o título e apoie. O botão passa a **Retirar meu apoio**.
3. Em outro perfil, entre como moderador. Abra a ocorrência, escolha uma transição permitida e informe a justificativa. Mantenha o detalhe aberto na janela anterior. Ao voltar a ela, a consulta de atualização exibe o evento e a autoria. A tela visível também consulta o detalhe a cada cinco segundos.
4. Encerre a demonstração e execute `npm test` para reproduzir a recusa anônima, a concorrência em duas conexões e a comparação dos dados antes e depois do reinício.

## Alterar os dados e preparar o estudo

| O que editar | Onde | Como conferir |
|---|---|---|
| Contas fictícias | `tests/contas-ficticias.env` | Reinicie `npm run demo:ficticia` e entre com o novo valor |
| Modelo de ocorrência da suíte | `tests/ficticios.json` | Use uma categoria do formulário e execute `npm test` |
| Duas ocorrências do estudo | `src/app/estudo/cenarios-ficticios.json` | Abra [/estudo](http://127.0.0.1:3217/estudo) no ensaio |
| Nova ocorrência real | Formulário da aplicação no ambiente autorizado | Faça login, use **Pré-visualizar** e confirme em **Registrar ocorrência** |

Os dois cenários têm a mesma categoria, o mesmo problema e quatro eventos nas mesmas datas. A página do estudo exibe somente o título e o último status de cada cenário.

## Supabase de teste e hospedagem

As migrações versionadas em `supabase/migrations/` definem tabelas, papéis, funções transacionais e histórico imutável. O responsável deve revisar as migrações pendentes em ordem cronológica antes da aplicação autorizada. Os testes locais criam seu próprio PostgreSQL temporário.

Use `.env.example` como modelo. No computador, preencha os campos em `.env.local` preservando os valores existentes. Na hospedagem, use as configurações de ambiente do projeto.

| Variável | Uso |
|---|---|
| SUPABASE_URL | Endereço do projeto correspondente ao ambiente |
| SUPABASE_SERVICE_ROLE_KEY | Chave de serviço usada exclusivamente no servidor |
| SUPABASE_ANON_KEY | Chave de acesso às rotas de autenticação |
| MODERATOR_EMAILS | Lista opcional de contas moderadoras autorizadas pelo responsável |
| TEST_CITIZEN_EMAIL, TEST_CITIZEN_PASSWORD, TEST_MODERATOR_EMAIL, TEST_MODERATOR_PASSWORD | Apenas na máquina que executará o ensaio real |

Para repetir os oito casos reais da P1, use o checkout do PR #2 com as contas confirmadas e execute `npm run validar:p1`. A porta 3187 precisa estar livre. O script valida o hash, faz login pela API e remove os cookies temporários ao sair.

Para preparar a Vercel, importe o repositório, selecione Next.js, use a raiz do projeto e o comando `npm run build`. Configure as variáveis do servidor para o ambiente de destino. Mudanças nas variáveis exigem uma nova implantação. O app hospedado precisa do Supabase para persistência. Referências: [Next.js na Vercel](https://vercel.com/docs/frameworks/full-stack/nextjs) e [variáveis de ambiente](https://vercel.com/docs/environment-variables/managing-environment-variables).

## Validação

- `npm test` executa os CT-01 a CT-10, o ensaio com três usuários, as verificações adicionais de permissões, acessibilidade e regras, e os testes com PostgreSQL. Encerre a demonstração local antes da suíte. No Windows ela usa o Edge instalado. Nos demais ambientes use `npx playwright install chromium` ou configure PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH.
- `npm run test:p2` executa isoladamente a verificação transacional, com dados fictícios e duas conexões PostgreSQL independentes.
- `npm run build` gera a versão de produção. `npm start` inicia o servidor dessa versão.
- `npm run dev` inicia o desenvolvimento na porta 3000. Sem Supabase, a consulta local usa JSON. Os testes de autenticação usam a demonstração isolada ou o projeto Supabase configurado.

Os resultados medidos, os hashes e as pendências do ambiente real estão em [docs/STATUS.md](docs/STATUS.md). As definições dos casos estão em [docs/casos-de-teste.md](docs/casos-de-teste.md).
