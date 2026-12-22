# Verificação · Bloco 05 · Fase 05

Veredito: APROVADO COM RESSALVAS
Contagem: OK 12 · FALHA 0 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 1

Verificação isolada: lidos só `Implementacao`, `Retorno` e o código; lint, testes e build reexecutados do zero. Sem navegador nem API real.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Checklist 1: `renderTodosCursos` com título `{itemPlural}` em `var(--lms-orange)`, busca `Pesquise o {itemSingularLower}`, `CatalogGrid` e paginação existente | OK | `Dashboard.jsx:575-601` (`<h2 className="catalog-title">{itemPlural}</h2>`, placeholder com `itemSingularLower`, `CatalogGrid`, `renderPagination(...)`); `catalog.css:19-23` cor `var(--lms-orange)`; sem sufixo " do {evento}" |
| 2 | Checklist 1: 8 por página, paginação só com mais de 8 | OK | `Dashboard.jsx:273` `paginate(availablePublicCourses, publicPage)` (padrão `CATALOG_PER_PAGE = 8`); teste `9 cursos: página 1 com 8 cartões e página 2 com 1` passou; `renderPagination` (`Dashboard.jsx:456`) é o antigo, não alterado |
| 3 | Checklist 2: botão "Acessar" (matriculado), "Inscrever" (não), "Inscrevendo..." desabilitado | OK | `Dashboard.jsx:550-570` (`renderCatalogCard`): `isEnrolled` -> "Acessar" + `onOpenCourse`; senão "Inscrever" + `handleEnroll`; `isEnrolling` e não matriculado -> "Inscrevendo..." e `disabled`. Equivale à lógica antiga de `renderCourseCard` (`Dashboard.jsx:398-411`) |
| 4 | Checklist 2: etiqueta de status só em curso matriculado | OK | `Dashboard.jsx:568` `footer={isEnrolled ? <span className="catalog-status">{courseStatus(...)}</span> : null}`; `CatalogCard.jsx` renderiza `footer` antes do botão |
| 5 | Checklist 3: busca sem diferenciar maiúsculas/acentos | OK | `Dashboard.jsx:270` `filterByTitle`; teste `GESTAO AGIL` -> 1 resultado passou |
| 6 | Checklist 3: busca volta à página 1 | OK | `Dashboard.jsx:586` `onChange` faz `setPublicSearch` e `setPublicPage(1)`; além disso `paginate` limita a página ao intervalo |
| 7 | Checklist 3: mensagens vazias com `item_name` | OK | `Dashboard.jsx:576,592-593` usa `catalogEmptyMessage(..., itemSingularLower)`; `catalogCards.js` devolve "Nenhum X encontrado." (com busca) e "Nenhum X disponível no momento." (sem); teste com "módulo" passou. `itemSingularLower` vem de `buildItemLabels` já existente |
| 8 | Checklist 3: ordem por prioridade mantida | OK | `Dashboard.jsx:262-271` `getPublicPriority` (não inscrito 0, inscrito 1, concluído 2) intacta, aplicada ao `a.course`; só o filtro foi trocado |
| 9 | Checklist 4: remoção de `getCoursesPerPage`, `COLUMNS_4_BREAKPOINT`, `coursesPerPage` e do `resize` | OK | `grep -nE "getCoursesPerPage\|COLUMNS_4_BREAKPOINT\|coursesPerPage\|resize" src/pages/Dashboard.jsx` -> vazio; diff mostra as quatro remoções e o `setPublicPage(1)` do resize |
| 10 | Checklist 4: nenhum texto novo com fonte < 15 px | OK | `catalog.css`: `.catalog-title` 24, `.catalog-search` 15, `.catalog-status` 15, `.catalog-empty` 15; os `font-size` do cartão (15/17/15/15) vêm da Fase 04; `Dashboard.jsx` novo sem `font-size` inline |
| 11 | Checklist 5: lint, testes, build, bundle | OK | `npm run lint` -> `0 errors, 7 warnings` (App.jsx e AdminPage.jsx, antigos); `node --test tests/frontend/*.test.mjs` -> `tests 136, pass 136, fail 0`; `npm run build` -> `built in 820ms`; `grep -rl 127.0.0.1:8000 dist/assets` -> 0; `api.iaclube.help` em `app-DpQHGmmW.js` |
| 12 | Checklist 5: diff não toca `backend/` (por esta fase), `theme.js`, `Navbar.jsx`, `home/` | OK | `git diff --name-only` nesses caminhos lista só `backend/catalog_utils.py`, `main.py`, `routes/courses.py` (Fases 02 e 03, já verificadas); `theme.js`, `Navbar.jsx`, `src/components/home/`, `public/` sem diff. `renderCourseCard` antigo preservado (usado em "Meus Cursos", `Dashboard.jsx:521,535`) |
| 13 | Grade com cartões reais, hover, estados do botão e fidelidade ao protótipo N2 | NÃO VERIFICÁVEL | sem navegador; os cursos públicos chegam por `fetch` em efeito (não roda em SSR), então a grade com dados não foi renderizada aqui, só lida no código |
| 14 | Com API da Fase 02 ainda sem deploy, cartões saem sem capa/etiqueta/tags | NÃO VERIFICÁVEL | sem API real; `buildCourseCard` tolera campos ausentes (teste `tolera resposta antiga da API` passou) |
| 15 | Itens além do pedido: `aria-label` no campo de busca; `<h2>` semântico no título; status em laranja e negrito (`.catalog-status`) | NÃO PEDIDO | `Dashboard.jsx:586-589`; `catalog.css:159-163`. Inofensivos; cor/peso do status não estavam especificados (declarado no Retorno só em parte) |

## Falhas e lacunas
- Nenhuma falha em critério de aceite.
- Título perdeu o sufixo " do {evento}" (pedido pela fase; reversão em `renderTodosCursos`).
- Cursos sem `tool` ficam sem etiqueta no canto da capa (esperado).

## Não verificado
- Aparência final e comportamento no navegador (grade 4/2/1 colunas, capa, hover, botão em cada estado) e contra o protótipo N2/Figma: conferência visual do dono.
- Publicação: falta upload manual do frontend (`dist/assets/` e `dist/index.html`) depois do deploy VPS da Fase 02 (sem ele os cartões saem sem capa e sem tags); sem migração.
