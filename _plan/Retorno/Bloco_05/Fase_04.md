Fase revisada: faltavam coisas; implementado: `buildCourseCard` sem label/tags, `buildTrackCard` novo formato, cartão de trilha T5, quebra de título (`breakTitle`) nos dois cartões, funções de filtro, menus D4 e busca B5.

# Retorno · Bloco 05 · Fase 04

Status: implementada

## Arquivos
- `src/utils/catalogCards.js`: `buildCourseCard` devolve `{ key, title, imageUrl, areas, profiles }`; `buildTrackCard` devolve `{ key, title, code, coursesLabel, area, areas, profiles, pathCount }` (`pathCount` 0 a 8). Removidos `courseHoursLabel`, `firstOf` e o import de `formatHours`. `filterByTitle`, `paginate`, `catalogEmptyMessage` e `CATALOG_PER_PAGE` intactos.
- `src/utils/catalogFilters.js` (novo): `applyCatalogFilters`, `countByOption`, `groupProfilesByArea` e, para o comportamento do D4, `chooseArea` (trocar de área limpa o perfil de outra área) e `chooseProfile` (perfil marca a área). Cartão com `area` (trilha) filtra por ela; senão por `areas` (curso).
- `src/components/catalog/CatalogCard.jsx`: só curso; sem etiqueta na capa e sem tags; título por `CatalogTitle`. Props `label` e `tags` deixam de existir (o `Dashboard.jsx` ainda as passa; são ignoradas sem erro).
- `src/components/catalog/CatalogTrackCard.jsx` (novo): T5 (insígnias de código e "N cursos", caminho de pontos, etiqueta de área na linha do botão).
- `src/components/catalog/CatalogTitle.jsx` (novo): `h3` com as linhas de `breakTitle` separadas por `<br />`.
- `src/components/catalog/CatalogFilters.jsx` (novo, D4) e `CatalogSearch.jsx` (novo, B5): controlados por props; B5 abre por CSS (`:focus-within` e classe `has-text`).
- `src/components/catalog/catalog.css`: removidas `.catalog-tags` e `.catalog-tag`; novas regras do T5, D4 e B5. Grade (4/2/1, gap 24) conferida e mantida.
- `tests/frontend/catalogCards.test.mjs` (ajustado ao novo contrato) e `tests/frontend/catalogFilters.test.mjs` (novo, 9 testes).
- `tests/frontend/dashboardTrilhas.test.mjs`: 2 asserções trocadas (`tags`/`label` viraram `coursesLabel`/`code`). Fora do "Pode mexer", mas o teste afirmava o contrato antigo que esta fase manda remover.

## Documentação de código
JSDoc/comentários em todas as funções e componentes novos ou alterados, mais cabeçalho de `catalogFilters.js` e comentários de bloco no CSS. Exceções: nenhuma.

## Estruturas de dados
- Cartão de curso: `key`, `title`, `imageUrl` (texto ou null), `areas` e `profiles` (listas de texto, sem vazios nem repetidos). Cartão de trilha: `key`, `title`, `code`, `coursesLabel`, `area` (texto, "" sem área), `areas`, `profiles`, `pathCount` (inteiro 0 a 8). Filtro: `{ area, profile }` ("" = sem filtro). Opções dos menus: `{ areas: [{name, summary?}], profiles: [{name, area, summary?}] }` (formato de `GET /catalog/filters`, Fase 08). Origem única: dados da API; nada gravado.

## Bateria de testes
| # | Item | Resultado | Comando → saída |
|---|---|---|---|
| 1 | Curso sem label/tags, sem etiqueta, título quebrado | passou | teste `buildCourseCard devolve só título...`; render SSR temporário (removido): `<h3>Introdução ao Excel para<br/>análise de dados no trabalho</h3>`, capa em degradê, sem etiqueta, botão |
| 2 | T5 | passou (estrutura) | SSR: insígnias `T1` e `12 cursos`, 8 pontos com 7 linhas, último com `catalog-path-end`, `catalog-area-tag` e botão na mesma linha; CSS: caminho `left: 18px`, `width: calc(66.667% - 18px)`, etiqueta `color-mix(#f2f2f2 90%, navy)`. Visual não conferido em navegador |
| 3 | Testes das funções de filtro | passou | `node --test tests/frontend/*.test.mjs` → `tests 163, pass 163, fail 0` |
| 4 | D4 e B5 existem e são controlados | passou (estrutura) | SSR dos dois renderiza; abertura do painel, Escape, clique fora e foco por teclado só lidos no código (sem navegador) |
| 5 | 8 por página; 4/2/1 colunas; fonte ≥ 15 px; sem hex fora da lista | passou | `CATALOG_PER_PAGE` teste ok; `catalog.css` `repeat(4...)`, 1099 e 560 px, `gap: 24px`; font-size só 15, 16, 17, 24 px; hex só `#fff #f2f2f2 #d1d5db #c42d10 #dbe1ec` |
| 6 | lint e build; diff sem Dashboard/App/theme/backend | passou | `npm run lint` → 0 erros, 7 avisos antigos (App.jsx, AdminPage.jsx); `npm run build` ok, sem `127.0.0.1:8000` no bundle; esta fase não tocou `Dashboard.jsx`, `App.jsx`, `theme.js` nem `backend/` |

## Pendências / dúvidas
- Cor dos pontos do caminho: o protótipo usa amarelo (`#F2B134`), que não está na lista de cores da premissa. Usei branco translúcido nos pontos e anel `var(--lms-orange)` no último. Se o dono quiser o amarelo, é uma linha em `catalog.css` (o amarelo de `theme.js` é `#F6C149`).
- Nada visto em navegador (a fase não liga nada ao `Dashboard.jsx`): conferência visual contra `catalogo.html` (N2 · T5 · D4 · B5) fica para as Fases 05 e 06.
- Até as Fases 05 e 06, as abas atuais do `Dashboard.jsx` mostram cursos sem etiqueta (correto) e trilhas com cartão de curso sem etiqueta, sem tags (usam `CatalogCard`).
- Frontend: upload manual de `dist/` só depois das Fases 05 e 06; sem deploy VPS nem migração nesta fase.
