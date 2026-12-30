# Verificação · Bloco 22 · Fase 04

Veredito: APROVADO
Contagem: OK 15 · FALHA 0 · NÃO VERIFICÁVEL 1 · NÃO PEDIDO 0

O único NÃO VERIFICÁVEL é sobre como o implementador trabalhou, sem efeito no produto.

Conferência própria: suíte do backend rodada de novo e sondagem HTTP num `uvicorn` temporário (porta 8765, SQLite descartável no scratchpad, encerrado ao final). O banco `.venv-c001/local-dev.db` não mudou (mesmo md5 antes e depois).

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: `GET` ao mestre e ao delegado, 9 colunas e 5 cargos; demais 403 | OK | `backend/routes/roles.py:495-524`. Sondagem: mestre e delegado 200; admin de evento, professor (2), empresa, consulta e alunos (3) 403; anônimo 401. Colunas, textos, ordem e tetos iguais às tabelas da Fase 03 |
| 2 | Critério 2: `PUT` grava só dentro do teto; 422 em português | OK | Sondagem das 2560 combinações (5 cargos x 512): 108 aceitas, 2452 recusadas com 422, 0 divergências entre status, banco e `GET`; recusa não grava. Coluna desconhecida: `test_refused_removals_write_nothing` ("Poder desconhecido: voar.") |
| 3 | Critério 3: lista vazia restaura; só o mestre grava | OK | `roles.py:527-573` (`require_master`). `PUT` de delegado e dos demais: 403. `test_removal_is_recorded_replaced_and_restored` e `test_only_master_writes` passam |
| 4 | Critério 4: poder retirado vale na requisição seguinte em rota real | OK | Sondagem em `GET /students` (`admin_write`, `routes/students.py:144`), mesmo token: delegado e admin de evento 200 -> 403 sem `editar` -> 200 ao devolver |
| 5 | Critério 5: suíte inteira passa | OK | `python -W ignore -m unittest discover -s tests` em `backend/`: `Ran 897 tests ... OK` |
| 6 | Formato do `GET`: `personal_data` só em `pessoal`; `editable`, `on`, `people`; mestre fora de `roles` | OK | `roles.py:437-470`; sondagem: `personal_data` = `['pessoal']`, pessoas 1/1/1/2/1; `test_people_counts_...` cobre revogada e pessoa em dois eventos |
| 7 | `PUT` substitui a lista, grava `removed_by`, mantém a data do que já estava, responde `{success, role}` | OK | `roles.py:553-571`; `test_removal_is_recorded_replaced_and_restored`; na sondagem a resposta é igual ao item do `GET` em todas as aceitas |
| 8 | Ordem de validação cargo (404) -> prioridade (403) -> colunas (422) | OK | `roles.py:543-549`; `master` e cargo inexistente: 404 "Cargo desconhecido."; `test_role_at_the_actor_priority_is_refused_before_the_columns` |
| 9 | `RolePermissionsUpdateRequest`: `off` obrigatória, chave extra recusada | OK | `backend/schemas.py:371-381`; corpo `{}` e `off` que não é lista: 422 |
| 10 | Textos das colunas vêm do quadro da Fase 03 | OK | `roles.py:60-70`; comparação automática de chave, texto e ordem com `Fase_03.md`: igual |
| 11 | Rotas registradas; sem migração; nada em `models.py`, `access_control.py`, `src/`, `public/` | OK | `app.routes` lista `GET /roles/permissions` e `PUT /roles/permissions/{role}`; `git status` em `backend/`: só `routes/roles.py`, `schemas.py` e dois testes, todos no escopo |
| 12 | 9 testes novos; `test_role_views.py` precisou do valor de `{role}` | OK | `Ran 9 tests ... OK`; sem a chave, `route.path.format(**values)` (`test_role_views.py:372`) daria `KeyError` |
| 13 | Antes da mudança a suíte dava 888 | OK | 897 atuais menos os 9 novos; a mudança em `test_role_views.py` não cria teste |
| 14 | Pendências declaradas (motivo de `validate_removals` com chaves internas; condição de dependência repetida; `people` conta evento arquivado; `PUT` simultâneo pode dar 500) | OK | Por leitura: `access_control.py` (`validate_removals`), `roles.py:488-491`, `roles.py:443-448` (filtra só `revoked_at`), `roles.py:551-565` sem `except IntegrityError` e chave primária (`role`, `column_key`). A corrida não foi reproduzida |
| 15 | Documentação de código | OK | Cabeçalho de `roles.py` atualizado; docstrings nas funções, rotas e classe novas; cabeçalho do teste. `PermissionMatrixTests` sem docstring, como as classes de `test_role_views.py` e `test_role_leaks.py` |
| 16 | O implementador leu de `Fase_03.md` somente as linhas de tabela | NÃO VERIFICÁVEL | É sobre o processo dele; o resultado está conferido no item 10 |

## Falhas e lacunas
- Nenhuma falha nos critérios.

Observações (não reprovam):
- Corpo malformado (sem `off`, ou `off` que não é lista) responde o 422 padrão do FastAPI, em inglês e no formato `{"detail": [...]}`, não `{"success": false, "message"}`. O pedido só lista recusas de cargo, coluna e prioridade.
- `people` inclui concessão de evento arquivado ou inativo. Segue "concessão ativa" de `models.RoleGrant`; se a tela deve contar só o que vale agora, é decisão do planejador.
- Dois `PUT` simultâneos acrescentando a mesma coluna podem responder 500 (item 14). Na tela (Fase 06), convém desabilitar o botão enquanto grava.
- As retiradas já podem ser gravadas, mas as rotas com `require_admin` e `role_views.py` só as respeitam por completo depois da Fase 05 (previsto no plano).

## Não verificado
- Item 16: não há como auditar o que o implementador leu.
