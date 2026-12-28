# Verificação · Bloco 10 · Fase 12

Veredito: APROVADO
Contagem: OK 17 · FALHA 0 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 0

Verificação isolada (28/12/2026): sem o histórico de quem implementou. Navegador: Vite próprio em `http://127.0.0.1:5196` (encerrado no fim), Edge sem janela, `playwright-core` de `C:/Users/Cadu/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs`. Testes e fixtures revisados antes de rodar: descrevem o comportamento novo (nenhum defasado).

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: botão de favoritar na tela da trilha, marcador laranja pendurado no alto da ficha | OK | `src/pages/TrackDetail.jsx:27-48, 193`, `src/pages/TrackDetail.css:96-151` (`top: 0; right: 26px`, 46 × 68, `--lms-orange`) · `trackFavorite.browser.mjs` → `PASS: o marcador laranja fica pendurado no alto da ficha, tem foco visível e liga a marca` (1280, 1024 e 500 px: topo 0, 26 px da direita, cor `rgb(230, 54, 22)`, nada da ficha debaixo, sem rolagem lateral) · capturas de 1280 px (ligado) e 500 px (desligado) olhadas |
| 2 | Critério 1: o estado continua depois de recarregar | OK | `PASS: depois de recarregar, a trilha continua favorita` (API simulada) · no backend real, `GET /tracks/{code}` devolve a marca gravada: `backend/routes/tracks.py:325, 358` e `test_marking_and_unmarking_twice_is_idempotent` (PUT e depois GET → `favorite: true`) |
| 3 | Critério 2: na "Minha jornada" as favoritas vêm primeiro (abas Tudo e Trilhas), mantendo a ordem dentro de cada grupo | OK | `src/utils/journey.js:73-75`, `src/pages/Journey.jsx:168` · `PASS: na Minha jornada (abas Trilhas e Tudo) a favorita vem primeiro, com a estrela laranja` · `PASS: desligar a marca tira a estrela e devolve a ordem de antes` · `journey.test.mjs` "favoritesFirst põe as favoritas na frente…" ✔ |
| 4 | Critério 2: marca laranja no cartão da favorita | OK | `src/components/journey/JourneyTrackCard.jsx:64-68`, `journey.css:71-80` (`color: var(--lms-orange)`) · no navegador: cor `rgb(230, 54, 22)`, `role="img"`, `aria-label="Favorita"` · captura da aba Trilhas olhada: T4 em primeiro, com a estrela |
| 5 | Critério 3: a marca é de cada aluno, coberta por teste | OK | `backend/routes/tracks.py:396-449` (sempre `current_user.student_code`), `backend/routes/students.py:457-460, 489, 510` · `test_one_student_does_not_see_the_mark_of_another` passa (inclui administrador lendo a jornada do aluno) |
| 6 | Critério 3: a migração é idempotente | OK | `backend/migrate_add_track_favorites.py:48-53` · linha de comando rodada duas vezes num SQLite temporário: `"tables_created": ["track_favorites"]`, depois `"tables_created": []`, saída 0 nas duas · `test_runs_twice_without_error_and_keeps_data` e `test_migrated_schema_matches_the_model` passam |
| 7 | Critério 4: `python -m unittest discover -s tests` | OK | `../.venv-c001/Scripts/python.exe -W ignore -m unittest discover -s tests` → `Ran 682 tests in 468.323s` `OK`, saída 0 |
| 8 | Critério 4: `npm run lint` | OK | `✖ 6 problems (0 errors, 6 warnings)`, os antigos de `App.jsx` e `AdminPage.jsx` |
| 9 | Critério 4: `npm run build` | OK | `✓ built in 1.65s`; `dist/assets/app-Cx35l3OE.js` contém `api.iaclube.help`; nenhum `.js` com `127.0.0.1:8000` |
| 10 | Critério 4: `node --test tests/frontend/*.test.mjs` | OK | `tests 454 · pass 454 · fail 0` |
| 11 | Premissa: tabela `track_favorites` (`student_code`, `track_id`, `created_at`, chave pelo par) no padrão de `track_visits` | OK | `backend/models.py:237-247`; esquema da migração igual ao do modelo (teste do item 6) |
| 12 | Premissa: `PUT`/`DELETE` idempotentes, com 404 como em `POST /tracks/{code}/visit`; sessão de evento recebe 404 | OK | `tracks.py:403-404, 408` (`_open_track`), `436-437` · `test_unknown_inactive_or_restricted_track_is_refused` e `test_event_session_cannot_mark` passam |
| 13 | Premissa: `favorite` em `GET /tracks/{code}` e em cada trilha da jornada; favorita entra na lista mesmo sem curso matriculado | OK | `tracks.py:358`, `students.py:489-491, 510` · `test_journey_brings_favorite_and_includes_favorite_without_enrolled_course` passa |
| 14 | Premissa: `aria-pressed`, `aria-label`, `title` e foco visível por teclado | OK | `TrackDetail.jsx:32-34` · no navegador: desligado `aria-pressed="false"`, "Favoritar trilha", "Favoritar"; ligado `"true"`, "Trilha favorita", "Favorita"; foco por Tab com contorno `solid 3px` (`TrackDetail.css:23-26`) |
| 15 | Premissa: se salvar falhar, o botão volta ao estado anterior e a tela avisa | OK | `TrackDetail.jsx:278-294, 188` · `PASS: com a falha ao salvar, o marcador volta ao estado anterior e a tela avisa` (`role="alert"`, 15 px) |
| 16 | Testes existentes ajustados (`OWN_ACCOUNT_WRITES`, comparações exatas) e testes novos | OK | `backend/tests/test_role_views.py:59-60`, `test_track_detail.py:187`, `test_journey.py:227`; `backend/tests/test_track_favorites.py` (8 testes) dentro dos 682; testes Node novos em `journey.test.mjs:61`, `journeyComponents.test.mjs:84`, `trackDetail.test.mjs:177-208` |
| 17 | Escopo, vizinhos e documentação de código | OK | `git status`: `Navbar.jsx`, player, `src/components/home/` e `public/scorm/` sem diff; `Dashboard.jsx` só tem a linha da Fase 11 · vizinhos de navegador com saída 0: `trackDetail` (10), `coursePair` (13), `journeyScreen` (21), `journeyComponents` (6), `restrictedCards` (11), `search` (4), `courseDetail` (13), `trackExit` (5) · docstrings em `TrackFavorite`, nas duas rotas, `_journey_tracks`, `FavoriteMarker`, `favoritesFirst`, cabeçalhos da migração e dos testes |
| 18 | Tela contra a API de verdade (gravar e recarregar no navegador com o backend) | NÃO VERIFICÁVEL | os testes de navegador usam a API simulada da fixture; as rotas reais estão cobertas pelos testes de backend (itens 2, 5, 12, 13) |
| 19 | Premissa: texto de dica de pelo menos 15 px | NÃO VERIFICÁVEL | o marcador é só ícone e a dica é o `title` nativo, cujo tamanho o site não controla (declarado no Retorno); o único texto novo, o aviso de falha, mede 15 px |

## Falhas e lacunas
- Nenhuma falha.
- Lacuna de regra, declarada no Retorno: trilha favoritada que depois vira de acesso restrito continua na jornada como favorita, mas `DELETE /tracks/{code}/favorite` responde 403 (`_open_track`), e o aluno não consegue desmarcar. Segue o que a fase pede (mesmas recusas da visita); decisão do planejador.
- Rótulos: a premissa cita "Favoritar"/"Favorita"; ficaram no `title`, e o `aria-label` é "Favoritar trilha"/"Trilha favorita" (segue o protótipo, declarado no Retorno).
- Trilha sem ficha: o marcador vai ao lado do nome (`TrackDetail.jsx:185`); coberto só por teste Node de renderização, não no navegador.
- Estrela do cartão ao lado do código, num disco branco: posição decidida pelo implementador; preferência visual a confirmar com o design.

## Não verificado
- Fluxo ponta a ponta com o backend real. VPS: ver Bloco X.
- 375 px: não pedido; conferidos 1280, 1024 e 500 px.
- Capturas de 1024 px e a da falha não foram olhadas, só as medidas do teste; olhadas 1280 px (marcador ligado), 500 px (desligado) e a aba Trilhas da jornada.
