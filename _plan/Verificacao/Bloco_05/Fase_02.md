# Verificação · Bloco 05 · Fase 02

Veredito: APROVADO COM RESSALVAS
Contagem: OK 12 · FALHA 0 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 0

Reverificação de 22/12/2026 (modo revisão). Verificação isolada: lidos só `Implementacao`, `Retorno` e o código. Retorno afirma "tudo ok, nada a implementar"; confirmado: `git status --short backend src` vazio e os arquivos da fase são os do commit 3666aae, sem alteração posterior.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Checklist 1: cada curso traz `tool`, `duration_hours`, `thumbnail_url`, `short_description`, `tools`, `areas`, `profiles` | OK | `backend/routes/courses.py:310-326`; `test_returns_catalog_fields_and_keeps_old_fields ... ok` |
| 2 | Checklist 1: campos antigos com mesmos nomes e valores | OK | `routes/courses.py:311-318`; mesmo teste compara os valores |
| 3 | Checklist 2: só entidades ativas | OK | `backend/catalog_utils.py:52` (`entity.active.is_(True)`); `test_lists_only_active_entities_sorted_by_name_ignoring_case ... ok` |
| 4 | Checklist 2: ordem por nome sem diferenciar caixa | OK | `catalog_utils.py:58` (`sort(key=str.casefold)`); mesmo teste |
| 5 | Checklist 2: `[]` sem vínculo | OK | `catalog_utils.py:36-38`; `test_course_without_links_gets_empty_lists ... ok` |
| 6 | Checklist 2: `tools` cai em `[Course.tool]` quando só há texto | OK | `routes/courses.py:308-309`; `test_tools_falls_back_to_course_tool_text_when_no_link_exists ... ok` |
| 7 | Checklist 3: escopo inalterado (inativo e outro evento fora; sessão de evento só vê o seu) | OK | `routes/courses.py:293-298`; `test_scope_is_unchanged_for_default_and_event_sessions ... ok` |
| 8 | Checklist 4: mesma quantidade de consultas com 3 e 10 cursos | OK | uma consulta por tabela de vínculo (`catalog_utils.py:48-54`), sem laço por curso; `test_query_count_does_not_grow_with_number_of_courses ... ok` |
| 9 | Checklist 5: suíte completa passa | OK | `python -m unittest discover -s tests` em `backend/` → `Ran 304 tests ... OK`; arquivo da fase: `Ran 6 tests ... OK` |
| 10 | Checklist 5: diff não toca `models.py`, `schemas.py`, `migrate_*.py`, `src/` | OK | `git diff 3666aae~1 3666aae --name-only` filtrado por esses caminhos → vazio; árvore de trabalho sem mudança em `backend/` e `src/` |
| 11 | `GET /courses` do admin intacto; sem migração | OK | alterações só em `list_public_courses` e import; nenhum `migrate_*.py` |
| 12 | Documentação de código (docstrings e comentário do porquê do fallback) | OK | `catalog_utils.py:26-35`; `routes/courses.py:262-270,306-307`; docstring de módulo no teste |
| 13 | Relatório: nenhum teste em PostgreSQL real | NÃO VERIFICÁVEL | só SQLite disponível; `IN` e `JOIN` são SQL padrão |
| 14 | Funcionamento na API da VPS (dados reais C1, deploy e reinício) | NÃO VERIFICÁVEL | deploy é do dono; aqui só `TestClient` com SQLite temporário |

## Falhas e lacunas
- Nenhuma falha em critério de aceite.
- Menor: o fallback devolve `[c.tool]` sem `strip()` (só testa se há texto não branco).
- Revisão de 22/12/2026: `areas` e `profiles` vêm de `course_areas`/`course_profiles`; a regra "áreas e perfis das trilhas em que o curso aparece" é da Fase 08 e fica fora desta fase (conforme o pedido).

## Não verificado
- PostgreSQL real e API da VPS.
- Falta deploy do backend na VPS e reinício da API (sem migração). Frontend não foi tocado nesta fase.
