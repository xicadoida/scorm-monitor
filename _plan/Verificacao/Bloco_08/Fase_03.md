# Verificação · Bloco 08 · Fase 03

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

## Falhas e lacunas
- Nenhuma falha nos critérios de aceite.
- Para as Fases 04 e 05: trilha ativa sem curso contável (`C4`, `E4` no banco local) responde 200 com `courses: []`, embora não apareça na lista; 39 das 54 trilhas vêm com `theme: null`. A tela precisa tratar os dois vazios.
- Falta deploy na VPS e reinício da API. A rota depende da migração da Fase 02 aplicada lá antes (ver a ressalva sobre a engine do banco em `Verificacao/Bloco_08/Fase_02.md`, item 13).

## Não verificado
- API e banco de produção, e o Python da VPS (item 12): sem acesso.
