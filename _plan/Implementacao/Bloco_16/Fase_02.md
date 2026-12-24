# Bloco 16 · Fase 02: Frontend, componente CatalogPagination fiel ao protótipo

Status: pendente

## Pedido
Criar o componente do passador de páginas com o desenho do protótipo, sem ainda trocá-lo no `Dashboard.jsx` (Fase 03).

## Premissas
- Referência visual: `_plan/Implementacao/Bloco_05/modelos/catalogo.html` aberto em `N2 · T5 · D4 · B5` (estado inicial), com "Paginação numerada" ligado, em um catálogo com mais de 8 itens (use "Muitos" ou a lista cheia do protótipo para ter 7 páginas). Estilo base: classes `.pv-pag`, `.pv-pn`, `.pv-pn.on`, `.pv-pn:disabled` (linhas 222 a 226 do arquivo).
- Componente novo `src/components/catalog/CatalogPagination.jsx`, estilos em `src/components/catalog/catalog.css` (classes `catalog-pag`, `catalog-pag__btn`, etc.; sem estilo inline para o visual). Recebe `{ page, totalPages, onChange, color }` e usa `paginationWindow` (Fase 01). Não renderiza nada com `totalPages <= 1`.
- Desenho (medidas do protótipo base):
  - Contêiner: `display: flex`, `justify-content: flex-end`, `align-items: center`, `gap: 10px`, `flex-wrap: wrap`; `margin-top` de 24 px (a conferir contra o protótipo).
  - Botão de página: círculo de **36 px**, sem borda, fundo transparente, número em **15 px**, negrito 700, cor `var(--lms-navy)` (reserva `#0F3B6F`).
  - Página atual: fundo `var(--lms-orange)` (reserva `#E63616`), número branco, `aria-current="page"`.
  - Setas: triângulos ◀ e ▶ (caractere ou SVG simples), botão de 36 px; a do limite fica `disabled` com opacidade `.35` e cursor `not-allowed`; `aria-label="Anterior"` e `"Próxima"`.
  - Reticências: `<span aria-hidden="true">…</span>` do mesmo tamanho dos botões, sem clique.
- Acessibilidade: o conjunto fica dentro de `<nav aria-label="Paginação">`; foco visível por teclado (`:focus-visible`, contorno de 3 px amarelo `#F6C149` com 2 px de espaço, o mesmo padrão adotado na Fase 07 do Bloco 09, ou o equivalente que já exista no `catalog.css`); alvo de toque mínimo de 36 px; texto de 15 px no mínimo.
- 🤖 Cor vem da prop `color` só se o ambiente mandar uma diferente; por padrão lê as variáveis do ambiente (`--lms-navy`, `--lms-orange`). Evento e IAClube usam o mesmo componente.
- Não importar nada de `theme.js` (os estilos antigos `pagination*` saem na Fase 03).

## Depende de
- Fase 01 deste bloco.

## Escopo
- Pode mexer: `src/components/catalog/CatalogPagination.jsx` (novo), `src/components/catalog/catalog.css` (acrescentar), testes novos em `tests/frontend/`.
- Não mexer: `Dashboard.jsx`, `theme.js`, `backend/`, protótipos.

## Cobertura de testes (obrigatória, `node:test`, SSR com `renderToStaticMarkup`)
- Total 7, página 1: 1 atual (`aria-current`), reticências, 7, seta Anterior desabilitada, Próxima ativa.
- Total 9, página 5: `1 … 4 5 6 … 9`; total 7, página 4: as sete páginas, sem reticências (a regra da Fase 01 não esconde uma página sozinha); total 7, página 7: Próxima desabilitada.
- Total 1 e total 0: nada é renderizado.
- Setas com `aria-label`; reticências com `aria-hidden`; contêiner é `nav` com rótulo.
- Clicar (teste de interação com o componente ou função de callback) chama `onChange` com a página certa e não chama nas setas desabilitadas.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `CatalogPagination` existe em `src/components/catalog/` e renderiza os casos acima (testes SSR).
- [ ] 2. As medidas conferem com o protótipo: círculo de 36 px, texto de 15 px em negrito, atual preenchida, setas apagadas no limite, gap de 10 px, alinhado à direita (conferir no CSS e em captura lado a lado).
- [ ] 3. Setas com `aria-label`, `nav` com rótulo, `aria-current` na atual e foco visível por teclado.
- [ ] 4. `node --test tests/frontend/*.test.mjs`, `npm run lint` e `npm run build` passam; `Dashboard.jsx` e `theme.js` não foram alterados.

## Handoff de deploy
Só frontend, sem efeito visível até a Fase 03. **Sem deploy no VPS.** Upload manual só junto com a Fase 03.
