# Verificação · Bloco 22 · Fase 01

Veredito: APROVADO
Contagem: OK 12 · FALHA 0 · NÃO VERIFICÁVEL 0 · NÃO PEDIDO 0

Verificação isolada (28/12/2026), sem o contexto de quem implementou. Comandos rodados em `backend/` com `../.venv-c001/Scripts/python.exe`.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: `ROLE_PRIORITY` segue mestre > delegado > administrador de evento > consulta > professor = empresa | OK | `backend/access_control.py:37-46` (5, 4, 3, 2, 1, 1); `test_order_is_master_delegate_event_admin_viewer_then_teacher_and_company ... ok` (`backend/tests/test_access_control.py:142`), que também exige chaves = `MASTER` + `ROLES` |
| 2 | Critério 1: `can_alter_role` tem testes para cada par de cargos | OK | `backend/tests/test_access_control.py:148` percorre `ROLES` x `ROLES` (25 pares, `subTest`); professor x empresa nos dois sentidos, mestre nos cinco, delegado x delegado, alvo desconhecido/mestre, vários cargos e sem cargo válido. `discover -p "test_access_control.py" -v` → `Ran 25 tests ... OK`, os 8 de `RolePriorityTests` com `ok` |
| 3 | `actor_priority` e `can_alter_role` como pedido (maior prioridade via `_valid_grants`, sem cargo 0, estritamente maior, desconhecido/mestre falso) | OK | `backend/access_control.py:120-136` |
| 4 | Critério 2: `POST`, `PATCH` e `DELETE /roles` chamam a trava depois de `require_master` e antes de gravar | OK | `backend/routes/roles.py:141` (POST, cargo pedido), `:227` (PATCH, cargo da concessão), `:265` (DELETE, cargo da concessão); auxiliar `_refuse_priority` em `:77-81` |
| 5 | Critério 2: com prioridade igualada, as três rotas recusam com 403 e a mensagem em português da premissa | OK | `backend/tests/test_roles.py:131`: `patch.dict(ROLE_PRIORITY, {"professor": ROLE_PRIORITY[MASTER]})`, compara o corpo inteiro com `{"success": False, "message": "Você só altera cargos de prioridade menor que a sua."}` e confere que nada foi gravado; `test_role_at_the_actor_priority_is_refused ... ok` |
| 6 | Critério 3: o mestre continua concedendo, alterando e revogando os cinco cargos | OK | `test_master_grants_changes_and_revokes_the_five_roles ... ok` (`backend/tests/test_roles.py:114`); PATCH dá 200 no professor e o 422 antigo nos outros quatro, não o 403 |
| 7 | Critério 3: testes de cargos antigos intactos | OK | `git diff backend/tests`: só 2 linhas removidas, ambas de `import` (ampliadas); nenhum teste antigo editado. `discover -p "test_roles.py" -v` → `Ran 22 tests ... OK` |
| 8 | Critério 4: `python -m unittest discover -s tests` passa em `backend/` | OK | suíte completa rodada: `OK`, sem falha nem erro; 712 testes descobertos (`countTestCases()` → `712`, `errors` → `[]`) |
| 9 | Comportamento atual das rotas preservado (cargo desconhecido em POST não vira 403) | OK | `backend/schemas.py:220` (`role: Literal[ROLES]`) barra o cargo desconhecido antes da rota; mestre (5) é maior que todos os cinco cargos |
| 10 | Escopo: só `access_control.py`, `routes/roles.py` e `backend/tests/` | OK | `git status --short backend src public` → só `backend/access_control.py`, `backend/routes/roles.py`, `backend/tests/test_access_control.py`, `backend/tests/test_roles.py`; `models.py` e `auth_utils.py` intactos; sem migração |
| 11 | Documentação: ordem e regra no docstring de `access_control.py` e de `routes/roles.py`; docstring nas funções novas | OK | `backend/access_control.py:7-10`, `:121`, `:129-133`; `backend/routes/roles.py:6-9`, `:78`, e o 403 nos docstrings de `create_role`, `update_role` e `revoke_role` |
| 12 | Relatório: em `PATCH`/`DELETE` o 404 vem antes do 403; em `PATCH` o 403 vem antes do 422 | OK | `backend/routes/roles.py:225-231` e `:263-267` |

## Falhas e lacunas
- Nenhuma.

## Não verificado
- Nada. Observações sem peso no veredito:
  - A árvore tem mudanças de outros blocos em `_plan/` (Bloco 23, Bloco 24, `CHANGELOG.md`, `NEXT.md`, painel e fila); não são desta fase, como o relatório diz.
  - A pendência citada no relatório (`python -m unittest tests.test_roles` por nome de módulo falha com `ModuleNotFoundError`) não foi reproduzida aqui: está fora do escopo e o perfil manda usar `discover -s tests`.
  - Hoje só o mestre passa por `require_master`, então a trava só recusa em teste (prioridade igualada por `patch.dict`), como a premissa do pedido já previa.
