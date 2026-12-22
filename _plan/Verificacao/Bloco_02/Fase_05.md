# Verificação · Bloco 02 · Fase 05

Veredito: APROVADO COM RESSALVAS
Contagem: OK 16 · FALHA 0 · NÃO VERIFICÁVEL 3 · NÃO PEDIDO 1

Verificação feita em contexto isolado (só `Implementacao`, `Retorno` e código).

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: em `/`, sem sessão e com evento na lista, cartão com os textos exatos e um botão por ambiente, IAClube primeiro | OK | `App.jsx:245-265` abre `chooser` se `shouldShowChooser`. Renderizei `EnvironmentChooser` (bundle SSR) com 3 ambientes: `<h1>Bem vindo(a)</h1>`, texto "a nossa plataforma de cursos, selecione qual versão da plataforma que você quer acessar", 3 `<button aria-label=...>` na ordem recebida (IAClube primeiro, como a API da Fase 04 entrega). Estado de espera: `Carregando…` com `role="status"` |
| 2 | Critério 2: sem eventos ou com a API falhando, login direto | OK | `App.jsx:256-264` cai em `setCurrentPage("login")` se a lista não tem evento; `environmentChooser.js:80-92` `fetchEnvironments` nunca lança. Testes `shouldShowChooser não mostra sem evento listado...`, `fetchEnvironments ... rede falha / erro da API / não é JSON / limite de espera` passaram |
| 3 | Critério 3: IAClube mostra login sem mudar o endereço; evento leva a `/<slug>` | OK (por leitura e teste da função pura) | `App.jsx:749-760`: `window.location.assign(path)` para evento; IAClube só `setLandingEvent(null)` + `setCurrentPage("login")`, sem tocar no histórico. Teste `environmentPath: evento vai para /<slug> e o IAClube não navega` passou. Clique real: ver item 14 |
| 4 | Critério 4: sem `icon_url` = primeira letra maiúscula; com `icon_url` = imagem | OK | Testes `environmentInitial ...` e `environmentIconSrc ...` passaram. SSR: `arctel` sem ícone dá `A` com `style="color:#112233"`; evento com `icon_url` dá `<img src="https://x.com/i.png">`. `EnvironmentChooser.jsx:15-31` (cai na letra também se a imagem falhar) |
| 5 | Critério 5: não aparece com sessão, `reset_token`, e-mail, código de curso | OK | `canOfferChooser` em `environmentChooser.js:74-77`; testes `shouldShowChooser não mostra com sessão salva / reset_token / token de confirmação / código de curso / em link de evento` passaram (19 de 19 no arquivo). Os ramos de reset/e-mail/`/<slug>`/`/<CURSO>` de `App.jsx:152-228` saem antes do ponto novo (`App.jsx:243`) |
| 6a | Critério 6: `package.json` lista `@fontsource-variable/montserrat` | OK | `package.json` (diff: `"@fontsource-variable/montserrat": "^5.3.1"`); `node_modules/.../package.json` versão 5.3.1, licença OFL-1.1 |
| 6b | Critério 6: build sem `fonts.googleapis.com`/`fonts.gstatic.com` | OK | Build limpo em pasta temporária (fora de `dist/`): `grep -rlE "fonts\.(googleapis\|gstatic)\.com"` em `assets/`, `index.html`, `scorm-player.html` → nenhum (exit 1). 5 arquivos `montserrat-*.woff2` em `assets/`; CSS com 5 `font-display:swap` |
| 6c | Critério 6: `npm audit` sem alerta novo | OK | `npm audit` → 1 moderada em `semver` 6.3.1, via `eslint-plugin-react-hooks > @babel/core` (`npm ls semver`); a fonte não tem dependências. Alerta já existia, não é da fase |
| 7a | Critério 7: `npm run lint` | OK | 0 erros, 7 avisos `exhaustive-deps` em `App.jsx` e `AdminPage.jsx` (nenhum em arquivo novo) |
| 7b | Critério 7: `npm run build` | OK | `vite build` com `.env.production`: `built in 742ms`; bundle sem `127.0.0.1:8000`, 1 ocorrência de `api.iaclube.help`; `icon-iaclube.png` na raiz do build |
| 7c | Critério 7: `node --test tests/frontend/*.test.mjs` | OK | `tests 63 / pass 63 / fail 0` |
| 8 | Link "Trocar de ambiente" só quando a escolha está disponível; no evento leva a `/` | OK | `LoginPage.jsx` (botão só com `onChangeEnvironment` e fora de reset/verificação de e-mail); `App.jsx:770-773` (`chooserEnvironments` preenchida; evento = `assign("/")`, IAClube = `chooser`). Lista do evento buscada em segundo plano em `App.jsx:198-201` |
| 9 | Fonte: `--lms-font` só nas telas novas; resto do app inalterado | OK | `lmsFont.css` define a variável; só `EnvironmentChooser.jsx/.css` a usam (`grep var(--lms-font)`); `main.jsx` só ganhou 2 imports |
| 10 | Afirmação: ícone do IAClube exportado do Figma, sem monograma | OK | `public/icon-iaclube.png` 288x288 RGBA; abri a imagem: cabeça amarela com chip azul, símbolo da marca |
| 11 | Estilo: círculo 72 px, cresce 6% no hover/foco, legenda branca, anel de foco, `prefers-reduced-motion`, `hover: none`, quebra de linha | OK (só leitura do CSS) | `EnvironmentChooser.css`: `width/height:72px`, `scale(1.06)` em `:hover` e `:focus-visible`, `.env-chooser-caption` branca, `outline:3px solid #f2b134`, `@media (hover: none)`, `@media (prefers-reduced-motion: reduce)`, `flex-wrap: wrap; justify-content: center` |
| 12 | Documentação de código | OK | JSDoc nas funções públicas de `environmentChooser.js`, comentário de "porquê" em `EnvironmentChooser.jsx`, `lmsFont.css`, trechos novos de `App.jsx` e `LoginPage.jsx` |
| 13 | Escopo: arquivos novos fora da lista literal de "Pode mexer" | NÃO PEDIDO | `src/styles/lmsFont.css` e `src/pages/EnvironmentChooser.css` não estavam na lista de escopo. O Retorno declara os dois e explica (`src/index.css` não é importado). Sem impacto funcional |
| 14 | Comportamento em navegador: hover, foco por teclado, `prefers-reduced-motion`, toque, quebra com mais de 4 círculos, Montserrat carregando, clique que navega | NÃO VERIFICÁVEL | Sem navegador aqui; só render de servidor, leitura de CSS e testes puros. Conferência visual é do dono (o pedido já diz isso) |
| 15 | Integração com a API real (`GET /environments`) e fluxo `/` completo | NÃO VERIFICÁVEL | Sem API nem banco da VPS; a rota depende do deploy da Fase 04 e da migração da Fase 01 |
| 16 | Produção | NÃO VERIFICÁVEL | Nada publicado: falta upload manual do frontend (`dist/assets/`, `dist/index.html` e também `dist/icon-iaclube.png` para `public_html/icon-iaclube.png`) e a Fase 04 no ar |

## Falhas e lacunas
- Nenhuma falha em critério de aceite.
- Menor: o Retorno diz "20 testes novos"; `tests/frontend/environmentChooser.test.mjs` tem 19 (`tests 19 / pass 19`). Sem efeito nos critérios.
- Menor: `npm install` removeu 9 linhas `"peer": true` do `package-lock.json` (declarado no Retorno; sem mudança de versões).
- Sem o `icon-iaclube.png` no servidor, o círculo do IAClube cai na letra `I` (a imagem é tratada por `onError`), então a falha não quebra a tela.

## Não verificado
- Tudo que depende de navegador (item 14), de API/banco reais (item 15) e de publicação (item 16).
- Ressalva do ambiente: a verificação do render usou um bundle SSR montado em pasta temporária fora do repositório; nenhum arquivo do projeto foi alterado.
