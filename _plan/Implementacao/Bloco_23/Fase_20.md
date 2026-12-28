# Bloco 23 · Fase 20: Tela de e-mails e regras

Status: bloqueada

## Pedido
O dono quer o protótipo do Bloco 23 como o modo administrador do LMS, com tudo o que ele mostra funcionando. A aba `E-mails`: editar o que o sistema envia e ver as regras.

## Premissas
- **Falta o dono escolher** o estilo da prévia `modelos/email.html` (de E0 a E10), a ordem das partes do e-mail e quais partes aparecem. Quem desbloqueia escreve a escolha aqui.
- A prévia é o próprio painel do protótipo com a edição de e-mail por cima. No E0 nada muda além do botão `Editar e-mail` em cada linha de `Automação → Regras automáticas`, abrindo a janela padrão do painel. Só o E10 cria o item `E-mails` no menu.
- A tela avisa que o disparo automático ainda não está ativo (ver Bloco X); as regras nascem desligadas, mesmo que a prévia mostre duas ligadas.
- Variáveis clicáveis, prévia do e-mail, `Restaurar o padrão`, `Enviar teste para mim` e `Salvar` (rotas da Fase 17).
- Ao terminar, acrescentar a tela ao roteiro de teste.
- Desenho de referência: `_plan/Implementacao/Bloco_23/modelos/painel_admin.html`, estilo V4 (o que abre por padrão; cada tela pela URL `#s=V4&v=home|al|ev|fr|cursos|trilhas|ac`). Dados e avisos `(simulado)` do protótipo são fictícios: a tela real usa a API.
- Vale o desenho: disposição, cartões, janelas, gavetas, botões e selos. Cores de `src/styles/theme.js`, sem modo escuro (o site não tem). O painel `Protótipo` do arquivo não é copiado.
- Texto em Montserrat (`var(--lms-font)`, já no projeto); títulos e botões em Ubuntu 700 servida pelo build (`@fontsource/ubuntu`), nunca pelo Google Fonts.
- A logo do painel é `/logo-iaclube_menos.svg` (`public/`), pedida pelo dono. O arquivo tem margem vazia: em 64 px de altura com `margin:-8px 0 -8px -10px`, o desenho fica com uns 48 px e o cabeçalho não cresce. As telas do aluno continuam com a logo delas.
- Nada do que o painel faz hoje some. Antes de entregar, confira a aba pelo glossário em `_plan/Implementacao/Bloco_X/glossario/` (IDs por aba) e pelo código atual, porque o glossário é anterior aos cargos e comentários.
- `panelAccess` de `src/utils/roles.js` continua mandando (`tabs`, `shows`, `readOnly`, `coversEvent`). Só o administrador mestre envia ou troca arquivo SCORM e SVG.
- CSS do admin escopado em `.adm-`: as telas do aluno não mudam. Cores de evento não mudam o painel.
- Se 5173 e 8000 já estiverem no ar, use-os; não suba outra instância.

## Depende de
- Fase 17
- Escolha do dono na prévia (dúvida 7)

## Escopo
- Pode mexer: `src/pages/admin/`, `src/components/admin/`, `src/utils/roles.js`, a constante de ordem no backend, testes, o roteiro.
- Não mexer: `public/scorm/`, telas do aluno e a dock do administrador na tela do aluno (`src/components/AdminDock.jsx`, `AdminDock.css`, `src/utils/adminDock.js`).

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. As Premissas registram o estado escolhido da prévia.
- [ ] 2. Editar e salvar um modelo muda o e-mail de teste.
- [ ] 3. Só mestre e delegado veem a aba (teste de `roles`).
- [ ] 4. Revisar testes defasados antes de entregar. `node --test tests/frontend/*.test.mjs` (arquivo a arquivo se o cache do Vite der EBUSY), `npm run lint` e `npm run build` passam.
