# Retorno · Bloco 04 · Fase 02

Status: implementada

## O que foi feito
- `src/utils/loginTheme.js` (novo): exporta `LOGIN_NAVY` (#152A47), `LOGIN_WHITE` (#FFFFFF), `LOGIN_BLACK` (#000000), `safeLoginColor`, `contrastRatio`, `readableInk` e `discColors`. JavaScript puro, sem imports, sem DOM.
- `tests/frontend/loginTheme.test.mjs` (novo): 11 testes Node cobrindo constantes, ausência de React/DOM, `safeLoginColor`, `contrastRatio` (valores de referência), `readableInk` e `discColors`.
- Detalhes de decisão: `contrastRatio` passa as duas cores por `safeLoginColor(_, preto)` para nunca lançar com entrada ruim. O desvio para "maior entre branco e preto" em `readableInk` existe como pede a premissa, mas é inalcançável na prática (razão branco x razão preto = 21 sempre, então um dos dois passa de 4,5); fica como rede de segurança.

## Documentação de código
- `src/utils/loginTheme.js`: cabeçalho de módulo, JSDoc em todas as funções e constantes exportadas, comentário de "porquê" em `safeLoginColor`. Exceções: nenhuma.

## Estruturas de dados
- Estrutura: retorno de `discColors` · Chaves: `fill`, `letter` · Valores controlados: `LOGIN_WHITE` ou `LOGIN_BLACK` · Origem única de: cor do círculo e do nome do evento sobre a faixa.
- Cores da marca definidas só em `loginTheme.js` (constantes exportadas).

## Bateria de testes

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | Exporta as 7 constantes/funções, sem React nem `document`/`window` | passou | teste "constantes da marca" e "o módulo não importa React nem usa document/window" em `node --test tests/frontend/loginTheme.test.mjs` → 11 pass, 0 fail |
| 2 | `safeLoginColor`: `#abc`→`#AABBCC`, `#63bf7f`→`#63BF7F`, fallback para `null`, `""`, `"verde"`, `"#12"` | passou | testes "safeLoginColor ..." → pass |
| 3 | `contrastRatio` branco/azul-escuro entre 14 e 15; branco/verde entre 2,2 e 2,4 | passou | teste "contrastRatio bate com os valores de referência" → pass (também confere as demais razões de referência da fase) |
| 4 | `readableInk` e `discColors` com `#152A47`, `#63BF7F`, `#FFA200`, `#00E1FF` | passou | testes "readableInk escolhe..." e "discColors usa..." → pass |
| 5 | `node --test tests/frontend/*.test.mjs` e `npm run lint` | passou | `node --test tests/frontend/*.test.mjs` → 102 pass, 0 fail; `npm run lint` → 0 erros, 7 avisos `react-hooks/exhaustive-deps` já existentes em `App.jsx` e `AdminPage.jsx`; `npx eslint` nos dois arquivos novos → sem saída |

## Pendências / dúvidas
- nenhuma
- Publicação: só frontend, e nada deste módulo é usado por tela ainda (Fases 03 a 05). Não há necessidade de deploy na VPS nem de upload agora.
