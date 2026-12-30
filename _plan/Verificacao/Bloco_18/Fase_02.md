# Verificação · Bloco 18 · Fase 02

Veredito: APROVADO COM RESSALVAS
Contagem: OK 17 · FALHA 0 · NÃO VERIFICÁVEL 0 · NÃO PEDIDO 2

Ressalvas em uma linha: gravação simultânea à zeragem responde 500 (nada é recriado); delegado não zera o próprio progresso e conta desativada responde 404, escolhas que a fase não pede.

Comandos em `backend/`, com `../.venv-c001/bin/python`. "HTTP" = API local na porta 8765 sobre cópia do banco, com contas sintéticas, encerrada ao fim.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: progresso volta a `sessions_count` 0 e `not_attempted`, matrícula continua | OK | HTTP: antes `1 passed`, depois `0 not_attempted False`; `tests/test_reset_course_progress.py::test_reset_empties_progress_and_keeps_enrollment_and_attendance` compara matrícula e presença |
| 2 | Critério 2: sessões no arquivo com `reset_at`/`reset_by`, grants apagados | OK | `routes/students.py::_archive_course_sessions` (INSERT ... SELECT, apaga grants, apaga sessões, um só `commit`); `test_archive_keeps_the_same_content_and_grants_are_removed` compara todas as colunas; `test_other_student_and_other_course_are_not_touched` |
| 3 | Critério 3: só mestre ou delegado com `Contas de aluno`; contas protegidas | OK | `routes/students.py::reset_course_progress` usa `require_admin_capability("manage_accounts")` e `_guard_account`; testes de 401, 403 (inclusive poder `contas` retirado) e contas protegidas; HTTP: sem token 401, aluno 403, delegado sobre mestre 403, delegado sobre aluno 200 |
| 4 | Critério 4: id de arquivada não é reutilizado | OK | `routes/sessions.py::start_session`; `SessionNumberTests`; HTTP: id antigo 1, novo 2; único ponto da API que cria `CourseSession` (busca no `backend/`) |
| 5 | Critério 5: migração idempotente e suíte completa passa | OK | `-m unittest discover -s tests` → `Ran 929 tests ... OK`; CLI duas vezes em cópia do banco: `["course_sessions_archive"]`, depois `[]` |
| 6 | Contrato da rota: `{"archived": n}`, 0 sem sessões, 404 para aluno inexistente, mensagem em português | OK | HTTP: `{'archived': 1}`, mestre sobre si `{'archived': 0}`, inexistente 404; `test_pair_without_sessions_answers_zero_and_unknown_student_404` confere o corpo |
| 7 | Outra aba: atualizar, encerrar e bater coração no id antigo respondem sessão inexistente | OK | HTTP: os três → `200 {'error': 'Session not found'}`; ver a janela de concorrência abaixo |
| 8 | Escopo: nada em `src/`, `public/scorm/`, `access_control.py` nem nas leituras atuais | OK | `git diff`: em `sessions.py` só import e `start_session`; `students.py` só acréscimos; `migrate_c1_02.py` só a lista e seu comentário. As demais mudanças da árvore (rise360, `docs/`) constam no Retorno da Fase 01 ou são de planejamento e registro |
| 9 | Arquivos do Retorno existem; modelo, migração e `LATER_TABLES` como descritos | OK | `models.py::CourseSessionArchive`, `migrate_add_session_archive.py`, `migrate_c1_02.py` `LATER_TABLES`, `test_migration_c102.py` remove a tabela nova |
| 10 | Estrutura de dados: colunas, obrigatórias `id`, `session_id`, `reset_at`, `reset_by`, índice; teste acusa coluna nova em `CourseSession` | OK | `test_migrated_schema_matches_the_models`, `test_archive_has_every_session_column_and_accepts_only_the_number` |
| 11 | Contagens: 8, 5 e 11 testes | OK | rodados arquivo a arquivo: `Ran 8`, `Ran 5`, `Ran 11`, todos OK |
| 12 | Sem a proteção do id, os 2 testes falham | OK | reproduzido em cópia no scratchpad: `(4, 5) != (5, 6)` e `4 unexpectedly found in [1, 4]` |
| 13 | Banco local com backup e migrado, sem sessões | OK | leitura `mode=ro`: `local-dev.db` tem a tabela, 0 sessões, `integrity_check` ok; `.bak-antes-zerar` existe e não tem a tabela |
| 14 | Fumaça: rota no `openapi.json`, 401 sem token | OK | HTTP: `in openapi: True`, `no token: 401` |
| 15 | Sem a tabela, `POST /sessions/start` falha | OK | HTTP antes da migração: 500 |
| 16 | Observação "tende a ser erro 500, nada é recriado" | OK | confirmada: zeragem forçada entre a leitura e a gravação → `update`, `finish` e `heartbeat` 500 (`StaleDataError`), 0 sessões restantes |
| 17 | Documentação de código | OK | docstrings nos públicos novos de produção, cabeçalho nos três arquivos novos, comentários de motivo; classes de teste sem docstring seguem o costume da suíte (109 de 137 sem) |
| 18 | Conta desativada responde 404 "Aluno não encontrado." | NÃO PEDIDO | a fase só cita aluno inexistente; HTTP confirma 404; sem teste na suíte |
| 19 | Delegado não zera o próprio progresso (`allow_self=False`) | NÃO PEDIDO | a fase manda aplicar a regra de contas protegidas sem dizer qual variante; HTTP: 403; coberto em `test_protected_accounts_are_reset_only_by_the_master` |

## Falhas e lacunas
- Nenhuma falha em critério de aceite.
- Lacuna frente à premissa "Curso aberto em outra aba": se a zeragem cair entre a leitura e a gravação de `update_session`, `finish_session` ou `heartbeat_session` (`routes/sessions.py`), a resposta é 500 em vez de "Session not found". A zeragem não é desfeita. Janela de milissegundos.
- Sem teste para o 404 de conta desativada.

## Não verificado
- Nada do que a fase pede. Lint e testes do frontend não rodados: a fase não toca `src/`.
