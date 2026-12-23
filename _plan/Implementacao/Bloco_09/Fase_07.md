# Bloco 09 · Fase 07: Acertos no catálogo que a home herdaria (hover do evento, carregando e erro)

Status: pendente

## Pedido
Corrigir três defeitos do padrão N2 (abas Cursos e Trilhas) que a home passa a usar, para ela não herdá-los. Muda também as duas abas; **o dono autorizou em 23/12/2026 (D2, "pode corrigir")**.

## Premissas
- **Hover do botão:** em ambiente de evento com cor secundária verde, o botão do cartão vira **vermelho fixo** (`#c42d10`) ao passar o mouse, em `src/components/catalog/catalog.css`. Deve escurecer a cor do próprio ambiente (por exemplo, `filter: brightness()`).
- **Aba Cursos sem estado de carregamento e de erro:** enquanto carrega ou quando a lista falha, mostra "Nenhum {item} disponível no momento." (texto de `src/utils/catalogCards.js`; a aba Trilhas já tem "Carregando trilhas...", em `Dashboard.jsx`). Deve mostrar "Carregando cursos..." e uma mensagem de erro com saída, como a aba Trilhas já faz.
- **Foco por teclado:** o botão do cartão e os links usam o contorno padrão do navegador; usar o contorno amarelo de 3 px da home.
- Cada correção com seu teste; `CatalogCard` e `CatalogTrackCard` mantêm as props atuais.

## Depende de
- Fases 03 e 04 deste bloco (para os estados de aviso serem os mesmos).

## Escopo
- Pode mexer: `src/components/catalog/catalog.css`, a parte da aba Cursos em `src/pages/Dashboard.jsx`, testes.
- Não mexer: `backend/`, `Navbar.jsx`, a home, as telas de trilha (`TrackDetail`).

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Num evento com secundária verde, o hover do botão do cartão escurece o verde (não fica vermelho), e no IAClube continua como antes.
- [ ] 2. Na aba Cursos, "Carregando cursos..." aparece enquanto carrega e uma mensagem de erro com "Tentar de novo" aparece quando a lista falha; "Nenhum {item} disponível" só aparece quando a lista chega vazia.
- [ ] 3. O botão e os links do catálogo têm contorno de foco visível por teclado.
- [ ] 4. `npm run lint` e `node --test tests/frontend/*.test.mjs` passam, e os testes de navegador que tocam as abas Cursos e Trilhas continuam verdes.

## Handoff de deploy
- Só frontend: upload manual de `dist/assets/` e `dist/index.html`. Nada é publicado sem autorização.
