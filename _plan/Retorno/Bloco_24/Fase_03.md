# Retorno · Bloco 24 · Fase 03

Status: implementada

## O que foi feito
- `src/components/ErrorScreen.jsx` e `ErrorScreen.css` (novos): tela de erro com código, título, mensagem e botão; variante `compact`.
- `src/components/ErrorBoundary.jsx` (novo): erro de desenho vira a tela `500` com "Recarregar a página" e é registrado no console.
- `src/components/OfflineBanner.jsx` (novo): faixa "sem conexão" ligada aos eventos `offline` e `online`.
- `src/main.jsx`: `<App />` envolvido por `ErrorBoundary`.
- `src/App.jsx`: falha de rede ou 5xx em `/events/slug/{evento}` mostra a tela de erro com "Tentar de novo"; a faixa foi incluída por um componente que envolve `App` no `export default`.
- `tests/frontend/errorScreen.test.mjs` (6 testes) e `errorScreen.browser.mjs` (novos).

## Decisões de implementação (dentro do que a fase deixou em aberto)
- `ErrorScreen`: `code` é o status HTTP; `kind` serve às falhas sem status (`offline`, `unreachable`, `timeout`), que mostram "!".
- "Tentar de novo" roda a inicialização de novo por um contador (`startupAttempt`) nas dependências do efeito.
- Resposta 2xx ou 4xx ilegível continua no caminho antigo (não é falha de rede nem 5xx).
- A faixa é `sticky` e empurra o conteúdo. Com ela na tela, um `<style>` dentro de `OfflineBanner.jsx` desce o menu do curso (`.player-header`), a bolinha de ambientes (`.env-switcher`) e o cabeçalho do painel (`.adm .adm-header`), e encolhe a tela do curso pela altura da faixa. Quem renomear essas classes precisa ajustar ali.

## Documentação de código
- `ErrorScreen.jsx`, `ErrorBoundary.jsx`, `OfflineBanner.jsx`: cabeçalho de módulo e JSDoc · `App.jsx`: JSDoc no componente novo e comentários de porquê · exceções: nenhuma.

## Estruturas de dados
- Nenhuma nova. A tela usa `ERROR_TEXTS` e o retorno de `describeFailure`, da Fase 02.

## Bateria de testes (um item por linha do checklist)

Navegador: Google Chrome com `playwright-core`, Vite próprio na porta 5299 (encerrado ao final).

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | Tela com os textos, cabe em 375, 500, 1024 e 1280 px | passou | `node --test tests/frontend/errorScreen.test.mjs` → 6 pass; `BROWSER_CHANNEL=chrome node tests/frontend/errorScreen.browser.mjs <playwright> http://localhost:5299` → PASS nas quatro larguras, sem rolagem horizontal, botão na largura do bloco em 375 e 500; capturas de 375 e 1280 conferidas |
| 2 | Erro de desenho mostra a tela 500 com "Recarregar a página" | passou | mesmo teste de navegador (app real por `main.jsx`, com `LoginPage.jsx` trocada na rede por uma que lança erro) → tela 500, erro no console, botão recarrega |
| 3 | API fora ao abrir `/{evento}` mostra a tela; com a API de volta segue; com a API no ar nada muda | passou | mesmo teste → rede derrubada, 503, 502 e 500 mostram a tela; "Tentar de novo" com a API de volta abre o login do evento; evento existente e inexistente com API no ar sem tela de erro |
| 4 | Faixa aparece e some e não cobre o cabeçalho | passou | mesmo teste → faixa de 48 px (375 e 500) e 30 px (1024 e 1280) empurra o cabeçalho do dashboard e some; no curso, o menu fica abaixo dela. Conferência avulsa: bolinha de ambientes em 375 px passa para 60 px (faixa termina em 48); cabeçalho do painel em 1280 px fica com `top: 42px` |
| 5 | Testes, navegador, lint e build | passou | `node --test tests/frontend/*.test.mjs` → 710 pass, 0 fail; 37 `*.browser.mjs` existentes (cópias temporárias com `channel: 'chrome'`) → 37 OK; `npm run lint` → 0 erros, 4 avisos (`App.jsx` e `AdminPage.jsx`, a mesma contagem da Fase 02); `npm run build` → ok, bundle com `https://api.iaclube.help` e sem `127.0.0.1:8000` |

Não rodados: `scormIsolation.browser.mjs` e `scormGateway.browser.mjs` (pedem servidores próprios e não abrem `/{evento}`); backend (não mudou).

## Pendências / dúvidas
- Publicação: upload manual do frontend (`dist/assets/` e depois `dist/index.html`). O `dist/` atual foi gerado da árvore de trabalho, que tem outras mudanças ainda sem commit.
- Endereço com um só trecho que não é evento (`/CODIGO-DO-CURSO`) faz o mesmo pedido, então com a API fora também mostra a tela de erro.
- Com um modal aberto, a faixa fica por baixo dele.
- `errorScreen.browser.mjs` usa `msedge` por padrão, como os outros, e aceita `BROWSER_CHANNEL=chrome`.
