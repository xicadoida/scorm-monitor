# Verificação · Bloco 10 · Fase 11

Veredito: APROVADO
Contagem: OK 16 · FALHA 0 · NÃO VERIFICÁVEL 1 · NÃO PEDIDO 1

Verificação isolada (28/12/2026): sem o histórico de quem implementou. Navegador: Vite próprio em `http://127.0.0.1:5197` (encerrado no fim), Edge sem janela, `playwright-core` do caminho citado no Retorno. Testes e fixtures revisados antes de rodar: descrevem o comportamento novo (nenhum defasado).

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: lista com um item por par, só o nome-base, na posição do primeiro; curso sem parceiro é item comum | OK | `src/utils/trackDetail.js:40-63` (agrupa só por `pair_key`; item criado na posição do primeiro), `src/pages/TrackDetail.jsx:163-170` · `coursePair.browser.mjs` → `PASS: 1: lista com 5 pares e 1 curso comum mostra 6 itens, só com o nome-base` · `trackDetail.test.mjs` "pares: os dois cursos viram um item…" ✔ |
| 2 | Critério 2: pop-up do par com Essentials e Hands On lado a lado, alinhados, com divisória; tipo, horas, progresso, descrição, capítulos e botão próprio | OK | `src/components/CourseDetailModal.jsx:59-107`, `CourseDetailModal.css:5-37` (subgrid, `border-left: 2px`) · `PASS: 2: pop-up do par … lado a lado, linhas alinhadas e divisória` · captura em 1280 px olhada: duas colunas, chips, progresso, capítulos e botões na mesma altura |
| 3 | Critério 2: os botões abrem a versão certa | OK | `PASS: 2: "Ir para Hands On" inscreve e abre a Hands On (um POST, só dela)`; `PASS: 2: "Ir para Essentials" abre a Essentials, sem novo POST` (sessões iniciadas: `P1H`, depois `P1E`) |
| 4 | Critério 2: progresso de cada versão (concluído, em andamento com percentual, não iniciado) | OK | `src/utils/courseDetail.js:33-37`, `CourseDetailModal.jsx:70` · `PASS: 2: progresso de cada versão (…)` · `courseDetail.test.mjs` "progresso da versão…" ✔ |
| 5 | Critério 3: curso sem parceiro abre uma coluna só, mesmo padrão, sem coluna vazia | OK | `CourseDetailModal.jsx:136-145` (`wide` só com 2 cursos) · `PASS: 3: curso comum abre o pop-up com uma coluna só, sem coluna vazia` (cartão de 674 px) · `courseDetail.test.mjs` "pop-up de versão sem parceiro…" ✔ · captura olhada |
| 6 | Critério 4: Tab e Esc | OK | `PASS: 4: Tab percorre as duas colunas com foco visível; Esc fecha e devolve o foco à pílula` (ordem: Ir para Essentials, Ir para Hands On, Fechar; contorno `solid 3px`) |
| 7 | Critério 4: texto de pelo menos 15 px em 1280, 1024 e 500 px; colunas empilham até 700 px | OK | `PASS: 4: 1280px: lado a lado, cartão de 1000px, menor letra 15px` · `1024px: lado a lado, cartão de 992px` · `701px: lado a lado` · `700px: empilhado` · `500px: empilhado, cartão de 468px, menor letra 15px` (sem rolagem lateral) · `CourseDetailModal.css:190-206` |
| 8 | Critério 5: `npm run lint` | OK | `✖ 6 problems (0 errors, 6 warnings)`, todos em `App.jsx` e `AdminPage.jsx` (antigos) |
| 9 | Critério 5: `npm run build` | OK | `✓ built in 990ms`; `dist/assets/app-DOsM00Um.js` contém `api.iaclube.help`; nenhum `.js` com `127.0.0.1:8000` |
| 10 | Critério 5: `node --test tests/frontend/*.test.mjs` | OK | comando literal (em paralelo): `tests 449 · pass 449 · fail 0`; com `--test-concurrency=1`: `449 / 449`. O `EBUSY` relatado no Retorno não se repetiu |
| 11 | Retorno: `groupCoursePairs` pura, Essentials antes da Hands On; `buildTrackDetail` devolve `items` e mantém `courses` | OK | `trackDetail.js:44-50, 98-104` · teste "pares: trilha sem par não muda…" ✔ |
| 12 | Retorno: item da lista só vira "Acesso restrito" se todas as versões forem restritas; no pop-up cada coluna segue o seu curso | OK | `TrackDetail.jsx:66`, `CourseDetailModal.jsx:56, 97-104` · testes "tela: o par só mostra 'Acesso restrito'…" e "pop-up do par: progresso, inscrição … por versão" ✔ |
| 13 | Retorno: erro e "Inscrevendo…" por coluna | OK | `PASS: 2: a recusa aparece só na coluna da versão pedida, e o pop-up fica aberto`; botões `['Ir para Essentials', 'Inscrevendo…']` no teste de navegador |
| 14 | Retorno: opção `wide` no `Modal` sem mudar o padrão de 674 px; `Dashboard` só passa `progressData` | OK | `git diff` de `Modal.jsx`/`Modal.css` (classe `modal-card--wide`, 1000 px) e `Dashboard.jsx` (1 linha) · curso comum mede 674 px |
| 15 | Retorno: testes vizinhos de navegador continuam passando | OK | só `PASS`: `courseDetail.browser.mjs` (13), `trackDetail.browser.mjs` (10), `restrictedCards.browser.mjs` (11), `trackExit.browser.mjs` (5) |
| 16 | Escopo e documentação de código | OK | `git status`: do frontend desta fase só os arquivos do Escopo e `tests/frontend/`; `TrackDetail.css`, `public/scorm/`, `Navbar.jsx` sem diff. Docstrings nos públicos novos (`trackDetail.js:31-39`, `courseDetail.js:8-32`, `CourseDetailModal.jsx:13-27, 111-124`, `Modal.jsx` `wide`) |
| 17 | Lista agrupando com a API real (`GET /tracks/{code}` da Fase 09) | NÃO VERIFICÁVEL | só API simulada na fixture; o contrato confere no código (`backend/routes/tracks.py:253, 266-268`, `backend/course_pairs.py:40-64`: `pair_key`, `pair_role`, `pair_name`) |
| 18 | Pop-up do curso comum mudou além do par: nome acima dos chips e descrição/capítulos de 18 para 17 px | NÃO PEDIDO | `CourseDetailModal.jsx:143`, `CourseDetailModal.css:99, 122`; declarado no Retorno e coerente com a premissa "curso sem par segue o padrão dos pares"; `courseDetail.browser.mjs` foi ajustado para isso. Menor |

## Falhas e lacunas
- Nenhuma falha.
- Lacuna pequena: a versão sem parceiro (`pair_key` nulo com `pair_role`) só é coberta por teste Node de renderização, não no navegador; o curso comum (sem `pair_role`) é coberto nos dois.
- Par com três ou mais cursos no mesmo `pair_key` não tem teste (o Retorno avisa; a Fase 09 não prevê o caso).

## Não verificado
- Fluxo ponta a ponta com o backend real: a fixture simula a API. VPS: ver Bloco X.
- 375 px: não pedido pelo critério; conferidos 1280, 1024, 701, 700 e 500 px.
- Capturas de 1024, 701 e 700 px não foram olhadas, só as medidas do teste; olhadas as de 1280 px (par e curso comum) e 500 px (par).
