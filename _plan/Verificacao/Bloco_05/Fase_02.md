# Verificação · Bloco 05 · Fase 02

Veredito: APROVADO COM RESSALVAS
Contagem: OK 12 · FALHA 0 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 0

Verificação isolada: lidos só `Implementacao`, `Retorno` e o código; testes reexecutados do zero (`python -m unittest tests.test_public_courses_catalog -v` e suíte completa, em `backend/`).

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Checklist 1: `GET /courses/public` devolve `tool`, `duration_hours`, `thumbnail_url`, `short_description`, `tools`, `areas`, `profiles` em cada curso | OK | `routes/courses.py` (dict de `result`, chaves novas); `test_returns_catalog_fields_and_keeps_old_fields ... ok` |
| 2 | Checklist 1: campos antigos mantêm nomes e valores | OK | mesmo dict mantém `id,title,course_code,scorm_path,active,event_id,color_primary,passing_score`; o teste compara cada valor (`test_public_courses_catalog.py`, bloco de asserts) |
| 3 | Checklist 2: listas só com entidades ativas | OK | `catalog_utils.py` filtro `entity.active.is_(True)`; `test_lists_only_active_entities_sorted_by_name_ignoring_case ... ok` (inativas "Antiga/Inativa/Inativo" fora) |
| 4 | Checklist 2: ordem por nome sem diferenciar caixa | OK | `sort(key=str.casefold)` em `catalog_utils.py`; teste espera `["Access","Excel","word"]` |
| 5 | Checklist 2: `[]` para curso sem vínculo | OK | `test_course_without_links_gets_empty_lists ... ok` |
| 6 | Checklist 2: `tools` cai em `[Course.tool]` quando só há texto | OK | `routes/courses.py` (`if not tools and c.tool and c.tool.strip()`); `test_tools_falls_back_to_course_tool_text_when_no_link_exists ... ok` (texto, branco, vínculo vence, só-inativa cai no texto) |
| 7 | Checklist 3: escopo intacto (inativo e outro evento fora; sessão de evento só vê o seu) | OK | `git diff` não altera os filtros de `list_public_courses`; `test_scope_is_unchanged_for_default_and_event_sessions ... ok` |
| 8 | Checklist 4: nº de consultas igual com 3 e 10 cursos | OK | auxiliar faz 1 consulta por tabela de vínculo (`course_id IN`), sem laço por curso; `test_query_count_does_not_grow_with_number_of_courses ... ok` (evento `before_cursor_execute`, contagem >0 e igual) |
| 9 | Checklist 5: suíte completa passa | OK | `python -m unittest discover -s tests` → `Ran 298 tests ... OK` (6 do arquivo novo: `Ran 6 tests ... OK`) |
| 10 | Checklist 5: diff não toca `models.py`, `schemas.py`, `migrate_*.py`, `src/` | OK | `git status --short backend src` → só `catalog_utils.py`, `routes/courses.py` e o teste novo; `git diff --name-only` desses caminhos vazio |
| 11 | `GET /courses` do admin intacto; sem migração | OK | diff de `routes/courses.py` só em import e `list_public_courses`; nenhum `migrate_*.py` novo |
| 12 | Documentação de código: docstring no auxiliar novo, na rota ampliada, comentário do "porquê" do fallback, docstring de módulo no teste | OK | `catalog_utils.py` (docstring de `load_course_catalog_labels`); `routes/courses.py` (docstring e comentário do fallback); `test_public_courses_catalog.py:1-4` |
| 13 | Afirmação do relatório: nenhum teste em PostgreSQL real | NÃO VERIFICÁVEL | só SQLite disponível aqui; o `IN` e o `JOIN` são SQL padrão, mas não foram rodados em PostgreSQL |
| 14 | Funcionamento na API real da VPS (dados reais de C1, deploy e reinício da API) | NÃO VERIFICÁVEL | deploy é do dono; aqui só `TestClient` com SQLite temporário |

## Falhas e lacunas
- Nenhuma falha em critério de aceite.
- Observação menor: o fallback devolve `[c.tool]` sem `strip()` (só testa se há texto não branco); texto com espaços nas pontas sairia com os espaços.
- Observação menor: `course_id IN (...)` leva um parâmetro por curso; em SQLite o limite padrão (999 variáveis em versões antigas) só importaria com catálogo muito grande. Não é problema no PostgreSQL da VPS.

## Não verificado
- PostgreSQL real e API da VPS (ver itens 13 e 14).
- Falta deploy do backend na VPS e reinício da API (sem migração). Frontend não foi tocado nesta fase.
