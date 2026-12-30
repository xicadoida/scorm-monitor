# Verificação · Bloco 24 · Fase 03

Veredito: APROVADO
Contagem: OK 12 · FALHA 0 · NÃO VERIFICÁVEL 0 · NÃO PEDIDO 0

Ambiente: Linux, Node 24.18.0, Google Chrome (os `*.browser.mjs` usam `msedge`; o canal foi trocado por um wrapper do Playwright no scratchpad, sem alterar o repositório), Vite próprio na porta 5299, encerrado ao final. Sondas próprias além dos testes do implementador.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: tela com código, título, mensagem e botão de `ERROR_TEXTS`, cabendo em 375, 500, 1024 e 1280 px | OK | `src/components/ErrorScreen.jsx:22`; `errorScreen.browser.mjs` PASS nas quatro larguras (bloco 327/452/560/560 px, botão na largura toda até 500); capturas de 375 e 1280 conferidas |
| 2 | Critério 2: erro de desenho vira a tela `500` com "Recarregar a página" e vai para o console | OK | `src/main.jsx:26-28`, `src/components/ErrorBoundary.jsx:19-25`; no app real com `LoginPage.jsx` trocada por uma que lança erro: tela 500, registro no console, botão recarrega |
| 3 | Critério 3: API fora ao abrir `/{evento}` mostra a tela; com a API de volta o botão segue; com a API no ar nada muda | OK | `src/App.jsx:249-253` e `889-900`; rede derrubada, 500, 502 e 503 mostram a tela; após "Tentar de novo" abre o login do evento; evento existente e inexistente sem tela de erro. Sonda: a bolinha de ambientes também aparece depois da recuperação |
| 4 | Critério 4: a faixa aparece e some com `offline`/`online` e não cobre o cabeçalho | OK | `src/components/OfflineBanner.jsx:17-18` e `56-58`; teste: 48 px (375, 500) e 30 px (1024, 1280), dashboard e curso. Sonda no painel: cabeçalho desce pela altura da faixa nas quatro larguras e fica em y=42 ao rolar (1024, 1280). Sonda no login: bolinha vai de 12 para 60 px (375) e de 24 para 54 px (1280) |
| 5 | Critério 5: testes, navegador, lint e build | OK | `node --test tests/frontend/*.test.mjs`: 710 pass, 0 fail; `errorScreen.browser.mjs` PASS; 37 `*.browser.mjs` existentes: 37 OK; `npm run lint`: 0 erros, 4 avisos (`App.jsx` 3, `AdminPage.jsx` 1); `vite build` (saída no scratchpad): ok |
| 6 | Acessibilidade: `role="alert"`, foco no botão, faixa com `role="status"` e `aria-live="polite"` | OK | `ErrorScreen.jsx:26` e `31`; `OfflineBanner.jsx:39-40`; foco e região conferidos no teste de navegador |
| 7 | Sem status mostra "!"; variante `compact`; textos recebidos substituem o dicionário | OK | `errorScreen.test.mjs`: 6 pass; `ErrorScreen.jsx:22-30` |
| 8 | "Tentar de novo" roda a inicialização de novo por `startupAttempt`; 2xx/4xx ilegível segue o caminho antigo | OK | `src/App.jsx:75`, `347`, `898-899`; o teste confere que o pedido é repetido com a API ainda fora |
| 9 | Handoff: `dist/` atual aponta para `https://api.iaclube.help`, sem `127.0.0.1:8000`, e traz a faixa | OK | `grep` em `dist/assets/*.js`: `app-BI-uDtOX.js` (mesmo nome gerado pelo meu build) tem a API pública e o texto da faixa; nenhum arquivo tem o endereço local |
| 10 | Com um modal aberto, a faixa fica por baixo | OK | `Modal.css:6` (`z-index: 9000`) contra `OfflineBanner.jsx:41` (2001) |
| 11 | Escopo: só os arquivos permitidos | OK | `git diff src/`: só `main.jsx` (envolver o app) e `App.jsx` (inicialização, tela de falha e faixa); componentes e testes novos; `src/pages/` e `authenticatedFetch.js` intactos |
| 12 | Documentação de código | OK | cabeçalho de módulo e JSDoc em `ErrorScreen.jsx`, `ErrorBoundary.jsx`, `OfflineBanner.jsx`; JSDoc em `AppWithOfflineBanner` (`App.jsx:1113`) |

## Falhas e lacunas
- Nenhuma falha em critério de aceite.
- Observação (não reprova): ao clicar em "Tentar de novo" com a API lenta, aparece o esqueleto do painel do aluno, com o menu, como se houvesse sessão, até a resposta chegar. Vem do estado inicial `currentPage = "dashboard"` (`App.jsx:29`); o botão agora também leva a esse estado. Não há indicação de "tentando".
- Observação: a busca do evento não tem tempo limite (`App.jsx:247`); com a API pendurada, a tela de erro só aparece quando o navegador desistir.
- Observação: os ajustes da faixa dependem das classes `.player-header`, `.env-switcher` e `.adm-header` de outros componentes (declarado no retorno).
- Observação: no login, a faixa acrescenta rolagem vertical da altura dela (848 px em janela de 800, a 375 px).

## Não verificado
- Microsoft Edge: os testes de navegador rodaram só no Chrome.
- `scormIsolation.browser.mjs` e `scormGateway.browser.mjs` não foram rodados (pedem servidores próprios). O fixture do isolamento responde à busca de slug com `success: false` (caminho antigo); o do gateway repassa o pedido à API do próprio teste, e esse comportamento não foi conferido. Nenhum dos dois abre `/{evento}` para testar o link, então não entram no critério 5.
- Publicação na Hostinger: não feita.
