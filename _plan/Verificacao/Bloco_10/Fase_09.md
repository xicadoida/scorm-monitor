# Verificação · Bloco 10 · Fase 09

Veredito: APROVADO COM RESSALVAS
Contagem: OK 16 · FALHA 0 · NÃO VERIFICÁVEL 1 · NÃO PEDIDO 1

Verificação isolada (28/12/2026): sem o histórico de quem implementou; tudo abaixo foi relido no código e rodado de novo.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: `courses_count` conta o par como 1 nas três saídas, com o mesmo número | OK | `backend/routes/students.py:486-490`, `backend/routes/tracks.py:195-196` e `481-488`, todas por `course_pairs.count_units`; `test_pair_counts_as_one_with_the_same_number_in_the_three_outputs` (4 cursos, 1 par → 3, 3, 3) → ok |
| 2 | Critério 2: par só concluído com os dois; horas somam os dois | OK | `backend/course_pairs.py:83-89`; `test_pair_is_completed_only_with_both_courses_completed` (metade → 0 de 3 e 0%; os dois → 1 de 3, 33%, 6 h) e `duration_hours` 10 com os 4 cursos → ok |
| 3 | Critério 3: `pair_key`, `pair_role`, `pair_name` em cada curso de `GET /tracks/{code}` e das trilhas da jornada; sem parceiro vem `pair_key` nulo | OK | `backend/routes/tracks.py:323,348`, `backend/routes/students.py:504`; `test_pair_fields_come_in_track_detail_journey_and_last_track` e `test_same_base_name_in_different_tracks_is_not_a_pair` → ok |
| 4 | Critério 4: cópia do banco local, só leitura: maior trilha 16 → 8; 34 sem parceiro | OK | script próprio sobre cópia de `.venv-c001/local-dev.db` (`mode=ro`, cópia apagada) → `trilhas com curso 52, com par 46, pares 150, nao vizinhos 59, sem parceiro 34, maior ('T3', 16, 8)`; nenhuma chave com mais de 2 cursos |
| 5 | Critério 5: horas da jornada iguais às de `study-time` (inclui concluído fora do ar); lista de cursos da jornada não mudou | OK | uma função só, `backend/journey.py:61`, chamada em `routes/students.py:568` e `routes/sessions.py:472`; `test_journey_hours_count_every_completed_course_like_study_time` (70 = 70, lista só com os 2 visíveis) e `test_visibility_rules` (102 nos dois) → ok |
| 6 | Critério 6: suíte backend | OK | em `backend/`: `python -m unittest discover -s tests` → `Ran 674 tests in 428.939s`, `OK` |
| 7 | Critério 6: lint | OK | `npm run lint` → `0 errors, 6 warnings` (avisos antigos de `App.jsx`/`AdminPage.jsx`) |
| 8 | Critério 6: build | OK | `npm run build` → `built in 875ms`; `dist/assets/app-D0rOd-jQ.js` contém `api.iaclube.help`; nenhum arquivo de `dist/assets` contém `127.0.0.1:8000` |
| 9 | Critério 6: testes do frontend | OK | `node --test tests/frontend/*.test.mjs` → `tests 434, pass 434, fail 0` |
| 10 | Relatório: `course_pairs.py` novo com `pair_fields` e `count_units`; reconhece hífen, espaço, maiúscula e acento; "Essentials" sozinho é curso comum | OK | `backend/course_pairs.py:14,36,70`; `python -m unittest tests.test_course_pairs -v` → `Ran 11 tests`, `OK` (5 de regra, 6 de rota) |
| 11 | Relatório: `completed_course_hours` saiu de `get_study_time` para `journey.py`, mesma resposta | OK | `git diff backend/routes/sessions.py` (bloco movido sem mudar filtros); `test_visibility_rules` segue com `converted_hours` 102 |
| 12 | Relatório: `tracks[]` da jornada ganha `completed_courses`; `courses`, `in_progress` e `completed` não mudaram | OK | `backend/routes/students.py:495-496` e `592-593` (mesma conta por `status`); `test_journey.py` comparação exata → ok |
| 13 | Relatório: última trilha traz os três campos, um item por curso | OK | `backend/routes/tracks.py:481-488`; `test_last_track.py:170-182` → ok |
| 14 | Relatório: testes existentes atualizados (2 → 52, 2 → 102, campos novos) | OK | `git diff backend/tests` bate com a "Cobertura de testes" do pedido; todos na suíte que passou |
| 15 | Relatório: `src/` não mudou; o front não recalcula | OK | `git status --short src` vazio; `src/utils/homeCourses.js:133-140` lê `courses_count`/`completed_courses`; `src/utils/journey.js:122` repassa `hours_converted`; teste novo em `tests/frontend/homeCourses.test.mjs:196` → ok |
| 16 | Documentação de código do que foi tocado | OK | cabeçalho e docstrings em `backend/course_pairs.py:1-5,18,30,37,71`, `backend/journey.py:1-7,32,62`, docstrings de `list_tracks`, `get_track`, `get_last_track`, `_journey_tracks`, `get_student_journey` no `git diff` |
| 17 | Rotas contra o banco real com a API no ar | NÃO VERIFICÁVEL | não subi a API contra o banco local do dono; a regra rodou sobre os títulos da cópia (item 4) e as rotas só em SQLite de teste |
| 18 | `completed_courses` na trilha da jornada | NÃO PEDIDO | campo novo em `backend/routes/students.py:496`; o pedido só citava `courses_count` e percentual na jornada. Declarado no relatório, coerente com "a contagem já sai pronta do backend" |

## Falhas e lacunas
- Nenhuma falha.
- Escopo respeitado: só `backend/course_pairs.py`, `journey.py`, `routes/{sessions,students,tracks}.py`, testes do backend e `tests/frontend/homeCourses.test.mjs`. `CHANGELOG.md`, `NEXT.md` e `_plan/Implementacao/Bloco_22` aparecem no `git status`, mas o diff é de outro trabalho (commit do Bloco 14, fila, Bloco 22), não desta fase.
- Para as fases seguintes (já anotado no relatório, não é falha daqui): `src/components/journey/JourneyTrackCard.jsx:29-50` ainda desenha um ponto por curso de `tracks[].courses`, enquanto contagem e percentual já chegam por unidade (Fase 10); `src/pages/TrackDetail.jsx:157` usa `courses.length` (Fase 11).
- Nome-base com três ou mais cursos na mesma trilha vira uma unidade só (`backend/course_pairs.py:88-89`); não existe na cópia do banco local.

## Não verificado
- Rotas com a API no ar sobre o banco real: ver item 17.
- Suítes `*.browser.mjs`: não rodadas; nenhum arquivo de `src/` mudou nesta fase.
