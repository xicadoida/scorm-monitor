# Retorno · Bloco 15 · Fase 06

Status: implementada

## O que foi feito
- `backend/routes/catalog.py`:
  - `GET /catalog` filtra `Course.event_id IS NULL` na própria consulta (evento ativo ou não). A consulta a `events` saiu dessa rota.
  - `serialize_catalog_course` e `default_course_url` perderam o parâmetro `events`. A chave `event` continua na resposta, sempre `null`.
  - Data do catálogo: `GET /catalog` e `GET /catalog/last-update` informam a mais recente entre `catalog_state.updated_at` e a data de gravação de `routes/catalog.py` no servidor (`CATALOG_CODE_PUBLISHED_AT`). Assim a data muda na publicação, sem rota nova, sem migração e sem gravar nada no banco.
- `backend/tests/test_visibility_rules.py`: corrigida a expectativa antiga (a lista pública trazia os cursos de evento) e acrescentados 2 testes (curso de evento ativo e inativo fora da lista, com as mesmas chaves na resposta; data do catálogo nos dois sentidos).
- `backend/tests/test_migration_c102.py`: teste defasado. Todos os cursos da fixture são de evento, então a lista pública agora sai vazia; a conferência do campo `tool` legado passou para `GET /courses` (admin). O trecho que roda a release anterior não mudou.
- `docs/CONTRATO_DADOS_CATALOGO.md`: 2 linhas de tabela que citavam evento nessa rota (`lms_url`, na seção 2, e `event`, na seção 3.3).

## Documentação de código (se `etapas.documentar_codigo`)
- `backend/routes/catalog.py`: docstrings em `default_course_url`, `serialize_catalog_course`, `catalog_updated_at`, `get_catalog` e `get_catalog_last_update`; comentário de porquê em `CATALOG_CODE_PUBLISHED_AT` · exceções: os 2 testes novos sem docstring (o nome diz o que conferem, como os demais da classe).

## Estruturas de dados (se criou ou alterou alguma)
- Nenhuma. Banco e formato das respostas não mudaram.

## Bateria de testes (um item por linha do checklist)

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | `GET /catalog` sem token não traz curso com evento; os demais publicados continuam iguais | passou | Comparação do código do HEAD com o novo numa cópia de `.venv-c001/local-dev.db` (123 cursos, mais 2 de evento sintéticos, um de evento ativo e um de inativo): HEAD `124 cursos, 1 de evento`; novo `123 cursos, 0 de evento`; `demais cursos identicos (mesma ordem): True`. Teste `test_public_catalog_never_lists_course_of_any_event`: OK |
| 2 | `GET /courses/public` e o catálogo dentro do evento continuam como antes | passou | Mesma comparação: `GET /courses/public identico: True 123`; `catalogo dentro do evento identico: True ['smoke-ev-on']`. `test_event_course_stays_inside_the_event_and_only_members_enter`: OK |
| 3 | `python -m unittest discover -s tests -v` (em `backend/`) passa | passou | `python -m unittest discover -s tests` (Python 3.14.10 da `.venv-c001`, sem `-v`) → `Ran 459 tests in 248.534s OK` (só avisos de `utcnow` obsoleto) |

Fumaça: `uvicorn main:app` na cópia do banco → `GET /catalog` 200 com 123 cursos; processo encerrado. Na mesma cópia, `updated_at` passou de `2026-12-23T17:41:20-03:00` (HEAD) para `2026-12-24T09:56:54-03:00` (hora de gravação de `catalog.py`), igual em `/catalog` e `/catalog/last-update`.

Não testado: API publicada (VPS: ver Bloco X). Sem lint: a fase não tem JavaScript.

## Pendências / dúvidas
- A data nova depende de a publicação regravar `backend/routes/catalog.py` (o `git pull` regrava). Uma cópia que preserve a data original do arquivo faria a API informar essa data. Qualquer regravação posterior do arquivo também adianta a data, e o único efeito é o consumidor buscar a lista de novo.
- Fora do que esta fase permite mexer: `docs/CONTRATO_DADOS_CATALOGO.md`, seção 4.1, ainda diz que as rotas existentes "não conhecem `access` nem `publication`", o que ficou desatualizado desde a Fase 02.
