# Verificação · Bloco 05 · Fase 04

Veredito: APROVADO COM RESSALVAS
Contagem: OK 13 · FALHA 0 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 1

Verificação isolada: lidos só `Implementacao`, `Retorno` e o código; testes, lint e build reexecutados do zero; cartão e grade renderizados por mim com `react-dom/server` (build SSR em pasta temporária fora do repo).

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Checklist 1: teste cobre os 4 builders/funções, incluindo campos ausentes, curso sem ferramenta, trilha com 1 curso, busca sem acento e página fora do intervalo | OK | `tests/frontend/catalogCards.test.mjs` (10 testes; ex.: `tolera resposta antiga`, `sem tool usa a primeira de tools`, `singular para 1 curso`, `introducao`/`gestao`, `paginate(items, 99/0/-4/NaN)`) |
| 2 | Checklist 1: `node --test tests/frontend/*.test.mjs` passa | OK | `catalogCards.test.mjs` → `tests 10, pass 10, fail 0`; suíte `tests/frontend/*.test.mjs` sem `fail` |
| 3 | Checklist 2: `CATALOG_PER_PAGE` vale 8 | OK | `catalogCards.js:6` `export const CATALOG_PER_PAGE = 8`; teste `vale 8` ok |
| 4 | Checklist 2: grade 4 colunas, 2 até 1099 px, 1 até 560 px, `gap: 24px` | OK | `catalog.css:42-61` (`repeat(4, minmax(0, 1fr))`, `gap: 24px`, `@media (max-width: 1099px)` 2 colunas, `@media (max-width: 560px)` `1fr`) |
| 5 | Checklist 3: nenhum `font-size` < 15px | OK | `grep font-size` em `catalog.css`: 24, 15, 15, 17, 15, 15 px; `.jsx` sem `font-size` nem estilo inline |
| 6 | Checklist 3: cores só `var(--lms-navy)`/`var(--lms-orange)` mais `#EEF1F6`, `#D1D5DB`, `#C42D10` | OK | hex em `catalog.css`: `#d1d5db`, `#eef1f6`, `#c42d10` e `#fff` (branco do cartão/etiqueta/botão, pedido no texto); sombra `rgba(21, 42, 71, .12)` é a do pedido; nenhum outro hex de marca |
| 7 | Checklist 4: capa com imagem quando há `imageUrl`, degradê navy→laranja sem ela | OK | render: com `imageUrl` saiu `<img class="catalog-cover-img" ...>` e `catalog-cover` sem `-fallback`; sem ela, `catalog-cover catalog-cover-fallback`; `catalog.css:81-83` `linear-gradient(135deg, var(--lms-navy), var(--lms-orange))`; `object-fit: cover` em `catalog.css:92` |
| 8 | Checklist 4: etiqueta só com `label`; no máximo 3 tags (vazias fora); botão por props | OK | render: tags `["a","","b","c","d"]` → 3 `<li>` (a, b, c); sem `label`/`actionLabel` não saem etiqueta nem botão; com `actionLabel="Abrir"` saiu `<button class="catalog-button">`; `footer` renderizado antes do botão |
| 9 | Checklist 5: `npm run lint` | OK | `0 errors, 7 warnings` (todos em `App.jsx`/`AdminPage.jsx`, nenhum em arquivo novo) |
| 10 | Checklist 5: `npm run build` | OK | `built in 764ms`; `grep 127.0.0.1:8000 dist/assets` vazio |
| 11 | Checklist 5: diff não toca `Dashboard.jsx`, `App.jsx`, `theme.js` nem `backend/` por esta fase | OK | `git diff --name-only` nesses caminhos só lista `backend/catalog_utils.py`, `main.py`, `routes/courses.py` (Fases 02 e 03, já verificadas); `Dashboard.jsx`, `App.jsx`, `theme.js`, `homeCourses.js` e `public/` sem diff; arquivos desta fase são só os 3 novos (`src/components/catalog/`, `catalogCards.js`, teste) |
| 12 | Premissas do cartão e do cabeçalho (radius 20, sombra, capa 120px, corpo `16px 18px 18px` gap 6, título 17/800, tag 15/600, botão `8px 18px`, hover `#C42D10`, título da tela 24/800 laranja, busca 300px `12px 20px`, 36px até a grade) | OK | `catalog.css:7-37, 59-153` confere cada valor |
| 13 | Documentação de código (cabeçalho, JSDoc, comentário do porquê) | OK | `catalogCards.js:1-2` e JSDoc em todas as funções; `CatalogCard.jsx` e `CatalogGrid.jsx` com JSDoc de props; `catalog.css:1-5` |
| 14 | Retorno: `formatHours` já era exportado e `homeCourses.js` não mudou; conversão `${h}:00:00` fica em `courseHoursLabel` | OK | `homeCourses.js:33` `export function formatHours`; `catalogCards.js:24-28`; `git diff` vazio em `homeCourses.js`. Duração 0 vira tag ausente (decisão declarada pelo implementador, testada) |
| 15 | Troca da capa por degradê quando a imagem falha (`onError`) e hover/estados do botão | NÃO VERIFICÁVEL | só lido no código (`CatalogCard.jsx`, `onError` guarda a URL que falhou); sem navegador aqui |
| 16 | Aparência final contra o protótipo N2 (`modelos/catalogo.html`) | NÃO VERIFICÁVEL | sem navegador; conferência visual é do dono (prevista para a Fase 05) |
| 17 | Itens além do pedido: `.catalog-header`, `.catalog-title`, `.catalog-search` e `.catalog-button:disabled` (opacity 0.7), `catalog-card` com `role="listitem"`, grade `role="list"` | NÃO PEDIDO | `.catalog-header/.title/.search` previstos nas premissas (estilo da tela) e declarados no Retorno; `:disabled` e papéis ARIA não pedidos e só o `disabled` por props aparece no Retorno; inofensivos |

## Falhas e lacunas
- Nenhuma falha em critério de aceite.
- Pendência declarada e confirmada: duração 0 some como tag (em vez de "0h"); o dono decide se prefere "0h".
- `#fff` aparece no CSS fora da lista literal do critério 3 (a lista cita só `#EEF1F6`, `#D1D5DB`, `#C42D10`), mas o pedido manda fundo e texto brancos.
- Os componentes ainda não são importados por nenhuma tela (esperado nesta fase), portanto o `dist/` do build não os inclui.

## Não verificado
- Comportamento em navegador (queda de imagem, hover, quebras de coluna) e fidelidade ao protótipo N2 e ao Figma.
- Falta upload manual do frontend (só útil após a Fase 05); sem deploy VPS nem migração.
