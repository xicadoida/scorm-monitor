# Verificação · Bloco 05 · Fase 04 (reimplementação de 22/12/2026)

Veredito: APROVADO COM RESSALVAS
Contagem: OK 14 · FALHA 0 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 2

Verificação isolada: lidos só `Implementacao`, `Retorno` e o código; testes, lint e build reexecutados; os 4 componentes renderizados por mim com `react-dom/server` (bundle em pasta temporária fora do repo).

| # | Item | Marca | Evidência |
|---|---|---|---|
| 1 | Cl.1: `buildCourseCard` sem `label`/`tags` | OK | `catalogCards.js:25-36` devolve `{key,title,imageUrl,areas,profiles}`; teste `catalogCards.test.mjs:16` |
| 2 | Cl.1: cartão de curso sem etiqueta, capa imagem/degradê, título quebrado, botão por props | OK | `CatalogCard.jsx:21-47` (sem label/tags); SSR: `<h3>Introdução ao Excel para<br/>análise de dados no trabalho</h3>`, `catalog-cover-fallback`, botão "Acessar" |
| 3 | Cl.2: T5 com insígnias de código e "N cursos" | OK | SSR: `catalog-label` "T1" e `catalog-count` "12 cursos"; "1 curso" no singular (`catalogCards.js:38-43`) |
| 4 | Cl.2: caminho máx. 8 pontos, último maior e branco, 2/3 da largura a partir de 18 px; 1 curso = só o ponto final | OK | `catalogCards.js:46,69` (`MAX_PATH_POINTS`); SSR com `pathCount=8` dá 8 `<i>` e 7 `<b>`, o último `catalog-path-end`; com 1, só `catalog-path-end`; `catalog.css:182-213` (`left:18px`, `width:calc(66.667% - 18px)`, fim 22px branco) |
| 5 | Cl.2: uma única etiqueta de área, canto inferior esquerdo, na linha do botão, mais escura que o fundo; sem perfil nem quantidade; sem área = espaço vazio | OK | `CatalogTrackCard.jsx:43-50`; SSR (com área e sem área `<span></span>`); `catalog.css:215-243` (`color-mix(#f2f2f2 90%, navy)`, 15px/600) igual ao `.rod5 .tag` do protótipo |
| 6 | Cl.3: testes de `applyCatalogFilters`, `countByOption`, `groupProfilesByArea` (área, perfil, ambos, perfil marca área, trocar área limpa perfil, contagens, sem filtro, sem área/perfil) | OK | `catalogFilters.test.mjs` 9 testes (linhas 25-90), cobrem cada caso listado |
| 7 | Cl.3: `node --test tests/frontend/*.test.mjs` | OK | `tests 163, pass 163, fail 0` |
| 8 | Cl.4: `CatalogFilters` D4 controlado: dois menus com funil, painel com título, inicial/bolinha, resumo e contagem, "Limpar filtros", perfis agrupados por área sem área escolhida, Escape e clique fora | OK | `CatalogFilters.jsx:43-143` (Escape, `mousedown` fora, foco/setas), `:157-216` (contagens, `groupProfilesByArea`, `chooseArea`/`chooseProfile`, "Limpar filtros"); SSR dos menus renderiza com `on` e botão limpar. Painel aberto e interação só por leitura (ver 15) |
| 9 | Cl.4: `CatalogSearch` B5 controlado, lupa que abre e fica aberta com texto | OK | `CatalogSearch.jsx:12-28`; `catalog.css:255-276` (48px, 300px em `:focus-within` e `.has-text`); SSR com texto sai `has-text` |
| 10 | Cl.5: `CATALOG_PER_PAGE` = 8; grade 4/2/1 (1099/560), `gap: 24px` | OK | `catalogCards.js:5`; `catalog.css:39-55` |
| 11 | Cl.5: nenhum `font-size` < 15px | OK | `grep font-size catalog.css`: 15, 16, 17 e 24 px apenas |
| 12 | Cl.5: sem hex de marca fora da lista | OK | hex em `catalog.css`: `#fff`, `#f2f2f2`, `#d1d5db`, `#c42d10`, `#dbe1ec` (fallback do `color-mix`, previsto na premissa); nenhum outro |
| 13 | Cl.6: `npm run lint` e `npm run build` | OK | lint `0 errors, 7 warnings` (antigos, App/AdminPage); build `built in 781ms`; `grep 127.0.0.1:8000 dist/assets` vazio |
| 14 | Cl.6: diff não toca `Dashboard.jsx`, `App.jsx`, `theme.js`, `backend/` por esta fase | OK | `git diff --name-only` de `Dashboard.jsx`, `App.jsx`, `theme.js` vazio; mudanças em `backend/` são das Fases 02/03/08 (não desta) |
| 15 | Afirmações do Retorno: ordem e comportamento de abertura do painel, foco por teclado, Escape/clique fora, `onError` da capa | NÃO VERIFICÁVEL | só leitura do código; sem navegador aqui |
| 16 | Fidelidade visual contra `catalogo.html` (N2 · T5 · D4 · B5) | NÃO VERIFICÁVEL | sem navegador. Diferença conhecida: o protótipo usa pontos amarelos (`var(--yellow)`) e anel amarelo no último; o código usa branco translúcido e anel `var(--lms-orange)` (declarado no Retorno; o amarelo não está na lista de cores da premissa) |
| 17 | `dashboardTrilhas.test.mjs` alterado (2 asserções) | NÃO PEDIDO | Fora do "Pode mexer", mas declarado no Retorno e coerente com o contrato novo |
| 18 | `.catalog-button:disabled`, `role="listitem"`/`list`, `.catalog-search` antiga e `.catalog-status`/`.catalog-notice` mantidos; `Dashboard.jsx` ainda passa `label`/`tags` (ignoradas) | NÃO PEDIDO | herdado da primeira versão ou previsto para as Fases 05/06; inofensivo |

## Falhas e lacunas
- Nenhuma falha em critério de aceite.
- Cor dos pontos do caminho diverge do protótipo (branco em vez de amarelo): o dono decide; é uma linha em `catalog.css`.
- Retorno começa com a linha exigida pelo modo revisão (`Fase revisada: faltavam coisas; implementado: ...`).

## Não verificado
- Comportamento em navegador (abrir/fechar menus, lupa, queda de imagem, hover) e fidelidade ao protótipo e ao Figma.
- Falta upload manual do frontend (só depois das Fases 05 e 06); sem deploy VPS nem migração.
