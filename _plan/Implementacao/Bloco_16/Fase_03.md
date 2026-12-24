# Bloco 16 · Fase 03: Frontend, trocar o passador nas abas Cursos e Trilhas e conferir contra o protótipo

Status: pendente

## Pedido
Usar o `CatalogPagination` nas duas abas que paginam cartões (Cursos e Trilhas) e provar, lado a lado, que o resultado se parece com o protótipo.

## Premissas
- Em `src/pages/Dashboard.jsx`, `renderPagination(currentPage, total, onChange)` passa a devolver `<CatalogPagination page={currentPage} totalPages={total} onChange={onChange} />` (ou os dois pontos de chamada, abas `todos-cursos` e `trilhas`, usam o componente direto). A regra "só aparece com mais de uma página" continua; a aba Trilhas continua escondendo a paginação quando há mensagem de vazio.
- 🤖 **Minha jornada também troca** (atualizado em 24/12/2026): `src/pages/Journey.jsx` recebe `renderPagination` do `Dashboard.jsx` nas abas Trilhas e Cursos dela. Manter a função `renderPagination` devolvendo o `CatalogPagination`, para as telas da jornada mudarem junto, sem outra alteração nelas. Conferir que continuam paginando e atualizar os testes da jornada que dependam do passador antigo. Nenhuma outra parte da jornada muda.
- Remover o que ficou sem uso: os estilos `paginationWrapper`, `paginationButton`, `paginationButtonActive` e `paginationArrow` de `src/styles/theme.js` e seus `import`s no `Dashboard.jsx`. **Conferir por busca no repositório** (`src/` e `tests/`) antes de apagar; se algum arquivo ainda usar, manter só o que for usado e registrar no Retorno.
- Dado o contrato de dados e o `paginate` de 8 por página: nada muda.
- O dock do administrador reserva altura no pé da página para não cobrir a paginação (comentário na linha ~67 do `Dashboard.jsx`): conferir que continua valendo com o novo alinhamento à direita.
- **Conferência visual contra o protótipo** (parte da entrega, no Retorno): captura de `Bloco_05/modelos/catalogo.html` em `N2 · T5 · D4 · B5` e da tela real, em 1280, 1024 e 500 px, com pelo menos 7 páginas (use dados simulados no navegador de teste, sem tocar a API real). Comparar: tamanho do círculo, cores, setas, reticências, alinhamento à direita, espaçamento até a grade.
- Evento: o mesmo componente aparece na aba Cursos do evento, com as cores do ambiente (conferir com um evento de cores definidas).
- Regressão: `tests/frontend` que citam a paginação antiga (`‹`, `›`, `paginationButton`) são atualizados; nenhum teste é removido sem substituto.

## Depende de
- Fase 02 deste bloco. Bloco 05 Fases 05 e 06 (abas já existentes).

## Escopo
- Pode mexer: `src/pages/Dashboard.jsx` (só a paginação e os imports), `src/styles/theme.js` (só remover os estilos sem uso), testes em `tests/frontend/` que cobrem a paginação, `_plan/Retorno/Bloco_16/Fase_03.md` com as capturas.
- Não mexer: `backend/`, `public/scorm/`, cartões, busca, filtros, regras de `paginate`, protótipos.

## Cobertura de testes (obrigatória)
- SSR: aba Cursos com mais de 8 cursos mostra o `CatalogPagination` (nav, janela com reticências) e com até 8 não mostra; o mesmo na aba Trilhas.
- Interação (`*.browser.mjs`, playwright-core + Edge, API simulada): clicar em uma página, na seta Próxima e na última muda os cartões e a página atual; mudar a busca volta à página 1; teclado (Tab e Enter) alcança os botões.
- Regressão: `appHistory.browser.mjs` e `switchEvent.browser.mjs` seguem passando.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. As abas Cursos e Trilhas usam `CatalogPagination`; o passador antigo (todas as páginas, setas ‹ ›, borda cinza) não aparece mais (busca no código e captura).
- [ ] 2. Captura da tela real e do protótipo lado a lado, em 1280, 1024 e 500 px, mostra o mesmo desenho: círculo vermelho/laranja do ambiente na atual, números azul-marinho em negrito, setas apagadas no limite, janela com reticências, alinhado à direita; diferenças de cor do ambiente estão explicadas no Retorno.
- [ ] 3. Sem rolagem horizontal em 1280, 1024 e 500 px; texto de no mínimo 15 px; foco visível; dock do administrador não cobre a paginação.
- [ ] 4. `node --test tests/frontend/*.test.mjs`, `npm run lint` e `npm run build` passam; `theme.js` não tem mais estilo de paginação sem uso.

## Handoff de deploy
Só frontend, sem backend: gerar o build com `VITE_API_URL=https://api.iaclube.help` (conferir que o bundle não aponta para `127.0.0.1:8000`) e **upload manual** de `dist/assets/` e depois `dist/index.html` na Hostinger, preservando SCORM e `.htaccess`. Sem deploy no VPS. O implementador não publica nada.
