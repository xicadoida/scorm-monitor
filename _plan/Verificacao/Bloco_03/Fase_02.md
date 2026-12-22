# Verificação · Bloco 03 · Fase 02

Veredito: APROVADO COM RESSALVAS
Contagem: OK 11 · FALHA 0 · NÃO VERIFICÁVEL 3 · NÃO PEDIDO 1

(Verificador rodou isolado, sem o histórico do implementador. Sem navegador: `playwright-core` não está instalado, então os testes `*.browser.mjs` não rodaram.)

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: "Voltar para cursos" e o botão cinza não existem em `src/App.jsx` | OK | `grep "Voltar para cursos" src` → sem resultado (só comentários em `tests/frontend/*.browser.mjs`); `git diff src/App.jsx` remove o `<button style={{position:"absolute"...}}>`; `grep` no bundle `dist/assets/*.js` → vazio |
| 2 | Critério 2: `PlayerHeader` em carregando, erro, bloqueado e curso aberto | OK | `src/App.jsx:879-889` renderiza `<PlayerHeader>` como irmão do `<div style={{flex:1}}>` que decide entre bloqueado/erro, iframe (legado/isolado/gateway) e "Carregando curso...", sem condicional em volta |
| 3 | Critério 3: quatro mensagens "Volte aos cursos" trocadas | OK | `grep "Volte aos" src` → vazio; "Use o menu no topo para voltar." em `App.jsx:471, 516, 709, 719` |
| 4a | Critério 4: item leva ao dashboard na aba da chave (`initialTab`) | OK (leitura) | `App.jsx:884-887` `setDashboardTab(tab)` + `setCurrentPage("dashboard")`; `App.jsx:867` `initialTab={dashboardTab}`; `Dashboard.jsx:74,81` `useState(initialTab)`; chaves de `buildPlayerNavItems` (`inicio`, `meus-cursos`, `todos-cursos`, `conta`) existem nas abas do Dashboard (`Dashboard.jsx:842-888`) |
| 4b | Critério 4: sair pelo cabeçalho = logout do dashboard | OK | `App.jsx:91-103` função `logout` (mesmo corpo do `onLogout` removido, ver diff); `onLogout={logout}` no dashboard (`:866`) e no `PlayerHeader` (`:888`) |
| 4c | Premissa: `dashboardTab` volta a "inicio" ao sair do dashboard | OK | `App.jsx:25-29` (ajuste de estado na renderização) |
| 5 | Critério 5: dica só com `lms_player_hint_seen`, não aparece na 2ª abertura, teste da função pura | OK | `src/utils/playerNav.js:26-52`; `node --test tests/frontend/*.test.mjs` → 81 pass, 0 fail (inclui `a dica do menu aparece na primeira abertura e não na segunda` e o caso sem armazenamento); o teste confere que a única chave gravada é `lms_player_hint_seen` |
| 6a | Critério 6: `git diff` não altera `src/scorm/`, `scormIsolation.js`, `backend/`, `public/scorm/` | OK | `git diff --stat -- src/scorm src/utils/scormIsolation.js backend public/scorm` → vazio |
| 6b | Critério 6: efeitos de sessão/progresso do SCORM intactos | OK | `git diff src/App.jsx`: nos efeitos só mudou o texto das 4 mensagens; `finishBackendSession`, `updateBackendSession` e os atributos do iframe (`sandbox`, `src`) sem diff |
| 7a | Critério 7: `npm run lint` | OK | 0 erros, 7 avisos `exhaustive-deps` (já existentes, em `App.jsx` e `AdminPage.jsx`) |
| 7b | Critério 7: `npm run build` | OK | "built in 1.06s"; `.env.production` com `VITE_API_URL=https://api.iaclube.help`; `127.0.0.1:8000` ausente dos três bundles; `lms_player_hint_seen` presente em `app-*.js` |
| 7c | Critério 7: `node --test tests/frontend/*.test.mjs` | OK | 81 testes, 81 passam, 0 falham |
| 8 | Premissa: pulsação ~3 s, etiqueta "Menu da plataforma" ao lado, parada com `prefers-reduced-motion` | NÃO VERIFICÁVEL | Código existe (`PlayerHeader.jsx` `hintVisible`, `PLAYER_HINT_DURATION_MS=3000`, `PlayerHeader.css:150-207`), mas o resultado visual e a emulação da preferência exigem navegador (dono) |
| 9 | Premissa: cabeçalho aberto acima do iframe/camada de erro nos três modos; abertura do curso continua gravando progresso | NÃO VERIFICÁVEL | Sem navegador, API nem curso local nesta execução. Pela leitura, `position: fixed` (Fase 01) e nenhum efeito de progresso alterado, mas não foi visto rodando |
| 10 | Afirmação: `scormIsolation.browser.mjs` e `scormGateway.browser.mjs` ajustados (`backToCourses`: alça + "Início") | NÃO VERIFICÁVEL | Diff coerente com `aria-label="Abrir menu da plataforma"` e o item "Início" (`PlayerHeader.jsx`), mas os testes não foram executados (faltam `playwright-core` e fixtures). Assumem conta sem evento (rótulo "Início"); com evento o rótulo "Início" também existe (`homeEvent.js:32`) |
| 11 | `buildEventThemeVars` e `logout` extraídos do ramo do dashboard em `App.jsx` (fora do trecho "só a parte do player") | NÃO PEDIDO | Declarado no Retorno; comportamento idêntico (ver diff), necessário para compartilhar com o cabeçalho. Também `dashboardTab`/`lastPage` no topo do componente |

## Falhas e lacunas
- Nenhuma falha em critério de aceite.
- Nenhum teste automatizado cobre o fluxo "item do cabeçalho → aba certa" nem o empilhamento sobre o iframe; só leitura de código e os testes de navegador ajustados e não rodados.
- Retorno afirma 81 testes e lint/build; reproduzidos.

## Não verificado
- Fluxo em navegador: abrir curso, escolher "Meus Cursos"/"Conta", sair, empilhamento nos modos legado/isolado/gateway, pulsação e etiqueta da dica, reduced motion.
- Gravação de progresso ao abrir curso após a mudança (depende de navegador + API/curso locais).
- Rodar `tests/frontend/scormIsolation.browser.mjs` e `scormGateway.browser.mjs` (precisam de Edge, `playwright-core` e Python de teste).
- Publicação: só frontend. Falta o upload manual de `dist/assets/` e `dist/index.html` para o Hostinger. Sem deploy VPS nem migração.
