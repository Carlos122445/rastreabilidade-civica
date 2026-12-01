# Modelo de dados

## Ocorrência

| Campo | Tipo | Regra |
|---|---|---|
| id | UUID/texto | Gerado no cadastro |
| titulo | texto | Obrigatório, até 100 caracteres |
| descricao | texto | Obrigatória, até 1.000 caracteres |
| categoria | texto | Obrigatória |
| bairro | texto | Obrigatório |
| logradouro | texto | Obrigatório; pode incluir referência aproximada |
| dataCriacao | data/hora ISO 8601 | Gerada pelo servidor |
| statusAtual | enumeração | Aberta, Em Análise, Em Execução, Resolvida ou Encerrada |

## Histórico de status

Cada item guarda `id`, `statusAnterior` (nulo no registro inicial), `novoStatus`, `dataHora` e `observacao`. Uma ocorrência nasce com status **Aberta** e um evento inicial. Alterações acrescentam eventos; a interface mostra os mais recentes primeiro.

## Apoio

Cada item guarda `id`, `identificadorUsuario` e `dataHora`. No protótipo, o identificador é anônimo e local ao navegador. Um mesmo identificador não pode apoiar duas vezes a mesma ocorrência. Apoios medem participação registrada na plataforma, não gravidade nem consenso.

## PostgreSQL/Supabase implementado

O schema está em `supabase/migrations/20261113000000_initial_schema.sql`, com tabelas `occurrences`, `status_history` e `supports`. As tabelas de histórico e apoio referenciam `occurrences.id` com exclusão em cascata; há índices cronológicos e restrição única em `supports(occurrence_id, user_identifier)`. O status é validado por `CHECK`. As funções SQL `create_occurrence`, `change_occurrence_status` e `add_occurrence_support` garantem a gravação atômica de ocorrência/histórico e bloqueiam apoio duplicado.

Os identificadores são texto para manter IDs já existentes no JSON; novos IDs são UUIDs convertidos para texto. A importação está disponível em `scripts/import-json-to-supabase.mjs` e preserva os IDs do arquivo local.
