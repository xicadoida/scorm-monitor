# Verificação · Bloco 07 · Fase 07

Veredito: APROVADO COM RESSALVAS
Contagem: OK 13 · FALHA 0 · NÃO VERIFICÁVEL 1 · NÃO PEDIDO 0

Os 7 critérios de aceite passam. Substitui o veredito anterior: a falha da paginação coberta pelo aviso de erro foi corrigida (item 7).

Verificação própria: Vite meu na porta 5299 (encerrado ao fim), Edge sem janela com o `playwright-core` do cache do npx (nada instalado), API fictícia. Build fora de `dist/`.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: dock só com `isAdmin`; select, "Ver relatório do professor" e alerta antigos fora | OK | `Dashboard.jsx:1003-1016`; renderização estática de 5 abas, IAClube e evento: admin com dock e espaço de 96 px, aluno sem os dois; nenhum caso com select, texto antigo ou `role="alert"`. Igual no navegador |
| 2 | Critério 2: clique troca pelo slug, ignora o atual, "Trocando…", falha mantém o ambiente com a mensagem | OK | `Dashboard.jsx:226-237`, sem mudança no `git diff`; atual = 0 pedidos; corpo `event_slug` "test" na ida e `null` na volta; durante a troca "Trocando…" e bolinhas desabilitadas; 403 mantém o ambiente com a mensagem de `requestEventSwitch`. Até 560 px o texto "Trocando…" não aparece (`AdminDock.css:338-341`, Fase 06) |
| 3 | Critério 3: botões chamam os callbacks; dock só no dashboard | OK | `appHistory.browser.mjs`: 6 `PASS`, sem dock no relatório, painel e player; só `Dashboard.jsx` importa `AdminDock` |
| 4 | Critério 4: testes de navegador atualizados; testes Node passam | OK | `node --test tests/frontend/*.test.mjs`: 192/192 em 5 de 6 execuções (ver Observações); `switchEvent.browser.mjs` passou 3 vezes; sem `selectOption` nem select `Ambiente` |
| 5 | Critério 5: espaço no fim só para admin | OK | `Dashboard.jsx:61,1005`; fim da rolagem de 1440x800 a 320x568, todas as abas, IAClube e evento: nada abaixo do topo do dock; aluno sem o espaço |
| 6 | Critério 6: lint, build, bundle, arquivos proibidos | OK | `npm run lint` 0 erros, 7 avisos (`App.jsx`, `AdminPage.jsx`); build ok, 0 `127.0.0.1:8000`, mesmos nomes de assets do `dist/` atual; `App.jsx`, `backend/`, `public/` sem mudança. `Navbar.jsx` modificado é da Fase 04 (data de 22/12 23:11) |
| 7 | Critério 7: com o aviso aberto, paginação clicável em 1440 e 360 px | OK | `AdminDock.jsx:79-89,116`; clique real em "›" nas duas larguras, IAClube e evento, também com aviso longo e dock recolhido; espaço 175 px (1440) e 217 px (360), 0 de 7 botões cobertos; forçando 96 px, 7 de 7 cobertos |
| 8 | Nome do evento antes de `/events` responder ou com falha | OK | `Dashboard.jsx:217-224`; `/events` pendente, erro de rede e 500: "Evento Teste", sem item duplicado. A função própria no lugar da chamada literal do pedido está declarada |
| 9 | Defeito (a): dica recalculada ao mudar de bolinha | OK | `AdminDock.jsx:127`; 360 px, de "B" para nome de 42 caracteres sem fechar: margem recalculada (82 px), dica a 12 px da borda |
| 10 | Defeito (b): dica presente ao rolar por Tab | OK | `AdminDock.jsx:105-111`; 11 bolinhas em 560, 500 e 360 px: dica certa e dentro da tela em todos os passos |
| 11 | Abas com nome de item longo em 360 e 375 px | OK | `lmsFont.css` (bloco de 640 px); sem rolagem nem texto cortado em 360, 375, 385, 640 e acima; com `nowrap` reaplicado, 103 px (360) e 88 px (375) de rolagem |
| 12 | Clicar em todas as abas sem tela branca nem erro de JavaScript | OK | admin e aluno, IAClube e evento (inclui aluno em evento, que o Retorno não testou): todas com conteúdo, 0 erros de página |
| 13 | Documentação de código | OK | comentários em `Dashboard.jsx:59-60,215-216`, `AdminDock.jsx:79,103-104,125` e `lmsFont.css`; `onErrorSpace` no JSDoc (`AdminDock.jsx:62-63`) |
| 14 | API real, aparelho real e aparência final | NÃO VERIFICÁVEL | sem API nem dados reais aqui; toque e julgamento visual são do dono |

## Falhas e lacunas
- Nenhuma falha.
- Ressalva: até 560 px não há nome do ambiente nem "Trocando…"; só as bolinhas desabilitadas indicam a troca.
- As correções da dica (itens 9 e 10) não têm teste versionado.

## Observações (não contam no veredito)
- Na primeira execução da suíte Node, `adminDock.component.test.mjs` e `environmentSwitcher.test.mjs` falharam como arquivo ('test failed'); as 5 execuções seguintes passaram 192/192. Causa não apurada.
- Em 320 px a aba "Conta" do evento tem 12 px de rolagem horizontal (formulários de 332 px; `renderConta` não mudou). O Retorno cita 320 px como sem rolagem; vale só para o cabeçalho.
- Dica com nome muito longo sai pela direita em 320 px (declarado no Retorno para 360).
- Com mensagem longa, o aviso ocupa boa parte da tela em 360 px até a próxima tentativa (sem botão de fechar, por pedido).

## Não verificado
- API real, site publicado e aparelho real. Falta o upload manual do frontend (`dist/assets/` e depois `dist/index.html`); sem deploy VPS.
