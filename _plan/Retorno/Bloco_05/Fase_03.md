# Retorno · Bloco 05 · Fase 03

Fase revisada: tudo ok, nada a implementar.

Revisão de 22/12/2026: `GET /tracks` já devolve `id`, `code`, `name`, `courses_count`, `areas` e `profiles` e cumpre Pedido, Premissas e Checklist. O campo `area` (uma área por trilha) é da Fase 08. Bateria reexecutada: `python -m unittest tests.test_tracks_route -v` (em `backend/`) → 6 testes OK. Nenhum arquivo alterado nesta revisão.

Status: implementada

## O que foi feito
- `backend/routes/tracks.py` (novo): `GET /tracks`, só leitura, autenticada por `Depends(get_current_user)` (sem token, 401). Sessão de evento (`active_event_id` não nulo, aluno ou administrador) responde `200 {"tracks": []}`. Caso contrário, 4 consultas no máximo, todas com `IN (...)`: trilhas ativas; vínculos `track_courses` JOIN `courses` (ativo, `archived_at` nulo, `event_id` nulo); áreas ativas por curso contado (`course_areas` + `knowledge_areas`); perfis ativos por trilha (`track_profiles` + `learning_profiles`). Sem trilhas, devolve `[]` após a primeira consulta. Trilha com `courses_count` 0 é omitida. Áreas e perfis saem sem repetição e ordenados por `casefold`; trilhas ordenadas por nome (`casefold`).
- `backend/main.py`: só importa e registra `tracks_router`.
- `backend/tests/test_tracks_route.py` (novo): 6 testes com SQLite temporário e `TestClient`.

## Documentação de código
- `backend/routes/tracks.py` (docstring de módulo, de `list_tracks` e do auxiliar), teste novo com docstring de módulo · exceções: nenhuma

## Estruturas de dados
- Resposta de `GET /tracks`: `{"tracks": [...]}`. Cada item: `id` (inteiro), `code` (texto), `name` (texto), `courses_count` (inteiro >= 1), `areas` (lista de nomes), `profiles` (lista de nomes). Valores controlados: nenhum novo. Origem única: tabelas C1 `tracks`, `track_courses`, `courses`, `course_areas`/`knowledge_areas`, `track_profiles`/`learning_profiles`; nada gravado, nada duplicado (áreas derivadas dos cursos). Sem migração.

## Bateria de testes

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | 401 sem token; 200 com `{"tracks": [...]}` para aluno do IAClube | passou | `python -m unittest tests.test_tracks_route -v` (em `backend/`) → `test_requires_token_and_returns_tracks_key_for_student ... ok` |
| 2 | Campos, ordem por nome, `areas`/`profiles` só ativos e sem repetição | passou | mesmo comando → `test_track_fields_sorted_by_name_with_active_unique_labels ... ok` (mesma área em 2 cursos aparece 1 vez) |
| 3 | Trilha inativa, curso inativo/arquivado/de evento fora da contagem, trilha sem curso contável omitida | passou | mesmo comando → `test_counts_only_active_unarchived_public_courses_and_hides_empty_tracks ... ok` |
| 4 | Sessão de evento (aluno e admin) devolve `[]` com 200; banco sem trilhas devolve `[]` | passou | mesmo comando → `test_event_sessions_get_empty_list ... ok`, `test_empty_database_returns_empty_list ... ok` |
| 5 | Consultas não crescem com o número de trilhas; suíte completa passa; diff não toca `models.py`, `migrate_*.py`, `src/` | passou | `test_query_count_does_not_grow_with_number_of_tracks ... ok` (3 vs 10 trilhas, contagem igual); `python -m unittest discover -s tests` → `Ran 304 tests ... OK`; `git status --short` → só `routes/tracks.py`, `main.py` e o teste novo são desta fase |

## Pendências / dúvidas
- Falta deploy do backend na VPS e reinício da API (sem migração). Frontend não foi tocado.
- Nenhum teste contra PostgreSQL real nem a API da VPS; só SQLite.
- Fora do escopo, já presentes no working tree antes desta fase: `backend/catalog_utils.py` e `backend/routes/courses.py` (Fase 02, ainda sem commit).
