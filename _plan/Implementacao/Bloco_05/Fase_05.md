# Bloco 05 · Fase 05: Frontend, aba "Cursos" no estilo N2 (IAClube e evento)

Status: pendente de **reimplementação/ajuste**. Uma primeira versão da aba existe em 7087d15 (`renderTodosCursos` com `CatalogGrid`, busca sem acento, ordem por prioridade, `item_name`). Ela segue o planejamento antigo (cartão com etiquetas, sem filtros, busca em pílula fixa). Não presumir que está certa; ver "Estado atual e o que muda".

## Modo revisão (reexecução do Bloco 05, 22/12/2026)
Esta fase já tem código. O dono pediu uma **revisão**, não uma reescrita:
1. Confira cada item de Pedido, Premissas e Checklist contra o código atual (e contra `decisao.md`, seção "Decisões de 22/12/2026").
2. Implemente **só o que falta ou diverge**. Não apague nem reescreva o que já cumpre; os testes existentes têm de continuar verdes.
3. O `Retorno` começa com **uma linha**: `Fase revisada: tudo ok, nada a implementar.` **ou** `Fase revisada: faltavam coisas; implementado: <lista curta>.` Depois, só o necessário (arquivos, bateria, pendências).

## Pedido
A aba "Cursos" (`todos-cursos`) do `Dashboard.jsx`, no IAClube e nos eventos, passa a usar o estilo **N2** (tela 4 do Figma "Todos os cursos"): título com o nome do item do ambiente ("Cursos" no IAClube; no evento, o plural de `item_name`, ex.: "Módulos") na cor de destaque do ambiente, **busca B5 (lupa que abre) e filtros D4 (menus Área e Perfil) na linha do título**, grade de cartões de curso com capa **sem nenhuma etiqueta** (4 colunas, 8 por página) e a paginação numerada que o site já tem.

## Estado atual e o que muda
- **Já existe (7087d15):** `renderTodosCursos` usa `CatalogGrid`/`CatalogCard`, `filterByTitle`, `paginate`, `catalogEmptyMessage`, título pelo `item_name`, estados vazios, ordem por prioridade; `getCoursesPerPage` e afins foram removidos (conferir).
- **Muda:** busca em pílula fixa vira **B5**; cartão passa a vir **sem etiqueta** (a ferramenta na capa e as tags saem; efeito da Fase 04); título do cartão com a quebra dinâmica (Fase 07).
- **Novo:** filtros **D4 Área e Perfil** (revoga a decisão antiga "filtros desligados"), estado dos filtros na página, contagem por opção, "Limpar filtros", e o estado vazio por filtro.

## Premissas
- **Decisão do dono (Bloco 05):** estilo N2; ambiente de referência é o IAClube ("curso"); **revisada em 22/12/2026:** filtros **D4 (Área e Perfil)** e busca **B5** entram (as duas telas); cartões de curso **sem etiqueta alguma**; paginação numerada **ligada** (a que o site já tem); cores do Figma ligadas (o `theme.js` já as tem; não alterar); ordem: Título, Busca B5 e Filtros D4 na mesma linha, Grade, Paginação.
- Reaproveitar os componentes e funções da Fase 04 (`CatalogGrid`, `CatalogCard`, `buildCourseCard`, `filterByTitle`, `paginate`, `CATALOG_PER_PAGE`) e os dados novos de `GET /courses/public` da Fase 02 (`tool`, `tools`, `areas`, `profiles`, `duration_hours`, `thumbnail_url`). O frontend não calcula nada que a API já devolve.
- Em `src/pages/Dashboard.jsx`, trocar o desenho de `renderTodosCursos` e `renderCourseCard` pelos componentes N2. Pontos que **não** mudam:
  - Lógica de **Inscrever / Acessar / Inscrevendo...**: o botão do cartão continua mostrando o mesmo texto e chamando o mesmo tratador que hoje (curso matriculado = "Acessar"; não matriculado = "Inscrever"; durante a inscrição, "Inscrevendo..." e desabilitado).
  - A **etiqueta de status** de matrícula continua aparecendo **só para curso em que o aluno está matriculado** (mesmo texto e mesma lógica de hoje). Posição sugerida: dentro do corpo do cartão, acima do botão (a capa do curso não tem etiqueta).
  - Escopo de cursos: o que a API devolve (IAClube ou evento da sessão). Nada de filtrar no cliente além da busca.
- **Nome do item (`item_name`)**: os textos da aba usam os rótulos que o `Dashboard.jsx` já tira de `buildItemLabels(event?.item_name)` (`itemPlural`, `itemSingularLower`): IAClube vale "Curso"; evento vale o `item_name` dele (ex.: "Módulo"). Nada de "curso" fixo no código da aba.
  - Título: `{itemPlural}` ("Cursos" / "Módulos"), **sem** o sufixo " do {nome do evento}" que a tela atual tem. Motivo: o protótipo aprovado (N2, ambiente evento) mostra só o plural do item, e o nome do evento já aparece no cabeçalho e na logo. Fácil de reverter.
  - Busca: placeholder `Pesquise o {itemSingularLower}` ("Pesquise o curso" / "Pesquise o módulo").
- **Busca B5**: componente `CatalogSearch` da Fase 04; por título, sem diferenciar maiúsculas nem acentos (usa `filterByTitle`), substituindo o `includes` com `toLowerCase` do memo `availablePublicCourses`; trocar a busca volta para a página 1. Busca no cliente, sem chamada nova à API.
- **Filtros D4**: `CatalogFilters` da Fase 04 com as opções de Área e Perfil. Cada curso traz `areas` e `profiles` (nomes) de `GET /courses/public` (Fases 02 e 08); o vínculo perfil-área e a lista de opções vêm da Fase 08. Filtrar no cliente com `applyCatalogFilters` **depois** da busca por título e **antes** da paginação; mudar área, perfil ou busca volta para a página 1. O estado dos filtros (área, perfil) fica no `Dashboard.jsx`, separado do estado da aba Trilhas (cada tela tem os seus). Área e perfil **não** entram em URL. **Ambiente de evento:** o evento usa o mesmo componente; se o curso do evento não tem área/perfil, o menu mostra só as opções que existem e a contagem fica zerada; é provisório (o protótipo usa os mesmos dados nos dois ambientes) e vira pergunta ao dono.
- **Cartão de curso:** sem etiqueta alguma; apenas título, a etiqueta de status de matrícula (abaixo) e o botão.
- **Ordem da lista (já existe, manter)**: o memo `availablePublicCourses` ordena por prioridade: primeiro os cursos em que o aluno ainda não está inscrito, depois os em andamento, por último os concluídos (`getPublicPriority`). Manter essa ordem; só trocar o filtro por `filterByTitle` e a paginação por `paginate`/`CATALOG_PER_PAGE`.
- **Paginação**: 8 por página, **fixos** (`CATALOG_PER_PAGE`). `getCoursesPerPage`, `COLUMNS_4_BREAKPOINT`, o estado `coursesPerPage` e o efeito de `resize` só servem a esta aba: remover os quatro, junto com o `setPublicPage(1)` do resize. Conferir com busca no arquivo antes de apagar. Reaproveitar o `renderPagination` e o `paginationWrapper` existentes, sem redesenhar; aparece só quando `totalPages > 1`.
- **Estado vazio**: sem nenhum item na API, "Nenhum {itemSingularLower} disponível no momento."; busca ou filtro sem resultado, "Nenhum {itemSingularLower} encontrado." (ex.: "Nenhum módulo encontrado."; vale também quando só os filtros zeram a lista). Texto 15 px ou maior, na cor de texto do site.
- Espaço de 36 px entre a linha título+busca+filtros e a grade (o estilo está na Fase 04). Texto com no mínimo 15 px.
- Home do IAClube e home do evento, aba "Início"/"Meus Cursos", cabeçalho do curso e Navbar **não mudam** nesta fase. O `renderCourseCard` antigo continua existindo, porque "Meus Cursos" ainda o usa; só a chamada de `todos-cursos` sai dele.
- **Cabeçalho do Figma (E1) no `Navbar.jsx`: fora desta fase e deste bloco.** Os protótipos dos Blocos 05 a 08 desenham o cabeçalho de 109 px (logo, abas de 20 px, Montserrat), mas ele vale para o site inteiro (home, Conta, evento, celular), nenhum bloco o planeja e trocá-lo aqui misturaria duas entregas. Esta fase usa o `Navbar` como está. Fica como pendência do dono: um bloco próprio para o cabeçalho.
- Sem mudança de backend nesta fase. Publicação: frontend exige build e upload manual (`dist/assets/` e `dist/index.html`) **depois** do deploy do backend das Fases 02 e 08 (sem eles os cartões saem sem capa e os filtros ficam vazios, mas nada quebra).

## Fundo da página: #F2F2F2 (configuração padrão do protótipo)
O protótipo `catalogo.html` abre com fundo `#F2F2F2` (`--page`). Nesta tela o fundo da página passa a ser `#F2F2F2` em vez do `#EEF1F6` do `pageBackground` de `theme.js`. Aplicar **só** na aba Cursos (`todos-cursos`), por um estilo local no `Dashboard.jsx` que sobrescreve o `background` do contêiner da página enquanto essa aba estiver ativa (as outras abas e telas não mudam; `theme.js` não é alterado). A etiqueta de área do cartão de trilha (Fase 04) mistura 10% de navy com esse fundo. Conferir no verificador: o contêiner da aba tem `#F2F2F2` e as demais abas continuam com `#EEF1F6`.

## Depende de
- Fase 02 (dados do catálogo em `GET /courses/public`), Fase 04 (componentes N2, D4 e B5), Fase 07 (quebra de título) e Fase 08 (dados de área e perfil para os filtros).

## Escopo
- Pode mexer: `src/pages/Dashboard.jsx` (só a aba `todos-cursos` e o que for usado exclusivamente por ela: `renderTodosCursos`, `availablePublicCourses`, `publicTotalPages`, `pagePublicCourses`, `coursesPerPage` e o `resize`), `src/utils/catalogCards.js` e `src/components/catalog/` (ajustes pequenos que a integração exigir), `tests/frontend/` (testes das funções puras e, se existir padrão, do navegador), `src/utils/catalogFilters.js` (ajustes).
- Não mexer: `backend/`, `src/styles/theme.js`, `src/components/Navbar.jsx`, `src/components/home/`, `src/utils/homeCourses.js` (a não ser leitura), `public/`.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. A aba `todos-cursos` renderiza título `{itemPlural}` (cor `var(--lms-orange)`; "Cursos" no IAClube, plural do `item_name` no evento), busca B5 (placeholder `Pesquise o {itemSingularLower}`), filtros D4 Área e Perfil e a grade de `CatalogGrid`, com 8 cartões por página e a paginação existente quando há mais de 8 cursos (conferir no código de `renderTodosCursos` e em um teste com 9 ou mais cursos).
- [ ] 2. O botão do cartão segue a lógica antiga: "Acessar" para curso matriculado, "Inscrever" para não matriculado e "Inscrevendo..." desabilitado durante a inscrição; a etiqueta de status aparece só no curso matriculado (conferir no código e/ou em teste).
- [ ] 3. A busca filtra por título sem diferenciar maiúsculas e acentos, volta à página 1 ao digitar, e mostra "Nenhum {item} encontrado." quando nada bate; sem itens na API mostra "Nenhum {item} disponível no momento.", com o `item_name` do evento nos dois textos (teste das funções puras e conferência no código). A ordem por prioridade (não inscritos, em andamento, concluídos) continua valendo.
- [ ] 3b. Filtros D4: escolher área e/ou perfil reduz a lista (aplicado depois da busca, antes da paginação), contagens por opção batem com a lista, "Limpar filtros" restaura tudo, e o cartão de curso **não** mostra nenhuma etiqueta de ferramenta, área, perfil ou horas (conferir no código e em teste das funções puras).
- [ ] 4. `getCoursesPerPage`, `COLUMNS_4_BREAKPOINT`, `coursesPerPage` e o efeito de `resize` foram removidos (ou mantidos só se outro trecho os usa); nenhum texto novo da aba tem fonte menor que 15 px.
- [ ] 5. `npm run lint`, `node --test tests/frontend/*.test.mjs` e `npm run build` passam; o bundle gerado não aponta para `127.0.0.1:8000`; `git diff` não toca `backend/`, `theme.js`, `Navbar.jsx` nem `src/components/home/`.

## Handoff de deploy
**Só frontend** nesta fase: build e upload manual de `dist/assets/` em `public_html/assets/` e depois de `dist/index.html`. O deploy no VPS das Fases 02 e 08 precisa ter ido **antes**. Nada é publicado sem autorização do dono.
