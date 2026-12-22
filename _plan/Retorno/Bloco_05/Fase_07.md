# Retorno · Bloco 05 · Fase 07

Status: implementada

## O que foi feito
- `src/utils/titleBreak.js` (novo): `breakTitle(text, { baseLimit = 25, maxLimit = 35 } = {})`, puro (sem React nem DOM), devolve `string[]`. Port direto de `quebra()` do `catalogo.html`: quebra gulosa de 25 com o espaço de quebra contando; se passar de 2 linhas, tenta 2, 3, ... linhas com limite de 26 até 35; se nada couber, fica com a quebra de 25; depois balanceia por programação dinâmica (mínimo da soma dos quadrados dos tamanhos); palavra maior que o limite fica sozinha. Entrada vazia, só espaços ou não texto devolve `[]`; espaços repetidos viram um só.
- `tests/frontend/titleBreak.test.mjs` (novo): 14 testes (`node:test`). Os dois últimos leem `_plan/Implementacao/Bloco_05/modelos/catalogo.html` (DADOS e `quebra()`, executada em `node:vm`) e pulam com aviso se o protótipo não existir (`_plan/` é ignorado pelo git).

## Documentação de código
- Cabeçalho de módulo e JSDoc de `breakTitle` (regras, parâmetros, retorno); comentários do porquê nas funções internas de custo · exceções: nenhuma (`wrap`, `lineLength` e `cost` são internas, só comentário).

## Estruturas de dados
- Nenhuma estrutura persistida. `breakTitle` devolve lista de linhas; limites 25 e 35 são parâmetros com padrão. Origem única do texto: o título recebido.

## Bateria de testes

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | `breakTitle` puro, devolve linhas, quatro regras | passou | leitura do arquivo (sem import de React/DOM) + testes de 25/26 caracteres, espaço de quebra, 2/3 linhas, sem encaixe, balanceamento, palavra gigante → todos OK |
| 2 | Testes cobrem a seção de cobertura e a suíte passa | passou | `node --test tests/frontend/*.test.mjs` → pass 155, fail 0 (após ajuste de 1 teste meu; 14 são de `titleBreak`) |
| 3 | Mesmo resultado que `quebra()` do protótipo (80 cursos e 52 trilhas, 132 títulos) | passou | teste "breakTitle dá o mesmo resultado que quebra()" → OK, `deepEqual` título a título; propriedade "sem perder palavras, dentro do limite, linhas <= quebra de 25" nos 132 títulos → OK |
| 4 | Lint, build e diff só nos dois arquivos | passou | `npm run lint` → 0 erros (7 avisos antigos, fora do escopo); `npm run build` → built; `git status` fora de `_plan/` → só os 2 arquivos novos |

## Pendências / dúvidas
- Trilhas do protótipo são 52 (o texto da fase fala em "trilhas do protótipo" sem número); cursos são 80, conforme pedido.
- Fase 04 deve renderizar as linhas (ex.: `<br>` entre elas) no `h3`; este utilitário não faz isso.
- Sem deploy VPS; upload manual do frontend só junto com as Fases 05 e 06.
