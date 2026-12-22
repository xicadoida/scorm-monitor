# Bloco 04 · Fase 02: Frontend, regras de cor do login (funções puras)

Status: pendente

## Pedido
A tela de login passa a usar o estilo **E3** (faixa colorida com a cor do ambiente e corpo branco). Várias partes precisam decidir cor a partir da cor do evento: o texto do botão principal, o círculo com a inicial (evento sem logo ou sem ícone) e o nome ao lado dele. Crie essas regras como funções puras, sem React, e cubra com testes Node. As Fases 03 a 05 usam este módulo.

## Premissas
- Arquivo novo `src/utils/loginTheme.js`, no mesmo padrão de `src/utils/environmentChooser.js` (JavaScript puro, sem DOM, comentário de módulo e JSDoc nas funções públicas).
- Cores fixas da marca: azul-escuro `#152A47`, branco `#FFFFFF`, preto `#000000`. Exporte como constantes (`LOGIN_NAVY`, `LOGIN_WHITE`, `LOGIN_BLACK`).
- `safeLoginColor(value, fallback = LOGIN_NAVY)`: aceita `#RGB` ou `#RRGGBB`, em qualquer caixa, e devolve `#RRGGBB` em maiúsculas. Qualquer outra coisa (nulo, vazio, nome de cor, valor malformado) devolve o `fallback`. Motivo: `color_primary` vem do admin e pode estar vazio ou errado; o login nunca pode quebrar por isso.
- `contrastRatio(a, b)`: razão de contraste WCAG 2.x entre duas cores `#RRGGBB`. Luminância relativa com limiar `0.03928` e razão `(L maior + 0.05) / (L menor + 0.05)`.
- `readableInk(background)`: cor do texto sobre `background`. Testa nesta ordem: branco, azul-escuro, preto; devolve o primeiro com razão **≥ 4,5**. Se nenhum alcançar, devolve o maior entre branco e preto.
- `discColors(background)`: `{ fill, letter }` do círculo com inicial. `fill` é branco quando a razão do branco contra `background` for **maior ou igual** à do preto (fundo escuro), senão preto. `letter` é a outra cor. O mesmo `fill` serve de cor do nome do evento ao lado do círculo, quando ele está sobre a faixa.
- A cor do evento **nunca** é alterada pelo sistema: estas funções só escolhem a cor que fica por cima dela.
- Valores de referência (razão branco / razão preto, medidas na descrição do Bloco 04): azul-escuro 14,4 / 1,5; verde `#63BF7F` 2,3 / 9,3; laranja `#FFA200` 2,0 / 10,4; ciano `#00E1FF` 1,6 / 13,2.
- Resultados esperados de `readableInk`: `#152A47` dá branco; `#63BF7F`, `#FFA200` e `#00E1FF` dão azul-escuro `#152A47` (razão acima de 4,5 em todos). Resultado esperado de `discColors`: `#152A47` dá `fill` branco; `#63BF7F` dá `fill` preto e `letter` branco.

## Depende de
- nada

## Escopo
- Pode mexer: `src/utils/loginTheme.js` (novo), `tests/frontend/loginTheme.test.mjs` (novo).
- Não mexer: `src/pages/`, `src/components/`, `src/App.jsx`, `src/styles/theme.js`, `backend/`, `public/`.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `src/utils/loginTheme.js` exporta `LOGIN_NAVY`, `LOGIN_WHITE`, `LOGIN_BLACK`, `safeLoginColor`, `contrastRatio`, `readableInk` e `discColors`, sem importar React nem tocar `document`/`window`.
- [ ] 2. `safeLoginColor` converte `#abc` em `#AABBCC`, mantém `#63bf7f` como `#63BF7F` e devolve o `fallback` para `null`, `""`, `"verde"` e `"#12"`.
- [ ] 3. `contrastRatio('#FFFFFF', '#152A47')` fica entre 14 e 15, e `contrastRatio('#FFFFFF', '#63BF7F')` fica entre 2,2 e 2,4.
- [ ] 4. `readableInk` e `discColors` devolvem os resultados esperados das Premissas para `#152A47`, `#63BF7F`, `#FFA200` e `#00E1FF`.
- [ ] 5. `node --test tests/frontend/*.test.mjs` passa, com os testes novos de `loginTheme.test.mjs` incluídos, e `npm run lint` não tem erro novo.
