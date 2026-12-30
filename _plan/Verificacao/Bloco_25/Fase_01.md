# Verificação · Bloco 25 · Fase 01

Veredito: APROVADO
Contagem: OK 12 · FALHA 0 · NÃO VERIFICÁVEL 0 · NÃO PEDIDO 0

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: inscrito sem visita nem favorito recebe `tracks: []` e `track: null` | OK | `test_journey.py:258-271` → `ok`; sonda própria (matrícula + sessão) → `[] None` |
| 2 | Critério 2: 2 favoritas e 5 visitadas trazem as 2 e as 3 mais recentes | OK | `students.py:508-518`; `test_journey.py:273` → `ok`; sonda → `fa, fb, n2, n3, n4` |
| 3 | Critério 3: `last-track` devolve a visitada mais recente, mesmo com sessão mais nova em outra | OK | `tracks.py:536-543`; `test_last_track.py:193` → `ok` |
| 4 | Critério 4: `python -m unittest discover -s tests` passa | OK | `Ran 916 tests in 82.223s` · `OK` |
| 5 | Favorita não ocupa vaga; trilha oculta ou sem curso contável também não | OK | `students.py:508-512`; `test_journey.py:290` e `:300` → `ok`; sonda: oculta visitada por último não muda a lista do aluno |
| 6 | `enrolled_codes` saiu; ordem continua por nome; `_RECENT_TRACKS = 3` | OK | `students.py:461,464,498-500,605`; busca por `enrolled_codes` no backend sem resultado |
| 7 | `last-track` usa só `TrackVisit`; das sessões, só `passed`; empate pelo menor código | OK | `tracks.py:496-509,535-543`; `test_last_track.py:207` passa na suíte |
| 8 | Sessão de evento: `tracks: []` e `track: null` | OK | `test_journey.py:373` e a asserção anterior, na suíte |
| 9 | Sem migração, formato igual, nada apagado, `src/` e `models.py` intactos | OK | `git status`: em código, só as 2 rotas e 4 testes; o diff não muda chaves da resposta nem apaga linha |
| 10 | Testes atualizados, incluindo os 2 arquivos não citados na fase (dentro de `backend/tests/`) | OK | testes antigos + código novo: falham testes de `test_track_favorites` e `test_visibility_rules`; testes novos + código antigo: 4 falhas, entre elas os 3 dos critérios 1 a 3 |
| 11 | Antes: 913 testes OK; código novo com testes antigos: 5 falhas e 2 erros | OK | cópia do HEAD: `Ran 913`, 1 erro só por faltar `.git` (`git archive` no `test_migration_c102`); com o código novo: 5 falhas e os 2 erros a mais |
| 12 | Documentação de código | OK | docstrings de `_journey_tracks`, `get_student_journey` (`students.py:570-575`) e `get_last_track` batem com o código; nenhum público novo sem docstring |

## Falhas e lacunas
- Nenhuma falha.
- Observação para o planejador (o Retorno já diz): quando o administrador lê a jornada de um aluno, trilha `hidden` visitada ocupa vaga (sonda: aluno `n2, n3, n4`; administrador `n2, n3, oc`). A premissa fala em "publicadas para o aluno". Sem efeito hoje: o painel só usa `courses` dessa resposta (`src/pages/admin/AlunosTab.jsx:303`), e a regra por quem pede já existia.
- Fora desta fase, mas presente no `git status`: `_plan/Verificacao/Bloco_10/Fase_02..14.md` e `Relatorio_pendencias_Blocos_01_a_04.md` aparecem apagados. Há cópias idênticas em `_plan/Verificacao/Bloco_03/Bloco_10/` e em `_plan/`. Parece movimentação anterior à implementação; conferir antes do commit do bloco.

## Não verificado
- Telas "Minha jornada" e Início no navegador: a fase é só de backend e nenhum critério as pede.
