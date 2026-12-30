# Retorno · Bloco 22 · Fase 03

Status: implementada

## O que foi feito
O código desta fase já estava no commit `d4839c7`. Nesta execução ele foi conferido contra a fase e testado de novo; nenhum arquivo de código mudou.

- `backend/models.py`: modelo `RolePermissionRemoval` (`role_permission_removals`).
- `backend/migrate_add_role_permission_removals.py` (novo): cria só essa tabela; caminho absoluto, sem link simbólico, `--confirm-target`, idempotente, em transação.
- `backend/migrate_c1_02.py`: `role_permission_removals` em `LATER_TABLES`.
- `backend/access_control.py`: `PERMISSION_COLUMNS`, `ROLE_COLUMNS`, capacidades por coluna (`column_capabilities`), `COLUMN_DEPENDENCIES`, capacidade `manage_accounts`, `validate_removals`, `capability_scopes(..., removals=None)` e `acts_as_admin`.
- `backend/auth_utils.py`: `CurrentUser.removals`, `active_removals` lida a cada requisição, `user_scope` passa as retiradas, `is_admin` vem do cargo.
- `backend/tests/`: `test_access_control.py`, `test_migrate_role_permission_removals.py` (novo) e `test_migration_c102.py`.
- Banco local: cópia `.venv-c001/local-dev.db.bak-antes-poderes` feita na execução anterior (não foi sobrescrita); migração rodada de novo em `.venv-c001/local-dev.db`.

A chamada de `capability_scopes` em `backend/routes/role_views.py` fica para a Fase 05 (premissa da fase, decisão de 30/12/2026).

Deploy: VPS: ver Bloco X (migração antes da API nova). Sem upload de frontend.

## Documentação de código (se `etapas.documentar_codigo`)
- `access_control.py` (cabeçalho e funções novas), `auth_utils.py` (`removals`, `active_removals`), `models.py` (`RolePermissionRemoval`), `migrate_add_role_permission_removals.py`, `migrate_c1_02.py` (comentário) e os testes novos · exceções: nenhuma.

## Estruturas de dados (se criou ou alterou alguma)
- Estrutura: tabela `role_permission_removals` · Chaves: `role`, `column_key` (chave primária composta), `removed_at`, `removed_by` · Valores controlados: `role` em `models.ROLES` (CHECK no banco); `column_key` em `access_control.PERMISSION_COLUMNS` (sem CHECK; coluna fora do teto é ignorada no cálculo) · Origem única de: o que foi retirado do padrão de cada cargo.
- Estrutura: `PERMISSION_COLUMNS`, `ROLE_COLUMNS`, `COLUMN_DEPENDENCIES` em `access_control.py` · Valores controlados: `painel`, `editar`, `scorm`, `contas`, `freq`, `lanca`, `pessoal`, `coment`, `conceder` · Origem única de: teto de fábrica e dependências entre colunas.

## Bateria de testes (um item por linha do checklist)

Linux, `.venv-c001/bin/python`.

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | Migração cria a tabela, roda duas vezes sem erro e foi aplicada ao banco local com o backup | passou, com ressalva (ver abaixo) | Banco local, duas vezes: `migrate_add_role_permission_removals.py --database <abs>/.venv-c001/local-dev.db --confirm-target <idem>` → `{"tables_created": []}`, saída 0; `sha256sum` igual antes e depois; `integrity_check` `ok`. Cópia descartável do banco local sem a tabela: 1ª vez `["role_permission_removals"]`, 2ª `[]`, `integrity_check` `ok`. `-p test_migrate_role_permission_removals.py` → `Ran 5 tests` `OK` |
| 2 | Teto por cargo igual às tabelas da fase; sem retiradas o cálculo é idêntico ao anterior | passou | `python -m unittest discover -s tests -p test_access_control.py` → `Ran 42 tests` `OK`. Comparação à parte do `access_control.py` de `d4839c7~1` com o atual, sem retiradas: 15614 combinações de concessões (com e sem mestre), 0 diferenças nas capacidades antigas; única capacidade nova: `manage_accounts` |
| 3 | Retirada fora do teto, desconhecida ou que quebra dependência é recusada | passou | mesmo `test_access_control.py`, classe `ValidateRemovalsTests` → `OK` |
| 4 | `CurrentUser` carrega as retiradas a cada requisição; `is_admin` do delegado não muda sem `editar` | passou | mesmo arquivo: `test_removals_are_read_again_on_each_request`, `test_delegate_without_editing_is_still_admin`, `test_master_is_not_affected_by_removals` → `OK` |
| 5 | Suíte do backend passa sem alterar nenhuma rota | passou | em `backend/`: `python -W ignore -m unittest discover -s tests` → `Ran 888 tests in 82.755s` `OK`. `-p test_migration_c102.py` → 11 `OK`; `-p test_role_leaks.py` → 4 `OK`. `git status` sem mudança em `backend/` |

Ressalva do item 1: o `bak-antes-poderes` é idêntico ao banco atual e já contém a tabela (vazia), com o esquema no formato gerado pelos modelos (SQLAlchemy). Ou seja, a tabela já existia quando a cópia foi feita, e a migração não criou nada no banco local. A criação sobre os dados reais foi provada na cópia descartável.

Fumaça: a aplicação carrega nos testes. Nenhum servidor foi iniciado.

## Pendências / dúvidas
- nenhuma
