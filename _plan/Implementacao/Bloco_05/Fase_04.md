# Bloco 05 · Fase 04: Frontend, componentes do N2 (cartão de curso, cartão de trilha T5, grade, filtros D4 e busca B5)

Status: pendente de **reimplementação**. Existe uma primeira versão em 7087d15 (`CatalogCard.jsx`, `CatalogGrid.jsx`, `catalog.css`, `src/utils/catalogCards.js`, `tests/frontend/catalogCards.test.mjs`) escrita com o planejamento antigo (cartão de trilha igual ao de curso, três tags, sem filtros). Não presumir que ela está certa: esta fase diz o que fica, o que muda e o que é novo. Decisões de 22/12/2026 em `decisao.md`.

## Modo revisão (reexecução do Bloco 05, 22/12/2026)
Esta fase já tem código. O dono pediu uma **revisão**, não uma reescrita:
1. Confira cada item de Pedido, Premissas e Checklist contra o código atual (e contra `decisao.md`, seção "Decisões de 22/12/2026").
2. Implemente **só o que falta ou diverge**. Não apague nem reescreva o que já cumpre; os testes existentes têm de continuar verdes.
3. O `Retorno` começa com **uma linha**: `Fase revisada: tudo ok, nada a implementar.` **ou** `Fase revisada: faltavam coisas; implementado: <lista curta>.` Depois, só o necessário (arquivos, bateria, pendências).

## Pedido
Criar/ajustar os componentes visuais do estilo **N2** ("Cartão com capa") para as telas "Todos os cursos" (tela 4 do Figma) e "Todas as trilhas" (tela 5): cartão de curso, cartão de trilha **T5**, grade, menus de filtro **D4** (Área e Perfil) e busca **B5** (lupa que abre), mais as funções puras que montam o que o cartão mostra. Esta fase **não** liga nada ao `Dashboard.jsx` (Fases 05 e 06): os componentes recebem tudo por props.

## Estado atual do código e o que muda
| Peça | Já existe (7087d15) | O que muda | Novo |
|---|---|---|---|
| `CatalogGrid` e grade em `catalog.css` (4/2/1 colunas, gap 24, 8 por página) | sim | conferir; manter | |
| `CatalogCard` (capa 120 px, etiqueta na capa, 3 tags, botão) | sim, com a etiqueta branca da capa e as tags em pílula | **curso: sem etiqueta alguma** (nem a ferramenta na capa, nem tags). **Trilha: capa com insígnias (código da trilha e "N cursos"), caminho T5 e uma única etiqueta de área** | variante trilha T5 |
| `buildCourseCard` | devolve `label` (ferramenta) e `tags` (área, perfil, horas) | devolve só `{ key, title, imageUrl, areas, profiles }` (listas completas, para os filtros); sem `label` nem `tags` | |
| `buildTrackCard` | `label` = código, `tags` = área, perfil, "N cursos" | devolve `{ key, title, code, coursesLabel, area, areas, profiles, pathCount }`; `area` = a área única da trilha (ver Fase 08) | |
| `filterByTitle`, `paginate`, `catalogEmptyMessage`, `CATALOG_PER_PAGE` | sim | manter | |
| Quebra de título | não | o título do cartão usa `breakTitle` (Fase 07) | |
| Menus D4 e busca B5 | não | | componentes novos e funções de filtragem |

## Premissas
Protótipo de referência visual: `_plan/Implementacao/Bloco_05/modelos/catalogo.html` aberto em `N2 · T5 · D4 · B5` (é o estado inicial dele), com os interruptores "Cores do Figma" e "Paginação numerada" ligados e os outros desligados.

- **Título da tela**: 24 px, peso 800, cor `var(--lms-orange)`. **Busca B5** e **filtros D4** ficam na mesma linha do título (item "Filtros" da ordem fica vazio, como no protótipo). O espaço entre essa linha e a grade é de **36 px**. No celular os menus D4 descem para uma linha própria.
- **Grade**: `repeat(4, minmax(0, 1fr))`, `gap: 24px`; 2 colunas até 1099 px; 1 coluna até 560 px; **8 cartões por página**, fixos.
- **Cartão (base)**: fundo branco, `border-radius: 20px`, sombra `0 2px 10px rgba(21, 42, 71, .12)`, `overflow: hidden`; capa de 120 px (imagem `thumbnail_url` com `object-fit: cover`; sem imagem, ou se falhar, degradê 135° de `var(--lms-navy)` para `var(--lms-orange)`); corpo com padding `16px 18px 18px`; título 17 px, peso 800, navy; botão em pílula laranja (padding `8px 18px`, 15 px, negrito, hover `#C42D10`), texto e clique por props.
- **Cartão de curso**: capa sem etiqueta, corpo com título (quebrado por `breakTitle`) e botão. **Nenhuma etiqueta** (ferramenta, área, perfil, horas). A etiqueta de status de matrícula da aba Cursos (Fase 05) é outra coisa e continua só para curso matriculado.
- **Cartão de trilha T5 "Caminho com área"**:
  - Capa: degradê navy→laranja; insígnia branca com o **código da trilha** (T1, T2...) e insígnia com "N cursos" (singular "1 curso"); **caminho de pontos** (um ponto por curso, ligados por linha; a última bolinha maior e branca), mostrando no máximo 8 pontos (o número escrito é o real; 1 curso = só a bandeira/bolinha final, 2 = ponto e final). O caminho ocupa no máximo **2/3 da largura** do cartão, começando a **18 px** da borda esquerda. Sem números, sem degraus (trilha não impõe ordem).
  - Corpo: título e, na **mesma linha do botão "Acessar"**, uma **única etiqueta de área** no **canto inferior esquerdo** (o botão fica à direita). Cor da etiqueta: **um pouco mais escura que o fundo da página** (o protótipo mistura o fundo da página com 10% do azul para a pílula ser visível); fonte 15 px, peso 600, texto navy. **Sem etiqueta de perfil e sem etiqueta de quantidade.** Sem área definida: o espaço da etiqueta fica vazio (botão continua à direita).
  - Para o desenho exato (distâncias, raios, cor) usar `catalogo.html` (T5) como referência; T0 a T4 não são implementados.
- **Quebra do título**: o `h3` do cartão recebe as linhas de `breakTitle` (Fase 07), renderizadas como linhas separadas (sem `dangerouslySetInnerHTML`; usar um elemento por linha ou `<br />` entre trechos de texto).
- **Filtros D4**: dois menus em pílula com ícone de funil, **Área** e **Perfil**, ao lado da busca; painel em cartão com título, inicial da área ou bolinha do perfil, resumo e **contagem de itens por opção**; "Limpar filtros" ao lado quando houver filtro. Sem área escolhida, o menu Perfil lista os perfis **agrupados por área**; escolher um perfil marca também a área dele; trocar de área limpa o perfil que não pertence a ela; Escape e clique fora fecham o painel. Componente controlado por props (`options`, `value`, `onChange`) para valer nas duas telas; as contagens vêm de uma função pura.
- **Busca B5**: botão redondo com lupa que se abre em caixa de texto ao clicar; fica **aberta enquanto houver texto**; fecha vazia ao perder o foco. Componente controlado (`value`, `onChange`, `placeholder`). Mantém a busca por título (sem diferenciar maiúsculas e acentos).
- Funções puras novas em `src/utils/catalogFilters.js` (testáveis com Node, sem React): `applyCatalogFilters(cards, { area, profile })`, `countByOption(cards, filtros)` (contagem por área e por perfil considerando o outro filtro já escolhido) e `groupProfilesByArea(opcoes)`. Os dados de "perfil pertence a qual área" vêm da API (Fase 08); estas funções não inventam o vínculo.
- **Texto com no mínimo 15 px** em tudo do N2 (regra do dono). Fonte `var(--lms-font)`; cores `var(--lms-navy)` e `var(--lms-orange)` (mais `#F2F2F2` de fundo das telas do catálogo, `#D1D5DB`, `#C42D10` e a mistura da etiqueta de área); **não** alterar `theme.js`, não criar outras cores de marca.
- A paginação numerada é a que o site já tem (`renderPagination`); esta fase não a redesenha.

## Depende de
- **Fase 07** (utilitário `breakTitle`). A **Fase 08** é necessária para os dados reais de área única da trilha e do vínculo perfil-área (os componentes funcionam com dados de teste sem ela).

## Escopo
- Pode mexer: `src/components/catalog/` (`CatalogCard.jsx`, `CatalogGrid.jsx`, `catalog.css`, novos `CatalogTrackCard.jsx` se separar, `CatalogFilters.jsx`, `CatalogSearch.jsx`), `src/utils/catalogCards.js`, `src/utils/catalogFilters.js` (novo), `tests/frontend/catalogCards.test.mjs`, `tests/frontend/catalogFilters.test.mjs` (novo).
- Não mexer: `src/pages/Dashboard.jsx`, `src/App.jsx`, `src/styles/theme.js`, `backend/`, `public/`, protótipos em `_plan/`.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `buildCourseCard` não devolve `label` nem `tags`; o cartão de curso não renderiza nenhuma etiqueta (conferir em `CatalogCard.jsx` e no teste) e mostra capa (imagem ou degradê), título quebrado por `breakTitle` e o botão por props.
- [ ] 2. O cartão de trilha T5 tem insígnias de código e "N cursos" na capa, caminho de pontos (máximo 8, último ponto maior e branco) limitado a 2/3 da largura a partir de 18 px, e **uma única etiqueta de área** no canto inferior esquerdo, alinhada ao botão "Acessar", em cor um pouco mais escura que o fundo da página; sem etiqueta de perfil nem de quantidade (conferir em `catalog.css`/JSX e comparando com `catalogo.html` em N2 · T5).
- [ ] 3. `applyCatalogFilters`, `countByOption` e `groupProfilesByArea` têm teste (área só, perfil só, os dois, perfil marca a área, trocar de área limpa o perfil, contagens, sem filtro devolve tudo, itens sem área/perfil) e `node --test tests/frontend/*.test.mjs` passa.
- [ ] 4. `CatalogFilters` (D4) e `CatalogSearch` (B5) existem como componentes controlados, com o comportamento descrito (painel com contagens, perfis agrupados por área, "Limpar filtros", Escape/clique fora fecham, lupa abre e fica aberta com texto).
- [ ] 5. `CATALOG_PER_PAGE` vale 8; a grade tem 4/2/1 colunas (1099 e 560 px) e `gap: 24px`; nenhum `font-size` abaixo de 15px; sem hexadecimal de marca fora da lista da premissa.
- [ ] 6. `npm run lint` e `npm run build` passam; `git diff` não toca `Dashboard.jsx`, `App.jsx`, `theme.js` nem `backend/`.

## Handoff de deploy
Só frontend. **Não precisa de deploy no VPS.** Precisa de build e upload manual do frontend (`dist/assets/` e `dist/index.html`) quando as Fases 05 e 06 estiverem prontas; esta fase sozinha não muda a tela.
