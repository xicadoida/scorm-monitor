# Bloco 23 · Fase 13: Trilhas: criar, editar e apagar na tela

Status: pendente

## Pedido
O dono quer o protótipo do Bloco 23 como o modo administrador do LMS, com tudo o que ele mostra funcionando. Na aba `Trilhas`, o botão `+ Nova trilha`, a janela de edição com pré-visualização e `Apagar`.

## Premissas
- Janela do protótipo (`Novo trilha` / `Editar trilha`): nome, área, perfis, relação entre os cursos, descrição, imagem e cursos em ordem.
- `Apagar` pede para digitar `EXCLUIR` e arquiva (rota da Fase 12).
- O campo `Arquivos` do desenho **não entra** e a janela não mostra campo nem botão no lugar dele. Decisão do dono: fica de fora, porque não há outro arquivo a anexar além da imagem (dúvida 14, fechada em 28/12/2026).
- 🤖 Imagem da trilha: mesmo envio de imagem que os eventos já usam (`event_images.py` como referência); SVG só o mestre. O endereço fica em `tracks.image_url` (coluna criada na Fase 12).
- `+ Novo ▾` do Início passa a oferecer Trilha para quem pode.
- O curso também se liga a trilha pela janela do curso (Fase 14).
- Desenho de referência: `_plan/Implementacao/Bloco_23/modelos/painel_admin_v2.html`, estilo V4 (o que abre por padrão; cada tela pela URL `#s=V4&v=home|al|ev|fr|cursos|trilhas|ac`). Dados e avisos `(simulado)` do protótipo são fictícios: a tela real usa a API. É o desenho novo do dono e substitui o `painel_admin.html`; o que ele tiver a mais e esta fase não descreve fica de fora (tela `Pareadores` e botões `Parear`, `Permissões admin`, pílula `← Visão do aluno` solta e o bloco `Ícone e Header da plataforma do evento`).
- Vale o desenho: disposição, cartões, janelas, botões e selos. Não há gaveta (painel lateral): o que o desenho antigo abre de lado abre em janela (pop-up). Cores de `src/styles/theme.js`, sem modo escuro (o site não tem). O painel `Protótipo` do arquivo não é copiado.
- Campos com `*` em `Nova trilha`: `Nome da trilha`, `Área de conhecimento` e `Perfis da área`; a trilha também precisa de pelo menos um curso. Sem isso o botão avisa (`Informe o nome da trilha`, `Selecione a área de conhecimento`, `Selecione pelo menos um perfil`, `Adicione pelo menos um curso à trilha`) e não envia.
- Texto em Montserrat (`var(--lms-font)`, já no projeto); títulos e botões em Ubuntu 700 servida pelo build (`@fontsource/ubuntu`), nunca pelo Google Fonts.
- A logo do painel é `/logo-iaclube_menos.svg` (`public/`), pedida pelo dono. O arquivo tem margem vazia: em 64 px de altura com `margin:-8px 0 -8px -10px`, o desenho fica com uns 48 px e o cabeçalho não cresce. As telas do aluno continuam com a logo delas.
- Nada do que o painel faz hoje some. Antes de entregar, confira a aba pelo glossário em `_plan/Implementacao/Bloco_X/glossario/` (IDs por aba) e pelo código atual, porque o glossário é anterior aos cargos e comentários.
- `panelAccess` de `src/utils/roles.js` continua mandando (`tabs`, `shows`, `readOnly`, `coversEvent`). Só o administrador mestre envia ou troca arquivo SCORM e SVG.
- CSS do admin escopado em `.adm-`: as telas do aluno não mudam. Cores de evento não mudam o painel.
- Se 5173 e 8000 já estiverem no ar, use-os; não suba outra instância.
- 🤖 (29/12/2026) A lista de trilhas que se edita vem de `GET /catalog/export/trails`: `GET /tracks` omite trilha sem curso ativo, que sumiria da tela.
- 🤖 (29/12/2026) `POST /tracks` exige código e o protótipo não o mostra: `Nova trilha` ganha o campo obrigatório `Código`, como o de curso novo. Na edição o código não muda.
- 🤖 (29/12/2026) `PUT /tracks/{code}` só muda o que vier: enviar apenas os campos que a janela mostra, para não apagar tema, competências nem cursos previstos.

## Depende de
- Fase 12
- Fase 06

## Escopo
- Pode mexer: `src/pages/AdminPage.jsx` (só o que a fase precisar de dados, chamadas e roteamento; o arquivo usa CRLF, preserve), `src/components/EventImageField.jsx` (só para servir também à trilha, sem mudar o do evento), `src/pages/admin/`, `src/components/admin/`, `src/utils/`, `backend/` só para o envio da imagem, testes.
- Não mexer: `public/scorm/`, telas do aluno e a dock do administrador na tela do aluno (`src/components/AdminDock.jsx`, `AdminDock.css`, `src/utils/adminDock.js`).

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Criar, editar, reordenar cursos e arquivar funcionam e persistem ao recarregar.
- [ ] 2. Consulta e administrador de evento não veem `+ Nova trilha`, editar nem apagar (teste).
- [ ] 3. `Apagar` só libera depois de digitar `EXCLUIR`.
- [ ] 4. Revisar testes defasados antes de entregar. `node --test tests/frontend/*.test.mjs` (arquivo a arquivo se o cache do Vite der EBUSY), `npm run lint` e `npm run build` passam.
