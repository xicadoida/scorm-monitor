# Bloco 16 · Fase 01: Frontend, regra da janela de páginas (função pura)

Status: pendente

## Pedido
O protótipo não mostra todas as páginas: mostra a primeira, a última e a atual com uma vizinha de cada lado, com reticências nos buracos (`1 2 … 7`). Criar essa regra como função pura e testada, para o componente (Fase 02) só desenhar.

## Premissas
- Nova função `paginationWindow(totalPages, currentPage)` em `src/utils/catalogCards.js` (ao lado de `paginate`, sem React nem DOM). Devolve uma lista na ordem de exibição; cada item é um número de página ou o texto `'ellipsis'`.
- Regra (igual à função `janela` do protótipo `Bloco_05/modelos/catalogo.html`): entram a página 1, a última, a atual, a anterior e a seguinte (só as que existem). Entre duas páginas escolhidas: se faltar **exatamente uma** página, ela aparece (sem reticências); se faltarem **duas ou mais**, entra `'ellipsis'`.
- Exemplos obrigatórios: total 7, atual 1 → `[1, 2, 'ellipsis', 7]`; total 7, atual 4 → `[1, 2, 3, 4, 5, 6, 7]`; total 7, atual 7 → `[1, 'ellipsis', 6, 7]`; total 5, atual 3 → `[1, 2, 3, 4, 5]`; total 2 → `[1, 2]`; total 1 → `[1]`.
- 🤖 Exemplos de total 7 (atual 4) e total 8 (atual 5) corrigidos em 24/12/2026: contrariavam a regra e o protótipo, que valem.
- Resiliência: `currentPage` fora da faixa é limitado a `1..totalPages`; `totalPages` menor que 1 ou inválido vira 1.
- `paginate`, `CATALOG_PER_PAGE` e o resto do arquivo não mudam.

## Depende de
- nada (Bloco 05 Fase 04 já entregou `catalogCards.js`).

## Escopo
- Pode mexer: `src/utils/catalogCards.js` (só acrescentar a função), `tests/frontend/` (testes novos ou o arquivo de testes de `catalogCards`).
- Não mexer: componentes, `Dashboard.jsx`, `theme.js`, `backend/`.

## Cobertura de testes (obrigatória, `node:test`)
- Os seis exemplos acima, mais total 8 com atual 2 (`[1, 2, 3, 'ellipsis', 8]`) e total 8 com atual 5 (`[1, 'ellipsis', 4, 5, 6, 7, 8]`).
- Valores inválidos: atual 0, atual maior que o total, total 0, total ausente.
- A lista nunca repete página nem tem duas `'ellipsis'` seguidas.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `paginationWindow` existe em `src/utils/catalogCards.js`, é pura e devolve exatamente os exemplos da fase.
- [ ] 2. Os testes cobrem os casos acima e `node --test tests/frontend/*.test.mjs` passa.
- [ ] 3. `npm run lint` e `npm run build` passam e o diff só toca `catalogCards.js` e os testes.

## Handoff de deploy
Só frontend, sem efeito visível. **Sem deploy no VPS e sem upload** por esta fase; o upload manual vem junto com a Fase 03.
