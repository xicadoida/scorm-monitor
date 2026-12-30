# Retorno · Bloco 22 · Fase 04

Status: implementada

## O que foi feito
- `backend/schemas.py`: `RolePermissionsUpdateRequest` (`off`, obrigatória; chave desconhecida recusada).
- `backend/routes/roles.py`: `GET /roles/permissions` (`require_admin`) e `PUT /roles/permissions/{role}` (`require_master`), com validação na ordem cargo (404), prioridade (403), colunas (422). Textos das colunas e dos cargos declarados no arquivo; regras e tetos vêm de `access_control`; retiradas lidas por `auth_utils.active_removals`.
- `backend/tests/test_role_permissions.py` (novo): 9 testes.
- `backend/tests/test_role_views.py`: a varredura de escritas ganhou o valor de `{role}`, sem o qual quebraria com a rota nova.
- Sem migração. Sem mudança em `models.py`, `access_control.py`, `src/` ou `public/`.
- Deploy: VPS: ver Bloco X. Sem upload de frontend.

## Documentação de código
- `routes/roles.py` (cabeçalho do módulo, docstrings das funções e rotas novas), `schemas.py` (classe nova), `tests/test_role_permissions.py` (cabeçalho) · exceções: métodos de teste sem docstring, como nos demais arquivos de teste.

## Estruturas de dados
- Estrutura: tabela `role_permission_removals` (já existente; agora gravada pela API) · Chaves: `role`, `column_key`, `removed_at`, `removed_by` · Valores controlados: `role` em `ROLE_COLUMNS`, `column_key` dentro do teto do cargo · Origem única de: o que o mestre retirou de cada cargo.
- Estrutura: resposta de `GET /roles/permissions` · Chaves: `columns[{key,label,personal_data}]`, `roles[{role,label,people,cells{coluna{editable,on}}}]` · Valores controlados: `PERMISSION_COLUMNS` e os 5 cargos de `ROLE_COLUMNS`, nessa ordem · Origem única de: textos das colunas (`_COLUMN_LABELS`). `people`, `editable` e `on` são calculados, não gravados.
- Corpo do `PUT`: `{"off": [coluna, ...]}`, lista completa (substitui a anterior).

## Bateria de testes

Comandos rodados em `backend/`, com `P=../.venv-c001/bin/python`. Antes da mudança a suíte dava 888 OK.

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | `GET` ao mestre e delegado, 9 colunas e 5 cargos; demais 403 | passou | `$P -m unittest discover -s tests -p test_role_permissions.py` → `Ran 9 tests ... OK` (`test_master_and_delegate_read_the_columns_and_roles`, `test_only_master_and_delegate_read`, `test_people_counts_...`) |
| 2 | `PUT` só grava dentro do teto; 422 em português | passou | mesmo comando: `test_refused_removals_write_nothing` confere status e texto exato de teto, coluna desconhecida e dependência, e que nada foi gravado |
| 3 | Lista vazia restaura; só o mestre grava | passou | mesmo comando: `test_removal_is_recorded_replaced_and_restored`, `test_only_master_writes`, `test_role_at_the_actor_priority_is_refused_before_the_columns` |
| 4 | Poder retirado vale na requisição seguinte | passou | mesmo comando: `test_removed_power_is_gone_on_the_next_request` (`GET /students` do delegado: 200, 403 com `editar` retirado, 200 ao devolver, mesmo token) |
| 5 | Suíte inteira passa | passou | `$P -W ignore -m unittest discover -s tests` → `Ran 897 tests in 88.170s OK` (inclui `test_role_leaks.py`) |

Fumaça: `from main import app` lista `GET /roles/permissions` e `PUT /roles/permissions/{role}`. Servidor `uvicorn` não foi iniciado; as rotas foram exercitadas por `TestClient` sobre o app.

## Pendências / dúvidas
- **Desvio da regra de isolamento:** os 9 textos das colunas não estão nesta fase nem no código. A fase aponta o quadro para a Fase 03, e li de `Implementacao/Bloco_22/Fase_03.md` somente as linhas de tabela (`grep "^|"`). Os textos vieram da coluna "Texto na tela". O verificador deve saber disso; o planejador pode trazer o quadro para as premissas.
- **Lacuna da Fase 03:** `validate_removals` devolve o motivo com as chaves internas, não com o texto de tela. A rota usa a função para decidir e monta a mensagem; para nomear a dependência quebrada, ela repete a condição de `COLUMN_DEPENDENCIES`.
- **Interpretação de `people`:** concessão ativa = `revoked_at` nulo (definição de `models.RoleGrant`). Conta, portanto, cargo de evento arquivado ou inativo, que não vale no momento. Se a tela deve contar só os que valem, é um filtro a mais.
- Dois `PUT` simultâneos no mesmo cargo, acrescentando a mesma coluna, podem bater na chave primária e responder 500. A fase não define resposta para isso e não foi tratado.
