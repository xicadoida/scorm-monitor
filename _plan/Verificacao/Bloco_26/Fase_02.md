# Verificação · Bloco 26 · Fase 02

Veredito: APROVADO COM RESSALVAS
Contagem: OK 12 · FALHA 0 · NÃO VERIFICÁVEL 1 · NÃO PEDIDO 0

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: cancelar apaga inscrição, sessões, grants e cópias zeradas só do par aluno e curso | OK | `backend/routes/enrollments.py:316-329`; `test_cancel_deletes_only_the_records_of_that_student_and_course` ok. Na API real (uvicorn, banco descartável, `course_sessions_archive` criada pela migração): só sobraram a matrícula e a sessão do outro curso |
| 2 | Critério 2: concluído, evento, turma, admin e `legacy` são recusados sem apagar nada | OK | `enrollments.py:85-96`; `test_every_refusal_deletes_nothing_and_matches_can_unenroll` e `test_repeated_row_with_an_assignment_refuses` ok |
| 3 | Critério 3: `can_unenroll` segue a regra da rota | OK | `enrollments.py:258-260,272,310` usam a mesma `_unenroll_refusals`; para outra pessoa é sempre falso (`test_only_the_student_himself_cancels_or_sees_can_unenroll` ok) |
| 4 | Critério 4: suíte do backend no `.venv-c001` | OK | em `backend/`: `../.venv-c001/bin/python -W ignore -m unittest discover -s tests` → `Ran 968 tests ... OK`; `-p test_unenroll.py -v` → 9 ok. O rastreio `KeyError: 'defeito'` aparece, como o Retorno diz |
| 5 | Critério 5: número apagado não volta; arquivo não identifica aluno nem curso | OK | API real: apagadas 1 e 3, sessão nova 4; linhas do arquivo só com `session_id`, `reset_at` e `reset_by` vazio; `update`/`finish`/`heartbeat` no id 3 → `Session not found`; `routes/sessions.py:125-130` |
| 6 | Rota só para a própria pessoa, recusas 403/404/409 em português no formato da API | OK | `enrollments.py:282-287` (`_require_self`); os testes conferem 401 sem token, 403 para mestre, delegado e outros, e o corpo `{success, message, detail}`; preflight CORS de `https://lms.iaclube.help` libera `DELETE` |
| 7 | Apaga tudo numa única transação | OK | um só `commit` (`enrollments.py:330`); com gatilho forçando erro no `DELETE` da matrícula (último passo), resposta 500 e as quatro tabelas idênticas. Outro escritor é barrado (`database is locked`) durante a conferência |
| 8 | Listagem sem consulta por curso | OK | `enrollments.py:73-83` (duas consultas); `test_listing_does_not_query_once_per_course` ok |
| 9 | Preserva auditoria, comentários, presença, visitas e favoritos | OK | `test_cancel_keeps_audit_comments_attendance_visits_and_favorites` ok; a rota não toca nessas tabelas |
| 10 | Curso aberto em outra aba não recria registro (pela API e pelo código) | OK | requisições antigas não gravam e `sessions/start` sem matrícula dá 403 (API real); `src/App.jsx:214-245` só olha `response.ok`, então não mostra erro; `routes/scorm_access.py:27-30` nega lançamento de sessão apagada. Exceção: a corrida do item 12 |
| 11 | O mesmo, com a aba aberta num navegador | NÃO VERIFICÁVEL | a tela de cancelar não existe nesta fase e o player com curso SCORM não foi rodado em navegador |
| 12 | Pendências declaradas (corrida em `sessions/start`, admin, curso `closed`/`paid`) | OK | corrida reproduzida: cancelamento entre a conferência e a gravação deixou a sessão 5 sem matrícula. Admin: `routes/sessions.py:105-108`. A regra (`enrollments.py:85-96`) não olha `access` nem `publication` |
| 13 | Documentação, escopo e fim de linha | OK | docstrings nos públicos novos de produção e cabeçalho do teste; as 3 classes de teste novas não têm docstring, como boa parte da suíte. A fase mexeu só em `routes/enrollments.py` e `tests/test_unenroll.py`; CRLF preservado |

## Falhas e lacunas
- Nenhuma falha.
- Ressalva 1: `POST /sessions/start` confere a matrícula antes de travar o banco (`routes/sessions.py:104-125`); um cancelamento simultâneo deixa sessão sem matrícula (reproduzido). Janela curta; a correção fica fora do escopo da fase.
- Ressalva 2: o aluno pode cancelar curso que depois virou `closed`/`paid` ou foi ocultado, e não consegue se inscrever de novo. Segue o pedido; decidir se a Fase 03 avisa ou se a regra muda.
- Ressalva 3: as docstrings de `CourseSessionArchive` (`models.py:86-94`) e `_archive_course_sessions` (`routes/students.py:377-381`) só falam em zerar, mas a tabela agora também guarda números de sessões canceladas, com `reset_by` vazio.

## Não verificado
- Item 11: comportamento visual da aba aberta em navegador.
