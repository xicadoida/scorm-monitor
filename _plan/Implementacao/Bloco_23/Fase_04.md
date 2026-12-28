# Bloco 23 · Fase 04: Alunos em lote por JSON

Status: pendente

## Pedido
O dono quer o protótipo do Bloco 23 como o modo administrador do LMS, com tudo o que ele mostra funcionando. Na janela `Novo aluno`, o botão `Adicionar em lote`: colar um JSON, conferir um item por página e enviar.

## Premissas
- O texto colado é **JSON**, não `campo: valor` (decisão do dono: uma IA converte qualquer dado em JSON). O desenho do protótipo vale, menos o formato.
- Chaves de aluno: `name`, `email`, `event` (opcional, slug ou nome) e `code` (opcional; sem ele o sistema gera).
- Aceita um objeto (preenche o formulário) ou uma lista (um item por página, para conferir antes de enviar).
- Botão `Copiar modelo` copia um exemplo de JSON. Erro diz qual item e qual chave; chave desconhecida vira aviso.
- Item que já existe **não sobrescreve**: fica na janela com o motivo e os outros seguem.
- Cada item usa as mesmas rotas do cadastro um a um (`/students` e o convite do evento).
- A leitura do JSON fica em `src/utils/batchJson.js`, sem React, com testes, pronta para curso e trilha (Fase 15).
- Nesta fase nenhuma API, banco ou permissão muda. O que a API ainda não sustenta não aparece aqui (o que é novo entra nas Fases 12 em diante): nada de botão sem efeito nem aviso `simulado`.
- Desenho de referência: `_plan/Implementacao/Bloco_23/modelos/painel_admin_v2.html`, estilo V4 (o que abre por padrão; cada tela pela URL `#s=V4&v=home|al|ev|fr|cursos|trilhas|ac`). Dados e avisos `(simulado)` do protótipo são fictícios: a tela real usa a API. É o desenho novo do dono e substitui o `painel_admin.html`; o que ele tiver a mais e esta fase não descreve fica de fora (tela `Pareadores` e botões `Parear`, `Permissões admin`, pílula `← Visão do aluno` solta e o bloco `Ícone e Header da plataforma do evento`).
- Vale o desenho: disposição, cartões, janelas, botões e selos. Não há gaveta (painel lateral): o que o desenho antigo abre de lado abre em janela (pop-up). Cores de `src/styles/theme.js`, sem modo escuro (o site não tem). O painel `Protótipo` do arquivo não é copiado.
- 🤖 O desenho novo não tem seletor de modo (`um item` / `vários`): o leitor decide sozinho. Objeto, ou lista com um item, preenche o formulário aberto; lista com vários itens vira uma página por item, para conferir e enviar.
- Texto em Montserrat (`var(--lms-font)`, já no projeto); títulos e botões em Ubuntu 700 servida pelo build (`@fontsource/ubuntu`), nunca pelo Google Fonts.
- A logo do painel é `/logo-iaclube_menos.svg` (`public/`), pedida pelo dono. O arquivo tem margem vazia: em 64 px de altura com `margin:-8px 0 -8px -10px`, o desenho fica com uns 48 px e o cabeçalho não cresce. As telas do aluno continuam com a logo delas.
- Nada do que o painel faz hoje some. Antes de entregar, confira a aba pelo glossário em `_plan/Implementacao/Bloco_X/glossario/` (IDs por aba) e pelo código atual, porque o glossário é anterior aos cargos e comentários.
- `panelAccess` de `src/utils/roles.js` continua mandando (`tabs`, `shows`, `readOnly`, `coversEvent`). Só o administrador mestre envia ou troca arquivo SCORM e SVG.
- CSS do admin escopado em `.adm-`: as telas do aluno não mudam. Cores de evento não mudam o painel.
- Se 5173 e 8000 já estiverem no ar, use-os; não suba outra instância.

## Depende de
- Fase 03

## Escopo
- Pode mexer: `src/pages/admin/`, `src/components/admin/`, `src/utils/batchJson.js` (novo), testes.
- Não mexer: `backend/`, `public/scorm/`, telas do aluno (`Dashboard.jsx`, `Journey.jsx`, `TrackDetail.jsx`, `LoginPage.jsx` e componentes que só elas usam); a dock do administrador na tela do aluno (`src/components/AdminDock.jsx`, `AdminDock.css`, `src/utils/adminDock.js`), já definida pelo dono.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Testes cobrem: objeto único, lista, JSON inválido, chave desconhecida, evento inexistente e código gerado.
- [ ] 2. Um item com e-mail repetido falha sozinho, mostra o motivo e não impede os outros.
- [ ] 3. `Copiar modelo` devolve um JSON que o próprio leitor aceita (teste).
- [ ] 4. O botão não aparece para quem não pode cadastrar aluno.
- [ ] 5. Revisar testes defasados antes de entregar. `node --test tests/frontend/*.test.mjs` (arquivo a arquivo se o cache do Vite der EBUSY), `npm run lint` e `npm run build` passam.
