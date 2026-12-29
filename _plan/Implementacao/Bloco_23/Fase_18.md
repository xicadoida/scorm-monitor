# Bloco 23 · Fase 18: Início completo: lembrete e vincular

Status: pendente

## Pedido
O dono quer o protótipo do Bloco 23 como o modo administrador do LMS, com tudo o que ele mostra funcionando. Fechar o cartão `Precisa de atenção hoje` do protótipo.

## Premissas
- Linha `N cadastros nunca acessaram` com `Enviar lembrete`: mostra quantas pessoas vão receber e só envia com confirmação. Usa a rota da Fase 17 `POST /email-rules/lembrete_acesso/send` com o público `never` (sem confirmação devolve só a contagem; é essa contagem que alimenta a linha). Só mestre e delegado veem o botão (regra da Fase 17). Esta fase não cria rota de envio nem contagem nova no backend.
- Linha `Curso X sem trilha` ganha `Vincular`, que abre a janela do curso na parte de trilhas (Fase 14).
- Nenhum nome ou e-mail no cartão; quem não pode enviar vê a linha sem o botão.
- Desenho de referência: `_plan/Implementacao/Bloco_23/modelos/painel_admin_v2.html`, estilo V4 (o que abre por padrão; cada tela pela URL `#s=V4&v=home|al|ev|fr|cursos|trilhas|ac`). Dados e avisos `(simulado)` do protótipo são fictícios: a tela real usa a API. É o desenho novo do dono e substitui o `painel_admin.html`; o que ele tiver a mais e esta fase não descreve fica de fora (tela `Pareadores` e botões `Parear`, `Permissões admin`, pílula `← Visão do aluno` solta e o bloco `Ícone e Header da plataforma do evento`).
- Vale o desenho: disposição, cartões, janelas, botões e selos. Não há gaveta (painel lateral): o que o desenho antigo abre de lado abre em janela (pop-up). Cores de `src/styles/theme.js`, sem modo escuro (o site não tem). O painel `Protótipo` do arquivo não é copiado.
- Texto em Montserrat (`var(--lms-font)`, já no projeto); títulos e botões em Ubuntu 700 servida pelo build (`@fontsource/ubuntu`), nunca pelo Google Fonts.
- A logo do painel é `/logo-iaclube_menos.svg` (`public/`), pedida pelo dono. O arquivo tem margem vazia: em 64 px de altura com `margin:-8px 0 -8px -10px`, o desenho fica com uns 48 px e o cabeçalho não cresce. As telas do aluno continuam com a logo delas.
- Nada do que o painel faz hoje some. Antes de entregar, confira a aba pelo glossário em `_plan/Implementacao/Bloco_X/glossario/` (IDs por aba) e pelo código atual, porque o glossário é anterior aos cargos e comentários.
- `panelAccess` de `src/utils/roles.js` continua mandando (`tabs`, `shows`, `readOnly`, `coversEvent`). Só o administrador mestre envia ou troca arquivo SCORM e SVG.
- CSS do admin escopado em `.adm-`: as telas do aluno não mudam. Cores de evento não mudam o painel.
- Se 5173 e 8000 já estiverem no ar, use-os; não suba outra instância.

## Depende de
- Fase 02
- Fase 14
- Fase 17

## Escopo
- Pode mexer: `src/pages/AdminPage.jsx` (só o que a fase precisar de dados, chamadas e roteamento; o arquivo usa CRLF, preserve), `src/pages/admin/`, `src/components/admin/`, `src/utils/adminHome.js`, testes.
- Não mexer: `public/scorm/`, telas do aluno e a dock do administrador na tela do aluno (`src/components/AdminDock.jsx`, `AdminDock.css`, `src/utils/adminDock.js`).

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. A contagem de nunca acessaram bate com um cenário de teste.
- [ ] 2. `Enviar lembrete` pede confirmação com a quantidade e cancelar não envia (teste).
- [ ] 3. `Vincular` abre a janela certa e o vínculo tira a linha do cartão.
- [ ] 4. Revisar testes defasados antes de entregar. `node --test tests/frontend/*.test.mjs` (arquivo a arquivo se o cache do Vite der EBUSY), `npm run lint` e `npm run build` passam.
