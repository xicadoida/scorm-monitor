# Retorno · Bloco 20 · Fase 05

Status: implementada

## O que foi feito

- `backend/routes/role_views.py` (novo, prefixo `/views`): `events`, `events/{id}/students`, `.../attendance`, `.../progress`, `.../courses`, `students` e `sessions`. Cada resposta é montada campo a campo. `main.py` inclui o router.
- `backend/event_utils.py`: `current_participants` (a regra de participante atual, extraída de `GET /attendance/event-progress`, que passou a usá-la); `student_can_access_course` aceita o professor nos cursos dele, na sessão do evento.
- `backend/auth_utils.py`: `has_event_role`; token de evento vale para participante **ou** para quem tem cargo vigente no evento.
- `backend/routes/auth.py`: login e recuperação de senha no endereço do evento aceitam cargo, sem convite.
- `backend/scorm_content.py`: o gateway aceita o cargo na sessão do evento; o curso segue a regra de `_course_access_denial`.
- `GET /courses`, `/events`, `/attendance/modules`, `/classes` e `/classes/{id}/student-codes`: capacidade `admin_read` (antes `admin_write`).
- `PUT /attendance/students/{code}/parts/{part_id}`: capacidade `attendance_write`. A situação da parte virou `_part_status`, usada também pela carteira do aluno.
- `backend/routes/courses.py` (`/courses/public`) e `enrollments.py` (`/students/{code}/courses`): quem está no evento só pelo cargo recebe apenas o curso que pode abrir; `/courses/public` continua devolvendo o evento (marca e cores).
- `backend/tests/test_role_views.py` (novo, 29 testes).

Escolhas onde a fase não dizia (conferir):

- `/views/events*`: só eventos ativos e não arquivados. Evento inexistente ou arquivado: 404 para quem alcança tudo, 403 para os demais.
- Progresso e cursos: só cursos ativos e publicados do evento (o que o participante vê).
- Frequência: como no relatório, módulos e partes arquivados continuam na lista e no percentual, com `active: false`.
- `/views/students`: só contas ativas. O administrador de evento recebe só os participantes dos eventos dele.
- Restrição de cursos do professor some quando outro cargo da mesma pessoa alcança o evento inteiro.
- Lançamento de frequência: o professor recebe 403 para quem não é participante atual (inclusive convidado sem confirmação, para não revelar convite). Administrador de evento sem mudança.

## Documentação de código

- `role_views.py`, `event_utils.py`, `auth_utils.py`, `routes/auth.py`, `routes/attendance.py`, `routes/courses.py`, `routes/enrollments.py` e `test_role_views.py` · exceções: métodos de teste e auxiliares curtos dos testes sem docstring.

## Estruturas de dados

Nenhuma tabela ou coluna nova. Respostas novas (listas fechadas de chaves):

| Rota | Chaves |
|---|---|
| `GET /views/events` | `event_id`, `name`, `slug`, `participant_count`, `can_mark_attendance` |
| `.../students` | `student_code`, `name` |
| `.../courses` | `course_code`, `title` |
| `.../progress` | `student_code`, `name`, `courses[course_code, status, progress]` |
| `.../attendance` | `modules[module_id, name, event_id, parts[part_id, label, date, active]]`, `students[student_code, name, parts[part_id, status], percent]` |
| `GET /views/students` | `student_code`, `name`, `events[event_id, name]` |
| `GET /views/sessions` | `id`, `student_code`, `student_name`, `course_code`, `status`, `completed`, `session_time`, `score_raw`, `started_at`, `updated_at`, `completed_at` |

- Valores controlados: `status` do curso = `not_started`, `in_progress`, `completed` (`journey.py`); `status` da parte = `presente`, `falta`, `justificada`, `a_realizar`, `atividade_substitutiva`.
- Origem única: participante calculado por `current_participants`; nada gravado.

## Bateria de testes (um item por linha do checklist)

Rodados em `backend/`, Python do `.venv-c001`.

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | `/views/*` entrega só os eventos do cargo; A não lê B | passou | `python -m unittest discover -s tests -p test_role_views.py` → `Ran 29 tests ... OK` (`EventViewTests`) |
| 2 | Sem e-mail, convite, pf/pj, IP ou registro de acesso | passou | mesmo módulo (chaves exatas) e `-p test_role_leaks.py` → `Ran 4 tests ... OK` |
| 3 | Empresa e consulta não escrevem; professor só lança com a chave e no próprio evento | passou | `WriteTests` e `ProfessorAttendanceTests` (mais de 30 rotas de escrita de `app.routes`) → OK |
| 4 | Login no endereço do evento sem convite; professor abre os dele, empresa não | passou | `EventLoginTests` e `ProfessorCourseTests` (matrícula, `sessions/start`, atualização, batimento, `authorize_grant`) → OK |
| 5 | Suíte inteira | passou | `python -m unittest discover -s tests` → `Ran 611 tests ... OK` (582 antes da fase). Depois disso só mudou o texto do cabeçalho de `event_utils.py`; `-p "test_role*.py"` → `Ran 53 tests ... OK` |

Fumaça: `uvicorn main:app` sobre SQLite temporário → `GET /` 200; as sete rotas `/views` sem token 401; servidor encerrado.

## Pendências / dúvidas

- **`scorm_path` para a consulta.** `GET /courses` usa o serializador de administrador (passo 3) e devolve o caminho do pacote; sem o gateway SCORM isolado, o endereço abre o curso. O mesmo vale para o professor que souber o caminho de um curso não atribuído.
- **Cargo e convite juntos.** Professor ou empresa também convidado e confirmado no evento é participante: aparece nas listas e abre todos os cursos publicados dele, inclusive a empresa.
- **"Registro de acesso".** Entendido como o log de acessos. `/views/sessions` entrega à consulta as datas das sessões de curso.
- **Outras leituras de quem está no evento só pelo cargo.** O catálogo do contrato (`routes/catalog_contract.py`, fora do escopo) lista os cursos publicados do evento, sem `scorm_path`; a jornada (`routes/students.py`, fora do escopo) ainda mostra matrícula antiga da própria pessoa.
- Processo: li o Retorno da Fase 04 para ver o formato, o que a skill não permite; nada dele mudou o que foi feito aqui.

VPS: ver Bloco X. Sem upload de frontend.
