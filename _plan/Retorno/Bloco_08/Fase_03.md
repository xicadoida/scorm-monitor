# Retorno · Bloco 08 · Fase 03

Status: implementada

## O que foi feito
- `backend/routes/tracks.py`: nova rota `GET /tracks/{code}` no mesmo router e com a mesma autorização de `GET /tracks`; constante `TRACK_NOT_FOUND`; cabeçalho do módulo atualizado; imports `HTTPException`, `CourseChapter`, `TrackCompetency`. A função `list_tracks` não foi tocada.
- `backend/tests/test_track_detail.py` (novo): 8 testes em `unittest`, SQLite temporário e dados sintéticos.
- `backend/schemas.py`: sem mudança. O arquivo só guarda corpos de requisição e nenhuma rota usa `response_model`; o contrato da resposta está na docstring da rota.

Escolhas feitas dentro das premissas:
- "Cursos ativos" usa o mesmo filtro que `GET /tracks` usa para contar: `active`, sem `archived_at` e sem `event_id`. Assim o detalhe traz os mesmos cursos do `courses_count` da lista. As três condições ficaram repetidas na rota nova porque a fase proíbe mexer na lista.
- Trilha ativa sem nenhum curso contável responde 200 com `courses: []` (a lista a esconde; o 404 é só para trilha inexistente, inativa ou sessão de evento).
- Curso sem `position` vai para o fim, desempatado por `id`.
- Texto vazio em `theme`, `short_description`, `description` e `thumbnail_url` sai como `null`.
- `area` de um perfil sai `null` se ele não tem área ou a área está inativa.

## Documentação de código
- `backend/routes/tracks.py` (cabeçalho do módulo, docstring de `get_track`, um comentário de "porquê") e `backend/tests/test_track_detail.py` (cabeçalho do módulo) · exceções: classe e métodos de teste sem docstring, como nos testes vizinhos (o nome do método diz o comportamento).

## Estruturas de dados
Nenhuma estrutura persistida criada ou alterada. Contrato de resposta novo:
- Estrutura: resposta de `GET /tracks/{code}` · Chaves: `id, code, name, theme, target_audience[{name, area}], prerequisite, exit_competencies[texto], courses[{course_code, title, short_description, description, course_type, duration_hours, thumbnail_url, chapters[{position, title}]}]` · Valores controlados: `course_type` = `theoretical`, `workshop` ou `null`; `prerequisite` = sempre `null` · Origem única de: `tracks`, `track_profiles` + `learning_profiles` + `knowledge_areas`, `track_competencies`, `track_courses` + `courses`, `course_chapters`.

## Bateria de testes (um item por linha do checklist)

Linha de base antes da mudança: `python -m unittest discover -s tests` (em `backend/`, Python 3.14.10 do `.venv-c001`) → 342 testes OK.

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | 200 com ficha e `courses` na ordem de `position`, no formato da premissa | passou | `python -m unittest tests.test_track_detail -v` → `test_returns_full_sheet_and_courses_in_contract_format` (compara o JSON inteiro), `test_courses_follow_position_and_change_with_it`, `test_chapters_are_ordered_and_stay_with_their_course`, `test_empty_sheet_fields_come_as_null_or_empty_list`, `test_hides_inactive_profile_and_inactive_profile_area`, `test_omits_inactive_archived_and_event_courses`: ok. Fumaça com `uvicorn` sobre cópia do banco local: 52 trilhas da lista, 52 respostas 200, 336 cursos, nenhuma contagem diferente de `courses_count` |
| 2 | Inativa/inexistente 404; sem login como `GET /tracks` | passou | `test_inactive_and_unknown_tracks_return_404_in_portuguese`, `test_requires_token_like_the_list_and_event_sessions_get_404` (aluno e admin em evento: 404): ok. No `uvicorn`: inexistente → `404 {"detail": "Trilha não encontrada."}`; sem login → `401 {"detail": "Autenticação obrigatória."}` nas duas rotas |
| 3 | `GET /tracks` não mudou de formato | passou | `python -m unittest tests.test_tracks_route tests.test_track_area_filters` → ok, sem alterar esses arquivos; `git diff backend/routes/tracks.py` só remove linhas do cabeçalho do módulo e do import; no `uvicorn`, chaves `area, areas, code, courses_count, id, name, profiles` |
| 4 | Suíte completa passa com os testes novos | passou | `python -m unittest discover -s tests -v` → `Ran 350 tests ... OK` (342 + 8). Depois disso só os fins de linha dos dois arquivos foram normalizados para CRLF; `tests.test_track_detail tests.test_tracks_route` rodados de novo → 15 OK |

A fumaça usou um aluno sintético gravado só na cópia do banco (no scratchpad, apagada ao fim); o servidor foi encerrado. Não houve mudança de frontend, então `npm run lint` e `npm run build` não foram rodados.

## Pendências / dúvidas
- Deploy na VPS e reinício da API. Sem migração própria, mas a da Fase 02 precisa estar aplicada na VPS antes. Sem upload de frontend.
- Testado só em SQLite (testes e cópia do banco local); sem a API nem o banco da VPS.
- No banco local, só 15 das 54 trilhas têm `theme`; as outras respondem `null`, como o contrato prevê. A tela da trilha precisa tratar o vazio.
