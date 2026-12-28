# Bloco 23 · Fase 19: Celular, limpeza e roteiro de teste

Status: pendente

## Pedido
Fechar o bloco: conferir todas as telas no celular, tirar o que sobrou do visual antigo e escrever o roteiro de teste do dono.

## Premissas
- Em 375 px, blocos da aba `Frequência` passam do contêiner (até 32 px): corrigir no passe de celular.
- Substitui a Fase 10, agora que as funções novas entraram.
- **A aba `Acessos e perfis` e a seção `Cargos` ficam como estão** (são do Bloco 22, decisão do dono, 28/12/2026): continuam em `AdminPage.jsx` com o estilo antigo que usam. Esta fase só remove do `<style>` e do código o que **nenhuma** outra tela usa, e essa aba está fora da conferência de celular e da limpeza de classes `admin-`.
- Sai o bloco `<style>` antigo de `AdminPage.jsx` e o que mais não for usado. `AdminPage.jsx` fica com estado, carga de dados e escolha da tela.
- O relatório do professor (`ReportPage`) e a dock do administrador na tela do aluno (`AdminDock`) não mudam.
- As telas das Fases 20 (`Regras automáticas`) e 21 (retenção) entram no roteiro pelas próprias fases; se já existirem quando esta rodar, conferir que estão lá, e, se ainda não, o roteiro deixa uma linha dizendo que essas duas telas vêm depois.
- Roteiro em `_plan/Implementacao/Bloco_23/roteiro_de_teste.md`: passos curtos por tela e por cargo, em linguagem simples, sem senha nem e-mail real. Inclui o que precisa rodar (migrações locais).
- Desenho de referência: `_plan/Implementacao/Bloco_23/modelos/painel_admin_v2.html`, estilo V4 (o que abre por padrão; cada tela pela URL `#s=V4&v=home|al|ev|fr|cursos|trilhas|ac`). Dados e avisos `(simulado)` do protótipo são fictícios: a tela real usa a API. É o desenho novo do dono e substitui o `painel_admin.html`; o que ele tiver a mais e esta fase não descreve fica de fora (tela `Pareadores` e botões `Parear`, `Permissões admin`, pílula `← Visão do aluno` solta e o bloco `Ícone e Header da plataforma do evento`).
- Vale o desenho: disposição, cartões, janelas, botões e selos. Não há gaveta (painel lateral): o que o desenho antigo abre de lado abre em janela (pop-up). Cores de `src/styles/theme.js`, sem modo escuro (o site não tem). O painel `Protótipo` do arquivo não é copiado.
- Texto em Montserrat (`var(--lms-font)`, já no projeto); títulos e botões em Ubuntu 700 servida pelo build (`@fontsource/ubuntu`), nunca pelo Google Fonts.
- A logo do painel é `/logo-iaclube_menos.svg` (`public/`), pedida pelo dono. O arquivo tem margem vazia: em 64 px de altura com `margin:-8px 0 -8px -10px`, o desenho fica com uns 48 px e o cabeçalho não cresce. As telas do aluno continuam com a logo delas.
- Nada do que o painel faz hoje some. Antes de entregar, confira a aba pelo glossário em `_plan/Implementacao/Bloco_X/glossario/` (IDs por aba) e pelo código atual, porque o glossário é anterior aos cargos e comentários.
- `panelAccess` de `src/utils/roles.js` continua mandando (`tabs`, `shows`, `readOnly`, `coversEvent`). Só o administrador mestre envia ou troca arquivo SCORM e SVG.
- CSS do admin escopado em `.adm-`: as telas do aluno não mudam. Cores de evento não mudam o painel.
- Se 5173 e 8000 já estiverem no ar, use-os; não suba outra instância.

## Depende de
- Fases 01 a 09 e 12 a 18

## Escopo
- Pode mexer: `src/pages/AdminPage.jsx`, `src/pages/admin/`, `src/components/admin/`, testes, `_plan/Implementacao/Bloco_23/roteiro_de_teste.md`.
- Não mexer: `backend/`, `public/scorm/`, telas do aluno (`Dashboard.jsx`, `Journey.jsx`, `TrackDetail.jsx`, `LoginPage.jsx` e componentes que só elas usam); a dock do administrador na tela do aluno (`src/components/AdminDock.jsx`, `AdminDock.css`, `src/utils/adminDock.js`), já definida pelo dono.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Nenhuma tela do painel refeita neste bloco tem rolagem horizontal da página em 500 e 1024 px (a aba `Acessos e perfis` fica de fora).
- [ ] 2. Não sobra bloco `<style>` nem classe `admin-` antiga sem uso em `AdminPage.jsx`; o que a aba `Acessos e perfis` ainda usa fica.
- [ ] 3. O roteiro cobre todas as abas refeitas e os quatro cargos com acesso, e diz que `Acessos e perfis` continua como antes até o Bloco 22.
- [ ] 4. `python -m unittest discover -s tests -v` passa (rodado de dentro de `backend/`).
- [ ] 5. Revisar testes defasados antes de entregar. `node --test tests/frontend/*.test.mjs` (arquivo a arquivo se o cache do Vite der EBUSY), `npm run lint` e `npm run build` passam.
