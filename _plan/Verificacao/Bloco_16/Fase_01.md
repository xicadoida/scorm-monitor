# Verificação · Bloco 16 · Fase 01

Veredito: APROVADO
Contagem: OK 9 · FALHA 0 · NÃO VERIFICÁVEL 0 · NÃO PEDIDO 0

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: `paginationWindow` existe, é pura e devolve os exemplos da fase | OK | `src/utils/catalogCards.js:138-152` (sem React, DOM ou estado); chamada direta: 7/1, 7/4, 7/7, 5/3, total 2, total 1, 8/2 e 8/5 iguais à fase |
| 2 | Critério 2: testes cobrem os casos e a suíte passa | OK | `tests/frontend/catalogCards.test.mjs:179-229` (exemplos, atual 0 e acima do total, total 0 e ausente, sem repetição nem reticências seguidas); `node --test tests/frontend/*.test.mjs` → 378 testes, 378 passaram |
| 3 | Critério 3: lint e build passam; diff só toca `catalogCards.js` e os testes | OK | `npm run lint` → 0 erros, 6 avisos em `App.jsx` e `AdminPage.jsx` (não tocados); `npm run build` (saída em pasta temporária) → concluído; `git diff --stat -- src tests backend public` → só os dois arquivos, 79 inserções |
| 4 | Premissas: regra da janela e resiliência | OK | `catalogCards.js:139-151`; 7/0 e 7/-4 = 7/1, 7/99 = 7/7, total 0, -3, `'x'` ou ausente → `[1]` |
| 5 | Retorno: `paginate`, `CATALOG_PER_PAGE` e o resto não mudaram | OK | `git diff` do arquivo só tem linhas acrescentadas depois de `paginate` |
| 6 | Retorno: seguiu o protótipo, 20100 combinações sem diferença | OK | função `janela` extraída de `Bloco_05/modelos/catalogo.html:482-490` e comparada (total 1 a 200): 0 diferenças |
| 7 | Retorno: dois exemplos originais contradiziam a regra | OK | `git diff` da `Fase_01.md`: os antigos 7/4 e 8/5 pediam reticências num buraco de uma página, contra a regra (inalterada) e o protótipo. A fase e os testes previstos na Fase 02 já foram corrigidos; a pendência do Retorno está resolvida |
| 8 | Retorno: bundle aponta para a API publicada | OK | build próprio: `assets/app-*.js` contém `api.iaclube.help`; nenhum `.js` contém `127.0.0.1:8000` |
| 9 | Documentação de código; nenhuma lógica alterada além do pedido | OK | JSDoc em `catalogCards.js:128-137`; comentários do teste explicam o porquê |

## Falhas e lacunas
- Nenhuma.

## Não verificado
- Nada dos critérios. Os `*.browser.mjs` não foram rodados: `grep` mostra que nenhuma tela usa `paginationWindow` ainda.
