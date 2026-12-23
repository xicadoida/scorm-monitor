# Retorno · Bloco 07 · Fase 06

Status: implementada

## O que foi feito
- `src/components/AdminDock.jsx` (novo): dock B8 aberto e recolhido, dica das bolinhas, aviso de erro, callbacks `onSwitch`, `onOpenReport`, `onOpenAdmin`. Ícones SVG copiados do protótipo (seta em SVG no lugar do caractere).
- `src/components/AdminDock.css` (novo): medidas e cores do B8; cortes de 900 e 560 px; menos movimento.
- `tests/frontend/adminDock.component.test.mjs` (novo): 5 testes.
- Ajustes menores sobre o protótipo:
  - a dica é desenhada fora da faixa rolável (dentro dela seria cortada) e é deslocada para não sair da tela;
  - a faixa das bolinhas ganhou folga vertical (8 px com margem -4 px) para o hover não ser cortado, e largura mínima de 56 px;
  - ao recolher ou expandir, o foco vai para o botão que desfaz a ação;
  - contorno de foco em `--admin-azul` (mesmo padrão do login, sobre fundo claro).

## Documentação de código
- `AdminDock.jsx` (cabeçalho, docstrings, comentários de porquê) e `AdminDock.css` · exceções: ícones SVG sem docstring (internos, o nome diz o que são).

## Estruturas de dados
- Nenhuma nova. Consome a saída de `buildAdminDockEnvironments` e `buildSwitchErrorView`.

## Bateria de testes (um item por linha do checklist)

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | Arquivos e elementos na ordem do B8 | passou | `node --test tests/frontend/adminDock.component.test.mjs` → 1 e 3 ambientes OK; capturas 1440 px conferidas |
| 2 | Cores do tema, fundo branco, fonte mínima 15 px | passou | teste de `font-size` no CSS e de `--admin-azul:#0F3B6F;--admin-vermelho:#E63616` no HTML; sem `--lms-navy`/`--lms-orange` |
| 3 | Recolher/expandir, clique no atual, `switching` | passou | roteiro Playwright (Edge sem janela): `aria-expanded` false/true, clique no atual → 0 chamadas, outro → `['switch','e0']`, 3 bolinhas `:disabled`; "Trocando…" no teste estático |
| 4 | Erro só com `error`, `role="alert"`, menos movimento | passou | teste estático; no navegador com `reducedMotion: reduce` → `animationName` = `none` na barra e no aviso |
| 5 | Cortes 900/560 px e largura máxima | passou | 1440, 1024, 900, 500, 360 px com 2 e 8 eventos: barra sempre dentro da tela (12 px de margem); em 900 os rótulos somem, em 500 somem selo e nome; 8 ambientes rolam |
| 6 | Testes, lint, build, diff | passou | `node --test tests/frontend/*.test.mjs` → 192 pass, 0 fail; `npm run lint` → 0 erros, 7 avisos antigos em `App.jsx` e `AdminPage.jsx`; `npm run build` → built; `git status` → desta fase só os três arquivos novos |

O roteiro Playwright ficou fora do repositório (o escopo só permite os três arquivos), no scratchpad da sessão; usou `playwright-core` do cache do npx. Único erro de console: um 404 de recurso estático na página de teste, não investigado.

## Pendências / dúvidas
- O componente ainda não é usado por nenhuma tela: nada muda no site até a Fase 07. Sem deploy no VPS; upload manual do frontend só junto com a Fase 07.
- A árvore tem alterações de fases anteriores do Bloco 07 sem commit.
- Comportamento herdado do protótipo, para o dono avaliar: a faixa de bolinhas não mostra barra de rolagem (com muitos eventos, só toque, trackpad, Shift + roda ou Tab); em telas de 360 px sobra pouco espaço para as bolinhas (cerca de uma e meia visível).
- Até 560 px o "Trocando…" some junto com o nome (regra da fase); resta a opacidade das bolinhas.
