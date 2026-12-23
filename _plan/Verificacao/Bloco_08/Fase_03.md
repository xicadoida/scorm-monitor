# Verificação · Bloco 08 · Fase 03

Veredito: APROVADO COM RESSALVAS (re-verificação de 23/12/2026, depois das Fases 04 a 06)
Contagem: OK 10 · FALHA 0 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 0
Banco de testes: não está obsoleto e não há teste acusando falha sem defeito. Há 2 pontos que os testes não pegam e 1 armadilha de teste manual no banco local. O veredito anterior está preservado em "Histórico".

## Re-verificação (pedido do dono: o banco de teste está obsoleto ou dando falso negativo?)

Sobre o código atual, com as mudanças não commitadas do Bloco 08, sem o histórico de quem implementou. Python 3.14.10 de `.venv-c001`. `local-dev.db` lido em cópia (hash do original `91f3250b…` igual antes e depois). Servidores do dono não parados nem reiniciados; na porta 8000 fiz só duas leituras sem login (`GET /openapi.json` e `GET /tracks/C1`); a 5173 não foi usada. No projeto, só este arquivo e o painel foram alterados.

| # | Item | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: 200 com ficha e `courses` na ordem de `position` | OK | Rota atual sobre cópia do banco local contra SQL próprio: 54 trilhas, 336 cursos, 0 divergências (ficha, competências, público-alvo, ordem, campos, capítulos, contagem da lista). `tests.test_track_detail` 8/8 |
| 2 | Critério 2: inativa/inexistente 404; sem login como a lista | OK | Testes `test_inactive_and_unknown_tracks_…` e `test_requires_token_…` passaram; API no ar: sem login → 401 "Autenticação obrigatória." |
| 3 | Critério 3: `GET /tracks` não mudou de formato | OK | `tests.test_tracks_route` passou sem alteração; `routes/tracks.py` não mudou desde o veredito anterior (arquivo de 10:04, veredito de 10:10) |
| 4 | Critério 4: suíte do backend | OK | `python -m unittest discover -s tests -v`: `Ran 350 tests in 270.739s`, `OK` |
| 5 | Banco dos testes não está defasado | OK | SQLite temporário criado a cada teste a partir do `models.py` atual (`test_track_detail.py:45`); não reaproveita arquivo. Com chaves estrangeiras ligadas, como na aplicação (os testes não ligam), 8/8 |
| 6 | Os testes reprovam quando a rota tem defeito | OK, com ressalva | 13 defeitos injetados só em memória: 11 detectados (ordem por `position`, filtros de curso, trilha inativa, evento, sem login, perfil e área inativos, tema vazio). 2 passam (seção abaixo) |
| 7 | `local-dev.db` bate com o código | OK | 32 tabelas e colunas iguais a `models.py`; `ON DELETE RESTRICT` conferido por PRAGMA; `integrity_check` ok, 0 violações de FK |
| 8 | `local-dev.db` bate com os JSONs atuais | OK | `load_catalog_json_local.py` em prévia na cópia: 0 criar, 0 atualizar, 0 remover. Segue 15 trilhas com tema e `C4`/`E4` sem curso |
| 9 | A API no ar (8000) roda o código desta fase | OK | `uvicorn main:app --reload` de `.venv-c001`, iniciado às 10:37, depois da última mudança do backend; `openapi.json` lista `/tracks/{code}` |
| 10 | Dados fictícios do frontend seguem o contrato da rota | OK | `fixtures/course-detail.jsx:12-33` e `trackDetail.test.mjs:31-45` só usam chaves que a rota devolve (subconjunto). Os testes Node não foram rodados de novo: nada em `src/`, `tests/` ou `backend/` mudou depois do veredito da Fase 06 |
| 11 | Banco que a API do dono usa | NÃO VERIFICÁVEL | Inferência: é o `local-dev.db` (`docs/ARQUITETURA_EXECUCAO_LOCAL.md:57-58`; última gravação às 10:35, 2 min antes de o servidor atual subir). A variável `DATABASE_URL` do processo não foi lida |
| 12 | Comportamento na VPS | NÃO VERIFICÁVEL | Sem acesso à API, ao banco de produção e ao Python de lá |

### O que os testes não pegam

- Tirar `.order_by(TrackCompetency.position)` (`routes/tracks.py:192`) ou `.order_by(CourseChapter.position)` (`:214`) deixa os 8 testes verdes: no SQLite as linhas já saem na ordem pela chave primária `(pai, position)`. Inverter a ordem reprova. O código atual está certo; só a falta do `ORDER BY` passaria despercebida, e ela só apareceria em outro banco.

### Armadilha no teste manual (não é defeito desta fase)

- Nenhum dos 80 cursos de trilha do `local-dev.db` tem `scorm_path` (só os 20 `demo-*`, que apontam para `public/scorm/demo/`, inexistente). Na tela da trilha, "Ir para o curso" inscreve e mostra "Curso sem endereço SCORM." (`src/utils/scormIsolation.js:39`, `src/App.jsx:957-958`). É falta de conteúdo no banco local. A fixture de navegador não vê isso porque dá `scorm_path` a todo curso (`course-detail.jsx:9`).

## Falhas e lacunas
- Nenhuma falha nos critérios de aceite.
- Falta deploy na VPS e reinício da API. A rota depende da migração da Fase 02 aplicada lá antes (engine do banco da VPS por confirmar, `Verificacao/Bloco_08/Fase_02.md`, item 13).

## Não verificado
- Itens 11 e 12.

## Histórico: veredito anterior (mantido como foi gravado)

Veredito: APROVADO COM RESSALVAS
Contagem: OK 11 · FALHA 0 · NÃO VERIFICÁVEL 1 · NÃO PEDIDO 0

Verificado em 23/12/2026, com o Python 3.14.10 de `.venv-c001`. Fumaça com `uvicorn` em cópia temporária de `local-dev.db` (original com o mesmo hash antes e depois; servidor encerrado e cópia apagada).

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: 200 com ficha e `courses` na ordem de `position`, no formato da premissa | OK | `backend/routes/tracks.py:143-249`; `test_track_detail.py:138-203` passaram. No `uvicorn`, as 54 trilhas comparadas com SQL próprio (ficha, competências, público-alvo, cursos, ordem, capítulos, chaves): 0 divergências |
| 2 | Critério 2: inativa/inexistente 404; sem login como `GET /tracks` | OK | `tracks.py:165-176`; `test_track_detail.py:218-226,279-294` passaram (evento: 404 para aluno e admin). No `uvicorn`: inexistente 404 "Trilha não encontrada."; sem token e token inválido dão 401 com o mesmo corpo nas duas rotas. O banco local não tem trilha inativa: esse caso é só o do teste |
| 3 | Critério 3: `GET /tracks` não mudou de formato | OK | `git diff backend/routes/tracks.py`: fora a rota e a constante novas, só mudam o cabeçalho do módulo e o import; `test_tracks_route.py` sem alteração e passando; no `uvicorn`, chaves `area, areas, code, courses_count, id, name, profiles` |
| 4 | Critério 4: suíte do backend passa com os testes novos | OK | `python -m unittest discover -s tests -v` em `backend/`: `Ran 350 tests in 180.854s`, `OK` |
| 5 | Só cursos ativos; inativo omitido sem quebrar a trilha; devolve `course_code`, não `course_id` | OK | `tracks.py:196-207,238`; mesmo filtro de `list_tracks` (`:70-75`); `test_track_detail.py:205-216` passou |
| 6 | `theme`, `exit_competencies`, perfis ativos com `name` e `area`, `prerequisite` sempre `null`, vazios como `null`/lista | OK | `tracks.py:178-194,229-235`; `test_track_detail.py:228-258` passaram |
| 7 | Cobertura de testes obrigatória (8 testes novos) | OK | Os cinco pontos da fase têm teste: `test_track_detail.py:184,205,218,228,260,279` |
| 8 | Retorno: 52 trilhas da lista respondem 200, 336 cursos, sem diferença de `courses_count`; só 15 de 54 têm tema | OK | Fumaça própria: lista com 52; 54 detalhes 200 (as 2 a mais, `C4` e `E4`, sem curso contável); 336 cursos; 0 diferenças de contagem; 15 com tema. Nenhum código de trilha com caractere que quebre a URL |
| 9 | O número de consultas não cresce com o número de cursos | OK | Contagem própria por evento do SQLAlchemy: 8 consultas para 1, 6 e 16 cursos |
| 10 | Escopo: lista, `models.py`, `src/` e `schemas.py` intocados pela fase | OK | `git status`: em código, a fase só tem `routes/tracks.py` e `tests/test_track_detail.py`; o diff de `models.py` é o da Fase 02; nada em `src/` ou `public/`; nenhum `response_model` no backend |
| 11 | Documentação do código tocado | OK | `tracks.py:1-6,145-164,228`; cabeçalho em `test_track_detail.py:1-4`. Classe e métodos de teste sem docstring: exceção declarada e igual aos testes vizinhos |
| 12 | Comportamento na VPS (API publicada, banco de produção, Python de lá) | NÃO VERIFICÁVEL | Sem acesso; só SQLite e Python 3.14.10 foram exercitados (o perfil cita 3.12) |

### Falhas e lacunas (veredito anterior)
- Nenhuma falha nos critérios de aceite.
- Para as Fases 04 e 05: trilha ativa sem curso contável (`C4`, `E4` no banco local) responde 200 com `courses: []`, embora não apareça na lista; 39 das 54 trilhas vêm com `theme: null`. A tela precisa tratar os dois vazios.
- Falta deploy na VPS e reinício da API. A rota depende da migração da Fase 02 aplicada lá antes (ver a ressalva sobre a engine do banco em `Verificacao/Bloco_08/Fase_02.md`, item 13).

### Não verificado (veredito anterior)
- API e banco de produção, e o Python da VPS (item 12): sem acesso.
