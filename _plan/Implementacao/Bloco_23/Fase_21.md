# Bloco 23 · Fase 21: Retenção por capítulo

Status: pendente

## Pedido
O dono quer o protótipo do Bloco 23 como o modo administrador do LMS, com tudo o que ele mostra funcionando. O gráfico de retenção na janela do curso e a linha `perde N pontos no capítulo` do Início.

## Premissas
- Decisão do dono (28/12/2026): o gráfico é feito aqui, como o Bloco 23 declara, sem esperar nem executar o Bloco 18. O que aquele bloco faz além disso (percentual do curso, zerar progresso) fica fora.
- O dado sai do que o pacote já grava em `course_sessions` (`suspend_data`, `lesson_location`); os capítulos do curso estão em `course_chapters`. O `suspend_data` do Rise 360 costuma vir compactado: é hipótese a conferir.
- **Primeiro medir, depois contar.** Abrir um pacote Rise 360 com quiz e mais de um capítulo (de `public/scorm/` ou `public/scorm/_local/`, só leitura) num navegador sem janela (playwright-core com Edge, como nos `tests/frontend/*.browser.mjs`), com uma API SCORM falsa que registra cada gravação: abrir e fechar, concluir capítulo por capítulo. Sem usar o banco do dono. Anotar em `docs/RISE360_PROGRESSO.md` como saber quais capítulos foram concluídos e guardar as amostras, sem dado pessoal, em `backend/tests/fixtures/rise360/`.
- 🤖 Se o pacote não permitir saber os capítulos concluídos, a fase para e registra o bloqueio. Nunca estimar nem inventar número.
- 🤖 Barra do capítulo N = parte dos alunos que abriram o curso e concluíram o capítulo N. Vale o registro não vazio mais recente de cada aluno (cada abertura cria uma sessão sem nada gravado). Curso sem dado legível mostra "sem dado".
- 🤖 Queda destacada e linha no Início a partir de 15 pontos entre um capítulo e o seguinte, como na prévia.
- A leitura do `suspend_data` fica numa função pura no `backend/`, testada com as amostras. Sem migração.
- Desenho de referência: `_plan/Implementacao/Bloco_23/modelos/painel_admin_v2.html`, estilo V4 (o que abre por padrão; cada tela pela URL `#s=V4&v=home|al|ev|fr|cursos|trilhas|ac`). Dados e avisos `(simulado)` do protótipo são fictícios: a tela real usa a API. É o desenho novo do dono e substitui o `painel_admin.html`; o que ele tiver a mais e esta fase não descreve fica de fora (tela `Pareadores` e botões `Parear`, `Permissões admin`, pílula `← Visão do aluno` solta e o bloco `Ícone e Header da plataforma do evento`).
- Vale o desenho: disposição, cartões, janelas, botões e selos. Não há gaveta (painel lateral): o que o desenho antigo abre de lado abre em janela (pop-up). Cores de `src/styles/theme.js`, sem modo escuro (o site não tem). O painel `Protótipo` do arquivo não é copiado.
- Texto em Montserrat (`var(--lms-font)`, já no projeto); títulos e botões em Ubuntu 700 servida pelo build (`@fontsource/ubuntu`), nunca pelo Google Fonts.
- A logo do painel é `/logo-iaclube_menos.svg` (`public/`), pedida pelo dono. O arquivo tem margem vazia: em 64 px de altura com `margin:-8px 0 -8px -10px`, o desenho fica com uns 48 px e o cabeçalho não cresce. As telas do aluno continuam com a logo delas.
- Nada do que o painel faz hoje some. Antes de entregar, confira a aba pelo glossário em `_plan/Implementacao/Bloco_X/glossario/` (IDs por aba) e pelo código atual, porque o glossário é anterior aos cargos e comentários.
- `panelAccess` de `src/utils/roles.js` continua mandando (`tabs`, `shows`, `readOnly`, `coversEvent`). Só o administrador mestre envia ou troca arquivo SCORM e SVG.
- CSS do admin escopado em `.adm-`: as telas do aluno não mudam. Cores de evento não mudam o painel.
- Se 5173 e 8000 já estiverem no ar, use-os; não suba outra instância.

## Depende de
- Fase 14

## Escopo
- Pode mexer: `src/pages/AdminPage.jsx` (só o que a fase precisar de dados, chamadas e roteamento; o arquivo usa CRLF, preserve), `src/pages/admin/`, `src/components/admin/`, `backend/` para a contagem, `docs/RISE360_PROGRESSO.md`, testes.
- Não mexer: `public/scorm/`, telas do aluno e a dock do administrador na tela do aluno (`src/components/AdminDock.jsx`, `AdminDock.css`, `src/utils/adminDock.js`).

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `docs/RISE360_PROGRESSO.md` mostra, com amostra capturada, como saber os capítulos concluídos (ou a fase parou registrando que não dá).
- [ ] 2. O gráfico bate com um cenário de teste, sem nome de aluno.
- [ ] 3. A linha do Início aparece só quando a queda existe.
- [ ] 4. `python -m unittest discover -s tests -v` passa (rodado de dentro de `backend/`).
- [ ] 5. Revisar testes defasados antes de entregar. `node --test tests/frontend/*.test.mjs` (arquivo a arquivo se o cache do Vite der EBUSY), `npm run lint` e `npm run build` passam.
