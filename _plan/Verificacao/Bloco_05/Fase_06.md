# Verificação · Bloco 05 · Fase 06

Veredito: APROVADO COM RESSALVAS
Contagem: OK 14 · FALHA 0 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 1

Reverificação do modo revisão (22/12/2026): cartão T5, busca B5, filtros D4 e fundo #F2F2F2.

| # | Item | Marca | Evidência |
|---|---|---|---|
| 1 | C1: `IACLUBE_TABS` com Trilhas entre Cursos e Conta; cabeçalho do curso idem | OK | `homeCourses.js:12`; `playerNav.js:11` deriva de `IACLUBE_TABS` |
| 2 | C1: `buildEventTabs` sem Trilhas; `homeEvent.js` intocado | OK | `git status` sem `homeEvent.js`; teste "evento: o menu não tem Trilhas" passa |
| 3 | C1: suíte de testes | OK | `node --test tests/frontend/*.test.mjs` → `tests 167, pass 167, fail 0` |
| 4 | C2: `GET /tracks` ao abrir a aba (token via fetch global) | OK | `Dashboard.jsx:279-298` |
| 5 | C2: título, B5 "Pesquise a trilha", D4 Área e Perfil | OK | `Dashboard.jsx:732-750` (`CatalogSearch`, `CatalogFilters`) |
| 6 | C2: cartão T5: código e "N cursos" na capa, uma etiqueta de área, sem perfil, caminho 2/3 | OK | `CatalogTrackCard.jsx:25-44`; `catalog.css:188` (66,667%); `catalog.css:237` (10% navy sobre #f2f2f2); degradê `catalog.css:78` |
| 7 | C2: `area` única com fallback provisório `areas[0]` | OK | `Dashboard.jsx:714`, comentado como provisório; `catalogCards.js:66` |
| 8 | C2: filtros após busca e antes da paginação; página 1 ao mudar; estado próprio | OK | `Dashboard.jsx:355-370, 104, 741-748` |
| 9 | C2: 8 por página e paginação existente | OK | `paginate(visibleTracks, trackPage)`; teste "9 trilhas: 8 cartões ... e 1" passa |
| 10 | C3: vazio, sem resultado (busca ou filtro) e erro | OK | `Dashboard.jsx:725-729`; erro com `role="alert"` e estado `tracksStatus` próprio |
| 11 | C4: "Acessar" só alterna o aviso, sem navegar; fecha ao trocar de aba | OK | `Dashboard.jsx:718, 752-754, 935` |
| 12 | C4: evento não renderiza a aba e volta para `inicio` | OK | `Dashboard.jsx:138, 1049`; teste SSR de evento passa |
| 13 | Fundo: `#F2F2F2` na aba `trilhas`, `#EEF1F6` (tema) em `inicio`; `theme.js` intocado | OK | `Dashboard.jsx:59, 922-926`; teste `dashboardTrilhas.test.mjs:79-84` passa |
| 14 | C5: lint, build, bundle, fontes | OK | `npm run lint` 0 erros, 7 avisos antigos; `npm run build` ok; `grep 127.0.0.1:8000 dist/assets` → 0; todos os `font-size` novos em `catalog.css` são 15 ou 16 px |
| 15 | C5: diff não toca `theme.js` nem `homeEvent.js` | OK | `git status` sem os dois; `backend/` modificado é das Fases 02, 03 e 08 |
| 16 | Grade com dados reais da API, hover, clique e menus D4 em navegador | NÃO VERIFICÁVEL | Sem navegador nem trilhas no banco local; SSR não roda efeitos |
| 17 | Troca de ambiente com `App` real estando em `trilhas` | NÃO VERIFICÁVEL | Só leitura do código e SSR |
| 18 | Fundo `#F2F2F2` também na aba Cursos (`todos-cursos`) | NÃO PEDIDO | `Dashboard.jsx:925`; a fase pedia fundo só na aba Trilhas e as demais em `#EEF1F6`. Parece vir da Fase 05 (mesmo protótipo), mas contradiz o texto desta fase |

## Falhas e lacunas
- Nenhuma FALHA em critério de aceite.
- Ressalva (item 18): decidir se Cursos mantém `#F2F2F2` (coerência N2) e ajustar o texto da fase, ou restringir só a Trilhas.

## Publicação
Falta deploy do backend na VPS (Fases 03 e 08, com migração da 08) e reinício da API; depois, build e upload manual do frontend. Nada foi publicado.
