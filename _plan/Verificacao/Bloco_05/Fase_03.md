# Verificação · Bloco 05 · Fase 03

Veredito: APROVADO COM RESSALVAS
Contagem: OK 11 · FALHA 0 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 0

Reverificação de 22/12/2026 (modo revisão). Verificação isolada: lidos só `Implementacao`, `Retorno` e o código. Retorno afirma "tudo ok, nada a implementar"; confirmado: `git status --short backend src` vazio e `backend/routes/tracks.py` só tem o commit 3666aae, sem alteração posterior.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Checklist 1: 401 sem token; 200 com `{"tracks": [...]}` para aluno | OK | `routes/tracks.py:30` (`Depends(get_current_user)`); `test_requires_token_and_returns_tracks_key_for_student ... ok` |
| 2 | Checklist 2: campos `id`, `code`, `name`, `courses_count`, `areas`, `profiles` | OK | `routes/tracks.py:116-123`; `test_track_fields_sorted_by_name_with_active_unique_labels ... ok` |
| 3 | Checklist 2: ordenadas por nome (casefold); áreas/perfis só ativos e sem repetição | OK | `tracks.py:24-26,88,101,112`; mesmo teste |
| 4 | Checklist 3: trilha inativa fora | OK | `tracks.py:53`; `test_counts_only_active_unarchived_public_courses_and_hides_empty_tracks ... ok` |
| 5 | Checklist 3: curso inativo, arquivado ou de evento não conta | OK | `tracks.py:66-68`; mesmo teste |
| 6 | Checklist 3: trilha sem curso contável omitida | OK | `tracks.py:113-115`; mesmo teste |
| 7 | Checklist 4: sessão de evento (aluno e admin) recebe `{"tracks": []}` 200 | OK | `tracks.py:46-47`; `test_event_sessions_get_empty_list ... ok` |
| 8 | Checklist 4: banco sem trilhas devolve lista vazia | OK | `tracks.py:56-57`; `test_empty_database_returns_empty_list ... ok` |
| 9 | Checklist 5: consultas não crescem com o número de trilhas | OK | 4 consultas com `IN` (`tracks.py:51-107`), sem laço de consulta; `test_query_count_does_not_grow_with_number_of_tracks ... ok` |
| 10 | Checklist 5: suíte completa passa | OK | `python -m unittest discover -s tests` em `backend/` → `Ran 304 tests in 180.523s ... OK`; arquivo da fase: `Ran 6 tests ... OK` |
| 11 | Checklist 5: diff não toca `models.py`, `migrate_*.py`, `src/`; router registrado em `main.py` | OK | `git show 3666aae --name-only` filtrado por backend/src: `catalog_utils.py`, `main.py`, `routes/courses.py`, `routes/tracks.py`, 2 testes (Fase 02 junto); `main.py:27,43` |
| 12 | Relatório: nenhum teste em PostgreSQL real | NÃO VERIFICÁVEL | só SQLite disponível; `IN` e `JOIN` são SQL padrão |
| 13 | Funcionamento na API da VPS (dados reais C1, deploy e reinício) | NÃO VERIFICÁVEL | deploy é do dono; aqui só `TestClient` com SQLite temporário |

## Falhas e lacunas
- Nenhuma falha em critério de aceite.
- Revisão de 22/12/2026: o campo `area` (uma área por trilha, para o cartão T5) não existe e é da Fase 08, conforme o pedido; esta fase mantém `areas`, `profiles`, `courses_count`, `code` e `name`.
- Menor: o commit 3666aae mistura Fase 02 e Fase 03 (arquivos de ambas).

## Não verificado
- PostgreSQL real e API da VPS.
- Falta deploy do backend na VPS e reinício da API (sem migração). Frontend não foi tocado nesta fase.
