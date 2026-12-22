# Verificação · Bloco 05 · Fase 05 (reexecução de 22/12/2026)

Veredito: APROVADO COM RESSALVAS
Contagem: OK 12 · FALHA 0 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 0

Verificação isolada: lidos só `Implementacao`, `Retorno` e o código; lint, testes e build reexecutados. Sem navegador nem API real.

| # | Item | Marca | Evidência |
|---|---|---|---|
| 1 | Checklist 1: título `{itemPlural}`, busca B5 (`Pesquise o {itemSingularLower}`), filtros D4 e `CatalogGrid` na aba `todos-cursos` | OK | `Dashboard.jsx:656-691` (`catalog-title`, `CatalogSearch`, `CatalogFilters` dentro de `catalog-tools`, `CatalogGrid`); `catalog.css:8-14` header com 36px até a grade |
| 2 | Checklist 1: 8 por página e paginação existente | OK | `Dashboard.jsx:349` `paginate(visiblePublicCourses, publicPage)`, `:688` `renderPagination`; teste `10 cursos... 8+1` (`catalogCards.test.mjs:144`) passou |
| 3 | Checklist 2: Acessar / Inscrever / Inscrevendo... desabilitado; status só se matriculado | OK | `Dashboard.jsx:633-654` |
| 4 | Checklist 3: busca sem acento/caixa, volta à página 1, ordem por prioridade | OK | `Dashboard.jsx:327-338` (`filterByTitle` + `getPublicPriority`), `:668` `setPublicPage(1)` |
| 5 | Checklist 3: mensagens vazias com `item_name` e com filtro | OK | `Dashboard.jsx:657-658`; `catalogCards.js` `catalogEmptyMessage(..., filtersActive)`; testes passaram |
| 6 | Checklist 3b: filtros depois da busca, antes da paginação; contagens; "Limpar filtros" | OK | `Dashboard.jsx:341-349`; `catalogFilters.js` `applyCatalogFilters`/`countByOption`; `CatalogFilters.jsx:209-213` botão "Limpar filtros" |
| 7 | Checklist 3b: cartão de curso sem etiqueta | OK | `CatalogCard.jsx` não aceita `tags`/`label`; `renderCatalogCard` só passa título, capa, botão e status |
| 8 | Estado dos filtros separado das Trilhas, fora da URL | OK | `Dashboard.jsx:93` `publicFilters` próprio (Trilhas usa `trackSearch`/`trackPage`) |
| 9 | Opções vêm de `GET /catalog/filters`, tolerante a falha | OK | `Dashboard.jsx:250-272` |
| 10 | Fundo #F2F2F2 só na aba Cursos; `theme.js` intacto | OK | `Dashboard.jsx:58,902-905`; `pageBackground` (`theme.js:7,18`) segue `#EEF1F6` nas outras abas; `git diff` de `theme.js` vazio |
| 11 | Checklist 4: remoções (`getCoursesPerPage`, `COLUMNS_4_BREAKPOINT`, `coursesPerPage`, `resize`) e fonte >= 15 px | OK | grep em `Dashboard.jsx` sem ocorrências (só `setPublicPage` legítimos); `catalog.css` menores fontes de texto 15 px (24/17/16 maiores) |
| 12 | Checklist 5: lint, testes, build, bundle, diff | OK | lint `0 errors, 7 warnings`; `node --test tests/frontend/*.test.mjs` -> `tests 165, pass 165, fail 0`; build `built in 905ms`; `grep -rl 127.0.0.1:8000 dist/assets` -> 0; `git diff` de `theme.js`, `Navbar.jsx`, `src/components/home/` vazio (os `backend/` modificados são das Fases 02, 03 e 08) |
| 13 | Grade com dados reais, abertura dos menus, B5 e fidelidade ao protótipo | NÃO VERIFICÁVEL | sem navegador nem API real |
| 14 | Ambiente de evento: menus listam todas as opções do IAClube, contagem 0 (provisório) | NÃO VERIFICÁVEL | sem API/evento real; declarado no Retorno e na fase como pergunta ao dono |

## Falhas e lacunas
- Nenhuma falha em critério de aceite.
- Fundo #F2F2F2 também vale no evento quando a aba Cursos está ativa (a fase diz "só na aba Cursos", sem excluir o evento).

## Não verificado
- Aparência e comportamento no navegador: conferência visual do dono.
- Publicação: só frontend (upload manual de `dist/assets/` e `dist/index.html`) depois do deploy VPS e da migração das Fases 02 e 08.
