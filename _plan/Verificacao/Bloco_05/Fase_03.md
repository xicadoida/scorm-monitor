# Verificação · Bloco 05 · Fase 03

Veredito: APROVADO COM RESSALVAS
Contagem: OK 11 · FALHA 0 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 0

Verificação isolada: lidos só `Implementacao`, `Retorno` e o código; testes reexecutados do zero (`python -m unittest tests.test_tracks_route -v` e suíte completa, em `backend/`).

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Checklist 1: sem token 401; aluno do IAClube 200 com `{"tracks": [...]}` | OK | `routes/tracks.py` (`Depends(get_current_user)`); `test_requires_token_and_returns_tracks_key_for_student ... ok` (401 sem token, `list(body) == ["tracks"]`) |
| 2 | Checklist 2: campos `id, code, name, courses_count, areas, profiles` | OK | dict de `result` em `routes/tracks.py`; teste compara `set(track) == TRACK_FIELDS` e valores |
| 3 | Checklist 2: ordem por nome sem diferenciar caixa; `areas`/`profiles` só ativos e sem repetição | OK | `sorted(..., key=str.casefold)`; filtros `KnowledgeArea.active`/`LearningProfile.active`; `test_track_fields_sorted_by_name_with_active_unique_labels ... ok` (["Alfa","zebra"]; mesma área em 2 cursos sai 1 vez; inativas fora) |
| 4 | Checklist 3: trilha inativa fora; curso inativo/arquivado/de evento não conta; trilha sem curso contável omitida | OK | filtros `Track.active`, `Course.active`, `archived_at is None`, `event_id is None` + `if courses_count == 0: continue`; `test_counts_only_active_unarchived_public_courses_and_hides_empty_tracks ... ok` |
| 5 | Checklist 4: sessão de evento (aluno e admin) recebe 200 `{"tracks": []}` | OK | `if current_user.active_event_id is not None: return {"tracks": []}`; `test_event_sessions_get_empty_list ... ok` (aluno e admin, com trilha existente) |
| 6 | Checklist 4: banco sem trilhas devolve lista vazia | OK | `if not tracks: return`; `test_empty_database_returns_empty_list ... ok` |
| 7 | Checklist 5: consultas não crescem com o nº de trilhas | OK | 1 consulta por tabela com `IN (...)`, sem laço com consulta; `test_query_count_does_not_grow_with_number_of_tracks ... ok` (3 vs 10 trilhas, contagem >0 e igual) |
| 8 | Checklist 5: suíte completa passa | OK | `python -m unittest discover -s tests` → `Ran 304 tests in 149s ... OK`; arquivo novo `Ran 6 tests ... OK` |
| 9 | Checklist 5: diff não toca `models.py`, `schemas.py`, `migrate_*.py`, `src/`, `public/`, `routes/courses.py` por esta fase | OK | `git diff --name-only -- backend/models.py backend/schemas.py src public` vazio; nenhum `migrate_*` em `git status`; `main.py` só ganha import e `include_router(tracks_router)`. `courses.py` aparece modificado, mas é da Fase 02 (declarado no Retorno) |
| 10 | Rota só de leitura, sem lista de cursos na resposta, sem migração | OK | `routes/tracks.py` só `db.query`; resposta sem chave de cursos |
| 11 | Documentação de código: docstring de módulo, da rota e do auxiliar; docstring de módulo no teste | OK | `routes/tracks.py:1-6`, docstrings de `list_tracks` e `_sorted_unique_names`; `test_tracks_route.py:1-4` |
| 12 | Afirmação do relatório: nenhum teste em PostgreSQL real | NÃO VERIFICÁVEL | só SQLite disponível aqui; `JOIN`/`IN`/`IS NULL` são SQL padrão, mas não foram rodados em PostgreSQL |
| 13 | Funcionamento na API real da VPS (dados reais de C1, deploy e reinício da API) | NÃO VERIFICÁVEL | deploy é do dono; aqui só `TestClient` com SQLite temporário |

## Falhas e lacunas
- Nenhuma falha em critério de aceite.
- Observação menor: o teste de contagem de consultas conta também as consultas de autenticação (mesmo engine); não afeta a conclusão, pois ambas as medições incluem o mesmo custo fixo.
- Observação menor: `course_id IN (...)` leva um parâmetro por curso; irrelevante no PostgreSQL da VPS.

## Não verificado
- PostgreSQL real e API da VPS (ver itens 12 e 13).
- Falta deploy do backend na VPS e reinício da API (sem migração). Frontend não foi tocado nesta fase.
