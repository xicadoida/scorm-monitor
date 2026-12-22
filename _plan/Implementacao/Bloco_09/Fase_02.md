# Bloco 09 · Fase 02: Backend, rota da jornada do aluno (progresso por curso e por trilha, último acesso)

Status: bloqueada (6 perguntas ao dono, abaixo). Plano provisório até as respostas.

## Pedido
A tela "Minha jornada" precisa, de uma vez só, os cursos e as trilhas do aluno com **percentual de progresso**, **último acesso** e **horas estudadas**. Hoje: não existe percentual no backend (o frontend estima 0/50/100 e busca o progresso curso a curso em loop), e **não existe progresso nem matrícula de trilha por aluno**.

## Premissas
- Nova rota `GET /students/{code}/journey` (autorização como `GET /students/{code}/courses`: o próprio aluno ou admin), em `backend/routes/`. Uma chamada devolve tudo, sem loop no frontend.
- Resposta proposta: `{ courses: [{course_code, title, tool, duration_hours, thumbnail_url, progress (0-100), status, last_access_at}], tracks: [{code, name, courses_count, duration_hours, progress, status, last_access_at, courses: [{course_code, progress}]}], summary: {in_progress, completed, hours_studied} }`.
- Fontes existentes: `Enrollment(student_code, course_code, active)`, `CourseSession(student_id, course_id texto, status, completed, session_time "HH:MM:SS", started_at, updated_at, completed_at)`, `TrackCourse(track_id, course_id inteiro, position)`, `Track`, `TrackProfile`, `StudentLearningProfile`. `TrackCourse.course_id` é inteiro e sessões/matrículas usam `course_code` texto: a rota faz a ponte via `Course`.
- Status (regra do protótipo): `progress >= 100` concluído; `progress <= 0` não iniciado; senão em andamento. (Hoje `courseStatus` do frontend usa `sessions_count > 0`; a regra nova valerá só nesta tela.)
- Horas estudadas (painel P3) = soma de `duração_horas * progresso/100` dos itens, arredondada; item "Continue de onde parou" = em andamento com último acesso mais recente (calculado no frontend, Fase 03).
- Ambiente de evento: devolve `tracks: []`.

## Perguntas em aberto (só o dono responde)
1. **Como calcular o % de um curso?** O SCORM só garante concluído/não concluído e, às vezes, `lesson_location`/`suspend_data` (formato por pacote). Sugestão: usar a posição reportada pelo pacote quando houver; senão 100 se concluído, 0 se nunca acessado e **50 (estimativa atual)** nos demais. Aceita a estimativa?
2. **Trilha por aluno:** só **derivada** (aluno matriculado em algum curso da trilha → ela aparece em "Minhas trilhas") ou **matrícula explícita** de trilha (tabela nova + admin)? Sugestão: derivada, sem tabela nova.
3. **% da trilha:** média simples do % de seus cursos (sugestão) ou concluídos/total?
4. **Trilha só aparece se** o aluno tem pelo menos um curso dela, ou também as do perfil dele (`TrackProfile`/`StudentLearningProfile`) com 0%?
5. **Último acesso da trilha:** o maior `updated_at` entre as sessões dos cursos dela (sugestão).
6. **Interruptores `etq` ("Mostrar etiquetas") e `qt` ("contagem de cursos da trilha")**: a decisão cita 4 interruptores e o protótipo tem 6. Ficam fixos **ligados** (sugestão) ou o dono quer a opção removida/oculta?

## Depende de
- Respostas acima. Nenhuma fase de outro bloco.

## Escopo (provisório)
- Pode mexer: novo arquivo de rota em `backend/routes/` (ou o de estudantes), helper focado (ex.: `backend/journey.py` com a lógica pura de percentual e status), `backend/schemas.py`, `backend/tests/test_journey.py` (novo); migração só se a pergunta 2 pedir matrícula explícita (`backend/migrate_*.py`).
- Não mexer: `GET /progress/{student_id}/{course_id}` e `GET /students/{code}/courses` (continuam como estão), `src/`, `public/scorm/`.

## Cobertura de testes (obrigatória, `unittest`)
- Helper puro: percentual (concluído, nunca acessado, em andamento), status nos limites 0, 1, 99 e 100, horas estudadas arredondadas.
- Rota: aluno com 2 cursos (um concluído, um em andamento) e 1 trilha; % e `last_access_at` corretos.
- Autorização: outro aluno não lê a jornada alheia; admin lê.
- Aluno sem nada devolve listas vazias e `summary` zerado; evento devolve `tracks: []`.
- Trilha com curso inativo ou removido não quebra o cálculo.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. As 6 perguntas têm resposta registrada no topo da fase e o plano foi ajustado.
- [ ] 2. `GET /students/{code}/journey` devolve cursos, trilhas e resumo no formato decidido, em uma chamada.
- [ ] 3. Autorização testada (próprio aluno e admin sim; outro aluno não).
- [ ] 4. `python -m unittest discover -s tests -v` (dentro de `backend/`) passa com os testes novos.

## Handoff de deploy
Backend: **deploy na VPS e reinício da API**; migração e backup **só se** a pergunta 2 exigir tabela nova. Sem efeito visível até as Fases 03 a 05. Sem upload de frontend.
