# Verificação · Bloco 14 · Fase 06

Veredito: APROVADO COM RESSALVAS
Contagem: OK 10 · FALHA 0 · NÃO VERIFICÁVEL 0 · NÃO PEDIDO 1

Os quatro critérios de aceite passaram. A ressalva não é falha de critério.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: concluído e depois desativado, ocultado ou com matrícula revogada continua somando | OK | `backend/routes/sessions.py:446-455` consulta sem filtrar matrícula, `active` nem `publication`; `test_completed_course_keeps_counting_after_leaving_the_catalog` ok (21 h); cenário próprio sem nenhuma matrícula: 8 h para aluno e admin |
| 2 | Critério 2: trocar o arquivo SCORM não muda o total | OK | Cenário próprio pela rota `POST /courses/{code}/replace-file` (FTP simulado): 200, 8 h antes e depois, 4 sessões e 3 cursos preservados. `scorm_publication.py:350-359` só muda `scorm_path` e `updated_at` do curso |
| 3 | Critério 3: não concluído não soma; outro ambiente não soma | OK | `sessions.py:448` (só `passed`) e `:451-454` (`Course.event_id` da sessão, mesma comparação de `event_utils.py:198`); `test_unfinished_or_other_environment_course_stays_out_after_removal` e `test_only_courses_of_the_current_environment_count` ok |
| 4 | Critério 4: suíte do backend passa | OK | `python -m unittest discover -s tests -v` (`.venv-c001`): `Ran 463 tests in 323.336s`, `OK` |
| 5 | Cada `course_code` conta uma vez; carga atual; curso apagado vale 0 | OK | `models.py:72` (`course_code` único); cenário próprio: dois cursos de 4 h, um sem carga e duas aprovações no mesmo curso dão 8 h; `test_current_workload_counts_and_deleted_course_counts_zero` ok |
| 6 | `platform_seconds` e o formato da resposta não mudam | OK | `git diff` de `sessions.py`: soma de `active_seconds` sobre `_journey_courses` intacta; resposta só com as duas chaves (`sessions.py:459-466`) |
| 7 | Admin recebe os cursos de todos os ambientes, "como já acontecia" | OK | `sessions.py:451`; antes vinha de `_journey_courses`, que devolve tudo ao admin (`routes/students.py:309-310`) |
| 8 | Contraprova: testes novos falham no `sessions.py` anterior | OK | Reproduzida em cópia no scratchpad com o `sessions.py` do HEAD: 24 testes, 2 falhas, 0 onde se esperava 21 e 4 |
| 9 | Escopo "Não mexer" respeitado; `routes/students.py` sem mudança | OK | `git status`: em `backend/` só `routes/sessions.py`, `tests/test_study_time.py` e `tests/test_visibility_rules.py`; nada em `src/`, `public/scorm/`, models ou migrações |
| 10 | Documentação de código | OK | Docstring de `get_study_time` (`sessions.py:418-429`) bate com o código; comentário de "porquê" em `:444-445`; métodos de teste sem docstring seguem o arquivo e estão declarados no Retorno |
| 11 | `test_visibility_rules.py` alterado (asserção de 2 para 102) | NÃO PEDIDO | Fora do "Pode mexer", declarado no Retorno. Necessário: a asserção antiga descrevia a regra que a fase trocou (`tests/test_visibility_rules.py:214-218`) |

## Falhas e lacunas
- Nenhuma falha.
- Ressalva: o mesmo aluno pode ver dois totais diferentes. O cartão da home usa `study-time` (todo concluído); "Minha jornada" usa `summary.hours_converted` (`routes/students.py:448`), só cursos visíveis com matrícula ativa. O próprio teste atualizado mostra 102 h contra 2 h. A fase proibia mexer na jornada: falta decidir se ela segue a mesma regra.
- Observação, anterior a esta fase e fora do escopo: se a mesma sessão já aprovada receber `score_raw` abaixo da mínima, vira `failed` (`sessions.py:186-193`) e o curso deixa de contar (cenário próprio: 5 h, depois 0 h). Não verificado se algum pacote real envia isso depois da aprovação.

## Não verificado
- Navegador e API publicada: a fase não muda JavaScript nem o formato da resposta. VPS: ver Bloco X.
- Os arquivos de `_plan/` dos Blocos 10 e 20 que aparecem no `git status` não são desta fase e não foram avaliados.
