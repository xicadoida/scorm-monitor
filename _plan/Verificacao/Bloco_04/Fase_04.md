# Verificação · Bloco 04 · Fase 04

Veredito: APROVADO COM RESSALVAS
Contagem: OK 15 · FALHA 0 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 1

Isolamento: verificação feita por agente separado de quem implementou; reexecutei lint, build, testes de Node e o teste de navegador (Vite local + Edge + playwright-core do cache do npx).

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | C1: "Esqueci a senha" abre tela com título, texto, link de duas linhas, sem campo de senha, botões "Voltar" e "Enviar link" | OK | `LoginPage.jsx:13-16` (SCREENS.recovery), `:339-340`, `:367-372` (link de duas linhas), `:381-388`; navegador: "PASS: Esqueci a senha é tela própria, sem senha..." (assert de 0 campos Senha e texto do link, `loginPage.browser.mjs:53-56`) |
| 2 | C1: "Não recebeu a confirmação de e-mail?" e "Enviar link de confirmação" abrem "Reenviar confirmação de e-mail" com o texto da Premissa e botões "Voltar"/"Reenviar link" | OK | `LoginPage.jsx:17-21`, `:333-335`, `:368`; navegador: "PASS: reenvio direto sem senha..." e "PASS: link de duas linhas abre a confirmação..." |
| 3 | C2: "Voltar" retorna ao login sem erro nem aviso | OK | `LoginPage.jsx:235-240` (closeSecondaryMode) e `:382`; navegador: 0 `alert` + 0 `status` e 0 `heading` após Voltar (`browser.mjs:73-75`) |
| 4 | C2: "Enviar link" chama `/auth/forgot-password` e "Reenviar link" `/auth/resend-email-verification`, corpo `{ email, event_slug }`, aviso de sucesso na mesma tela | OK | `LoginPage.jsx:119-123`, `:167-171`, `:129`, `:180`; navegador confere URL e corpo (`browser.mjs:46-50`, `:61-64`) e `getByRole('status')` |
| 5 | C2: 429 mostra "Aguarde N minuto(s)" no painel de erro | OK | `LoginPage.jsx:174-177`; navegador: "PASS: limite 429 mostra espera..." (`browser.mjs:77-83`) |
| 6 | C3: tela Nova senha (`resetToken`) com título, texto, botões; endpoint `/auth/reset-password` | OK | `LoginPage.jsx:22`, `:143-147`, `:355-366`, `:379-380`, `:387`; endpoint e corpo iguais ao `HEAD` (`git show HEAD:src/pages/LoginPage.jsx` linhas 121-124); `loginPage.test.mjs:65-80` passa |
| 7 | C3: tela Confirmar e-mail (`verificationToken`) com título, texto, botões; "Definir senha e confirmar" e campo de senha só quando a API pede; endpoint `/auth/verify-email` | OK | `LoginPage.jsx:23`, `:264`, `:342-354`, `:387`; `:194-201` igual ao `HEAD` (linhas 172-178); SSR cobre o estado inicial (sem senha). Estado "pede senha" só por leitura |
| 8 | C3: nenhum texto branco sobre o corpo branco do cartão | OK | `loginPage.test.mjs:75-79` (`doesNotMatch color:white`) passa; `grep` em CSS: `.login-title` #152a47, `.login-lead` #1f2937 (`LoginPage.css:65-79`) |
| 9 | C4: `grep` de `login-help`, `login-verification`, `<details` (e `login-intro`) em `LoginPage.jsx`/`.css` | OK | `grep -n ... src/pages/LoginPage.jsx src/pages/LoginPage.css` → sem resultado (exit 1) |
| 10 | C5: `loginPage.browser.mjs` cobre link abre a tela, reenvio sem senha, `event_slug`, 429, login confirmado, 320px | OK | Executado: `TOTAL: 10 cenários aprovados`, sem erro JS nem requisição externa |
| 11 | C5: `npm run lint` | OK | 0 erros, 7 avisos `react-hooks/exhaustive-deps` só em `App.jsx` e `AdminPage.jsx` (não tocados) |
| 12 | C5: `npm run build` e bundle sem `127.0.0.1:8000` | OK | build "✓ built in 803ms"; `grep -rl "127.0.0.1:8000" dist` → vazio |
| 13 | C5: `node --test tests/frontend/*.test.mjs` | OK | 109 pass, 0 fail |
| 14 | C5: `git diff` sem `App.jsx`, `theme.js`, `RegisterPage.jsx` | OK | `git diff --stat -- src/App.jsx src/styles/theme.js src/pages/RegisterPage.jsx` → vazio; `git status` fora de `_plan/` só lista LoginPage.*, fixture login.jsx, browser.mjs, loginTheme.js e testes |
| 15 | Afirmação do Retorno: padrão visual (24px/800/#152A47; 15px/1,5/#1F2937; margens 8 e 18) | OK | `LoginPage.css:65-79`, conferido por `loginPage.test.mjs:96` |
| 16 | Conferência visual contra o protótipo `modelos/login.html` (link de duas linhas à direita, espaçamentos, fonte) | NÃO VERIFICÁVEL | Sem captura comparada com o protótipo; o próprio Retorno diz que é do dono. `.login-link` alinha à direita (`LoginPage.css:121`), mas o desenho final não foi visto |
| 17 | Envio real de Nova senha e Confirmar e-mail (incl. estado "pede senha") em navegador | NÃO VERIFICÁVEL | A fixture não cobre `/auth/reset-password` nem `/auth/verify-email`; conferido só por leitura e renderização no servidor |
| 18 | Texto "Escolha uma nova senha para entrar." na tela Nova senha | NÃO PEDIDO | O pedido (Premissas) define só título, campo e botões para essa tela; o Retorno declara o texto como invenção (`LoginPage.jsx:22`). O checklist (item 3) exige "texto", então é defensável, mas o dono deve confirmar |

## Falhas e lacunas
- Nenhuma FALHA em critério de aceite.
- Na tela Confirmar e-mail com senha pedida pela API, o texto de apoio e o aviso de sucesso trazem a mesma frase ("Defina uma senha para concluir a confirmação."), pois `LoginPage.jsx:208` usa `data.message` ou o mesmo texto. Comportamento herdado, mas agora visível duplicado (`:264` + `:277`).
- `tests/frontend/fixtures/login.jsx` aparece modificado no `git status` (linha do modo `invalid`); o Retorno diz que não mudou nesta fase. A alteração é da Fase 03 (ainda sem commit), não da 04.
- Fases 03 e 04 seguem sem commit (`git status`).

## Não verificado
- Conferência visual (protótipo/Figma): é do dono.
- Reset e verificação de e-mail contra API real ou fixture em navegador.
- Publicação: falta upload manual de `dist/assets/` e `dist/index.html` na Hostinger. Sem deploy na VPS nem migração.
