# Bloco 23 · Fase 01: Base visual e barra do modo admin

Status: pendente

## Pedido
O dono quer o protótipo do Bloco 23 como o modo administrador do LMS. Criar a base do visual novo em `src/components/admin/` (botão, cartão, janela, gaveta, tabela, selo, número em destaque e `admin.css`) e trocar o cabeçalho e as abas do painel pela barra do protótipo.

## Premissas
- A barra: logo, grupos `Pessoas` (Alunos, Turmas e matrículas, Eventos, Frequência), `Conteúdo` (Cursos) e `Acompanhamento` (Acessos e perfis), e o botão `↪`. Abaixo, o título da tela e o selo `Perfil: <cargo>`. `Início` e `Trilhas` entram nas Fases 02 e 06.
- 🤖 `↪` volta à plataforma (chama `onBack`), com o rótulo acessível `Voltar à plataforma`. Não desloga.
- 🤖 Turmas e matrículas fica no menu `Pessoas`, embora o protótipo não a mostre.
- Grupo sem nenhuma aba permitida não aparece.
- O conteúdo de cada aba fica como está, dentro da casca nova; os cartões de contagem também ficam até a Fase 02.
- No celular a barra não quebra em uma pílula alta como no protótipo: cantos menores e itens em linhas, ou menu recolhido.
- Desenho de referência: `_plan/Implementacao/Bloco_23/modelos/painel_admin.html`, estilo V4 (o que abre por padrão; cada tela pela URL `#s=V4&v=home|al|ev|fr|cursos|trilhas|ac`). Dados e avisos `(simulado)` do protótipo são fictícios: a tela real usa a API.
- Vale o desenho: disposição, cartões, janelas, gavetas, botões e selos. Cores de `src/styles/theme.js`, sem modo escuro (o site não tem). O painel `Protótipo` do arquivo não é copiado.
- Texto em Montserrat (`var(--lms-font)`, já no projeto); títulos e botões em Ubuntu 700 servida pelo build (`@fontsource/ubuntu`), nunca pelo Google Fonts.
- A logo é `/logo-iaclube.png`, do repositório. Nunca a imagem embutida no protótipo.
- Nenhuma API, banco ou regra de permissão muda. O que a API não sustenta não aparece: nada de botão sem efeito nem aviso `simulado`.
- Nada do que o painel faz hoje some. Antes de entregar, confira a aba pelo glossário em `_plan/Implementacao/Bloco_X/glossario/` (IDs por aba) e pelo código atual, porque o glossário é anterior aos cargos e comentários.
- `panelAccess` de `src/utils/roles.js` continua mandando (`tabs`, `shows`, `readOnly`, `coversEvent`). Só o administrador mestre envia ou troca arquivo SCORM e SVG.
- CSS do admin escopado em `.adm-`: as telas do aluno não mudam. Cores de evento não mudam o painel.
- Se 5173 e 8000 já estiverem no ar, use-os; não suba outra instância.

## Depende de
- nada

## Escopo
- Pode mexer: `src/pages/AdminPage.jsx`, `src/components/admin/` (novo), `src/styles/`, `package.json` e `package-lock.json` (só `@fontsource/ubuntu`), testes em `tests/frontend/`.
- Não mexer: `backend/`, `public/scorm/`, telas do aluno (`Dashboard.jsx`, `Journey.jsx`, `TrackDetail.jsx`, `LoginPage.jsx` e componentes que só elas usam).

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. A barra mostra `/logo-iaclube.png` e os grupos; um teste cobre mestre, delegado, administrador de evento e consulta, cada um só com as abas de `panelAccess().tabs`.
- [ ] 2. As seis abas atuais abrem pelo menu e `↪` chama `onBack`.
- [ ] 3. A Ubuntu vem do build: `src/` e `index.html` não citam `fonts.googleapis`.
- [ ] 4. Em 1280 e 500 px não há rolagem horizontal na página e a barra continua legível.
- [ ] 5. Revisar testes defasados antes de entregar, inclusive os `*.browser.mjs` do painel (`adminRoles`, `adminAccess`, `courseCode`). `node --test tests/frontend/*.test.mjs` (arquivo a arquivo se o cache do Vite der EBUSY), `npm run lint` e `npm run build` passam.
