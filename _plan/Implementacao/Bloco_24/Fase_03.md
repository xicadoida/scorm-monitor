# Bloco 24 · Fase 03: Tela de erro, rede de segurança do app, faixa "sem conexão" e API fora no início (frontend)

Status: pendente

## Pedido
Dar ao LMS uma **tela de erro** (código grande, título, mensagem e botão), no estilo da referência `IAClube-Git/errors`, adaptada à marca do LMS, e usá-la em três lugares: quando o app quebra ao desenhar uma tela, quando a API está fora ao abrir um link de evento, e (em faixa fina) quando o navegador perde a internet.

## Premissas
- Origem do desenho (referência `IAClube-Git/errors/index.html` e `static/css/errors/errors.css`): bloco central com **código** grande em itálico e laranja, **título** em negrito azul-escuro, **mensagem** em texto menor e um **botão** laranja de cantos arredondados; coluna de até 560 px, centralizada, com bastante espaço em cima. No LMS: cores e fonte de `src/styles/theme.js` e do projeto, **sem** o cabeçalho, o rodapé nem as redes sociais do site institucional. Sem protótipo: o desenho é simples e a referência basta.
- Textos: `ERROR_TEXTS` da Fase 02 (`src/utils/serverErrors.js`). Código na tela: o número (`500`, `503`...) ou, para `offline`, `unreachable` e `timeout`, um símbolo curto ("!"), já que não há número.
- 🤖 **Rede de segurança (`ErrorBoundary`):** componente de classe que envolve `<App />` em `src/main.jsx`. Ao capturar um erro de desenho, mostra a tela de erro `500` com o botão "Recarregar a página" (`window.location.reload()`) e registra o erro no console. Não tenta recuperar sozinho. Não pega erro em evento nem em `fetch` (isso é das Fases 04 a 06).
- 🤖 **API fora ao abrir `/{evento}`:** em `src/App.jsx` (`initializeApp`), o `catch` que hoje diz "segue para a tela padrão" passa a mostrar a tela de erro `503`/`unreachable`/`offline` (conforme a Fase 02) com o botão "Tentar de novo", que roda a inicialização outra vez. Só nesse caso (link de evento com falha de rede ou 5xx); quando a API responde "evento não existe" o caminho atual continua.
- 🤖 **Faixa "sem conexão":** faixa fina no topo, fixa, texto "Sem conexão com a internet. Algumas ações não vão funcionar até a conexão voltar.", que aparece com o evento `offline` do navegador e some com `online`. Não tapa o cabeçalho do app (empurra ou fica por cima com altura pequena e `role="status"`).
- Acessibilidade: a tela de erro usa `role="alert"` no bloco; o botão recebe foco ao abrir; a faixa usa `role="status"` e `aria-live="polite"`.
- Não muda nenhuma mensagem de formulário nem de painel (Fases 04 a 06).

## Depende de
- Fase 02

## Escopo
- Pode mexer: `src/components/ErrorScreen.jsx` e `ErrorScreen.css` (novos), `src/components/ErrorBoundary.jsx` (novo), `src/components/OfflineBanner.jsx` (novo), `src/utils/online.js` (novo, puro, se precisar), `src/main.jsx` (só envolver o app), `src/App.jsx` (só o `catch` de `initializeApp` e incluir a faixa), `tests/frontend/`.
- Não mexer: `backend/`, `public/`, as telas em `src/pages/`, `src/utils/authenticatedFetch.js`.

## O que fazer
1. `ErrorScreen`: props `kind` ou `code`, `title`, `message`, `actionLabel`, `onAction`, `compact` (sem espaço em cima, para uso dentro de uma tela). Se só vier `kind`, busca os textos em `ERROR_TEXTS`.
2. `ErrorBoundary` e o uso em `main.jsx`.
3. Inicialização do app: guardar o erro numa variável de estado e mostrar `ErrorScreen`; "Tentar de novo" limpa o erro e chama `initializeApp` de novo.
4. `OfflineBanner` ligado em `App.jsx`.
5. Celular: o bloco cabe em 375 px (código e título reduzem de tamanho, botão ocupa a largura).

## Cobertura de testes
- `tests/frontend/errorScreen.test.mjs` (render de componente, no padrão de `adminDock.component.test.mjs`): título, mensagem e botão por `kind`; `onAction` chamado; `role="alert"`.
- Teste de navegador novo (`errorScreen.browser.mjs`, no padrão dos `*.browser.mjs`): com a API mockada derrubada ao abrir `/{evento}`, aparece a tela com "Tentar de novo"; ao voltar a API e clicar, o app segue; a faixa aparece com `offline` simulado e some com `online`; um componente de teste que lança erro mostra a tela 500 com "Recarregar a página".
- Os testes de navegador existentes que abrem `/{evento}` continuam passando. `npm run lint` e `npm run build`.

## Handoff de deploy
Upload manual do frontend na Hostinger (`dist/assets/` e depois `dist/index.html`). Sem mudança na VPS.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `ErrorScreen` mostra código, título, mensagem e botão com os textos de `ERROR_TEXTS` e cabe em 375, 500, 1024 e 1280 px.
- [ ] 2. Erro de desenho num componente mostra a tela `500` com "Recarregar a página", em vez de página em branco (`ErrorBoundary` em `main.jsx`).
- [ ] 3. Com a API fora ao abrir `/{evento}`, aparece a tela de erro com "Tentar de novo"; com a API de volta, o botão leva ao fluxo normal. Link de evento com API no ar não muda.
- [ ] 4. A faixa de "sem conexão" aparece e some com os eventos `offline` e `online` e não cobre o cabeçalho.
- [ ] 5. `node --test tests/frontend/*.test.mjs` (arquivo a arquivo se o cache do Vite der EBUSY), os `*.browser.mjs` que abrem `/{evento}`, `npm run lint` e `npm run build` passam.
