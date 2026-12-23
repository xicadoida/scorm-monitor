# Verificação · Bloco 07 · Fase 05

Veredito: APROVADO
Contagem: OK 9 · FALHA 0 · NÃO VERIFICÁVEL 0 · NÃO PEDIDO 0

Testes, lint e build rodados de novo. Build feito fora de `dist/`.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Exporta as duas funções, sem React nem DOM, reaproveitando os utilitários | OK | `src/utils/adminDock.js:41` e `:78`; imports `:4-7` (`theme.js` e `loginTheme.js` não importam nada); busca por `react\|document\|window\|fetch(\|localStorage` sem ocorrência |
| 2 | Lista: IAClube primeiro, filtro e ordem de `buildEnvironmentOptions`, `current`, slug fora da lista | OK | `adminDock.js:42-70`; sonda própria com slug fora da lista devolveu o item extra atual no fim |
| 3 | Nome, tipo, inicial, ícone e cor de cada item; IAClube com `colors.navy` | OK | `adminDock.js:15-25` e `:42-50`; `src/styles/theme.js:2` (`#0F3B6F`); sonda: `' #abc '` vira `#AABBCC`, sem cor vira `#0F3B6F` |
| 4 | `buildSwitchErrorView`, inclusive mensagem só com espaços | OK | `adminDock.js:78-81`; `tests/frontend/adminDock.test.mjs:107-121` |
| 5 | Testes cobrem a seção de cobertura e a suíte passa | OK | `adminDock.test.mjs` 11/11; `node --test tests/frontend/*.test.mjs` 187/187 |
| 6 | A fase toca só os dois arquivos novos | OK | os dois são `??`; `git diff --quiet HEAD` sem diferença em `switchEvent.js`, `environmentChooser.js`, `environmentSwitcher.js` e `App.jsx`; as demais mudanças em `src/` são anteriores (horário até 23:13, contra 23:18 do módulo) |
| 7 | Lint e build | OK | `npm run lint` 0 erros, 7 avisos (`App.jsx`, `AdminPage.jsx`); `vite build` ok |
| 8 | Bundle com `api.iaclube.help` e sem `127.0.0.1:8000` | OK | busca na saída do build |
| 9 | Documentação do que foi criado | OK | cabeçalho `adminDock.js:1-2`; docstrings `:15`, `:28-40`, `:73-77` |

## Falhas e lacunas
- Nenhuma nos critérios.
- Para a Fase 06/07: no item extra (slug fora da lista) o nome é o slug, como o pedido manda. O `Dashboard.jsx:212` usa hoje `event.name || event.slug`. Se o dock for montado antes de `GET /events` responder, o evento atual aparece pelo slug e sem ícone.

## Não verificado
- Efeito visível: o módulo ainda não é usado por nenhuma tela. Sem deploy VPS; upload manual do frontend só junto com a Fase 07.
