# Retorno · Bloco 20 · Fase 03

Status: implementada

## O que foi feito
- `backend/auth_utils.py`: `is_admin` passou a ser mestre ou delegado; `is_master` só o mestre; `require_master` e `is_admin_student` novos; `_active_grants` virou `active_grants` e ignora concessão de evento inativo, arquivado ou inexistente. Delegado sem e-mail confirmado recebe 401.
- `backend/routes/roles.py` (novo): `GET /roles/me`, `GET /roles`, `POST /roles`, `PATCH /roles/{id}`, `DELETE /roles/{id}`. Recusas em `{"success": false, "message"}` com 404, 409 ou 422.
- `backend/main.py`: roteador registrado.
- `backend/schemas.py`: `RoleGrantCreateRequest`, `RoleGrantUpdateRequest`.
- `backend/routes/auth.py`: login e troca de ambiente devolvem `is_admin`, `is_master`, `roles`.
- `backend/routes/students.py`: proteção de contas em `POST /students`, `PUT`, `reset-password` e `DELETE` (403); desativar a conta revoga os cargos.
- `backend/scorm_content.py`: o delegado abre qualquer curso; só o mestre dispensa a confirmação de e-mail.
- `backend/tests/`: `roles_fixtures.py`, `test_roles.py`, `test_role_leaks.py` (novos); um comentário defasado em `test_access_control.py`.

Usos de `is_admin_email` conferidos:

| Onde | Vale para |
|---|---|
| Entrar em qualquer ambiente no login, recuperar senha em qualquer evento, abrir curso no gateway SCORM | mestre ou delegado |
| Cadastro público, troca e confirmação de e-mail, dispensa de confirmação | só `ADMIN_EMAILS` |

Escolhas onde a fase não dizia (conferir):
- Administrador de evento **arquivado** continua com a conta protegida, porque o cargo volta a valer se o evento voltar.
- `GET /roles` lista também as concessões de evento arquivado ou inativo, para o mestre poder revogá-las; `/roles/me` e `student.roles` não.
- `POST /roles` recusa evento inativo do mesmo modo que o arquivado.
- `POST /roles` exige `student_code` ou `email`, só um dos dois.
- A própria pessoa renomeia e redefine a própria senha; o delegado não exclui a própria conta por `DELETE /students/{code}`.
- `POST /students/{code}/delete-account` não mudou: a fase não o cita e ele exige a senha da conta.

## Documentação de código
- `auth_utils.py`, `routes/roles.py`, `routes/auth.py`, `routes/students.py`, `schemas.py`, `scorm_content.py` e os três arquivos novos de teste · exceções: métodos de teste e auxiliares curtos dos testes sem docstring.

## Estruturas de dados
- Nenhuma tabela ou coluna nova.
- Estrutura: cargo na API (`/roles/me`, `student.roles`) · Chaves: `role`, `event_id`, `event_name`, `event_slug`, `can_mark_attendance`, `course_codes` · Valores controlados: `role` = `models.ROLES`; os três campos de evento são nulos nos cargos de plataforma; `course_codes` vazio em professor = todos os cursos do evento · Origem única: `role_grants` + `role_grant_courses`, com nome e slug lidos de `events`.
- Estrutura: concessão vista pelo mestre (`/roles`) · Chaves: as acima mais `id`, `student_code`, `name`, `email`.
- `/roles/me` responde `{"is_master", "roles"}`; `GET /roles` responde uma lista; `POST` e `PATCH` respondem `{"success", "grant"}`.

## Bateria de testes (um item por linha do checklist)

Rodados em `backend/`, Python 3.14 do `.venv-c001`.

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | Mestre concede, lista, altera e revoga; os demais 403; `/roles/me` só os próprios | passou | `python -m unittest discover -s tests -p "test_roles.py"` → `Ran 20 tests ... OK` (`RoleRoutesTests`) |
| 2 | Delegado usa as rotas de administrador e não mexe em `/roles` | passou | mesmo comando → OK (`test_delegate_answers_like_the_master_in_each_route_file`, `test_only_master_reaches_role_management`) |
| 3 | Delegado não redefine, renomeia, exclui nem cadastra para ganhar acesso | passou | mesmo comando → OK (`AccountProtectionTests`). Com `_guard_account` desligado em memória, a classe falha (13 falhas e 1 erro) |
| 4 | `test_role_leaks.py` varre todas as rotas GET e passa | passou | `python -m unittest discover -s tests -p "test_role_leaks.py"` → `Ran 3 tests ... OK` (inclui a prova de que o detector acusa e de que rota nova entra sozinha) |
| 5 | Suíte inteira | passou | `python -m unittest discover -s tests` → `Ran 548 tests ... OK` (525 antes da fase) |

Fumaça: `uvicorn main:app` sobre SQLite temporário → `GET /` 200; as cinco rotas `/roles` sem token 401; OpenAPI lista as três URLs; servidor encerrado. Depois da suíte inteira só mudou a ordem de um import em `routes/auth.py`; `test_roles.py`, `test_role_leaks.py` e `test_a*.py` (49 testes) rodaram de novo, OK.

## Pendências / dúvidas
- Fora do escopo, não testado: o delegado envia pacotes SCORM, e o token de sessão fica em `localStorage`. Se o pacote rodar na mesma origem do LMS (sem o gateway isolado), o script dele alcança a sessão do mestre que abrir o curso, o que contornaria o "não pode virar mestre".

VPS: ver Bloco X. Sem upload de frontend.
