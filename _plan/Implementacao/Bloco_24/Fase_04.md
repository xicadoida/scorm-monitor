# Bloco 24 · Fase 04: Mensagens nos fluxos de entrada (frontend)

Status: pendente

## Pedido
Login, cadastro, recuperação de senha e confirmação de e-mail passam a mostrar a mensagem certa para cada falha de servidor, com o dicionário da Fase 02, no lugar dos textos soltos de hoje.

## Premissas
- Regras do dicionário (Fase 02, `src/utils/serverErrors.js`): 5xx mostra sempre o texto fixo; 4xx mostra a mensagem da API quando houver (ex.: "E-mail ou senha incorretos."); 401 e 429 têm texto fixo; falha de `fetch` vira `offline`, `unreachable` ou `timeout`; corpo que não é JSON não derruba a tela.
- Textos que já existem e **continuam como estão** quando a API os manda (são específicos e já escritos pelo dono): mensagens de credencial inválida, e-mail já cadastrado, senha fraca, conta bloqueada, link expirado.
- 🤖 **Login com 429:** o login já lê `Retry-After` (`src/pages/LoginPage.jsx`, perto da linha 178). Manter o comportamento e o texto de tempo; só passar a usar `describeFailure` para o resto, de modo que o formato "Aguarde N segundos/minutos" fique igual em um lugar só.
- 🤖 **Sessão expirada:** `src/main.jsx` já limpa a sessão e dispara `lms-session-expired` quando uma chamada autenticada volta 401. Conferir onde `App.jsx` reage ao evento e, ao voltar para a tela de login, mostrar **uma vez** "Sua sessão expirou. Entre de novo para continuar." (texto do dicionário, chave `401`), sem repetir em cada nova abertura.
- Substituir, nestes arquivos, só os **textos de falha de servidor e de rede**; não mudar fluxo, validação de formulário, rota nem texto de regra de negócio.
- Chamadas em segundo plano (batimento, sessão SCORM, progresso) ficam **fora**: continuam silenciosas.

## Depende de
- Fase 02 (a Fase 03 não é pré-requisito)

## Escopo
- Pode mexer: `src/pages/LoginPage.jsx`, `src/pages/RegisterPage.jsx`, `src/App.jsx` (só mensagens de falha da inicialização por token, de recuperação de senha e de confirmação de e-mail, e o aviso de sessão expirada), `tests/frontend/` (testes que afirmam o texto antigo).
- Não mexer: `backend/`, `public/`, `src/utils/authenticatedFetch.js`, `src/main.jsx` (o evento já existe), telas do aluno e do painel.

## O que fazer
1. `grep` dos textos de falha de servidor e de rede nos arquivos acima ("Não foi possível conectar ao servidor", `alert(`, `setError(`, `catch`) e montar no retorno uma tabela: arquivo, texto antigo, categoria nova.
2. Trocar cada um por `describeFailure`/`describeResponse` (ou pelo `message` já pronto), conservando a mensagem específica da API nos 4xx.
3. Login: manter a contagem regressiva ou o texto de espera do 429, agora vindo do dicionário.
4. Aviso único de sessão expirada na tela de login.
5. **Revisar testes defasados antes de entregar:** `loginPage.browser.mjs`, `loginPage.test.mjs` e demais que citem as mensagens antigas.

## Cobertura de testes
- Navegador (API mockada) para login, cadastro, recuperar senha e confirmar e-mail: 500, 503, 502 com corpo HTML, queda de rede, 429 com `Retry-After`, 401 depois de sessão aberta (aviso uma vez), e um 4xx com mensagem da API (aparece a da API).
- Os testes de login e cadastro de antes passam com os textos atualizados. `npm run lint` e `npm run build`.

## Handoff de deploy
Upload manual do frontend na Hostinger. Sem mudança na VPS.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. No login, no cadastro, na recuperação de senha e na confirmação de e-mail, 500, 502, 503, queda de rede e corpo que não é JSON mostram o texto fixo do dicionário, sem texto do servidor.
- [ ] 2. 4xx com mensagem da API continua mostrando a mensagem da API; 429 mostra o tempo de espera.
- [ ] 3. Sessão expirada volta ao login com "Sua sessão expirou. Entre de novo para continuar." uma só vez.
- [ ] 4. Nenhum fluxo mudou (mesmas rotas, mesmas validações); testes que citavam o texto antigo foram atualizados.
- [ ] 5. `node --test tests/frontend/*.test.mjs` (arquivo a arquivo se o cache do Vite der EBUSY), `loginPage.browser.mjs` e os browser novos, `npm run lint` e `npm run build` passam.
