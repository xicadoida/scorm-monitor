# Verificação · Bloco 04 · Fase 05

Veredito: APROVADO COM RESSALVAS
Contagem: OK 9 · FALHA 0 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 1

Isolamento: verificação feita por agente separado de quem implementou; reexecutei lint, build, testes de Node, o teste de navegador (Vite local + Edge + `playwright-core` de `xrpg-assistant`) e tirei uma captura da lista aberta. O Vite que subi foi encerrado.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | C1: `otherEnvironments` (tira IAClube sem slug, tira evento por slug, mantém ordem, vazio) e `nextRotationIndex` (`0,1,…,n-1,0`; 0 com n=0 ou 1) | OK | `environmentSwitcher.js:15-34`; `node --test tests/frontend/environmentSwitcher.test.mjs tests/frontend/loginPage.test.mjs` → 21 passaram, 0 falharam (inclui os 4 testes dessas funções) |
| 2 | C2: 0 outros ou `resetToken`/`verificationToken` sem bolinha; com outros, botão com `aria-expanded="false"` e texto de leitor de tela com o nome atual | OK | `LoginPage.jsx:300-306` (`!isVerifyingEmail && !resetToken && otherEnvironments.length > 0`), `EnvironmentSwitcher.jsx:125-140`; testes "bolinha de ambientes: …" (3) passaram |
| 3 | C3: sem "Trocar de ambiente" visível nem `onChangeEnvironment` em `LoginPage.jsx` e `App.jsx` | OK | `grep -n "Trocar de ambiente\|onChangeEnvironment" src/pages/LoginPage.jsx src/App.jsx` → nenhuma ocorrência; o texto só está em `EnvironmentSwitcher.jsx:132,139` (`title` e leitor de tela); `grep env-link src` → nada |
| 4 | C4: CSS com 72/56px, borda 3px, rótulo 34px, 90 ms por item, `prefers-reduced-motion`; rodízio só com 2+, lista fechada, sem reduced-motion, a cada 3 000 ms | OK | `EnvironmentSwitcher.css:21-22,25,150,85,159,198-201,208-219`; `environmentSwitcher.js:7,40-42`; `EnvironmentSwitcher.jsx:69-74`. Medido no navegador: bolinha 72px em `top:24 right:28`, rótulos 34px, círculo da lista 52px |
| 5 | C5: abrir mostra um item por outro ambiente; Esc e clique fora fecham; evento leva a `/<slug>`; IAClube a partir de evento mostra o login sem recarregar e com endereço `/` | OK | `node tests/frontend/loginPage.browser.mjs <playwright-core> http://localhost:5173` → "TOTAL: 16 cenários aprovados" (inclui os 6 da bolinha: lista, Esc/clique fora, evento entrega slug, IAClube sem recarregar com `/`, rodízio 3 s com pausa, reduced-motion sem rodízio). Captura: 3 itens com rótulo em pílula e círculo, bolinha com ícone do IAClube, coerente com o pedido |
| 6 | C5 (lado `App` real): busca em segundo plano, escolha do IAClube (`setLandingEvent(null)`, limpa código e aviso, `replaceState("/")`, `key` do `LoginPage`) | NÃO VERIFICÁVEL | Sem API nem teste de navegador contra o `App` completo; a fixture repete a lógica. Conferido só por leitura: `App.jsx:307-315` (efeito, uma vez por carregamento), `:289-296` (lista guardada com qualquer item), `:855-872` (escolha e `key`). Lógica coerente com o plano |
| 7 | C6: `npm run lint`, `npm run build`, `node --test tests/frontend/*.test.mjs`, bundle sem `127.0.0.1:8000` | OK | lint → 0 erros, 7 avisos antigos de `exhaustive-deps` (um em `App.jsx:305` no efeito antigo de `initializeApp`, não do novo); build ok; `grep -rl "127.0.0.1:8000" dist/assets` → nada (exit 1) e `api.iaclube.help` presente no bundle; testes → 123 passaram, 0 falharam |
| 8 | C6: `git diff` não toca "Não mexer" | OK | `git diff --stat` e `git status --short` de `EnvironmentChooser.*`, `environmentChooser.js`, `RegisterPage.jsx`, `theme.js`, `backend/`, `public/scorm/` → vazios |
| 9 | Relatório: código documentado (cabeçalhos e docstrings) e sem stub/TODO | OK | `environmentSwitcher.js:1-2` e docstring em toda função; `EnvironmentSwitcher.jsx:1-2,34,49-57`; `EnvironmentSwitcher.css:1-4`. Exceções declaradas (`subscribeReducedMotion`, `readReducedMotion`) são privadas e triviais |
| 10 | Pedido: aparência igual ao protótipo (cores, fonte, proporções) | NÃO VERIFICÁVEL | Conferência visual contra `modelos/login.html` e o Figma é do dono; a captura bate nos valores medidos, mas a fixture usa fonte serifada (não carrega `lmsFont.css`) |
| 11 | Relatório: `key` por ambiente em `LoginPage` e remoção de `hasEventEnvironments` do import | NÃO PEDIDO | `App.jsx:855` (`key={landingEvent?.slug \|\| "iaclube"}`): o pedido não previa; é declarado no Retorno e serve para zerar e-mail/senha ao trocar para o IAClube. Também há 3 exports extras em `environmentSwitcher.js` (`shouldRotate`, `environmentColor`, `environmentKey`), úteis e declarados |
| 12 | Relatório: 1 falha de teste não explicada numa execução | OK | Minha execução completa: 123 passaram, 0 falharam; não reproduziu (o aviso "Port 24678 is already in use" aparece, como o Retorno suspeita) |

## Falhas e lacunas
- Nenhuma FALHA.
- Ressalvas: o fluxo do `App` real (busca em segundo plano, `replaceState`, `key`) e a fidelidade visual ao protótipo/Figma não foram vistos rodando.
- `LoginPage.jsx`/`.css`/`loginPage.browser.mjs` mantêm ruído de fim de linha (CRLF) já apontado na Fase 03; as Fases 02 a 05 não estão commitadas e se misturam no `git status`.

## Não verificado
- `App` completo contra a API real e contra a lista real de `GET /environments`: não há API/banco nesta máquina.
- Conferência visual do dono (bolinha, cascata, cores de evento reais).
- Publicação: só frontend. Falta upload manual de `dist/assets/` e `dist/index.html` na Hostinger (com `icon-iaclube.png`); sem deploy na VPS nem migração; depende de `GET /environments` (Bloco 02, Fase 04) no ar.
