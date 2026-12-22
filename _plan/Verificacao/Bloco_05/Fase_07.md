# Verificação · Bloco 05 · Fase 07

Veredito: APROVADO
Contagem: OK 12 · FALHA 0 · NÃO VERIFICÁVEL 0 · NÃO PEDIDO 0

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | C1: `src/utils/titleBreak.js` exporta `breakTitle` puro, sem React/DOM, devolvendo `string[]` | OK | `titleBreak.js:16` `export function breakTitle(text, { baseLimit = 25, maxLimit = 35 } = {})`; sem imports; retorna `[]`/arrays de strings |
| 2 | C1: regra 1, limite 25 com o espaço de quebra contando | OK | `wrap()` soma `+ (index < total - 1 ? 1 : 0)`; testes "25 caracteres", "26 caracteres", "espaço onde a linha quebra conta" passam |
| 3 | C1: regra 2, escalada 2 linhas até 35, depois 3..., senão quebra de 25 | OK | laço `search:` (linhas 41-50); testes "fecha em 2 linhas...", "só fecha em 3", "nada cabe fica com 25" passam |
| 4 | C1: regra 3, balanceamento por programação dinâmica (soma dos quadrados) | OK | `cost` = `length * length`, tabelas `best`/`cut`; teste "balanceia" passa |
| 5 | C1: regra 4, palavra maior que o limite sozinha, sem hífen | OK | `cost` aceita linha de 1 palavra; teste "palavra maior que o limite" passa |
| 6 | C1: entrada vazia/só espaços/não texto devolve `[]`; espaços repetidos viram um só | OK | linhas 17-20 (`typeof`, `split(/\s+/).filter(Boolean)`); testes passam |
| 7 | C2: testes cobrem todos os casos da seção de cobertura | OK | `tests/frontend/titleBreak.test.mjs`: 14 testes; cada item da cobertura tem teste correspondente, inclusive propriedades nos 132 títulos do protótipo |
| 8 | C2: `node --test tests/frontend/*.test.mjs` passa | OK | `tests 155, pass 155, fail 0`; arquivo isolado: `pass 14, skipped 0` (protótipo presente, testes de protótipo executaram) |
| 9 | C3: mesmo resultado que `quebra()` do `catalogo.html` em todos os títulos | OK | teste "mesmo resultado" executa a `quebra()` real do protótipo via `node:vm` e compara com `deepEqual` título a título (80 cursos + trilhas); leitura lado a lado: lógica de `envolver`, escalada e DP idênticas (`catalogo.html:390-416`) |
| 10 | C4: `npm run lint` | OK | `0 errors, 7 warnings` (antigos, fora do escopo) |
| 11 | C4: `npm run build` | OK | `built in 867ms` |
| 12 | C4: diff só toca os dois arquivos novos | OK | `git status --short` fora de `_plan/`: só `?? src/utils/titleBreak.js` e `?? tests/frontend/titleBreak.test.mjs` |

## Falhas e lacunas
- Nenhuma FALHA.
- Observação: os testes 13 e 14 dependem de `_plan/.../catalogo.html`, que o git ignora; sem ele pulam (skip declarado). O exemplo de palavra solta do teste de balanceamento é próprio, não o do cartão T5 do dono (mesmo caminho de código).

## Não verificado
- Uso no cartão (Fase 04) e efeito visual: fora desta fase. Sem deploy VPS; upload manual do frontend só junto com as Fases 05 e 06.
