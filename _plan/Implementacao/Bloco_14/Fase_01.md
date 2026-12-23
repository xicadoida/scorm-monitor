# Bloco 14 · Fase 01: Backend, batimento e tempo de estudo

Status: pendente

## Pedido
Guardar o tempo real com o curso aberto e devolver ao aluno duas medidas: horas convertidas e tempo na plataforma.

## Premissas
- Coluna nova `course_sessions.active_seconds` (inteiro, não nulo, padrão 0), por `backend/migrate_add_session_active_seconds.py`, no padrão dos `migrate_*.py` existentes (pode rodar duas vezes sem erro).
- Rota `POST /sessions/{session_id}/heartbeat`, sem corpo. O **servidor** calcula o trecho: agora menos o último batimento (ou `started_at` no primeiro), limitado a **90 s** por chamada. 🤖 O cliente não informa tempo, para não inflar; o limite ignora computador em suspensão. Para isso guardar `last_heartbeat_at` (data, nulo) na mesma migração.
- Autorização igual a `POST /sessions/{id}/finish`. Sessão com `ended_at` preenchido não soma.
- Rota `GET /students/{code}/study-time` (o próprio aluno ou admin): `{converted_hours, platform_seconds}`.
- `converted_hours` = soma de `Course.duration_hours` dos cursos com alguma sessão `status == "passed"` do aluno, cada curso **uma vez**; curso sem carga horária conta 0. 🤖 Decisão do dono: curso de 2 h vale 2 h, feito em 1 h ou em 3 h.
- `platform_seconds` = soma de `active_seconds` das sessões do aluno. Só de cursos do ambiente atual, com a mesma regra de escopo de `GET /students/{code}/courses`.

## Depende de
- nada

## Escopo
- Pode mexer: `backend/models.py`, `backend/routes/sessions.py`, novo `backend/migrate_add_session_active_seconds.py`, novo `backend/tests/test_study_time.py`.
- Não mexer: formato de `GET /progress/{student_id}/{course_id}`, `src/`, `public/scorm/`.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. A migração roda duas vezes num SQLite temporário sem erro e sem perder sessões.
- [ ] 2. Dois batimentos com 60 s de diferença somam 60; com 10 min de diferença somam 90; sessão encerrada não soma.
- [ ] 3. `converted_hours` conta cada curso aprovado uma vez, ignora reprovado e não concluído.
- [ ] 4. Outro aluno recebe 403 no batimento e na leitura; sem token, 401.
- [ ] 5. `python -m unittest discover -s tests -v` (em `backend/`) passa.

## Handoff de deploy
Backup, migração e reinício da API. VPS: não é preocupação agora (ver Bloco X).
