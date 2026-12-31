# Verificação · Bloco 10 · Fase 07

Veredito: APROVADO
Contagem: OK 11 · FALHA 0 · NÃO VERIFICÁVEL 0 · NÃO PEDIDO 0

Verificado em 23/12/2026, sem herdar o contexto de quem implementou.

Banco de testes revisado antes da bateria: `trackDetail.test.mjs`, `trackDetail.browser.mjs` e a fixture `course-detail.jsx` descrevem o comportamento atual e o formato de `GET /tracks/{code}` (`backend/routes/tracks.py:232-244`). Navegador: Vite próprio em `127.0.0.1:5207`, com cache separado (conteúdo servido conferido), Edge sem janela.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: competência de saída em tópicos, sem ";" nem ponto no fim (3, 1 e nenhuma) | OK | `src/pages/TrackDetail.jsx:51-55`, `src/utils/trackDetail.js:14-18`; `trackDetail.browser.mjs` 9 PASS de larguras (3, 1 e 0 `<li>`; com 0 o grupo não aparece) |
| 2 | Critério 2: separador e espaçamento; mesmo conteúdo; chip do pré-requisito abre a trilha | OK | `TrackDetail.css:87-95`; diff de `TrackDetail.jsx` só troca o `<p>` pela lista; no navegador, bordas `0px,1px,...` e "o chip do pré-requisito abre a trilha exigida" (API simulada, ver Observações) |
| 3 | Critério 3: nada abaixo de 15 px e nada estoura em 1280, 1024 e 500 | OK | `trackDetail.browser.mjs`: menor letra 15px, sem estouro nem rolagem, cartão 340px em 1280; capturas `ficha-3-1280` e `ficha-3-500` olhadas |
| 4 | Critério 4: `joinCompetencies` e `text` seguem; pop-up não mudou | OK | `trackDetail.js:26-29` (mesma saída de antes); teste de `joinCompetencies` sem alteração e passando; `git status` sem `CourseDetailModal.*`; `courseDetail.browser.mjs` 13 PASS |
| 5 | Critério 5: lint, build e testes Node | OK | `npm run lint` 0 erros, 7 avisos em `App.jsx` e `AdminPage.jsx`; `npm run build` em pasta temporária ok, com `api.iaclube.help` e sem `127.0.0.1:8000`; `node --test tests/frontend/*.test.mjs` 321/321 em três execuções (ver Observações) |
| 6 | Retorno: separador no tom da sombra, 18 px, 10 px, 8 px, chip com raio 14 px (uma linha segue pílula) | OK | `TrackDetail.css:83,90,88-94,122,147-149`; navegador confere pílula em uma linha e cantos arredondados no chip quebrado |
| 7 | Retorno: asserção defasada trocada, 3 testes novos, teste de navegador novo, fixture com `?competencias=N`, `/tracks/T2` e Montserrat | OK | `trackDetail.test.mjs:72-88,105,236-240`; `trackDetail.browser.mjs`; `fixtures/course-detail.jsx:3,19-36,58-60`; `src/main.jsx` carrega a mesma fonte |
| 8 | Retorno: demais testes de navegador da tela seguem passando | OK | `trackExit` 5, `homeIAClube` 35, `journeyScreen` 21 PASS; `catalog.browser.mjs` (usa a mesma fixture e não está no Retorno) 7 PASS |
| 9 | Escopo respeitado | OK | Da fase: `trackDetail.js`, `TrackDetail.jsx`, `TrackDetail.css`, `trackDetail.test.mjs`, `trackDetail.browser.mjs`, fixture. As mudanças em `home*` e `Home.css` são da Fase 06 (`Retorno/Bloco_10/Fase_06.md`) |
| 10 | Documentação de código | OK | docstring em `competencyItems` (`trackDetail.js:9-13`), retorno de `buildTrackDetail` atualizado, comentários de "porquê" no CSS; nenhuma função pública nova |
| 11 | Premissa "a API manda uma lista de frases", com dados reais | OK | `.venv-c001/local-dev.db` (só leitura): 177 competências em 54 trilhas, nenhuma com ";" no meio; ficha das 54 aberta em 1280, 1024 e 500: 162 conferências, 0 problemas |

## Falhas e lacunas
- Nenhuma.

## Não verificado
- Conferência visual do dono contra a captura do cartão antigo (a fase a deixa com ele; não é critério).

## Observações
- A primeira execução da suíte Node acusou falha do arquivo `catalogStates.test.mjs` inteiro (cerca de 35 s). Sozinho passou 4/4 e a suíte passou 321/321 três vezes. O Retorno relata o mesmo com `journeyComponents.test.mjs`. A fase não toca esses arquivos; a causa não foi confirmada.
- A API devolve `prerequisite` sempre `null` (`backend/routes/tracks.py:242`), então o grupo "Pré-requisito" só aparece nos testes. Situação anterior à fase.
- A premissa da fase diz que o pop-up do curso usa `joinCompetencies`; em `src/` só `trackDetail.js` usa.
- O `dist/` do repositório não foi regerado; falta o build e o upload manual do frontend.
