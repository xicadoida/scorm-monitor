# Verificação · Bloco 15 · Fase 02

Veredito: APROVADO COM RESSALVAS
Contagem: OK 13 · FALHA 0 · NÃO VERIFICÁVEL 1 · NÃO PEDIDO 2

Os quatro critérios de aceite passaram (itens 1 a 4). Conferido em 24/12/2026 com `.venv-c001`, em bancos temporários e cópias; `.venv-c001/local-dev.db` só foi lido (mesmo SHA-256 antes e depois das comparações). Caminhos relativos a `backend/`.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: aluno não vê `pending`/`hidden` em cursos, trilhas nem na própria lista; admin vê e muda pelo `PATCH` | OK | `routes/courses.py:307`, `routes/catalog.py:89`, `routes/students.py:307` e `:335`, `routes/tracks.py:41-65`; `PATCH` em `courses.py:446` e `tracks.py:476`. Testes `student_never_sees_*`, `hidden_and_pending_tracks_*`, `admin_sees_every_state`, `admin_publishes_and_hides_*` passaram |
| 2 | Critério 2: `closed`/`paid` sem evento aparece com `access` e a entrada dá 403 com a mensagem; `open` entra como antes | OK | `routes/sessions.py:32-61` (start, update, progress, finish, heartbeat); `scorm_content.py:153-155` (lançamento e cada arquivo). Testes `entering_restricted_course_*`, `restricted_course_blocks_launch_*`, `open_course_is_entered_as_before` passaram |
| 3 | Critério 3: curso e trilha de evento invisíveis fora do evento; trilha sem curso `published` some | OK | `routes/tracks.py:56-65` e `:226`; testes `event_course_stays_*`, `event_track_never_appears_*`, `track_without_published_course_*` passaram. Ver as duas primeiras lacunas |
| 4 | Critério 4: nenhum campo mudou de nome ou forma e a suíte passa | OK | `python -m unittest discover -s tests` → `Ran 428 tests`, `OK`. Comparação própria HEAD x árvore atual sobre cópias do banco local (aluno e admin): 121 respostas, todas 200, iguais fora `access`/`publication` |
| 5 | Rotas criadas depois do plano seguem as mesmas regras (jornada, tempo de estudo, última trilha, visita, sessão, progresso, lançamento) | OK | `routes/students.py:293-314`, `routes/tracks.py:201-230`, `routes/sessions.py:102,158,264,352,392`; `study-time` e jornada ignoram `pending`/`hidden` nos números (teste com 30 s gravados devolve 10 s) |
| 6 | `access` nas respostas públicas; `publication` e `access` só na lista do admin | OK | `courses.py:256-257,335`, `catalog.py:63`, `students.py:358,432`; `student_listing_does_not_expose_admin_fields` passou |
| 7 | `PATCH`: só admin, 422 para valor fora dos três, 404 e 409 | OK | `schemas.py:67-70`; testes `patch_*` passaram (401, 403, 422, 404, 409) |
| 8 | 17 testes em `test_visibility_rules.py` e 2 em `test_scorm_content.py` | OK | `python -m unittest tests.test_visibility_rules tests.test_scorm_content -v` → `Ran 43 tests`, `OK` |
| 9 | Nos 5 testes antigos só entrou o campo `access` | OK | `git diff` dos cinco arquivos: nenhuma asserção removida ou afrouxada |
| 10 | `journey.py`, `catalog_utils.py` e `routes/scorm_access.py` sem mudança | OK | Ausentes do `git status`; `scorm_access.py` herda o 403 de `authorize_grant` |
| 11 | Fumaça: `uvicorn` sobre cópia do banco local | OK | `GET /catalog` 200, 123 cursos, todos `open`; `PATCH` sem token 401 nas duas rotas; processo encerrado e cópia apagada |
| 12 | Docstrings nas funções e rotas novas ou alteradas; sem lógica além do pedido | OK | `routes/tracks.py:1-9,41-83,201-207,476-486`, `courses.py:446-455`, `sessions.py:32-38,64-65`, `schemas.py:68`; diff sem `TODO` nem `print` |
| 13 | Pendências 1, 2, 4, 5 e 6 do Retorno descrevem o código | OK | Reproduzidas 1 e 4 (lacunas abaixo); 2 em `test_visibility_rules.py:205`; 5 em `routes/attendance.py:49`; 6 em `src/pages/Dashboard.jsx:373-374` e `src/App.jsx:205` |
| 14 | `routes/enrollments.py` alterado fora do "Pode mexer" | NÃO PEDIDO | Só `GET /students/{code}/courses` (declarado). A rota está nomeada no pedido e o filtro é o mesmo de antes mais `publication` |
| 15 | Decisões novas: `scorm_path` vazio em curso restrito e 403 na ficha e visita de trilha restrita, com frase nova | NÃO PEDIDO | `routes/tracks.py:35,77-83,228-229`; declaradas no Retorno. Antes da Fase 04, o player de um curso restrito mostraria "Curso sem endereço SCORM." (`src/utils/scormIsolation.js:39`); hoje nenhum curso local é restrito |
| 16 | Gateway e API publicados; telas do frontend com item restrito | NÃO VERIFICÁVEL | Sem ambiente publicado aqui; o frontend do cadeado é da Fase 04. VPS: ver Bloco X |

## Falhas e lacunas
Nenhuma falha em critério de aceite. Lacunas para o planejador ou o dono decidirem:

- **`GET /catalog` lista curso de evento fora do evento** (rota anônima, `routes/catalog.py:88-95`). Já era assim. O plano se contradiz aqui: a premissa diz "nunca aparece fora do hall" e cita `GET /catalog`, mas também pede "preservar" e respostas iguais às de antes com tudo `published`/`open`.
- **Ficha e visita de trilha sem nenhum curso apresentável respondem 200.** Reproduzido em trilha vazia, só com curso inativo, só com arquivado e só com curso de evento (`routes/tracks.py:220-227`). As listas escondem a trilha; quem sabe o código abre a ficha, contra "trilha sem curso apresentável não é apresentada". Existe desde antes e o Retorno só menciona a trilha vazia.
- **Auto-inscrição aceita curso `paid` ou `hidden`** (`routes/enrollments.py:83`): 200 "Inscrição realizada com sucesso." nos dois casos reproduzidos. O conteúdo segue bloqueado.
- **Área de trilha `hidden` aparece no curso publicado** em `GET /courses/public` (`catalog_utils.py:86`, reproduzido).
- **Frequência de evento usa o título de curso `pending`/`hidden`** quando a parte não tem rótulo (`routes/attendance.py:49`; conferido no código).

## Não verificado
- Gateway SCORM e API publicados, e o comportamento das telas com item restrito (item 16).
- Sem gateway, os arquivos em `/scorm/<código>/` continuam públicos para quem já conhece o caminho (pendência 7 do Retorno); não há o que testar localmente.
