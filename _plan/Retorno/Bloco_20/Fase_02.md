# Retorno · Bloco 20 · Fase 02

Status: implementada

## O que foi feito
- `backend/models.py`: constantes `PLATFORM_ROLES`, `EVENT_ROLES`, `ROLES`; modelos `RoleGrant` (com os três CHECK e o índice único parcial `uq_role_grants_active`) e `RoleGrantCourse`; coluna `ClassGroup.event_id` (nula, indexada).
- `backend/migrate_add_role_grants.py` (novo): cria as duas tabelas, a coluna e os índices; caminho absoluto, sem link simbólico, `--confirm-target`, transação única, idempotente.
- `backend/access_control.py` (novo): `Grant`, `Scope`, `CAPABILITIES`, `capability_scopes(is_master, grants)` e `teacher_courses(grants)`.
- `backend/auth_utils.py`: `CurrentUser.is_master` e `CurrentUser.grants` (com padrão); `get_current_user` lê as concessões não revogadas a cada requisição. `is_admin` sem mudança.
- `backend/migrate_c1_02.py`: `role_grants` e `role_grant_courses` em `LATER_TABLES`; `class_groups.event_id` em `LATER_COLUMNS`.
- `backend/tests/test_access_control.py` e `backend/tests/test_migrate_role_grants.py` (novos).
- `backend/tests/test_migration_c102.py`: `remove_ficha_schema` passa a desfazer também a migração de cargos.
- Banco local `.venv-c001/local-dev.db` migrado; cópia anterior em `.venv-c001/local-dev.db.bak-antes-cargos`.
- Nada em `backend/routes/`, `src/` ou `public/`.

## Documentação de código
- Cabeçalho de módulo, docstrings e comentários de porquê em `access_control.py`, `migrate_add_role_grants.py`, `models.py`, `auth_utils.py` e nos dois testes novos · exceções: métodos de teste e auxiliares privados de teste sem docstring (o nome descreve o comportamento).

## Estruturas de dados
- Estrutura: `role_grants` · Chaves: `id`, `student_code`, `role`, `event_id`, `can_mark_attendance`, `created_at`, `created_by`, `revoked_at`, `revoked_by` · Valores controlados: `role` em `admin_delegado`, `consulta` (sem evento), `admin_evento`, `professor`, `empresa` (com evento); `can_mark_attendance` só em `professor` · Origem única de: quem tem qual cargo, além do mestre (`ADMIN_EMAILS`, nunca gravado).
- Estrutura: `role_grant_courses` · Chaves: `grant_id` (FK), `course_code` · Origem única de: cursos atribuídos ao professor; nenhuma linha = todos os cursos do evento.
- Estrutura: `class_groups.event_id` · nula = turma da plataforma.
- Capacidades (em código, só em `access_control.py`): `manage_roles`, `admin_write`, `admin_read`, `personal_data`, `student_names`, `attendance_read`, `attendance_write`, `progress_read`, `comment_write`, `comment_moderate`.

## Bateria de testes (um item por linha do checklist)

Comandos rodados com `.venv-c001/Scripts/python.exe`, na pasta `backend/`.

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | Migração cria tabelas e coluna, roda duas vezes e foi aplicada ao banco local com backup | passou | `cp local-dev.db local-dev.db.bak-antes-cargos` + `cmp` → idênticos. `migrate_add_role_grants.py --database ... --confirm-target ...` 1ª vez → `tables_created: role_grants, role_grant_courses; columns_added: class_groups.event_id`; 2ª vez → listas vazias; as duas com exit 0. Depois: `integrity_check` ok, 0 falhas de FK, 35 → 37 tabelas, 1689 linhas antes e depois. `python -m unittest tests.test_migrate_role_grants` passa (esquema igual ao dos modelos, restrições recusam inválida e duplicada, caminho relativo recusado) |
| 2 | `access_control.py` reproduz a tabela, com testes por cargo e por evento | passou | `python -m unittest tests.test_access_control tests.test_migrate_role_grants` → `Ran 22 tests ... OK` |
| 3 | `CurrentUser` com `is_master` e `grants` lidos a cada requisição; revogada some na seguinte | passou | mesmo comando (`test_grants_are_read_again_on_each_request`, mesmo token antes e depois de revogar). Fumaça com o banco local: app carrega (99 rotas), `get_current_user` devolve `is_master True`, `grants ()` |
| 4 | Suíte inteira passa sem mudar o comportamento de rota | passou | `python -m unittest discover -s tests` → antes `Ran 503 tests ... OK`; depois `Ran 525 tests ... OK` (os 11 de `test_migration_c102.py` inclusos). `git status` não mostra mudança em `backend/routes/` |

## Pendências / dúvidas
- A tabela de capacidades deixa `comment_write` vazio para o mestre e o delegado, e a tabela de cargos diz que o mestre pode "tudo". Segui a tabela de capacidades: o mestre só comenta se também tiver concessão de professor no evento. Confirmar antes da fase dos comentários.
- `class_groups.name` continua único no banco inteiro: um administrador de evento não poderá repetir o nome de uma turma da plataforma ou de outro evento. A fase que abrir turmas por evento precisa decidir se mantém.
- O índice único parcial foi provado só em SQLite; PostgreSQL não testado.
- VPS: ver Bloco X (a migração precisa rodar antes de reiniciar a API com este código, porque toda requisição autenticada lê `role_grants`). Sem upload de frontend.
