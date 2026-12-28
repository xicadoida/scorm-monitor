# Verificação · Bloco 20 · Fase 02

Veredito: APROVADO
Contagem: OK 12 · FALHA 0 · NÃO VERIFICÁVEL 0 · NÃO PEDIDO 0

Comandos rodados com `.venv-c001/Scripts/python.exe`, na pasta `backend/`, em 27/12/2026.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: migração cria as duas tabelas e `class_groups.event_id`, roda duas vezes e foi aplicada ao banco local com backup | OK | Numa cópia de `local-dev.db.bak-antes-cargos`: 1ª vez cria `role_grants`, `role_grant_courses` e `class_groups.event_id` (exit 0), 2ª vez listas vazias (exit 0). Banco local lido em modo só leitura: 35 → 37 tabelas, 1689 linhas antes e depois, dados antigos idênticos ao backup, `integrity_check` ok, 0 falhas de FK, índices presentes, esquema igual ao da cópia migrada |
| 2 | Critério 2: `access_control.py` reproduz a tabela, com testes por cargo e por evento | OK | `access_control.py:14-28` e `:76-99` conferidos linha a linha com a tabela (inclui `comment_write` só do professor); `test_access_control.py:48-124` cobre cada cargo, união, revogada, cursos do professor e A sem alcançar B |
| 3 | Critério 3: `CurrentUser` traz `is_master` e `grants` lidos a cada requisição; revogada some na seguinte | OK | `auth_utils.py:36-37`, `:187-209` (filtra `revoked_at IS NULL`), `:279-280`; `test_grants_are_read_again_on_each_request` passa com o mesmo token antes e depois de revogar |
| 4 | Critério 4: suíte inteira passa sem mudar o comportamento de rota | OK | `python -m unittest discover -s tests` → `Ran 525 tests in 316.314s OK`; `git diff -- backend/routes src public` vazio. Numa cópia do banco local, conta com `admin_delegado` continua recebendo 403 em `GET /students` |
| 5 | `models.py`: constantes, `RoleGrant` com três CHECK e índice único parcial, `RoleGrantCourse`, `ClassGroup.event_id` | OK | `models.py:29-33`, `:520`, `:566-618`; `test_database_refuses_invalid_and_duplicate_grants` recusa inválida e duplicada |
| 6 | Migração no padrão pedido: caminho absoluto, sem link simbólico, `--confirm-target`, transação, idempotente, igual aos modelos | OK | `migrate_add_role_grants.py:61-93`, `:96-108`; `python -m unittest tests.test_access_control tests.test_migrate_role_grants` → `Ran 22 tests OK` (inclui esquema igual ao dos modelos). Recusa de link simbólico conferida só por leitura (`:62`) |
| 7 | `is_admin` sem mudança e `CurrentUser` com valores padrão | OK | diff de `auth_utils.py` só acrescenta; `test_scorm_api.py:26` e `test_student_event_groups.py:37` seguem construindo `CurrentUser` |
| 8 | `migrate_c1_02.py`: tabelas novas em `LATER_TABLES`, coluna em `LATER_COLUMNS`; `test_migration_c102.py` continua passando | OK | `migrate_c1_02.py:34-41`; `discover -s tests -p test_migration_c102.py` → `Ran 11 tests OK` |
| 9 | 22 testes novos; suíte de 503 para 525 | OK | 17 em `test_access_control.py` e 5 em `test_migrate_role_grants.py`; 525 - 22 = 503; a única mudança em teste antigo é o preparo do esquema em `test_migration_c102.py:118-128` |
| 10 | Nada em `backend/routes/`, `src/` ou `public/`; mudanças de código dentro do escopo | OK | `git status --porcelain --untracked-files=all` |
| 11 | Fumaça: app carrega com 99 rotas e o mestre vem com `is_master True`, `grants ()` | OK | Repetida numa cópia do banco local: `routes 99`, `master True True ()` |
| 12 | Documentação de código | OK | cabeçalho e docstrings em `access_control.py`, `migrate_add_role_grants.py` e nos modelos novos; sem comentário de histórico nem código comentado; exceções dos testes declaradas no Retorno |

## Falhas e lacunas
- Nenhuma nesta fase.

## Observações para as próximas fases (fora dos critérios)
- `DELETE /events/{event_id}` arquiva o evento e não revoga concessões (`routes/events.py:418-462`), e `capability_scopes` não olha se o evento está arquivado. A Fase 03 ou 04 precisa revogar as concessões ao arquivar ou ignorar evento arquivado no alcance.
- `comment_write` vazio para mestre e delegado segue a tabela de capacidades; a tabela de cargos diz que o mestre pode "tudo". Confirmar antes da Fase 06.
- `class_groups.name` continua único no banco inteiro; decidir na fase que abrir turmas por evento.

## Não verificado
- Nenhum critério ficou sem verificação. PostgreSQL não foi testado (o projeto usa SQLite).
