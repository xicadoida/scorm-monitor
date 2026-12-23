# Verificação · Bloco 07 · Fase 06

Veredito: APROVADO COM RESSALVAS
Contagem: OK 11 · FALHA 2 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 0

Os 6 critérios de aceite passam. As 2 FALHAS são da dica das bolinhas, que está no pedido e no Retorno mas não no checklist (por isso não reprovam). Convém corrigir antes ou junto da Fase 07, quando o componente passa a aparecer no site.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: arquivos, selo, bolinhas, nome/tipo, botões e recolher na ordem do B8 | OK | `AdminDock.jsx:116-156`; no Edge a ordem dos filhos da barra é Admin, Ambiente, Relatório, Painel admin, Recolher; ícones iguais aos de `modo-admin.html:447-449` |
| 2 | Critério 2: `#0F3B6F`/`#E63616` do tema, fundo branco, contorno azul, fonte mínima 15 px | OK | `AdminDock.jsx:7`, `AdminDock.css:42-54`; estilos computados conferem mesmo com `--lms-navy:#0f0` e `--lms-orange:#f0f` num pai; menor fonte visível 15 px (aberto, recolhido e com erro) |
| 3 | Critério 3: recolher/expandir com `aria-expanded`, clique no atual, `switching` | OK | `AdminDock.jsx:109,130-131,142,154`; no Edge: clique no atual = 0 chamadas, outros = `['switch','']`, `['switch','e1']`; pílula "Admin · Evento 0" com `false`, volta com `true`; `switching` = "Trocando…", 3 `disabled`, opacidade .55, 0 chamadas |
| 4 | Critério 4: erro só com `error`, `role="alert"`, título, detalhe, menos movimento | OK | `AdminDock.jsx:92-100`, `AdminDock.css:260-315`; aparece acima da barra (560 px), some com `error` vazio; com `reducedMotion: reduce` `animationName` = `none` na barra e no aviso |
| 5 | Critério 5: cortes de 900/560 px e nunca passar da tela | OK | `AdminDock.css:16,317-342`; 1440, 1024, 901, 900, 700, 620, 600, 580, 561, 560, 500, 360 e 320 px: barra sempre com 12 px ou mais de margem; rótulos e tipo somem em 900, texto do selo e nome somem em 560 |
| 6 | Critério 6: testes, lint, build e diff só com os arquivos novos | OK | `node --test tests/frontend/*.test.mjs`: 192 pass, 0 fail (5 do componente); `npm run lint`: 0 erros, 7 avisos em `App.jsx` e `AdminPage.jsx`; `vite build` (saída no scratchpad) OK; pelos horários de modificação, a fase só criou os 3 arquivos (além de Retorno e painel); as outras mudanças da árvore são anteriores. O build não inclui o componente (ninguém o importa); a compilação dele foi provada pelo teste e pelo Vite no navegador |
| 7 | Retorno: a dica "é deslocada para não sair da tela" | FALHA | `AdminDock.jsx:103`: `ref={keepInsideScreen}` é a mesma função sempre, então só roda quando a dica é montada. Se ela muda de bolinha já aberta, o deslocamento não é recalculado. Em 500 px, foco no 3º e mouse no 2º (nome de 50 caracteres): dica em `left: -5` (montada do zero: `left: 12`); com nome de 68 caracteres, `left: -95` |
| 8 | Pedido: nome em dica ao **focar** uma bolinha | FALHA | `AdminDock.jsx:122,134`: focar uma bolinha fora da área visível rola a faixa e o `onScroll={hideTip}` apaga a dica recém-aberta. Com Tab real: 8 ambientes em 1024 px (8º) e em 500 px (6º), e 3 ambientes em 360 px (3º): dica ausente. Até 560 px o nome não aparece na barra, então quem usa teclado fica sem ver o nome |
| 9 | Acessibilidade: `region`, `group`, `aria-label`, foco de 3 px, Esc sem efeito | OK | `AdminDock.jsx:91,121,128,146,150,154`, `AdminDock.css:31-34`; foco computado 3 px `rgb(15,59,111)`; Esc não recolhe |
| 10 | Retorno: folga da faixa, hover sem corte, largura mínima de 56 px, rolagem com 8 ambientes | OK | `AdminDock.css:83-96`; no hover sobram 2 px no topo; com 8 ambientes `scrollWidth` 448 contra `clientWidth` 357 (1024) e 242 (500) |
| 11 | Retorno: ao recolher/expandir o foco vai para o botão que desfaz | OK | `AdminDock.jsx:72-81`; no Edge o foco foi para a pílula e, com Enter, para "Recolher a barra" |
| 12 | Documentação de código | OK | `AdminDock.jsx:1-2,30,43,53-62`, `AdminDock.css:1-4`; exceção dos ícones declarada |
| 13 | Cobertura obrigatória: renderização estática | OK | `adminDock.component.test.mjs:34-83` cobre 1 e 3 ambientes, `aria-pressed`, `switching`, com e sem `error` |
| 14 | Retorno: resultados do roteiro Playwright dele | NÃO VERIFICÁVEL | O roteiro não foi versionado (o escopo permitia só 3 arquivos). Os comportamentos foram reconferidos com roteiro próprio (itens 2 a 5, 9 a 11) |
| 15 | Fidelidade visual ao B8 e convivência com as telas do site | NÃO VERIFICÁVEL | Componente ainda não montado (Fase 07); aparência final é julgamento do dono; toque em aparelho real não testado |

## Falhas e lacunas
- Dica fora da tela quando troca de bolinha sem fechar (`AdminDock.jsx:103`). Imagem: `C:\Users\Cadu\AppData\Local\Temp\claude\s\764668882865\scratchpad\v-tip-fora2.png`.
- Dica some quando o foco por teclado rola a faixa (`AdminDock.jsx:122`).
- Os 5 testes novos não pegam nenhuma das duas (são só de renderização estática) e não há teste de navegador versionado.

## Observações (não contam no veredito)
- Depois de uma troca, o foco cai no `body` porque a bolinha focada fica `disabled`.
- Em 561 px com nome de evento longo, o nome invade 1 px o botão Relatório (quase imperceptível).
- Até 560 px "Trocando…" não aparece (regra de responsivo do próprio pedido; já declarado no Retorno).

## Não verificado
- Uso dentro do App real e sobre o conteúdo das telas (só na Fase 07).
- Conferência visual do dono e toque em aparelho real.
