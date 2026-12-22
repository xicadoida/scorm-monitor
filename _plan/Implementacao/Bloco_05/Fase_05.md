# Bloco 05 · Fase 05: Frontend, aba "Cursos" no estilo N2 (IAClube e evento)

Status: pendente

## Pedido
A aba "Cursos" (`todos-cursos`) do `Dashboard.jsx`, no IAClube e nos eventos, passa a usar o estilo **N2** (tela 4 do Figma "Todos os cursos"): título com o nome do item do ambiente ("Cursos" no IAClube; no evento, o plural de `item_name`, ex.: "Módulos") na cor de destaque do ambiente, busca em pílula, grade de cartões com capa (4 colunas, 8 por página) e a paginação numerada que o site já tem.

## Premissas
- **Decisão do dono (Bloco 05):** estilo N2; ambiente de referência é o IAClube ("curso"); filtros **desligados** (não entram); paginação numerada **ligada** (a que o site já tem); ordem dos elementos: **Título, Busca, Filtros (ausente), Grade, Paginação**; cores do Figma ligadas (o `theme.js` já as tem; não alterar).
- Reaproveitar os componentes e funções da Fase 04 (`CatalogGrid`, `CatalogCard`, `buildCourseCard`, `filterByTitle`, `paginate`, `CATALOG_PER_PAGE`) e os dados novos de `GET /courses/public` da Fase 02 (`tool`, `tools`, `areas`, `profiles`, `duration_hours`, `thumbnail_url`). O frontend não calcula nada que a API já devolve.
- Em `src/pages/Dashboard.jsx`, trocar o desenho de `renderTodosCursos` e `renderCourseCard` pelos componentes N2. Pontos que **não** mudam:
  - Lógica de **Inscrever / Acessar / Inscrevendo...**: o botão do cartão continua mostrando o mesmo texto e chamando o mesmo tratador que hoje (curso matriculado = "Acessar"; não matriculado = "Inscrever"; durante a inscrição, "Inscrevendo..." e desabilitado).
  - A **etiqueta de status** de matrícula continua aparecendo **só para curso em que o aluno está matriculado** (mesmo texto e mesma lógica de hoje). Posição sugerida: dentro do corpo do cartão, acima do botão (a etiqueta do canto da capa é da ferramenta).
  - Escopo de cursos: o que a API devolve (IAClube ou evento da sessão). Nada de filtrar no cliente além da busca.
- **Nome do item (`item_name`)**: os textos da aba usam os rótulos que o `Dashboard.jsx` já tira de `buildItemLabels(event?.item_name)` (`itemPlural`, `itemSingularLower`): IAClube vale "Curso"; evento vale o `item_name` dele (ex.: "Módulo"). Nada de "curso" fixo no código da aba.
  - Título: `{itemPlural}` ("Cursos" / "Módulos"), **sem** o sufixo " do {nome do evento}" que a tela atual tem. Motivo: o protótipo aprovado (N2, ambiente evento) mostra só o plural do item, e o nome do evento já aparece no cabeçalho e na logo. Fácil de reverter.
  - Busca: placeholder `Pesquise o {itemSingularLower}` ("Pesquise o curso" / "Pesquise o módulo").
- **Busca**: por título, sem diferenciar maiúsculas nem acentos (usa `filterByTitle`), substituindo o `includes` com `toLowerCase` do memo `availablePublicCourses`; trocar a busca volta para a página 1. Busca no cliente, sem chamada nova à API.
- **Ordem da lista (já existe, manter)**: o memo `availablePublicCourses` ordena por prioridade: primeiro os cursos em que o aluno ainda não está inscrito, depois os em andamento, por último os concluídos (`getPublicPriority`). Manter essa ordem; só trocar o filtro por `filterByTitle` e a paginação por `paginate`/`CATALOG_PER_PAGE`.
- **Paginação**: 8 por página, **fixos** (`CATALOG_PER_PAGE`). `getCoursesPerPage`, `COLUMNS_4_BREAKPOINT`, o estado `coursesPerPage` e o efeito de `resize` só servem a esta aba: remover os quatro, junto com o `setPublicPage(1)` do resize. Conferir com busca no arquivo antes de apagar. Reaproveitar o `renderPagination` e o `paginationWrapper` existentes, sem redesenhar; aparece só quando `totalPages > 1`.
- **Estado vazio**: sem nenhum item na API, "Nenhum {itemSingularLower} disponível no momento."; busca sem resultado, "Nenhum {itemSingularLower} encontrado." (ex.: "Nenhum módulo encontrado."). Texto 15 px ou maior, na cor de texto do site.
- Espaço de 36 px entre a linha título+busca e a grade (o estilo está na Fase 04). Texto com no mínimo 15 px.
- Home do IAClube e home do evento, aba "Início"/"Meus Cursos", cabeçalho do curso e Navbar **não mudam** nesta fase. O `renderCourseCard` antigo continua existindo, porque "Meus Cursos" ainda o usa; só a chamada de `todos-cursos` sai dele.
- **Cabeçalho do Figma (E1) no `Navbar.jsx`: fora desta fase e deste bloco.** Os protótipos dos Blocos 05 a 08 desenham o cabeçalho de 109 px (logo, abas de 20 px, Montserrat), mas ele vale para o site inteiro (home, Conta, evento, celular), nenhum bloco o planeja e trocá-lo aqui misturaria duas entregas. Esta fase usa o `Navbar` como está. Fica como pendência do dono: um bloco próprio para o cabeçalho.
- Sem mudança de backend. Publicação: frontend exige build e upload manual (`dist/assets/` e `dist/index.html`) **depois** do deploy do backend da Fase 02 (sem ele os cartões saem sem capa e sem tags, mas não quebram).

## Depende de
- Fase 02 (dados do catálogo em `GET /courses/public`) e Fase 04 (componentes N2).

## Escopo
- Pode mexer: `src/pages/Dashboard.jsx` (só a aba `todos-cursos` e o que for usado exclusivamente por ela: `renderTodosCursos`, `availablePublicCourses`, `publicTotalPages`, `pagePublicCourses`, `coursesPerPage` e o `resize`), `src/utils/catalogCards.js` e `src/components/catalog/` (ajustes pequenos que a integração exigir), `tests/frontend/` (testes das funções puras e, se existir padrão, do navegador).
- Não mexer: `backend/`, `src/styles/theme.js`, `src/components/Navbar.jsx`, `src/components/home/`, `src/utils/homeCourses.js` (a não ser leitura), `public/`.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. A aba `todos-cursos` renderiza título `{itemPlural}` (cor `var(--lms-orange)`; "Cursos" no IAClube, plural do `item_name` no evento), campo de busca `Pesquise o {itemSingularLower}` e a grade de `CatalogGrid`, com 8 cartões por página e a paginação existente quando há mais de 8 cursos (conferir no código de `renderTodosCursos` e em um teste com 9 ou mais cursos).
- [ ] 2. O botão do cartão segue a lógica antiga: "Acessar" para curso matriculado, "Inscrever" para não matriculado e "Inscrevendo..." desabilitado durante a inscrição; a etiqueta de status aparece só no curso matriculado (conferir no código e/ou em teste).
- [ ] 3. A busca filtra por título sem diferenciar maiúsculas e acentos, volta à página 1 ao digitar, e mostra "Nenhum {item} encontrado." quando nada bate; sem itens na API mostra "Nenhum {item} disponível no momento.", com o `item_name` do evento nos dois textos (teste das funções puras e conferência no código). A ordem por prioridade (não inscritos, em andamento, concluídos) continua valendo.
- [ ] 4. `getCoursesPerPage`, `COLUMNS_4_BREAKPOINT`, `coursesPerPage` e o efeito de `resize` foram removidos (ou mantidos só se outro trecho os usa); nenhum texto novo da aba tem fonte menor que 15 px.
- [ ] 5. `npm run lint`, `node --test tests/frontend/*.test.mjs` e `npm run build` passam; o bundle gerado não aponta para `127.0.0.1:8000`; `git diff` não toca `backend/`, `theme.js`, `Navbar.jsx` nem `src/components/home/`.
