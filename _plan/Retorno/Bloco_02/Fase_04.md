# Retorno · Bloco 02 · Fase 04

Status: implementada

## O que foi feito
- `backend/routes/catalog.py`: nova rota aberta `GET /environments` (sem autenticação, sem CORS curinga, sem cache). Devolve `{ "environments": [...] }`. Primeiro item fixo `PLATFORM_ENVIRONMENT` (`kind: platform`, `name: IAClube`, `slug`, `icon_url` e `color_primary` nulos). Depois, eventos com `active` verdadeiro, `archived_at` nulo, `show_in_chooser` verdadeiro e slug não vazio (a checagem de slug em branco é feita em Python), ordenados pelo nome sem diferenciar maiúsculas (desempate por id). Cada evento sai com só `kind`, `name`, `slug`, `icon_url`, `color_primary` (`serialize_environment_event`).
- Rota registrada no router já existente de `catalog`, então `backend/main.py` não mudou.
- `backend/tests/test_environments.py` (novo): 4 testes, SQLite temporário.

## Documentação de código
- `backend/routes/catalog.py`: docstrings em `serialize_environment_event` e `list_environments`; comentário de "porquê" em `PLATFORM_ENVIRONMENT`. `backend/tests/test_environments.py`: cabeçalho de módulo. Sem exceções.

## Estruturas de dados
- Estrutura: resposta de `GET /environments` · Chaves: `environments` (lista); item `platform` e item `event` com as chaves `kind`, `name`, `slug`, `icon_url`, `color_primary` · Valores controlados: `kind` ∈ {`platform`, `event`} · Origem única de: colunas `events.name`, `slug`, `icon_url`, `color_primary` (nada duplicado; nenhuma coluna nova, sem migração).

## Bateria de testes

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | Sem token, 200 e primeiro item `platform`/`IAClube` | passou | `python -m unittest tests.test_environments -v` → `test_lista_sem_token_comeca_pela_plataforma ... ok` |
| 2 | Aparece só evento ativo, com slug e caixa ligada | passou | `test_so_aparece_evento_ativo_com_slug_e_caixa_ligada ... ok` (caixa desligada, inativo, arquivado, slug nulo e slug em branco ficam de fora) |
| 3 | Chaves exatas do item de evento | passou | `test_item_de_evento_tem_exatamente_as_chaves_publicas ... ok` (`color_secondary` e `logo_url` não vazam) |
| 4 | Ordem alfabética pelo nome | passou | `test_eventos_vem_em_ordem_alfabetica_pelo_nome ... ok` (`alfa`, `Beta`, `zeta`) |
| 5 | Suíte do backend inteira | passou | `python -m unittest discover -s tests` em `backend/` → `Ran 285 tests ... OK` |

## Pendências / dúvidas
- Falta deploy na VPS e reinício da API (sem migração nova; depende de a coluna `show_in_chooser` da Fase 01 já estar aplicada no banco real).
- `routes/catalog.py` usa fins de linha CRLF; preservados.
- Execução contra a API real e o banco da VPS: não testado.
