# Retorno · Bloco 14 · Fase 01

Status: implementada

## O que foi feito
- `backend/models.py`: `CourseSession` ganhou `active_seconds` (inteiro, não nulo, padrão 0) e `last_heartbeat_at` (data, nulo).
- `backend/migrate_add_session_active_seconds.py` (novo): acrescenta as duas colunas; idempotente; exige `--database` e `--confirm-target` com o mesmo caminho absoluto.
- `backend/routes/sessions.py`:
  - `POST /sessions/{session_id}/heartbeat`, sem corpo. Soma agora menos `last_heartbeat_at` (ou `started_at`), em segundos inteiros, de 0 a 90; sessão encerrada não soma. Autorização igual à de `finish`. Resposta `{"message": "Heartbeat recorded"}`; sessão inexistente responde como `finish` (`{"error": "Session not found"}`, 200).
  - `GET /students/{student_code}/study-time`: `{"converted_hours", "platform_seconds"}`. Reusa `_journey_courses` (`routes/students.py`), `is_course_completed` e `hours_converted` (`journey.py`).
- `backend/tests/test_study_time.py` (novo): 14 testes.
- 🤖 Leitura do pedido: a regra "só cursos do ambiente atual, como em `GET /students/{code}/courses`" vale para **as duas** medidas. Assim, curso com matrícula revogada, inativo ou de outro ambiente não entra em `converted_hours` nem em `platform_seconds` (mesmo critério de `hours_converted` na "Minha jornada").
- 🤖 O trecho do batimento é truncado, não arredondado, para batimentos muito próximos não somarem mais que o tempo decorrido.
- 🤖 O batimento não altera `updated_at`, que elege a sessão usada por `GET /progress` para retomar o curso.
- Um banco que ainda não passou pela migração não funciona com este código (as consultas de sessão passam a ler as colunas novas): migrar antes de reiniciar a API. Não há `.db` em `backend/`; nenhum banco existente foi alterado.
- VPS: ver Bloco X (há migração nova, `migrate_add_session_active_seconds.py`).

## Documentação de código
- `migrate_add_session_active_seconds.py`, `routes/sessions.py` (cabeçalho e as duas rotas novas), `models.py` (comentário das colunas), `tests/test_study_time.py` · exceções: métodos de teste sem docstring (o nome descreve), como na suíte.

## Estruturas de dados
- Estrutura: tabela `course_sessions` · Chaves novas: `active_seconds` (segundos com o curso aberto naquela sessão), `last_heartbeat_at` (UTC sem fuso do último batimento; nulo = nunca houve) · Valores controlados: `active_seconds` >= 0, cresce no máximo 90 por batimento · Origem única de: tempo na plataforma.
- Resposta de `study-time`: `converted_hours` (inteiro, horas; derivado de `courses.duration_hours`, não gravado) e `platform_seconds` (inteiro, soma de `active_seconds`, não gravado).

## Bateria de testes (um item por linha do checklist)

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | Migração roda duas vezes sem erro e sem perder sessões | passou | CLI rodada 2x sobre SQLite temporário criado com o `models.py` do HEAD, com 3 sessões → execução 1: saída 0, `columns_added: [active_seconds, last_heartbeat_at]`; execução 2: saída 0, `columns_added: []`; 3 sessões idênticas, `(0, None)`. Também em `test_migration_runs_twice_and_keeps_sessions` → ok |
| 2 | 60 s somam 60; 10 min somam 90; encerrada não soma | passou | `python -m unittest tests.test_study_time -v` → `test_heartbeats_one_minute_apart_add_sixty_seconds`, `test_long_gap_is_limited_to_ninety_seconds`, `test_finished_session_does_not_add_time` ok (relógio controlado) |
| 3 | `converted_hours` conta aprovado uma vez, ignora reprovado e não concluído | passou | `test_converted_hours_count_each_passed_course_once` ok → `{"converted_hours": 2, "platform_seconds": 10830}` |
| 4 | Outro aluno 403 no batimento e na leitura; sem token 401 | passou | `test_other_student_is_refused_and_anonymous_is_unauthorized` ok |
| 5 | `python -m unittest discover -s tests -v` passa | passou | em `backend/` (venv `.venv-c001`, Python 3.14) → `Ran 391 tests in 217.597s OK` (antes da mudança: 377, OK) |

## Pendências / dúvidas
- nenhuma
