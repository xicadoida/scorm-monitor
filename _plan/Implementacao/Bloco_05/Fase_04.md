# Bloco 05 · Fase 04: Frontend, cartão e grade do estilo N2 (componentes reutilizáveis)

Status: pendente

## Pedido
Criar os componentes visuais do estilo **N2** ("Cartão com capa"), escolhido no Bloco 05 para as telas "Todos os cursos" (tela 4 do Figma) e "Todas as trilhas" (tela 5): o cartão, a grade de cartões e as funções puras que montam o que o cartão mostra. Esta fase **não** liga nada ao `Dashboard.jsx`: os componentes recebem tudo por props e ficam prontos para as Fases 05 e 06.

## Premissas
- Estilo N2 (decidido pelo dono; protótipo em `_plan/Implementacao/Bloco_05/modelos/catalogo.html`, estilo N2, como referência visual):
  - **Título da tela**: 24 px, peso 800, cor `var(--lms-orange)`. **Busca**: pílula de 300 px de largura (padding `12px 20px`, borda 1px `#D1D5DB`, fundo branco, texto 15 px). Título e busca na mesma linha; o espaço entre essa linha e a grade é de **36 px**.
  - **Grade**: `grid-template-columns: repeat(4, minmax(0, 1fr))`, `gap: 24px`; **2 colunas até 1099 px** de largura e **1 coluna até 560 px**. **8 cartões por página**, sempre (não varia mais com a largura).
  - **Cartão**: fundo branco, `border-radius: 20px`, sombra `0 2px 10px rgba(21, 42, 71, .12)`, `overflow: hidden`.
    - **Capa** de 120 px de altura: imagem `thumbnail_url` com `object-fit: cover`; sem imagem (ou se ela falhar ao carregar), degradê de 135° de `var(--lms-navy)` para `var(--lms-orange)`. **Etiqueta** branca no canto da capa (superior esquerdo) com o texto da etiqueta (ferramenta do curso; `code` da trilha), 15 px, peso 800, cor navy, fundo branco em pílula; some se não houver texto.
    - **Corpo**: padding `16px 18px 18px`, `gap: 6px`. Título 17 px, peso 800, cor `var(--lms-navy)`. **Tags** em pílula (fundo `#EEF1F6`, texto navy, 15 px, peso 600), no máximo 3, na ordem recebida; tag vazia não aparece. Região livre para o rodapé (botão) passado por props.
    - **Botão**: pílula laranja (`var(--lms-orange)`, texto branco, padding `8px 18px`, 15 px, negrito), hover `#C42D10`. O texto do botão e o clique vêm por props.
- **Texto da interface com no mínimo 15 px** (regra do dono): nenhum texto do N2 abaixo disso.
- Fonte: `var(--lms-font)` (já definida em `src/styles/lmsFont.css`, usada pela home do IAClube); as cores do evento chegam por `--lms-navy` e `--lms-orange`, definidas em `App.jsx`. **Não** criar cores novas, **não** alterar `src/styles/theme.js` (já está nas cores do Figma).
- Arquivos novos em `src/components/catalog/`: `CatalogCard.jsx`, `CatalogGrid.jsx`, `catalog.css` (inclui as media queries da grade). Estilo em CSS (não inline) porque a grade precisa de media queries.
- Funções puras em `src/utils/catalogCards.js` (dois espaços, camelCase), exportando:
  - `CATALOG_PER_PAGE = 8`.
  - `buildCourseCard(course)`: devolve `{ key, title, label, imageUrl, tags }`. `label` = `course.tool` ou, se vazio, o primeiro de `course.tools`. `tags` = `[primeira área de course.areas, primeiro perfil de course.profiles, formatHours(course.duration_hours)]` descartando vazios (reaproveitar `formatHours` de `src/utils/homeCourses.js`; se ele não for exportado ou tiver outra forma, exportar sem mudar o comportamento atual). Campos ausentes (resposta antiga da API) não podem causar erro.
  - `buildTrackCard(track)`: `{ key, title: track.name, label: track.code, imageUrl: null, tags }` com tags = `[primeira área, primeiro perfil, "N cursos"]` (singular "1 curso").
  - `filterByTitle(cards, query)`: filtra por título sem diferenciar maiúsculas nem acentos; consulta vazia devolve tudo.
  - `paginate(items, page, perPage = CATALOG_PER_PAGE)`: devolve `{ items, page, totalPages }`, com `page` limitada ao intervalo válido (mínimo 1; `totalPages` mínimo 1).
- A **paginação numerada** continua sendo a que o site já tem (`renderPagination` em `Dashboard.jsx`); esta fase não a redesenha nem a move. **Filtros não entram** no N2 (decisão do dono).
- Esta fase não toca o `Dashboard.jsx` nem a navegação: se um componente precisar ser testado visualmente, isso é da Fase 05.

## Depende de
- Nada (dados vêm por props). A Fase 02 só é necessária para os campos reais chegarem ao cartão (Fase 05).

## Escopo
- Pode mexer: `src/components/catalog/` (novo: `CatalogCard.jsx`, `CatalogGrid.jsx`, `catalog.css`), `src/utils/catalogCards.js` (novo), `src/utils/homeCourses.js` (só para exportar `formatHours`, se preciso), `tests/frontend/catalogCards.test.mjs` (novo).
- Não mexer: `src/pages/Dashboard.jsx`, `src/App.jsx`, `src/styles/theme.js`, `backend/`, `public/`, protótipos em `_plan/`.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `tests/frontend/catalogCards.test.mjs` cobre `buildCourseCard`, `buildTrackCard`, `filterByTitle` e `paginate` (incluindo campos ausentes, curso sem ferramenta, trilha com 1 curso, busca sem acento e página fora do intervalo) e `node --test tests/frontend/*.test.mjs` passa.
- [ ] 2. `CATALOG_PER_PAGE` vale 8, e a grade em `catalog.css` define 4 colunas, 2 colunas até 1099 px, 1 coluna até 560 px, `gap: 24px` (conferir no arquivo).
- [ ] 3. Em `catalog.css` e nos componentes novos, nenhum `font-size` é menor que 15px e as cores vêm de `var(--lms-navy)` e `var(--lms-orange)` (mais `#EEF1F6`, `#D1D5DB` e `#C42D10`), sem outro hexadecimal de marca.
- [ ] 4. `CatalogCard` mostra capa com imagem quando há `imageUrl` e degradê navy→laranja quando não há (ou a imagem falha), etiqueta só quando há `label`, no máximo 3 tags e o botão recebido por props.
- [ ] 5. `npm run lint` e `npm run build` passam, e `git diff` não toca `Dashboard.jsx`, `App.jsx`, `theme.js` nem `backend/`.
