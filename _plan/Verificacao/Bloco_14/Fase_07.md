# Verificação · Bloco 14 · Fase 07

Veredito: APROVADO
Contagem: OK 11 · FALHA 0 · NÃO VERIFICÁVEL 0 · NÃO PEDIDO 0

Os cinco critérios de aceite passaram, com execução própria. Verificação isolada (sem o contexto de quem implementou).

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: aprovada por nota que recebe nota baixa, `failed` ou `incomplete` continua `passed`, `completed` e com `completed_at` | OK | `backend/routes/sessions.py:175-176` (sessão `passed` ignora o `status`) e `:199-204` (melhor nota decide; `completed_at` só é gravado se ainda não aprovada); `test_passed_by_score_keeps_approval_and_converted_hours_after_lower_score` ok (6 envios, relógio andando 1 min por envio, `completed_at` igual ao da primeira aprovação); cenário próprio: `completed: false` + `incomplete` + nota 0 no mesmo envio mantém `("passed", True, data original, 90)` |
| 2 | Critério 2: a nota guardada nunca diminui | OK | `sessions.py:193-194`; `test_passed_session_stores_the_higher_score` (85 → 95), `test_low_scores_stay_failed_and_keep_the_highest` (60 → 30 fica 60), `test_course_passing_score_decides_with_the_best_score` (55 → 45 fica 55) ok; cenário próprio: 80 → 79.9 fica 80 e aprovada |
| 3 | Critério 3: sem nota aprovatória (inclusive `passed` só do pacote), nota maior ou igual à mínima aprova; abaixo, reprova | OK | `sessions.py:199-208`; `test_passed_declared_by_package_without_score_fails_on_low_score`, `test_passed_declared_by_package_is_confirmed_by_passing_score`, `test_higher_score_after_low_one_approves` ok; cenários próprios: `passed` + nota 40 no mesmo envio fica `failed`; 70 → `passed` declarado → nota 10 fica `failed` com 70 → nota 80 aprova |
| 4 | Critério 4: depois de aprovado e de nota baixa, o curso continua nas horas convertidas | OK | `GET /students/aluno/study-time` devolve `converted_hours` 5 depois de cada um dos 6 envios (mesmo teste do item 1) e no cenário próprio do item 1 |
| 5 | Critério 5: suíte do backend passa inteira | OK | Em `backend/`: `../.venv-c001/Scripts/python.exe -m unittest discover -s tests -v` → `Ran 663 tests in 475.070s`, `OK`, código de saída 0 |
| 6 | Contraprova: os testes novos falham no `sessions.py` anterior | OK | Cópia no scratchpad com o `sessions.py` do HEAD: `Ran 31 tests`, `FAILED (failures=10)`; 5 dos 7 testes novos falham (ex.: `('failed', False, None, 40) != ('passed', True, ..., 90)`); os 2 que passam cobrem comportamento que já existia |
| 7 | Ramo do `status` para sessão não aprovada segue como antes | OK | `sessions.py:177-186`; cenário próprio: `completed`, `incomplete`, `browsed` e `failed` gravam o próprio `status` e o curso fica fora das horas |
| 8 | 7 testes novos e 2 auxiliares em `StudyTimeRouteTests` | OK | `git diff backend/tests/test_study_time.py`: 88 linhas, só acréscimos (`_update`, `_result` e 7 `test_*`); cobrem todos os casos da seção "Cobertura de testes" do pedido |
| 9 | Escopo respeitado | OK | `git status`: em `backend/` só `routes/sessions.py` e `tests/test_study_time.py`; o diff de `sessions.py` toca só os ramos de `status` e de `score_raw` de `update_session`; nada em `models.py`, migrações, `src/`, `public/scorm/`, `get_progress` ou `get_study_time` |
| 10 | Sem mudança de formato de resposta, de banco ou migração | OK | `sessions.py:227` devolve o mesmo `{"message": "Session updated"}`; nenhum `migrate_*.py` nem `models.py` no `git status` |
| 11 | Documentação de código | OK | Comentários de "porquê" em `sessions.py:172-174`, `:192` e `:200`, coerentes com o código; docstring em `_update`; exceções (`update_session` e `_result` sem docstring) declaradas no Retorno |

## Falhas e lacunas
- Nenhuma falha.
- Observação, confirmada em cenário próprio e já declarada no Retorno: o ramo de `data.completed` (`sessions.py:210-213`, fora do escopo da fase) regrava `completed_at` quando chega `completed: true` numa sessão já aprovada. A aprovação e as horas não se perdem; só a data anda.
- Observação: `passed` declarado só pelo pacote ignora `status` `failed` ou `incomplete` (`sessions.py:175-176`); só a nota o desfaz. É o que a premissa do pedido manda. `src/App.jsx:527`, `:659` e `:731` enviam `score_raw`.
- Observação, declarada no Retorno e não testada: se a nota mínima do curso subir depois da aprovação, um novo `score_raw` compara a melhor nota com a mínima atual (`sessions.py:196-199`) e a sessão pode voltar a `failed`. O pedido não trata desse caso.

## Não verificado
- Pacote SCORM real no navegador: a fase é só de backend e não muda JavaScript. VPS: ver Bloco X.
- Os arquivos de `_plan/` do Bloco 22, `NEXT.md` e `_plan/fila.csv` que aparecem no `git status` não são desta fase e não foram avaliados.
