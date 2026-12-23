# Bloco 09 · Fase 06: Backend, registrar a visita à trilha e devolver a última

Status: pendente

## Pedido
Abrir a tela de uma trilha já registra que o aluno passou por ela. A home mostra sempre a última trilha (cartão pequeno de baixo, Fase 08).

## Premissas
- Decisão do dono (23/12/2026, opção C): a trilha conta se o aluno **abriu a tela dela** ou **estudou um curso dela**; vale o mais recente dos dois.
- Tabela nova `track_visits (student_code, track_id, visited_at)`, única por aluno e trilha, por `backend/migrate_add_track_visits.py` (pode rodar duas vezes sem erro).
- Rota `POST /tracks/{code}/visit` (autenticada): grava ou atualiza a data do próprio aluno.
- Rota `GET /students/{code}/last-track` (o próprio aluno ou admin): `{track: null}` ou `{track: {code, name, courses_count, completed_courses, last_access_at, courses: [{title, completed}]}}`, cursos na ordem da trilha e só os ativos.
- Data de cada trilha = maior entre `visited_at` e o `updated_at` das sessões dos cursos dela. 🤖 Curso em várias trilhas: desempata a trilha visitada mais recentemente; sem visita, a de menor código.
- `completed` = alguma sessão `passed`. A barra é concluídos sobre o total, sem estimar porcentagem de curso. 🤖 Assim não depende das perguntas do Bloco 10.
- Evento: `{track: null}`.
- 🤖 Rota própria, em vez de esperar a rota da jornada (Bloco 10 Fase 02), que depende de 6 respostas. Quando ela existir, pode reaproveitar esta regra.

## Depende de
- nada

## Escopo
- Pode mexer: `backend/models.py`, `backend/routes/tracks.py`, novo `backend/migrate_add_track_visits.py`, novo `backend/tests/test_last_track.py`.
- Não mexer: `GET /tracks` e `GET /tracks/{code}` (formato), `src/`.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. A migração roda duas vezes num SQLite temporário sem erro.
- [ ] 2. Visitar a trilha A e depois a B devolve a B; visitar de novo a A devolve a A.
- [ ] 3. Sem visita, estudar um curso de uma trilha faz essa trilha aparecer; aluno sem nada recebe `{track: null}`; evento também.
- [ ] 4. Outro aluno recebe 403; sem token, 401; trilha inexistente na visita, 404.
- [ ] 5. `python -m unittest discover -s tests -v` (em `backend/`) passa.

## Handoff de deploy
Backup, migração e reinício da API. VPS: não é preocupação agora (ver Bloco X).
