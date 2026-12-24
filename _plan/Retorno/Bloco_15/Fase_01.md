# Retorno · Bloco 15 · Fase 01

Status: implementada

## O que foi feito
- `backend/models.py`: `PUBLICATION_STATES` e `ACCESS_TYPES`; `publication`, `access` e `source_key` em `Course`; `publication`, `access` e `event_id` em `Track`; CHECK de valores fechados nas duas tabelas; modelo novo `TrackPlannedCourse`.
- `backend/migrate_add_estado_acesso.py` (novo): `--database` e `--confirm-target`, uma transação, idempotente, recusa caminho relativo.
- `backend/c1_importer.py`: a validação de esquema aceita `publication`, `access` e `event_id` em `tracks`.
- `backend/migrate_c1_02.py`: a tabela e as colunas novas entram em `LATER_TABLES` e `LATER_COLUMNS`.
- `backend/tests/test_migrate_estado_acesso.py` (novo, 10 testes).
- `backend/tests/schema_fixtures.py` (novo): devolve um SQLite de teste ao esquema anterior a esta migração.
- `backend/tests/test_c1_importer.py` (2 testes novos) e `backend/tests/test_migration_c102.py` (o banco antigo do teste perde também o esquema novo, e a migração nova roda ao fim).
- `docs/CONTRATO_DADOS_CATALOGO.md`, seção 4.5: padrão de `publication` no banco passa a `published`; só o importador planejado grava `pending`.
- `.venv-c001/local-dev.db`: migrado. Backup em `.venv-c001/local-dev.db.bak-antes-estado-acesso` (mesmo SHA-256 do banco antes da migração; fora do git).

Rotas, `schemas.py`, `src/`, `public/scorm/`, JSONs da raiz e `load_catalog_json_local.py` não foram alterados.

## Documentação de código
- Documentados: `migrate_add_estado_acesso.py`, `models.py` (comentários e docstring de `TrackPlannedCourse`), `migrate_c1_02.py` e `c1_importer.py` (comentários), `schema_fixtures.py`, `test_migrate_estado_acesso.py` (cabeçalho). Exceções: métodos de teste sem docstring, como nos testes vizinhos; `_publication_access_checks` é privada e tem só comentário.

## Estruturas de dados
- Estrutura: `courses` · Chaves: `publication`, `access` (texto, não nulos, padrão `published` e `open`), `source_key` (texto até 100, nulo, único) · Valores controlados: `publication` em `pending`, `published`, `hidden`; `access` em `open`, `closed`, `paid` · Origem única de: estado de publicação, tipo de acesso e chave de reconhecimento do curso na importação.
- Estrutura: `tracks` · Chaves: `publication`, `access` (iguais às do curso), `event_id` (inteiro nulo, sem FK, como `courses.event_id`; índice `ix_tracks_event_id`) · Origem única de: estado, acesso e evento da trilha.
- Estrutura: `track_planned_courses` · Chaves: `track_id`, `position` (a partir de 1), `title`; chave primária `(track_id, position)`; FK para `tracks` com `RESTRICT` · Origem única de: cursos citados numa trilha e ainda sem cadastro.
- Valores declarados em `models.PUBLICATION_STATES` e `models.ACCESS_TYPES`; a migração repete os CHECK.

## Bateria de testes

Comandos Python com `.venv-c001` (Python 3.14.10). Linha de base antes de mudar o código: 397 testes, OK.

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | Cria colunas e tabela; roda duas vezes sem erro | passou | `python -m unittest discover -s tests -p "test_migrat*.py"` → 27 testes OK. No banco local: 1ª execução → 6 `columns_added` e `tables_created: ["track_planned_courses"]`; 2ª → as duas listas vazias |
| 2 | Cursos e trilhas existentes `published` e `open` | passou | consulta `mode=ro` no banco migrado → `courses [('published','open',123)]`, `tracks [('published','open',54)]`; `event_id` e `source_key` todos nulos; `integrity_check` ok; `foreign_key_check` vazio; 33 tabelas sem diferença contra o backup nas colunas antigas |
| 3 | Banco local migrado com backup; mesmas contagens nas rotas | passou | API (uvicorn) antes, com o código do HEAD sobre uma cópia do banco → `GET /courses/public` 200, 123 cursos; `GET /tracks` 200, 52 trilhas. Depois, código novo sobre `local-dev.db` → 200, 123; 200, 52 |
| 4 | `python -m unittest discover -s tests -v` passa por inteiro | passou | `Ran 409 tests in 188.668s` → `OK` |

Cobertura pedida: `source_key` aceita nulo repetido e recusa valor repetido; CHECK recusa valor fora da lista e nulo; esquema migrado igual ao dos modelos; caminho relativo recusado; importador C1 aceita banco sem a migração e banco migrado; C1-02 roda em banco sem as colunas e a tabela.

Para o item 3, as duas rotas exigem sessão: foi gerado um token local, com segredo descartável, para a única conta do banco, e só houve `GET`. O uvicorn iniciado foi encerrado e as cópias do banco feitas no scratchpad foram apagadas. O log da segunda subida mostrou um `ConnectionResetError` do asyncio no Windows ao fechar a conexão; as respostas vieram completas.

## Pendências / dúvidas
- `.venv-c001/local-dev.db` não tem a tabela `c1_schema_migrations`, e o importador C1 recusa a prévia nele. Já era assim antes (mesma recusa com o código do HEAD sobre o backup). Importa se a Fase 03 reusar essa validação.
- `docs/CONTRATO_DADOS_CATALOGO.md` ainda marca como "falta" colunas que agora existem (`source_key`, `access`, `publication` e a tabela de cursos planejados). O escopo só permitia corrigir o padrão de `publication`.
- O contrato (4.5, item 2) pede que um `course_code` novo não repita o `source_key` de outro curso. Não há trava para isso; é regra de cadastro, fora desta fase.
- VPS: ver Bloco X. Sem upload de frontend. Nada foi commitado.
