# Verificação · Bloco 05 · Fase 06

Veredito: APROVADO COM RESSALVAS
Contagem: OK 17 · FALHA 0 · NÃO VERIFICÁVEL 3 · NÃO PEDIDO 1

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | C1: `IACLUBE_TABS` tem Trilhas entre Cursos e Conta | OK | `src/utils/homeCourses.js` (diff): `inicio, todos-cursos, trilhas, conta` |
| 2 | C1: cabeçalho do curso no IAClube traz Trilhas entre Cursos e Conta | OK | `src/utils/playerNav.js:19-21` deriva de `IACLUBE_TABS`; teste em `playerNav.test.mjs` passa (`Início, Meus Cursos, Cursos, Trilhas, Conta`) |
| 3 | C1: abas de evento (`buildEventTabs`) sem Trilhas; `homeEvent.js` intocado | OK | `git diff --name-only` não lista `homeEvent.js`; teste "em evento não tem Trilhas" passa |
| 4 | C1: `playerNav.test.mjs` atualizado e suíte passa | OK | `node --test tests/frontend/*.test.mjs` → `tests 141, pass 141, fail 0` (2ª execução; ver ressalva de estabilidade) |
| 5 | C2: aba chama `GET /tracks` com o token do aluno | OK | `Dashboard.jsx` efeito `fetch(`${API_URL}/tracks`)`; `src/main.jsx:9-12` embrulha `window.fetch` com `getAccessToken`; rota exige `get_current_user` (`backend/routes/tracks.py:30`) |
| 6 | C2: título "Trilhas de Aprendizagem" (24 px), busca "Pesquise a trilha" | OK | `Dashboard.jsx` `renderTrilhas`; `catalog.css:20` 24 px; teste SSR passa; bundle contém os textos (`dist/assets/app-YofaygPb.js`) |
| 7 | C2: cartões N2 com etiqueta = `code`, tags área/perfil/"N cursos" | OK | `catalogCards.js:61-71` (`buildTrackCard`); teste: tags `['IA','Gestor','3 cursos']`, etiqueta `T1` |
| 8 | C2: paginação existente, 8 por página, só com mais de 1 página | OK | `paginate(visibleTracks, trackPage)` + `renderPagination`; teste com 9 trilhas → 8 e 1, `totalPages` 2 |
| 9 | C3: lista vazia / busca sem resultado / erro com as mensagens pedidas | OK | `Dashboard.jsx` `renderTrilhas`: "Nenhuma trilha cadastrada ainda.", "Nenhuma trilha encontrada." (se busca preenchida), "Não foi possível carregar as trilhas." (`role="alert"`); texto igual ao pedido |
| 10 | C3: erro só afeta a aba Trilhas | OK | `tracksStatus` é estado próprio; efeito só roda com `activeTab === "trilhas"`; outras abas não leem esse estado |
| 11 | C4: "Acessar" alterna aviso "Em breve: a visão da trilha será a próxima tela." sem navegar | OK | `renderTrackCard` `onAction` só faz `setTrackNoticeOpen`; aviso `role="status"` com `.catalog-notice` (15 px, `catalog.css:174-180`) perto da grade; fecha em `onTabChange` e ao clicar de novo |
| 12 | C4: em evento a aba não aparece e trocar para evento em `trilhas` volta para `inicio` | OK | `Dashboard.jsx:126` `if (!isIAClubeHome && activeTab === "trilhas") setActiveTab("inicio")`; render só com `isIAClubeHome && activeTab === "trilhas"`; Navbar usa `eventTabs` em evento; teste SSR de evento passa |
| 13 | C5: `npm run lint` | OK | `0 errors, 7 warnings` (todos em `App.jsx`/`AdminPage.jsx`, não tocados nesta fase) |
| 14 | C5: `npm run build` e bundle sem `127.0.0.1:8000` | OK | `built in 927ms`; `grep -rl 127.0.0.1:8000 dist/assets` → 0; `api.iaclube.help` em `app-YofaygPb.js`; `.env.production` com `VITE_API_URL=https://api.iaclube.help` |
| 15 | C5: nenhum texto novo menor que 15 px | OK | `catalog.css`: todas as regras de texto com 15, 17 ou 24 px; `.catalog-notice` 15 px |
| 16 | C5: diff não toca `theme.js` nem `homeEvent.js`; `backend/` | OK | `git diff --name-only` sem `theme.js`/`homeEvent.js`; `backend/catalog_utils.py`, `main.py`, `routes/courses.py` e arquivos novos de `backend/` são das Fases 02 e 03 (Retorno das fases e testes delas), nenhuma edição de backend nesta fase |
| 17 | Afirmação do relatório: `renderTrilhas` mostra "Carregando trilhas..." antes da 1ª resposta e navegação mobile recebe Trilhas via `tabs` | OK | Teste SSR casa `Carregando trilhas...`; `Navbar tabs={isIAClubeHome ? IACLUBE_TABS : eventTabs}`, Navbar não alterado |
| 18 | Grade renderizada com dados reais da API (efeito rodando) | NÃO VERIFICÁVEL | Sem navegador nem API/banco com trilhas; SSR não roda efeitos. Só o estado inicial foi renderizado |
| 19 | Clique em "Acessar", aviso, estados de erro e vazio em execução; fidelidade visual ao N2 | NÃO VERIFICÁVEL | Sem navegador; conferido só por leitura do código (itens 9, 11) |
| 20 | Comportamento da troca de ambiente estando em `trilhas` com `App` real | NÃO VERIFICÁVEL | Só por leitura e SSR; o estado `dashboardTab` do `App.jsx` não foi exercitado |
| 21 | Mudanças em `Dashboard.jsx` além da aba Trilhas | NÃO PEDIDO | O arquivo também contém a refatoração da aba Cursos (Fase 05, já verificada); remoção de `getCoursesPerPage`/redimensionamento pertence à Fase 05, não a esta |

## Falhas e lacunas
- Nenhuma FALHA em critério de aceite.
- Estabilidade dos testes: na primeira execução de `node --test tests/frontend/*.test.mjs` falharam `dashboardTrilhas.test.mjs` e `loginPage.test.mjs` (~11,7 s cada, carga paralela do Vite SSR); isolados e numa 2ª execução da suíte inteira passaram (141/141). O Retorno já registra o mesmo tipo de oscilação com `environmentSwitcher.test.mjs`. Risco de testes instáveis em máquinas lentas.
- Retorno diz que o "teste de presença" no código cobre as mensagens: é verificação textual, não de comportamento (declarado no próprio Retorno).

## Não verificado
- Execução no navegador e contra API real (item 18 a 20): o banco local não tem trilhas e não há navegador no ambiente. Conferência visual do dono pendente.
- Publicação: falta deploy do backend na VPS (Fase 03) e reinício da API (sem migração); depois, build e upload manual do frontend (`dist/assets/` e `dist/index.html`). Nada foi publicado.
