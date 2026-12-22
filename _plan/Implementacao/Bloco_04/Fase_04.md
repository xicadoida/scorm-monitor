# Bloco 04 · Fase 04: Frontend, telas próprias de "Esqueci a senha" e de confirmação de e-mail

Status: pendente

## Pedido
"Esqueci a senha" e "Reenviar confirmação de e-mail" deixam de ser blocos remendados dentro do cartão de login e viram **telas próprias**, no mesmo cartão E3 (a faixa com a logo continua no topo), com título, texto, campo de e-mail e botões. As telas de link por e-mail (nova senha e confirmar e-mail) seguem o mesmo padrão. A lógica e as chamadas de API não mudam.

Referência visual: protótipo `_plan/Implementacao/Bloco_04/modelos/login.html`, menu "Tela" (Esqueci a senha e Confirmação de e-mail).

## Premissas
Decisão do dono: essas duas telas são **telas próprias no mesmo cartão**, não pop-up. (O protótipo e o README do bloco mostram isso, e o código de hoje já troca o conteúdo do cartão por estado, sem pop-up. Uma frase antiga do plano falava em pop-up; ela foi corrigida.)

Padrão de cada tela (valores do protótipo):
- **Título** `<h2>`: 24px, peso 800, `#152A47`, centralizado, margem inferior 8px.
- **Texto:** 15px, altura de linha 1,5, `#1F2937`, centralizado, margem inferior 18px.
- **Campo de e-mail:** igual ao do login (Fase 03). Estas telas não têm campo de senha.
- **Botões:** "Voltar" (secundário) e o principal da tela, com o mesmo desenho da Fase 03.

As telas:
- **Esqueci a senha:** título "Esqueci a senha"; texto "Informe o e-mail do cadastro e enviaremos um link para criar uma nova senha."; entre o campo e os botões, um link de duas linhas alinhado à direita, sem ícone: "Precisa confirmar seu e-mail?" e, na linha de baixo, "Enviar link de confirmação", que abre a tela de confirmação. Botões: "Voltar" e "Enviar link".
- **Reenviar confirmação de e-mail:** título "Reenviar confirmação de e-mail"; texto: "Confira o endereço informado e solicite o link por esta página do evento. Veja também spam e lixo eletrônico. Se pedir outro link, use o mais recente. Se não chegar, procure a organização do evento para verificar o envio." (é o texto de hoje); botões "Voltar" e "Reenviar link".
- **Nova senha** (link de recuperação): título "Crie uma nova senha"; campo "Nova senha (mínimo 6 caracteres)"; botões "Voltar" e "Salvar senha". O protótipo não desenha esta tela; ela segue o mesmo padrão.
- **Confirmar e-mail** (link de confirmação): título "Confirmar e-mail"; o texto de hoje ("Confirme seu e-mail para ativar o acesso." ou, quando a API pede senha, "Defina uma senha para concluir a confirmação."), campo de senha só nesse caso; botões "Voltar" e "Confirmar e-mail" (ou "Definir senha e confirmar"). Também sem desenho no protótipo.
- **Avisos** (erro e sucesso, no desenho da Fase 03) aparecem entre o texto e o campo. A mensagem de sucesso depois do envio fica na mesma tela, como hoje.
- "Voltar" nas duas primeiras telas volta ao login e limpa erro e aviso, como `closeSecondaryMode` faz hoje.

Decisões do planejador:
- Não há mais `.login-help` (caixas brancas) nem `.login-verification`: remova esse CSS quando nada mais o usar.
- A caixa "Seu e-mail ainda precisa de confirmação." do login (quando `needsVerification`) já ficou como texto simples na Fase 03; esta fase não a muda.

## Depende de
- Fase 03 (cartão E3, faixa, campos, botões e painéis de aviso).

## Escopo
- Pode mexer: `src/pages/LoginPage.jsx`, `src/pages/LoginPage.css`, `tests/frontend/loginPage.browser.mjs` e `tests/frontend/fixtures/login.jsx`/`login.html`, `tests/frontend/loginPage.test.mjs`.
- Não mexer: `src/App.jsx`, `src/pages/RegisterPage.jsx`, `src/styles/theme.js`, `backend/`, `public/scorm/`.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Clicar em "Esqueci a senha" abre a tela com o título, o texto e o link de duas linhas da seção Premissas, sem campo de senha, com os botões "Voltar" e "Enviar link". Clicar em "Não recebeu a confirmação de e-mail?" (no login) ou em "Enviar link de confirmação" abre a tela "Reenviar confirmação de e-mail" com o texto da seção Premissas e os botões "Voltar" e "Reenviar link".
- [ ] 2. "Voltar" retorna ao login sem erro nem aviso. "Enviar link" chama `/auth/forgot-password` e "Reenviar link" chama `/auth/resend-email-verification`, os dois com `{ email, event_slug }`, e o aviso de sucesso aparece na mesma tela. A resposta 429 mostra "Aguarde N minuto(s)" no painel de erro. Coberto pelo teste de navegador atualizado com a fixture; sem navegador, conferido por leitura e registrado como não testado.
- [ ] 3. As telas de nova senha (`resetToken`) e de confirmar e-mail (`verificationToken`) mostram título, texto e botões do padrão acima, usam os mesmos endpoints de antes (`/auth/reset-password`, `/auth/verify-email`) e não deixam texto branco sobre o corpo branco do cartão.
- [ ] 4. `grep` em `src/pages/LoginPage.jsx` e `LoginPage.css` não encontra `login-help`, `login-verification` nem `<details`.
- [ ] 5. `tests/frontend/loginPage.browser.mjs` cobre o fluxo novo (link abre a tela, reenvio sem senha, `event_slug` no corpo, limite 429, login confirmado, 320px sem transbordar) e, com Edge e Playwright, passa. `npm run lint`, `npm run build` e `node --test tests/frontend/*.test.mjs` passam, e `git diff` não toca `App.jsx`, `theme.js` nem `RegisterPage.jsx`.
