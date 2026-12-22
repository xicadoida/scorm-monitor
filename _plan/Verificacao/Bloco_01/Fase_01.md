# Verificação · Bloco 01 · Fase 01

Veredito: APROVADO COM RESSALVAS
Contagem: OK 12 · FALHA 0 · NÃO VERIFICÁVEL 1 · NÃO PEDIDO 0

Verificação feita em contexto isolado (só `Implementacao`, `Retorno` e código).

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Existe `POST /auth/switch-event`; admin + slug ativo: `success`, `evt` = id, `student.event` preenchido | OK | `backend/routes/auth.py:511` (rota), `:562` (`create_access_token(student, event["id"])`); teste `test_admin_switches_to_active_event_and_gets_event_token` (`test_admin_switch_event.py:126`) rodou e passou |
| 2 | `event_slug` nulo/ausente: token sem `evt`, `student.event` nulo | OK | `auth.py:530` só busca evento se slug não vazio; `test_null_or_missing_slug_returns_to_default_environment` (`:137`) passou |
| 3 | Slug inexistente, inativo, arquivado: erro e sem token | OK | `auth.py:536-548` devolve 404 `success:false` sem `access_token`; `get_event_by_slug` (`event_utils.py:35`) exige `active`; `test_unknown_inactive_and_archived_events_are_refused_without_token` (`:146`) passou |
| 4 | Aluno recebe 403 | OK | `auth.py:515` `Depends(require_admin)`; `auth_utils.py:254-257`; `test_student_cannot_switch_event` (`:156`) passou |
| 5 | `GET /courses/public` com token do evento devolve só cursos do evento e `event`; sem `evt`, só cursos sem evento | OK | `routes/courses.py:288-291` filtra por `active_event_id`; `test_public_courses_follow_the_active_event_of_the_new_token` (`:165`) passou |
| 6 | `python -m unittest discover -s tests -v` em `backend/` passa inteiro | OK | Rodei: `Ran 248 tests in 137.272s` / `OK` (Python 3.14.10 do `.venv-c001`); `tests.test_admin_switch_event`: `Ran 7 tests` / `OK` |
| 7 | Resposta no mesmo formato do login | OK | `auth.py:563-575` (`access_token`, `token_type`, `student` com `event`/`is_admin`) igual ao login (`:490`) |
| 8 | Auditoria com `record_access_event` (sucesso e falha), `event_type="switch_event"` | OK | `auth.py:538-546` e `:550-560`; `test_switch_is_audited_and_does_not_revoke_previous_token` (`:188`) passou |
| 9 | Token anterior não é revogado; `auth_token_version` intocado | OK | Nenhuma escrita em `auth_token_version` na rota; teste `:188` reutiliza o token antigo após trocas |
| 10 | `SwitchEventRequest` com `event_slug: Optional[str] = None` | OK | `git diff backend/schemas.py` (+6 linhas) |
| 11 | Escopo respeitado | OK | `git status`: só `routes/auth.py`, `schemas.py` e `tests/test_admin_switch_event.py` em `backend/`; `models.py`, `auth_utils.py`, `migrate_*`, `src/`, `public/` sem diff. `.gitignore`/`README.md` já estavam modificados antes da fase (estado inicial do git) |
| 12 | Documentação de código: docstring na rota, no schema e no módulo de teste; comentário de "porquê" no `archived_at` | OK | `auth.py:517-523`, `:533-535`; `schemas.py` diff; `test_admin_switch_event.py:1-5` |
| 13 | Evento arquivado ainda marcado `active=True` é recusado (ramo `archived_at`) | NÃO VERIFICÁVEL | O ramo existe (`auth.py:536`), mas o teste só usa evento arquivado com `active=False` (`test_admin_switch_event.py:63-65`), então o ramo `archived_at` isolado não é exercitado. Não executei caso extra (somente leitura) |

## Falhas e lacunas
- Nenhuma falha.
- Lacuna menor: o ramo de `archived_at` com `active=True` não tem teste próprio (item 13).
- Retorno cita Python 3.12 de referência; a rodada (e a minha) usou 3.14.10 do `.venv-c001`. Suíte passou nos dois casos observados (a deles e a minha em 3.14); 3.12 não testado.

## Não verificado
- Comportamento no navegador e na VPS: fase só de backend; nada publicado. Falta deploy na VPS e reinício da API (sem migração); sem upload de frontend.
- Funcionamento por servidor real (uvicorn): não subido; verificação via `TestClient`.
