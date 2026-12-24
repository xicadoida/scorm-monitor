# Bloco 10 · Fase 02: Backend, rota da jornada do aluno (progresso por curso e por trilha, último acesso)

Status: pendente

## Pedido
A tela "Minha jornada" precisa, de uma vez só, os cursos e as trilhas do aluno com **percentual de progresso**, **último acesso** e **horas estudadas**. Hoje: não existe percentual no backend (o frontend estima 0/50/100 e busca o progresso curso a curso em loop), e **não existe progresso nem matrícula de trilha por aluno**.

## Premissas
- Nova rota `GET /students/{code}/journey` (autorização como `GET /students/{code}/courses`: o próprio aluno ou admin), em `backend/routes/`. Uma chamada devolve tudo, sem loop no frontend.
- Resposta proposta: `{ courses: [{course_code, title, tool, duration_hours, thumbnail_url, progress (0-100), status, last_access_at}], tracks: [{code, name, courses_count, duration_hours, progress, status, last_access_at, courses: [{course_code, progress}]}], summary: {in_progress, completed, hours_converted} }`.
- Fontes existentes: `Enrollment(student_code, course_code, active)`, `CourseSession(student_id, course_id texto, status, completed, session_time "HH:MM:SS", started_at, updated_at, completed_at)`, `TrackCourse(track_id, course_id inteiro, position)`, `Track`, `TrackProfile`, `StudentLearningProfile`. `TrackCourse.course_id` é inteiro e sessões/matrículas usam `course_code` texto: a rota faz a ponte via `Course`.
- Status (regra do protótipo): `progress >= 100` concluído; `progress <= 0` não iniciado; senão em andamento. (Hoje `courseStatus` do frontend usa `sessions_count > 0`; a regra nova valerá só nesta tela.)
- 🤖 **% da trilha (D3):** concluídos sobre o total de cursos ativos e publicados da trilha (a mesma regra da home, Bloco 09 Fase 06); não depende do % do curso.
- **Trilhas do aluno (decisão do dono):** não existe matrícula de trilha. Entram as trilhas que o aluno **abriu** (tem linha em `track_visits`) ou em que tem pelo menos um curso matriculado. Trilha só do perfil de aprendizagem fica de fora. Trilha apenas visitada aparece com `progress` 0.
- 🤖 **Último acesso da trilha (D5):** o maior entre `track_visits.visited_at` (tabela do Bloco 09 Fase 06) e o `updated_at` das sessões dos cursos dela. Se o Bloco 09 Fase 06 ainda não existir, usar só as sessões.
- 🤖 **Horas (D7):** `summary.hours_converted` = carga horária dos cursos concluídos, a regra do Bloco 14 (reaproveitar o helper dele quando existir; senão calcular igual). Substitui a fórmula antiga `duração × progresso/100`. Item "Continue de onde parou" = em andamento com último acesso mais recente (calculado no frontend, Fase 03).
- 🤖 **Visibilidade (D8):** curso `pending`/`hidden` e trilha sem curso publicado não entram; curso `closed`/`paid` já matriculado entra com `access` na resposta. Só vale depois da Bloco 15 Fases 01 e 02; antes disso nada é filtrado.
- **Percentual do curso:** por enquanto a estimativa de hoje (100 se concluído, 0 se nunca abriu, 50 nos demais), isolada numa função (`course_progress`). O dono quer a medida real pelo pacote, que é de outro bloco (Bloco 18) e troca só essa função.
- Ambiente de evento: devolve `tracks: []`.

## Depende de
- Bloco 09 Fase 06 (tabela `track_visits`), já implementada.

## Escopo
- Pode mexer: novo arquivo de rota em `backend/routes/` (ou o de estudantes), helper focado (ex.: `backend/journey.py` com a lógica pura de percentual e status), `backend/schemas.py`, `backend/tests/test_journey.py` (novo). Sem migração.
- Não mexer: `GET /progress/{student_id}/{course_id}` e `GET /students/{code}/courses` (continuam como estão), `src/`, `public/scorm/`.

## Cobertura de testes (obrigatória, `unittest`)
- Helper puro: percentual (concluído, nunca acessado, em andamento), status nos limites 0, 1, 99 e 100, horas estudadas arredondadas.
- Rota: aluno com 2 cursos (um concluído, um em andamento) e 1 trilha; % e `last_access_at` corretos.
- Autorização: outro aluno não lê a jornada alheia; admin lê.
- Aluno sem nada devolve listas vazias e `summary` zerado; evento devolve `tracks: []`.
- Trilha com curso inativo ou removido não quebra o cálculo.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Uma trilha visitada e sem curso matriculado aparece com `progress` 0; uma trilha nem visitada nem com curso matriculado não aparece.
- [ ] 2. `GET /students/{code}/journey` devolve cursos, trilhas e resumo no formato decidido, em uma chamada.
- [ ] 3. Autorização testada (próprio aluno e admin sim; outro aluno não).
- [ ] 4. `python -m unittest discover -s tests -v` (dentro de `backend/`) passa com os testes novos.

## Handoff de deploy
Backend: **deploy na VPS e reinício da API**; sem migração própria (a de `track_visits` é do Bloco 09). Sem efeito visível até as Fases 03 a 05. Sem upload de frontend.
