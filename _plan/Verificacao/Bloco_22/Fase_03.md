# Verificação · Bloco 22 · Fase 03

Veredito: APROVADO COM RESSALVAS
Contagem: OK 13 · FALHA 0 · NÃO VERIFICÁVEL 1 · NÃO PEDIDO 0

Verificação isolada (30/12/2026), sem o contexto de quem implementou. Comandos rodados com `.venv-c001/bin/python` no Linux. Os testes da fase foram relidos antes da bateria: descrevem o comportamento atual.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: a migração cria a tabela e roda duas vezes sem erro | OK | cópia do banco local sem a tabela: 1ª vez `["role_permission_removals"]`, 2ª `[]`, saída 0 nas duas, `integrity_check` `ok`; `test_migrate_role_permission_removals.py` → `Ran 5 tests` `OK` |
| 2 | Critério 1: migração aplicada ao banco local com o backup `bak-antes-poderes` | NÃO VERIFICÁVEL | a tabela existe no `local-dev.db`, vazia, e o backup existe; mas o backup é idêntico ao banco atual (mesmo `sha256` `f2e4ab16…`) e **já contém a tabela**, no formato do SQLAlchemy e não no do `CREATE_TABLE` da migração. A tabela foi criada a partir dos modelos, não pela migração, e o backup não é uma cópia de antes dela |
| 3 | Critério 2: teto por cargo igual às tabelas da fase | OK | `backend/access_control.py:24-50`; sonda própria com as tabelas da fase como régua: 2560 combinações cargo × retiradas, 0 divergências |
| 4 | Critério 2: sem retiradas, o cálculo é idêntico ao anterior | OK | sonda própria, `access_control.py` de `d4839c7~1` × atual: 2186 combinações de concessões (com e sem mestre), 0 diferenças; única capacidade nova `manage_accounts`; `test_without_removals_each_role_gives_what_it_gave_before ... ok` |
| 5 | Critério 3: `validate_removals` recusa coluna fora do teto, desconhecida e dependência quebrada | OK | `backend/access_control.py:134-153`; `ValidateRemovalsTests` (4 testes) `ok`; sonda: 2560 casos, 0 divergências |
| 6 | Critério 4: `CurrentUser` carrega as retiradas a cada requisição | OK | `backend/auth_utils.py:53,240-249,333,368,384`; `test_removals_are_read_again_on_each_request ... ok`; API temporária por HTTP: `POST /classes` 200 → gravada a retirada de `editar`, 403 → apagada, 200, com o mesmo token |
| 7 | Critério 4: `is_admin` do delegado não muda sem `editar` | OK | `backend/access_control.py:193-199`, `backend/auth_utils.py:334`; `test_delegate_without_editing_is_still_admin ... ok` |
| 8 | Critério 5: a suíte do backend passa sem alterar nenhuma rota | OK | `discover -s tests` → `Ran 888 tests in 86.757s`, saída 0, nenhuma linha `FAIL:` ou `ERROR:`; `git status --short backend src public` vazio |
| 9 | `test_access_control.py`, `test_migration_c102.py` e `test_role_leaks.py` passam | OK | 42, 11 e 4 testes, todos `OK` |
| 10 | Modelo `RolePermissionRemoval` e `LATER_TABLES` | OK | `backend/models.py:672` (chave `role`+`column_key`, `removed_at`, `removed_by`, CHECK de `role`); `backend/migrate_c1_02.py:37` |
| 11 | Migração no padrão: caminho absoluto, sem link simbólico, `--confirm-target`, transação, só cria a tabela | OK | `backend/migrate_add_role_permission_removals.py:31-81` segue `migrate_add_role_grants.py`; sonda: link simbólico recusado (saída 1), confirmação diferente recusada; `test_creates_the_table_keeps_the_rows_and_runs_twice` confere o resto do esquema intacto |
| 12 | Cobertura de testes pedida (retirada por coluna, entre cargos, dois cargos, mestre, migração) | OK | `backend/tests/test_access_control.py:183-285,484-532`; `backend/tests/test_migrate_role_permission_removals.py` |
| 13 | O código já estava no commit `d4839c7` e nada mudou nesta execução | OK | `git show --stat d4839c7`; `git diff d4839c7 HEAD` nos arquivos da fase só mostra acréscimos do Bloco 23 em `models.py`, fora da fase; árvore de `backend/` limpa |
| 14 | Documentação de código | OK | cabeçalho de `access_control.py` e da migração; docstrings em `column_capabilities`, `validate_removals`, `capability_scopes`, `acts_as_admin`, `active_removals`, `RolePermissionRemoval`, `migrate` e `main` |

## Falhas e lacunas
- Nenhuma falha de código.
- Ressalva do item 2: o banco local está no estado esperado (tabela presente e vazia), mas não há cópia de antes da criação da tabela. O relatório declara isso.

## Não verificado
- A aplicação da migração ao banco local com backup prévio (item 2): não dá para reconstruir o histórico. A migração não foi rodada no `local-dev.db` nesta verificação, só em cópia.
- Frontend: a fase não mexe em `src/`.

## Observações sem peso no veredito
- `backend/routes/role_views.py:65` chama `capability_scopes` sem as retiradas: fica para a Fase 05 (premissa da fase, decisão de 30/12/2026; a linha da premissa ainda não está no git).
- Até a Fase 05, rotas com `require_admin` continuam abertas ao delegado mesmo sem `editar` ou `contas`; é o previsto na premissa do `is_admin`.
- Sem a tabela, a requisição autenticada responde 500 (visto na API temporária): a ordem "migração antes da API nova" do handoff é necessária.
- Sondas e API temporária ficaram fora do repositório, com banco descartável; o servidor iniciado foi encerrado.
