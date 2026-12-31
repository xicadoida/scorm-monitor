# Verificação · Bloco 10 · Fase 02

Veredito: APROVADO COM RESSALVAS
Contagem: OK 16 · FALHA 3 (nenhuma em critério de aceite) · NÃO VERIFICÁVEL 0 · NÃO PEDIDO 0

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: trilha só visitada com `progress` 0; nem visitada nem com curso matriculado não aparece | OK | `backend/routes/students.py:341`; sonda própria: `visited-only t100: 0 \| t101 present: False` |
| 2 | Critério 2: cursos, trilhas e resumo no formato decidido, em uma chamada | OK | `students.py:364-433`; `test_courses_tracks_and_summary_follow_the_contract ... ok` (compara a resposta inteira) |
| 3 | Critério 3: próprio aluno e admin leem, outro não | OK | `students.py:366` (`require_self_or_admin`); sonda: outro 403, admin 200, sem token 401 |
| 4 | Critério 4: suíte do backend passa com os testes novos | OK | `python -m unittest discover -s tests -v` em `backend/` → `Ran 377 tests ... OK`, sem skip |
| 5 | 12 testes novos (365 + 12 = 377) | OK | `python -m unittest tests.test_journey -v` → `Ran 12 tests ... OK` |
| 6 | Cobertura obrigatória de testes (helper, rota, autorização, vazio e evento, curso inativo ou removido) | OK | `backend/tests/test_journey.py:40-63` e `:194-311` |
| 7 | % do curso 0/50/100 isolado em `course_progress`; status por limites | OK | `backend/journey.py:18-46`; contra `GET /progress` na cópia do banco local, 0 divergências |
| 8 | % da trilha = concluídos sobre os cursos que contam (D3), reusando `COUNTABLE_COURSE` | OK | `students.py:327` e `:346-347` |
| 9 | Último acesso = maior entre visita e sessões (D5) | OK | `journey.py:57-64`; `students.py:352`; igual ao `GET .../last-track` na cópia do banco |
| 10 | Sessão de evento recebe `tracks: []` | OK | `students.py:403`; `test_event_session_gets_only_event_courses_and_no_tracks ... ok` |
| 11 | Visibilidade igual à de `GET /students/{code}/courses`; só matrículas e cursos ativos | OK | `students.py:293-308`; cópia do banco: mesma lista de cursos |
| 12 | Curso inativo, arquivado ou de evento não quebra a trilha | OK | `test_inactive_or_removed_courses_do_not_break_tracks ... ok` |
| 13 | Número de consultas não cresce com cursos ou trilhas (docstring) | OK | sonda: 7 consultas com 1 curso/1 trilha e 7 com 30/30 (inclui a autenticação) |
| 14 | Fumaça com uvicorn real sobre cópia do banco local | OK | reproduzida na porta 8765: 3 cursos, 7 trilhas, sem token 401; servidor próprio encerrado e cópia apagada |
| 15 | "Não mexer" respeitado; sem migração; `schemas.py` intocado | OK | diff de `students.py` só acrescenta; `routes/enrollments.py`, `routes/sessions.py`, `src/` e `public/scorm/` sem mudança desta fase |
| 16 | Chaves e valores de "Estruturas de dados" | OK | `students.py:356-358`, `:414-433`; `journey.py:8-10` |
| 17 | `hours_converted` pela regra do Bloco 14, "calcular igual" (premissa D7) | FALHA | `students.py:426` e `:433` somam só cursos com matrícula ativa; `Bloco_14/Fase_01.md` soma todo curso com sessão `passed`. Sonda: aprovado e depois desmatriculado → jornada 0 h, regra do Bloco 14 3 h |
| 18 | % da trilha arredondado "como o `Math.round`" da home | FALHA | `journey.py:37` diverge em 16 de 80600 pares (total até 400), a partir de 40 cursos: 23/40 dá 58 aqui e 57 no `node` |
| 19 | Docstring em toda classe pública nova (padrão `documentador-codigo`) | FALHA | `test_journey.py:39` (`JourneyRulesTests`) e `:79` (`JourneyRouteTests`) sem docstring; o Retorno só declara a exceção dos métodos |

## Falhas e lacunas
- Item 17: o mesmo aluno pode ver horas diferentes na jornada e no Bloco 14 (curso desmatriculado ou desativado depois de aprovado). Antes do Bloco 14, o planejador precisa fixar se conta só o matriculado; o helper dele não troca direto por `journey.hours_converted`.
- Item 18: sem efeito com o tamanho atual das trilhas; corrigir o texto ou a conta quando mexer no arquivo.
- Item 19: duas linhas de docstring.
- Lacuna de definição, não é erro contra o pedido: `summary.in_progress` e `completed` contam só cursos; o protótipo (`modelos/jornada.html`, função `resumo`) soma trilhas e cursos. A Fase 03 (`buildSummary`) precisa dizer qual vale antes de usar esses dois campos.
- Trilha com curso em andamento e nenhum concluído sai `not_started` (D3 mais regra de status), como o Retorno avisa.
- Campo `access` e filtro `pending`/`hidden` (D8) ausentes, como o pedido prevê até o Bloco 15.
- Commit: `backend/journey.py`, `backend/tests/test_journey.py`, `backend/routes/students.py` e o Retorno ainda não foram commitados.

## Não verificado
- Nada pendente nesta fase. VPS: ver Bloco X.
