# Bloco 05 · Fase 05: Frontend, aba "Cursos" no estilo N2 (IAClube e evento)

Status: pendente

## Pedido
A aba "Cursos" (`todos-cursos`) do `Dashboard.jsx`, no IAClube e nos eventos, passa a usar o estilo **N2** (tela 4 do Figma "Todos os cursos"): título "Cursos" na cor de destaque do ambiente, busca em pílula, grade de cartões com capa (4 colunas, 8 por página) e a paginação numerada que o site já tem.

## Premissas
- **Decisão do dono (Bloco 05):** estilo N2; ambiente de referência é o IAClube ("curso"); filtros **desligados** (não entram); paginação numerada **ligada** (a que o site já tem); ordem dos elementos: **Título, Busca, Filtros (ausente), Grade, Paginação**; cores do Figma ligadas (o `theme.js` já as tem; não alterar).
- Reaproveitar os componentes e funções da Fase 04 (`CatalogGrid`, `CatalogCard`, `buildCourseCard`, `filterByTitle`, `paginate`, `CATALOG_PER_PAGE`) e os dados novos de `GET /courses/public` da Fase 02 (`tool`, `tools`, `areas`, `profiles`, `duration_hours`, `thumbnail_url`). O frontend não calcula nada que a API já devolve.
- Em `src/pages/Dashboard.jsx`, trocar o desenho de `renderTodosCursos` e `renderCourseCard` pelos componentes N2. Pontos que **não** mudam:
  - Lógica de **Inscrever / Acessar / Inscrevendo...**: o botão do cartão continua mostrando o mesmo texto e chamando o mesmo tratador que hoje (curso matriculado = "Acessar"; não matriculado = "Inscrever"; durante a inscrição, "Inscrevendo..." e desabilitado).
  - A **etiqueta de status** de matrícula continua aparecendo **só para curso em que o aluno está matriculado** (mesmo texto e mesma lógica de hoje). Posição sugerida: dentro do corpo do cartão, acima do botão (a etiqueta do canto da capa é da ferramenta).
  - Escopo de cursos: o que a API devolve (IAClube ou evento da sessão). Nada de filtrar no cliente além da busca.
- **Busca**: campo "Pesquise o curso", por título, sem diferenciar maiúsculas nem acentos (usa `filterByTitle`), substituindo a busca atual; trocar a busca volta para a página 1. Busca no cliente, sem chamada nova à API.
- **Paginação**: 8 por página, **fixos** (a função `getCoursesPerPage` e a constante do ponto de corte de 4 colunas deixam de ser usadas nesta aba: remover se não houver outro uso; se houver, manter). Reaproveitar o `renderPagination` e o `paginationWrapper` existentes, sem redesenhar; aparece só quando `totalPages > 1`.
- **Estado vazio**: sem nenhum curso, "Nenhum curso disponível no momento."; busca sem resultado, "Nenhum curso encontrado." (texto 15 px ou maior, na cor de texto do site).
- Espaço de 36 px entre a linha título+busca e a grade (o estilo está na Fase 04). Texto com no mínimo 15 px.
- Home do IAClube e home do evento, aba "Início"/"Meus Cursos", cabeçalho do curso e Navbar **não mudam** nesta fase.
- Sem mudança de backend. Publicação: frontend exige build e upload manual (`dist/assets/` e `dist/index.html`) **depois** do deploy do backend da Fase 02 (sem ele os cartões saem sem capa e sem tags, mas não quebram).

## Depende de
- Fase 02 (dados do catálogo em `GET /courses/public`) e Fase 04 (componentes N2).

## Escopo
- Pode mexer: `src/pages/Dashboard.jsx` (só a aba `todos-cursos` e o que for usado exclusivamente por ela), `src/utils/catalogCards.js` e `src/components/catalog/` (ajustes pequenos que a integração exigir), `tests/frontend/` (testes das funções puras e, se existir padrão, do navegador).
- Não mexer: `backend/`, `src/styles/theme.js`, `src/components/Navbar.jsx`, `src/components/home/`, `src/utils/homeCourses.js` (a não ser leitura), `public/`.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. A aba `todos-cursos` renderiza título "Cursos" (cor `var(--lms-orange)`), campo de busca "Pesquise o curso" e a grade de `CatalogGrid`, com 8 cartões por página e a paginação existente quando há mais de 8 cursos (conferir no código de `renderTodosCursos` e em um teste com 9 ou mais cursos).
- [ ] 2. O botão do cartão segue a lógica antiga: "Acessar" para curso matriculado, "Inscrever" para não matriculado e "Inscrevendo..." desabilitado durante a inscrição; a etiqueta de status aparece só no curso matriculado (conferir no código e/ou em teste).
- [ ] 3. A busca filtra por título sem diferenciar maiúsculas e acentos, volta à página 1 ao digitar, e mostra "Nenhum curso encontrado." quando nada bate; sem cursos na API mostra "Nenhum curso disponível no momento." (teste das funções puras e conferência no código).
- [ ] 4. `getCoursesPerPage` e o ponto de corte antigo de 4 colunas não são mais usados nesta aba (removidos, ou mantidos só se outro trecho os usa); nenhum texto novo da aba tem fonte menor que 15 px.
- [ ] 5. `npm run lint`, `node --test tests/frontend/*.test.mjs` e `npm run build` passam; o bundle gerado não aponta para `127.0.0.1:8000`; `git diff` não toca `backend/`, `theme.js`, `Navbar.jsx` nem `src/components/home/`.
