# Retorno · Bloco 10 · Fase 05

Status: implementada

## O que foi feito

- `src/pages/Journey.jsx` (novo): telas "Minha jornada" (aba Tudo), "Cursos" e "Trilhas": título, painel P3, abas, Situação, busca, carrosséis (arraste, toque, setas do teclado, sem botões nem barra), grade de 8 por página, carregando e erro com "Tentar de novo". Uma chamada a `/students/{code}/journey` por abertura da tela.
- `src/pages/Journey.css` (novo): carrossel e grade de 4, 3, 2 e 1 colunas.
- `src/pages/Dashboard.jsx`: no IAClube a chave `meus-cursos` abre a jornada (no evento segue "Meus Módulos"/"Meus Cursos"); o laço de progresso curso a curso não roda nessa tela; aba no histórico do navegador; curso e trilha abertos a partir dela voltam para ela; saiu o "Voltar ao início".
- `src/utils/appHistory.js`: entradas de histórico da jornada e decisão do `popstate`.
- `src/components/home/HomeIAClube.jsx` e `src/utils/homeCourses.js`: só comentários. O link "Ver todos os meus cursos" passa a abrir a aba Cursos pelo `Dashboard.jsx`.
- `tests/frontend/`: novos `journeyScreen.test.mjs`, `journeyScreen.browser.mjs` e `fixtures/journey-screen.{html,jsx}`; atualizados `appHistory.test.mjs`, `appHistory.browser.mjs`, `homeIAClube.browser.mjs`, `scormIsolation.browser.mjs`, `scormGateway.browser.mjs` e as fixtures `home-iaclube`, `switch-event`, `scorm-isolation` e `scorm-gateway` (a tela antiga não existe mais no IAClube).

Problema achado nos testes e corrigido: depois de um F5 dentro do curso, a entrada do player ficava no histórico. Entrar e sair da jornada podia tirar a pessoa da plataforma, e o "Voltar às trilhas" podia cair na jornada. O `Dashboard.jsx` agora descarta essa entrada antes de navegar pelo menu.

## Documentação de código

- `Journey.jsx`, `appHistory.js`, `Dashboard.jsx` (funções novas), `HomeIAClube.jsx`, `homeCourses.js` e os testes novos. Exceções: nenhuma.

## Estruturas de dados

- Estrutura: entrada de histórico da jornada (`src/utils/appHistory.js`) · Chaves: `lms`, `tab`, `depth` · Valores controlados: `lms` = `journey`; `tab` = `tudo` | `trilhas` | `cursos` · Origem única de: aba aberta da jornada.
- Estrutura: entrada de histórico da trilha (mesmo arquivo) · Chaves: `lms`, `track`, `overJourney` (opcional) · Valores controlados: `lms` = `track` · Origem única de: trilha aberta e se ela veio da jornada.

## Bateria de testes (um item por linha do checklist)

Suítes de navegador: `node tests/frontend/<suite>.browser.mjs <playwright-core> <origem do Vite>`, Vite local, Edge, API simulada.

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | Aba com título, P3, abas, D4, busca e duas seções, com dados da rota `journey` | passou | `journeyScreen.browser.mjs` → 21 PASS (API simulada). Contrato: JSON devolvido pela função real da rota (banco temporário de `test_journey.py`) renderizado na `JourneyView` → cursos, trilha, painel e anéis corretos (roteiro temporário, não ficou no repositório) |
| 2 | Grade de 8 por página; Situação e busca filtram e voltam à página 1 | passou | `journeyScreen.browser.mjs` → PASS nos cenários de paginação e filtro (com e sem acento); `node --test tests/frontend/journeyScreen.test.mjs` → ok |
| 3 | Progresso vem de uma chamada; voltar do player atualiza | passou | `journeyScreen.browser.mjs` → 1 chamada a `/journey`, nenhuma nova a `/progress/`; "o Voltar do curso cai na mesma aba, com o progresso novo" |
| 4 | Evento igual; Voltar do navegador volta à aba anterior sem sair do site | passou | `journeyScreen.browser.mjs` → PASS (evento, Voltar/Avançar, F5); `homeEvento` 25 PASS, `appHistory` 6, `switchEvent` 1 |
| 5 | 1280, 1024 e 500 px sem rolagem horizontal; testes, lint e build | passou | `journeyScreen.browser.mjs` → PASS em 1440, 1280, 1100, 1024 e 500; `node --test tests/frontend/*.test.mjs` → 318 pass, 0 fail; `npm run lint` → 0 erros, 7 avisos antigos (`App.jsx`, `AdminPage.jsx`); `npm run build` (saída em pasta temporária) → ok, sem `127.0.0.1:8000` no bundle |

Regressão: `homeIAClube` 35 PASS, `trackExit` 5, `courseDetail` 13, `catalog` 7, `journeyComponents` 6; `loginPage` 16, `courseCode` 10, `adminAccess` 1, `scormIsolation` 12 e `scormGateway` 10 (pelo `browser_suite` de `tools/run_regressions.py`).

## Pendências / dúvidas

- Nenhuma impede o uso. Para quem conferir ou decidir:
  - Botão do cartão de trilha abre a tela da trilha do Bloco 08 (ela existe; a saída provisória não foi usada).
  - Listas ordenadas pelo último acesso (a fase não diz a ordem).
  - Na aba Trilhas sem nenhuma trilha, mas com cursos, o vazio diz "Você ainda não começou nenhum curso ou trilha.".
  - Os totais do painel (`buildSummary`, Fase 03) contam cursos e trilhas; o `summary` da rota conta só cursos. O painel também escreve "1 concluídos".
  - O passador de páginas é o `renderPagination` do Dashboard (letra de 13px) até existir o `CatalogPagination`.
  - A fixture do gateway monta a jornada a partir de `/students/{code}/courses`, porque `tools/scorm_gateway_test_server.py` (fora do escopo) não sobe o router de alunos.
  - Não houve conferência contra a API publicada nem conferência visual do dono.
- Publicação: VPS: ver Bloco X (a rota `journey` precisa estar publicada antes do frontend). Falta o build com `VITE_API_URL=https://api.iaclube.help` e o upload manual de `dist/assets/` e `dist/index.html`.
