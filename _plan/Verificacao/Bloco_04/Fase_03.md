# Verificação · Bloco 04 · Fase 03

Veredito: APROVADO COM RESSALVAS
Contagem: OK 17 · FALHA 0 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 2

Verificação isolada: lidos só `Implementacao`, `Retorno` e o código; testes, lint, build e navegador (Edge + Playwright Core) reexecutados do zero. O Vite que subi para o teste foi encerrado (porta 5173 livre).

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Checklist 1: sem evento, ordem faixa `/logo-iaclube.png` (fundo `#152A47`), E-mail, Senha, "Esqueci a senha", "Não recebeu a confirmação de e-mail?", "Criar conta", "Entrar" | OK | `loginPage.test.mjs:25-39` passa; JSX nessa ordem (`LoginPage.jsx:240-363`) |
| 2 | Checklist 1: sem `<details>`, `login-help`, `login-verification` | OK | `loginPage.test.mjs:37`; `grep` em `src` sem ocorrência das classes antigas; navegador: `details` = 0 (`loginPage.browser.mjs:41`) |
| 3 | Checklist 2: evento `#63BF7F` sem logo mostra faixa `#63BF7F`, círculo "E", nome e botão com texto `#152A47` | OK | `loginPage.test.mjs:41-48`; no navegador, cor `#60BD86` da fixture: faixa e botão `rgb(96,189,134)`, texto do botão `rgb(21,42,71)` |
| 4 | Checklist 2: `color_primary` ausente/inválido cai em `#152A47` | OK | `loginPage.test.mjs:50-57` (`undefined`, `null`, `'verde'`, `'#12'`); `LoginPage.jsx:227` usa `safeLoginColor` |
| 5 | Checklist 3: cartão 480px, raio 24px, padding 40px, sombra, `overflow: hidden` | OK | `LoginPage.css:11-20`; estilo computado: `480px`, `24px`, `40px`, `hidden`, `rgba(0,0,0,0.2) 0 20px 40px` |
| 6 | Checklist 3: campos 52px, margem 16px, raio 16px, borda `#9CA3AF`, texto 16px | OK | `LoginPage.css:78-95`; computado: `52px`, `16px`, `16px`, `rgb(156,163,175)`, `16px`, padding 18px (largura da borda computada `1px`, Chromium arredonda 1,5px; CSS declara `1.5px`) |
| 7 | Checklist 3: botões 17px/700, raio 999px, borda `#152A47`, flex 1 1 0, mín. 140px (120px até 640px) | OK | `LoginPage.css:174-198,241-243`; computado: `17px`, `700`, `999px`, `rgb(21,42,71)`, padding 13px; ações `flex-end`, gap 10px, margem 14px, `wrap` |
| 8 | Checklist 3: links 15px/600, à direita, sublinhado com afastamento 3px, padding 6px; foco 3px `#152A47` com afastamento 3px | OK | `LoginPage.css:102-116,213-217`; computado do link: `15px`, `600`, `right`, `3px`, `6px` |
| 9 | Checklist 3: painel `#9B1C1C`, tremor 0,45s e desligado por `prefers-reduced-motion` | OK | `LoginPage.css:118-127,219-230`; computado: `rgb(155,28,28)`, `login-shake`, `0.45s`. Teste do CSS: `loginPage.test.mjs:81` |
| 10 | Checklist 3: nenhum texto branco sobre o corpo branco | OK | `loginPage.test.mjs:83-86` (só `.login-error`); `grep "color: white"` no JSX sem ocorrência; `.login-btn-primary` usa `--login-ink`, sempre definido (`LoginPage.jsx:232`) |
| 11 | Checklist 4: falha de login mostra `role="alert"` com "!" e a mensagem; dica só para credencial | OK | Navegador: `PASS: falha de credencial mostra painel vermelho, dica e campos destacados` e `PASS: e-mail não confirmado não mostra a dica`; JSX `LoginPage.jsx:318-326`; "!" `44px/900`, mensagem `17px/800`, dica `15px/500` (computado) |
| 12 | Checklist 4: campos de e-mail e senha com borda e sombra `#9B1C1C` no erro de login | OK | Computado: `rgb(155,28,28)` e `rgb(155,28,28) 0 0 0 2px`; screenshot conferido |
| 13 | Checklist 5: chamadas de API e corpos iguais | OK | `git diff --ignore-cr-at-eol HEAD -- src/pages/LoginPage.jsx`: nenhuma linha de `fetch(`, `JSON.stringify` ou `/auth/` muda; navegador confere o corpo de `resend-email-verification` |
| 14 | Checklist 5: `git diff` sem `App.jsx`, `theme.js`, `RegisterPage.jsx` (e `backend`, `public`, `.env.production`) | OK | `git diff --stat` desses caminhos: vazio; `git status` não os lista |
| 15 | Checklist 6: `loginPage.browser.mjs` ajustado e passando | OK | `TOTAL: 8 cenários aprovados` (Edge headless, Vite em 127.0.0.1:5173) |
| 16 | Checklist 6: `npm run lint`, `node --test tests/frontend/*.test.mjs` | OK | lint `0 errors, 7 warnings` (todos `exhaustive-deps` em `App.jsx`/`AdminPage.jsx`, já existentes); `tests 108 · pass 108 · fail 0` |
| 17 | Checklist 6: `npm run build` e bundle sem `127.0.0.1:8000` | OK | build ok; `grep -rl "127.0.0.1:8000" dist` sem resultado; `api.iaclube.help` em `dist/assets/app-BoF24sJo.js` (`dist` está no `.gitignore`) |
| 18 | Aparência fiel ao protótipo `modelos/login.html` (inclusive tremor visível) | NÃO VERIFICÁVEL | Conferência visual contra o protótipo é do dono; olhei só a captura da fixture (faixa, painel, botões coerentes). O tremor e o `prefers-reduced-motion` só foram lidos no CSS, não vistos rodando |
| 19 | Telas "Esqueci a senha", "Reenviar confirmação", "Nova senha" e "Confirmar e-mail" legíveis | NÃO VERIFICÁVEL | "Reenviar link" foi exercitada no navegador; recuperação, nova senha e confirmação só têm teste de renderização no servidor (`loginPage.test.mjs:65-71`). O desenho final é da Fase 04 |
| 20 | Mudança fora do pedido: ruído de fim de linha | NÃO PEDIDO | `LoginPage.jsx`: `git diff --stat` mostra 715 linhas mexidas contra 163 ignorando fim de linha (arquivo antes misto CRLF/LF, agora CRLF); `LoginPage.css` avisa conversão LF→CRLF. Não muda comportamento, mas polui o diff |
| 21 | Mudança fora do pedido: `aria-invalid` nos campos e `kind: 'other'` também destaca os campos | NÃO PEDIDO | `LoginPage.jsx:233-234,297,310`. Acessibilidade extra e leitura literal de "quando o login falha"; o Retorno declara o caso `other` como pendência a confirmar com o dono |

## Falhas e lacunas
- Nenhuma FALHA contra os critérios de aceite.
- Fonte `var(--lms-font)` aparece serifada na fixture (não carrega `lmsFont.css`), como o Retorno avisa; na produção vem do carregamento global. Não verificado em tela real.
- Documentação de código presente (JSDoc em `LoginPage`, comentários de "porquê", cabeçalhos em CSS e no teste novo).

## Não verificado
- Conferência visual do dono contra o protótipo e o Figma.
- Falta publicar: upload manual do frontend (`dist/assets/` e `dist/index.html` na Hostinger), de preferência após as demais fases do bloco. Sem deploy na VPS e sem migração.
