# Bloco 24 · Fase 06: Mensagens no painel do administrador (frontend)

Status: pendente

## Pedido
O painel do administrador e o relatório passam a mostrar a mensagem certa para cada falha de servidor, com o dicionário da Fase 02, no lugar dos `alert` e textos soltos ("Não foi possível conectar ao servidor para publicar o curso." e parecidos).

## Premissas
- Regras do dicionário (Fase 02): 5xx texto fixo; 4xx mensagem da API quando houver (no painel quase sempre há: "Esta pessoa já tem este cargo.", "Curso fora deste evento: ..."); 401 e 429 texto fixo; rede e tempo esgotado têm categoria própria; corpo que não é JSON não derruba a tela.
- `src/pages/AdminPage.jsx` tem uns 28 `fetch`. Depois do **Bloco 23**, o painel passa a viver em `src/pages/admin/` (abas) e `src/components/admin/`. 🤖 **Rode esta fase depois do Bloco 23** para não refazer; se rodar antes, vale para o `AdminPage.jsx` atual, e o que o Bloco 23 mover leva o utilitário junto (a troca é por chamada de função, não por texto copiado).
- 🤖 Forma de mostrar: uma **aba ou lista que não carregou** mostra `ErrorScreen compact` (Fase 03) com "Tentar de novo"; uma **ação** (criar, editar, apagar, publicar, enviar arquivo, conceder cargo) mostra a mensagem no aviso que a tela já usa, ou `alert` se for o que o código usa hoje; **não** introduzir um sistema novo de avisos neste bloco.
- 403 no painel: texto da API se houver ("Acesso restrito ao administrador mestre."), senão o do dicionário. Nenhum 403 pode deixar a aba vazia sem explicação (o painel por cargo, Bloco 20, já evita carregar o que o cargo não pode).
- Envio de arquivo SCORM e de imagem: 413 usa o texto "O arquivo é grande demais para enviar." e `timeout` o de tempo esgotado; o envio longo não ganha limite de tempo novo nesta fase.
- Não mudar fluxo, rota, permissão nem desenho.

## Depende de
- Fases 02 e 03 (e, por recomendação, o Bloco 23 concluído)

## Escopo
- Pode mexer: `src/pages/AdminPage.jsx` (ou, depois do Bloco 23, `src/pages/admin/*` e `src/components/admin/*`), `src/pages/ReportPage.jsx`, `tests/frontend/`.
- Não mexer: `backend/`, `public/`, telas do aluno, `LoginPage.jsx`, `RegisterPage.jsx`, `src/utils/roles.js`.

## O que fazer
1. `grep` dos textos de falha ("Não foi possível", `alert(`, `setError(`, `catch`, `response.ok`) e montar no retorno uma tabela: arquivo e aba, texto antigo, forma nova, categoria.
2. Aplicar `describeFailure`/`describeResponse` e `ErrorScreen compact` conforme a tabela.
3. **Revisar testes defasados antes de entregar:** `adminRoles`, `adminAccess`, `courseCode`, `switchEvent` e demais `*.browser.mjs` do painel.

## Cobertura de testes
- Navegador (API mockada) em duas ou três abas representativas (por exemplo Alunos, Cursos, Acessos e perfis): 500, 503, queda de rede e corpo HTML na carga mostram a tela compacta com "Tentar de novo"; uma ação com 409 e uma com 500 mostram a mensagem esperada; 403 mostra a mensagem da API.
- Testes de antes passam com os textos atualizados. `npm run lint` e `npm run build`.

## Handoff de deploy
Upload manual do frontend na Hostinger. Sem mudança na VPS.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Nenhum texto "Não foi possível conectar ao servidor..." solto sobra no painel nem no relatório: tudo vem de `serverErrors.js`, com a tabela arquivo e texto no retorno.
- [ ] 2. Aba que não carrega mostra a tela compacta com "Tentar de novo"; ação que falha mostra a mensagem certa (4xx da API, 5xx fixa).
- [ ] 3. Nenhum 403 deixa a aba vazia sem explicação.
- [ ] 4. Fluxos, rotas e permissões do painel não mudaram; testes defasados atualizados.
- [ ] 5. `node --test tests/frontend/*.test.mjs` (arquivo a arquivo se o cache do Vite der EBUSY), os `*.browser.mjs` do painel, `npm run lint` e `npm run build` passam.
