# Verificação · Bloco 14 · Fase 01

Veredito: APROVADO COM RESSALVAS
Contagem: OK 12 · FALHA 0 · NÃO VERIFICÁVEL 0 · NÃO PEDIDO 1

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: migração roda duas vezes sem erro e sem perder sessões | OK | CLI rodada 2x sobre SQLite criado com o `models.py` do HEAD, 4 sessões: saída 0 nas duas; 1ª `columns_added: [active_seconds, last_heartbeat_at]`, 2ª `[]`; linhas idênticas, colunas novas `(0, None)` |
| 2 | Critério 2: 60 s somam 60; 10 min somam 90; encerrada não soma | OK | API real (uvicorn, banco migrado): intervalo de 60 s somou 60; de 600 s somou 90; primeiro batimento (início há 600 s) somou 90; sessão encerrada ficou em 0, `last_heartbeat_at` nulo. `backend/routes/sessions.py:380-390` |
| 3 | Critério 3: aprovado conta uma vez; reprovado e não concluído não contam | OK | `test_converted_hours_count_each_passed_course_once` ok; na API real, curso de 2 h com sessões aprovada e incompleta mais curso de 5 h reprovado deu `converted_hours: 2`. `sessions.py:427-431` |
| 4 | Critério 4: outro aluno 403 e sem token 401, no batimento e na leitura | OK | API real: batimento 403 / 401 (segundos seguem 0); leitura 403 / 401; `finish` responde igual (403 / 401) |
| 5 | Critério 5: suíte do backend passa | OK | `python -m unittest discover -s tests -v` (`.venv-c001`, Python 3.14.10): `Ran 391 tests in 222.404s`, `OK`, saída 0; os 14 de `test_study_time` ok |
| 6 | `CourseSession` ganhou `active_seconds` (não nulo, padrão 0) e `last_heartbeat_at` (nulo) | OK | `backend/models.py:40-44`; mesmo esquema em `migrate_add_session_active_seconds.py:15-18` |
| 7 | Migração no padrão das existentes, com `--database` e `--confirm-target` iguais | OK | `migrate_add_session_active_seconds.py:25-72`, mesma estrutura de `migrate_add_track_visits.py` |
| 8 | Batimento sem corpo, tempo calculado só pelo servidor, autorização igual à de `finish`, sessão inexistente responde como `finish` | OK | `sessions.py:353-394` contra `:318-341`; na API real, 4,2 s de espera com corpo `{"seconds": 99999}` somou 4; `test_unknown_session_answers_like_finish` e `test_heartbeat_requires_course_access` ok |
| 9 | Trecho truncado e `updated_at` não alterado pelo batimento | OK | `sessions.py:383-389`; `models.py:37` sem `onupdate`; `test_rapid_heartbeats_do_not_add_more_than_elapsed_time` e `test_heartbeat_keeps_updated_at` ok |
| 10 | `study-time` devolve `{converted_hours, platform_seconds}` para o aluno ou admin, reusando a regra de escopo de cursos | OK | `sessions.py:397-437`; `_journey_courses` (`routes/students.py:293-307`) filtra como `get_student_courses` (`routes/enrollments.py:130-181`); na API real, aluno e admin receberam o mesmo corpo e os segundos bateram com a soma no banco (244) |
| 11 | Não mexer: formato de `GET /progress`, `src/`, `public/scorm/` | OK | `git diff --stat -- src public` vazio; `get_progress` fora do diff; mesmas 11 chaves na resposta real |
| 12 | Documentação do código novo | OK | Cabeçalho e docstrings em `sessions.py:1-4, 355, 402` e na migração (`:1, 22, 26, 60`). As 2 classes de teste não têm docstring, como as demais da suíte (ex.: `tests/test_journey.py:39, 79`); não contado como falha |
| 13 | A regra de escopo foi aplicada também a `converted_hours` (🤖 no Retorno) | NÃO PEDIDO | O pedido cita a regra só em `platform_seconds`. Na API real, revogar a matrícula do curso aprovado levou `converted_hours` de 2 para 0 |

## Falhas e lacunas
- Nenhuma falha.
- Ressalva (item 13): curso já concluído que fique inativo ou com matrícula revogada deixa de contar nas horas convertidas. Cabe ao dono confirmar se a conclusão deve sumir junto com o curso; a "Minha jornada" já se comporta assim.
- Observação para as fases 02 e 04, sem contar no veredito: duas sessões abertas ao mesmo tempo somam em dobro (60 s de relógio viraram 120 s em `platform_seconds`). Segue o pedido (soma por sessão), mas duas abas visíveis inflam a medida.
- `_plan/fila.csv` aparece modificado (reordenação da fila) e o Retorno não o cita. Foi gravado cerca de 4 min antes de `models.py`; não dá para atribuir à fase.

## Não verificado
- Nada dentro do escopo. VPS: ver Bloco X.
