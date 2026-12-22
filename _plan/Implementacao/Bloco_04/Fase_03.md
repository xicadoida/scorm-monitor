# Bloco 04 · Fase 03: Frontend, tela de login no estilo E3 (IAClube e evento)

Status: pendente

## Pedido
Refazer o visual do cartão de login no estilo **E3**: faixa colorida no topo com a logo, corpo branco, campos, links e botões legíveis sobre qualquer cor de evento, e o aviso de erro em painel vermelho. Vale para as duas versões (IAClube e evento). A lógica de login não muda. As telas "Esqueci a senha" e "Reenviar confirmação" ganham o desenho final na Fase 04; aqui elas só precisam continuar funcionando e legíveis.

A referência visual é o protótipo `_plan/Implementacao/Bloco_04/modelos/login.html` (estilo E3, ordem original). O desenho do Figma é só referência.

## Premissas
Decisões do dono, já tomadas:
- Estilo **E3** nas duas versões. A cor do evento (`color_primary`) vai **só** na faixa e no botão principal e **nunca** é alterada pelo sistema. Sem tinta no fundo, sem escada de tons, sem placa branca atrás da logo.
- Ordem dos elementos: a original: logo, e-mail e senha, "Esqueci a senha", confirmação de e-mail, botões.
- O botão **"Entrar"** é o principal e o **"Criar conta"** o secundário.
- O link de confirmação na tela de login é só texto sublinhado: "Não recebeu a confirmação de e-mail?". Ele abre direto a tela própria (Fase 04), sem a caixa `<details>` de hoje.
- Evento sem logo: círculo com a inicial e o nome do evento ao lado, na faixa.

Valores do protótipo (use estes):
- **Cartão:** largura `min(480px, 100%)`, fundo branco, texto `#152A47`, raio 24px, padding `0 40px 36px`, `overflow: hidden`, sombra `0 20px 40px rgba(0,0,0,.20)`. Até 640px de largura, padding `0 22px 28px`.
- **Faixa da logo:** fundo = `safeLoginColor(event?.color_primary)` (IAClube: `#152A47`). Margem `0 -40px 28px` (até 640px: `0 -22px 24px`), padding `22px 24px`, altura mínima 60px, logo centralizada com altura 60px, `max-width: 100%`, `object-fit: contain`. A logo é `event.logo_url` ou `/logo-iaclube.png`.
- **Sem logo** (evento sem `logo_url`, ou a imagem falhou ao carregar): círculo de 60px com a inicial maiúscula do nome (30px, peso 800), cores de `discColors(cor da faixa)`, mais o nome (24px, peso 700) ao lado, espaço de 14px, na cor `fill` do círculo.
- **Campos:** altura 52px, margem inferior 16px, padding horizontal 18px, borda `1.5px solid #9CA3AF`, raio 16px, fundo branco, texto `#1F2937`, texto de exemplo `#6B7280`, fonte 16px.
- **Links** ("Esqueci a senha", confirmação): sem fundo nem borda, largura total, alinhados à direita, 15px, peso 600, `#152A47`, sublinhados com afastamento 3px, padding `6px 2px`.
- **Botões:** linha com `justify-content: flex-end`, espaço 10px, quebra de linha permitida, margem superior 14px. Cada botão `flex: 1 1 0`, largura mínima 140px (até 640px: 120px), padding `13px 24px`, fonte 17px, peso 700, raio 999px, borda 1,5px. **Principal:** fundo = cor da faixa, texto = `readableInk(cor)`, borda `#152A47`, no hover `filter: brightness(1.08)`. **Secundário:** fundo transparente, texto e borda `#152A47`. Estado "enviando" mantém a opacidade 0,75 de hoje.
- **Foco visível** em campos, links e botões: contorno 3px `#152A47`, afastamento 3px.
- **Aviso de erro:** `<p role="alert">` em painel vermelho `#9B1C1C`, texto branco, raio 14px, padding `12px 16px 12px 0`, margem inferior 18px, em linha: à esquerda um "!" grande (44px, peso 900, `aria-hidden`, ocupando 24% da largura e centralizado) e à direita duas linhas: a mensagem em negrito (17px, peso 800) e, só quando o login falha por credencial, a dica "Confira os dados e tente de novo." (15px, peso 500). A mensagem é a que a API devolve hoje. Quando o **login** falha, os campos de e-mail e senha ganham borda `#9B1C1C` e sombra `0 0 0 2px #9B1C1C`. O painel treme uma vez (0,45 s: deslocamentos de -7, 6, -4 e 3 px), e isso é desligado com `prefers-reduced-motion`. Erros das outras ações (recuperação, confirmação, nova senha) usam o mesmo painel, sem destacar campos.
- **Fonte:** `var(--lms-font)` (já carregada globalmente pelo Bloco 02) no lugar de `'Segoe UI'` na tela de login.

Decisões do planejador:
- Aviso de sucesso (`.login-notice`, `role="status"`): fundo `#E8F5EC`, texto `#14532D`, raio 14px, padding `12px 16px`, 15px. O protótipo não desenha esse aviso; esta é a versão que combina com o cartão branco.
- Nos modos "Esqueci a senha", "Reenviar confirmação", "Nova senha" e "Confirmar e-mail" o cartão já usa o visual E3 (faixa, campos, botões), e os textos que hoje estão em branco (`color: "white"` inline) passam a `#152A47`. A organização final dessas telas é da Fase 04.
- O link "Trocar de ambiente" continua existindo (a bolinha da Fase 05 o substitui). Aqui ele só ganha cor `#152A47`, 15px, sublinhado, centralizado sob os botões, para não ficar branco sobre branco.
- Quando o login falha por e-mail não confirmado (`needsVerification`), o comportamento de hoje é mantido: aparece "Seu e-mail ainda precisa de confirmação." e o link "Enviar novo link de confirmação" no lugar de "Não recebeu a confirmação de e-mail?". O texto some das caixas brancas e vira texto simples do cartão.
- `src/styles/theme.js` e `RegisterPage.jsx` não mudam (o cadastro tem visual próprio). Os estilos novos ficam em `LoginPage.css`, com classes novas; remova do CSS o que deixar de ser usado.
- Usa `src/utils/loginTheme.js` da Fase 02 (`safeLoginColor`, `readableInk`, `discColors`) e `environmentInitial` de `src/utils/environmentChooser.js`.

## Depende de
- Fase 02 (`src/utils/loginTheme.js`).

## Escopo
- Pode mexer: `src/pages/LoginPage.jsx`, `src/pages/LoginPage.css`, `tests/frontend/loginPage.browser.mjs` e `tests/frontend/fixtures/login.jsx`/`login.html` (só para acompanhar a mudança de textos e de estrutura), `tests/frontend/loginPage.test.mjs` (novo, se precisar de teste de renderização).
- Não mexer: `src/App.jsx`, `src/pages/RegisterPage.jsx`, `src/styles/theme.js`, `backend/`, `public/scorm/`, `.env.production`.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. A renderização do `LoginPage` sem evento mostra, nesta ordem: faixa com `/logo-iaclube.png` em fundo `#152A47`, campos E-mail e Senha, links "Esqueci a senha" e "Não recebeu a confirmação de e-mail?", botões "Criar conta" e "Entrar". Não há `<details>` nem as classes `login-help`/`login-verification` em caixas brancas.
- [ ] 2. Com `event = { name: "Evento X", color_primary: "#63BF7F", logo_url: null }`, a faixa tem fundo `#63BF7F`, mostra o círculo com "E" e o nome "Evento X", e o botão "Entrar" tem fundo `#63BF7F` e texto `#152A47`. Com `color_primary` ausente ou inválido, a faixa usa `#152A47`.
- [ ] 3. Em `LoginPage.css` estão os valores da seção Premissas (cartão 480px e raio 24px, campos de 52px e borda `#9CA3AF`, botões de 17px com raio 999px, painel `#9B1C1C`, tremor desligado por `prefers-reduced-motion`), e nenhum texto branco fica sobre o corpo branco do cartão.
- [ ] 4. Quando o login falha, o painel de erro (`role="alert"`) aparece com "!" e a mensagem, os campos de e-mail e senha ficam com a borda de erro, e a dica "Confira os dados e tente de novo." só aparece nesse caso. Coberto por teste de navegador com a fixture; sem navegador, fica registrado como não testado e é conferido por leitura do código.
- [ ] 5. As chamadas de API (`/auth/login`, `/auth/forgot-password`, `/auth/reset-password`, `/auth/resend-email-verification`, `/auth/verify-email`) e o corpo delas continuam iguais; `git diff` não mexe em `App.jsx`, `theme.js` nem `RegisterPage.jsx`.
- [ ] 6. `tests/frontend/loginPage.browser.mjs` está ajustado aos textos novos (sem a caixa "Não recebeu a confirmação" que abria o botão "Reenviar confirmação de e-mail") e, se houver Edge e Playwright, passa. `npm run lint`, `npm run build` e `node --test tests/frontend/*.test.mjs` passam, e o bundle não contém `127.0.0.1:8000`.
