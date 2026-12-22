# Bloco 05 · Fase 07: Frontend, quebra dinâmica do título dos cartões (utilitário puro e testado)

Status: pendente (fase nova, criada em 22/12/2026). Não existe código ainda; a referência é a função `quebra()` de `modelos/catalogo.html`.

## Pedido
Criar um utilitário JavaScript puro que decide onde quebrar o título dos cartões do N2 (curso e trilha), seguindo a regra do dono, para os cartões ficarem preferencialmente com **2 linhas** de título e linhas de tamanho parecido.

## Premissas
- Regra (decisão do dono, ver `decisao.md`):
  1. Limite de **25 caracteres por linha**, espaços incluídos; ao passar, a linha volta ao espaço anterior. O espaço onde a linha quebra conta (só a última linha não tem espaço no fim). Exemplo do dono: uma primeira linha que dava 26 caracteres com o espaço final tem de mandar a última palavra para a linha de baixo.
  2. O esforço é fechar em **2 linhas**. Se a quebra de 25 der mais de 2, tenta 2 linhas deixando cada linha crescer **até 35**; não cabendo, tenta 3 linhas com até 35; e assim por diante (4 só se nada mais couber). Se nada couber, fica com a quebra de 25.
  3. **Balanceamento:** com o número de linhas e o limite já definidos, escolher as quebras para as linhas ficarem com tamanho parecido (minimiza a soma dos quadrados dos tamanhos; programação dinâmica), evitando uma palavra solta na última linha.
  4. Palavra maior que o limite fica sozinha na linha, sem hífen.
- Arquivo novo `src/utils/titleBreak.js` (dois espaços, camelCase), sem React nem DOM, exportando `breakTitle(text, { baseLimit = 25, maxLimit = 35 } = {})` que devolve **`string[]` (linhas)**, nunca HTML. Entrada vazia, só espaços ou não texto devolve `[]`; espaços repetidos viram um só. O componente renderiza as linhas (Fase 04); o utilitário não conhece o cartão.
- Port direto da `quebra()` do protótipo (mesma lógica de `envolver(L)`, escalada de n e L e a programação dinâmica), mas devolvendo lista em vez de `<br>`. O protótipo é a referência de comportamento: o teste deve usar títulos reais de `courses_merge.json`/`trails.json` e comparar com o que o protótipo produz.
- Onde é usado: `CatalogCard` (curso) e o cartão de trilha T5 (Fase 04), no `h3`. Não aplicar em outros títulos do site.
- Não depende de backend.

## Depende de
- Nada (a Fase 04 usa este utilitário).

## Escopo
- Pode mexer: `src/utils/titleBreak.js` (novo), `tests/frontend/titleBreak.test.mjs` (novo).
- Não mexer: componentes, `Dashboard.jsx`, `backend/`, `theme.js`, protótipos em `_plan/`.

## Cobertura de testes (obrigatória, `node:test`)
- Título curto (uma linha), título exatamente com 25 e com 26 caracteres (a palavra final vai para a linha de baixo), espaço de quebra contando no limite.
- Título que dá 3 linhas a 25 e fecha em 2 com limite até 35; que só fecha em 3 com até 35; que não cabe e fica na quebra de 25.
- Balanceamento: caso com palavra solta na última linha (como o do cartão T5 apontado pelo dono) passa a ter linhas de tamanho parecido.
- Palavra maior que o limite sozinha na linha; entrada vazia, espaços repetidos, acentos e valor não texto.
- Nenhuma linha passa do limite escolhido, exceto palavra única maior que ele; juntar as linhas com espaço devolve o título original (sem perder palavras).
- Todos os títulos de curso e de trilha do protótipo: propriedade acima vale e o número de linhas nunca é maior que o da quebra simples de 25.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `src/utils/titleBreak.js` exporta `breakTitle` puro (sem React/DOM) que devolve lista de linhas, com as quatro regras da premissa.
- [ ] 2. `tests/frontend/titleBreak.test.mjs` cobre todos os casos da seção de cobertura e `node --test tests/frontend/*.test.mjs` passa.
- [ ] 3. Para os títulos reais (80 cursos e as trilhas do protótipo), `breakTitle` dá o mesmo resultado que `quebra()` do `catalogo.html` (conferência por script ou amostra documentada no relatório).
- [ ] 4. `npm run lint` e `npm run build` passam e o diff só toca os dois arquivos novos.

## Handoff de deploy
Só frontend, sem efeito visível até a Fase 04 usar o utilitário. **Não precisa de deploy no VPS.** Upload manual do frontend (`dist/assets/` e `dist/index.html`) só junto com as Fases 05 e 06.
