# Verificação · Bloco 22 · Fase 02

Veredito: APROVADO
Contagem: OK 16 · FALHA 0 · NÃO VERIFICÁVEL 0 · NÃO PEDIDO 0

Verificação isolada (28/12/2026), sem o contexto de quem implementou. Comandos rodados em `backend/` com `../.venv-c001/Scripts/python.exe`. Os testes de cargos foram relidos antes da bateria: descrevem o comportamento atual.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: `PATCH /roles/{id}` com `role` e/ou `event_id` novos revoga a antiga, cria a nova e devolve a nova | OK | `backend/routes/roles.py:313-344` (revoga em `:329-330`, cria em `:331-334`, um só `commit` em `:335`, devolve `new_row` em `:341-344`). `test_changing_the_role_swaps_the_grant`, `test_changing_the_event_swaps_the_grant`, `test_event_role_becomes_platform_role_with_null_event` → `ok`; `_assert_swapped` (`backend/tests/test_roles.py:284-299`) confere `id` novo, antiga com `revoked_at` e `revoked_by`, nova com `created_by` e `GET /roles` só com a nova |
| 2 | Critério 2: frequência e cursos não passam de professor para outro cargo | OK | `backend/routes/roles.py:317-318` (só o corpo conta); `test_teacher_options_do_not_follow_to_another_role ... ok`. Sonda própria: professor → empresa devolve `can_mark_attendance: False`, `course_codes: []`, e `GET /roles/me` da pessoa mostra só `empresa` |
| 3 | Critério 2: professor continua professor mudando de evento, com as opções do corpo | OK | `test_teacher_changes_event_with_the_options_of_the_request ... ok` e `test_teacher_changing_event_without_options_gets_none ... ok` (`backend/tests/test_roles.py:332-347`) |
| 4 | Critério 2: recusas 409, 422, 404 e 403 cobertas por testes | OK | `test_change_refusals_leave_everything_as_it_was` (`backend/tests/test_roles.py:349-383`): 409 duplicada; 422 cargo de evento sem evento e o contrário, curso de outro evento, opção que o cargo não aceita, cargo desconhecido; 404 evento arquivado, inativo e inexistente. `test_change_of_a_revoked_or_missing_grant_is_not_found` (404, `:385`). `test_change_to_a_role_at_the_actor_priority_is_refused` (403 pelo cargo novo e pelo antigo, corpo inteiro comparado, `:395`). Todos `ok`; em cada um `GET /roles` fica igual ao de antes |
| 5 | Critério 3: `PATCH` só com frequência e cursos continua na mesma linha | OK | `backend/routes/roles.py:346-366`; `test_options_alone_keep_the_same_row ... ok` (mesmo `id`, sem `revoked_at`, total de concessões igual; inclui `role` e `event_id` iguais aos atuais). Sonda própria: `role: null` com `can_mark_attendance` → 200 no mesmo `id` |
| 6 | Critério 4: `GET /roles/masters` responde ao mestre e recusa os demais com 403 | OK | `backend/routes/roles.py:200-221` (`Depends(require_master)`, `is_admin_email` sobre contas ativas, chaves `student_code`, `name`, `email`). `test_masters_lists_the_active_accounts_of_admin_emails ... ok`, `test_masters_is_refused_to_everyone_else ... ok` (seis contas com cargo e o aluno: 403; sem token: 401). Sonda própria: mestre 200 com `[{'student_code': 'mestre', ...}]`, delegado 403, aluno 403 |
| 7 | Critério 5: `python -m unittest discover -s tests` passa em `backend/` | OK | suíte completa rodada: `Ran 724 tests in 584.054s` · `OK` · código de saída 0 · nenhuma linha `FAIL:` ou `ERROR:` |
| 8 | `test_role_leaks.py` e os testes de cargos passam | OK | `discover -s tests -p "test_role*.py" -v` → `Ran 67 tests in 89.406s` · `OK`; os 12 de `RoleChangeTests` e os 8 de `RoleRoutesTests` com `ok` |
| 9 | `RoleGrantUpdateRequest` ganhou `role` e `event_id` opcionais | OK | `git diff backend/schemas.py`: `role: Optional[Literal[ROLES]] = None`, `event_id: Optional[int] = None`; docstring atualizado |
| 10 | Validações do `POST` reaproveitadas, sem cópia, e `POST` sem mudança de comportamento | OK | `_refuse_combination`, `_refuse_event_or_courses`, `_has_active_grant`, `_add_grant` em `backend/routes/roles.py:96-153`, chamadas pelo `POST` (`:243`, `:261`, `:264`, `:268`) e pelo `PATCH` (`:321-322`, `:326`, `:331`); `test_grant_refusals ... ok` sem expectativa alterada |
| 11 | Prioridade checada no cargo antigo e no novo | OK | `backend/routes/roles.py:309` (antigo) e `:320` (novo); teste do item 4 |
| 12 | Decisão do relatório: `event_id` ausente mantém, `null` explícito tira o evento | OK | `backend/routes/roles.py:315` (`model_fields_set`); casos `(422, "empresa", {"role": "consulta"})` e `_patch("empresa", role="consulta", event_id=None)` → 200, ambos `ok` |
| 13 | Decisão do relatório: corrida entre duas trocas iguais devolve 409 e desfaz a revogação | OK | `backend/routes/roles.py:336-340`. Sem teste no repositório; sonda própria com `_has_active_grant` cego: `409 {'success': False, 'message': 'Esta pessoa já tem este cargo.'}`, a antiga continua sem `revoked_at`, nenhuma linha a mais |
| 14 | Recusas no formato `{"success": false, "message": ...}` | OK | todas passam por `_refuse` (`backend/routes/roles.py:77-78`); 403 comparado inteiro no teste, 409 e 422 vistos na sonda |
| 15 | Escopo: só `routes/roles.py`, `schemas.py` e `backend/tests/`; sem migração nem tabela | OK | `git status --short backend src public` → `access_control.py` e `test_access_control.py` (Fase 01, ainda sem commit), `routes/roles.py`, `schemas.py`, `tests/test_roles.py`; `models.py`, `auth_utils.py`, `src/`, `public/` intactos; nenhum `migrate_*.py` novo |
| 16 | Documentação de código: módulo, rotas e funções novas | OK | `backend/routes/roles.py:1-14` (cabeçalho), `:202-206` (`list_masters`), `:288-303` (`update_role`), docstrings em `:99`, `:117`, `:129`, `:142`; `_find_student` (`:156`) sem docstring, exceção declarada no relatório (privada, de uma linha) |

## Falhas e lacunas
- Nenhuma.

## Não verificado
- Nada. Observações sem peso no veredito:
  - O caminho da corrida (`IntegrityError` no `PATCH`) funciona, mas não tem teste no repositório; a cobertura pedida não o exigia.
  - Os cursos da concessão antiga ficam gravados na linha revogada (`role_grant_courses`), como histórico; não aparecem em `GET /roles` nem em `GET /roles/me`.
  - Pendências do relatório confirmadas na sonda e que ficam para a fase de frontend: `PATCH` sem troca em cargo que não é professor devolve 422 ("Só o cargo de professor tem opções para alterar"); trocar cargo de evento por cargo de plataforma exige `event_id: null` explícito.
  - Concessão de evento arquivado ou inativo não troca só de cargo (404), porque o evento é revalidado; decisão declarada no relatório, coerente com a premissa "evento ativo e não arquivado".
  - A árvore tem mudanças de outros blocos em `_plan/` (Bloco 23, Bloco 24, `CHANGELOG.md`, `NEXT.md`, painel e fila); não são desta fase.
  - A sonda ficou fora do repositório (pasta temporária da sessão); nenhum servidor foi iniciado.
