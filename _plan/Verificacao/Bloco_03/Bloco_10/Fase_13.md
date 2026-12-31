# Verificação · Bloco 10 · Fase 13

Veredito: APROVADO COM RESSALVAS
Contagem: OK 14 · FALHA 0 · NÃO VERIFICÁVEL 1 · NÃO PEDIDO 1

Verificação isolada (28/12/2026), sem a conversa de quem implementou. Navegador: Edge, `playwright-core` de `xrpg-assistant`, Vite próprio em `http://127.0.0.1:5199` (encerrado ao fim). Testes revistos antes de rodar: `courseComments.browser.mjs` e a fixture `course-detail.jsx` descrevem a tela atual; nenhum teste defasado encontrado.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: balão com o número; clicar abre os comentários na mesma janela, sem mudar o tamanho; o título laranja com a seta e o balão voltam | OK | `node tests/frontend/courseComments.browser.mjs` → `PASS: 1: balão com o número abre os comentários na mesma janela, sem mudar o tamanho` e `PASS: 1: o título com a seta e o balão voltam aos detalhes; o foco fica no balão` (posição e tamanho do cartão iguais, tolerância 0,5 px, `courseComments.browser.mjs:72-74,93,116`). Telas empilhadas na mesma célula: `CourseDetailModal.css:224-239`; `CourseDetailModal.jsx:286-295,300-318`. Capturas conferidas: balão azul com bolinha laranja "3" e título com seta |
| 2 | Critério 2 (aluno): só os públicos, sem menu "Filtrar"; sem público, sem balão | OK | `PASS: 2: aluno vê só os públicos…` e `PASS: 2: sem comentário público, o aluno não vê balão`. Regra: `comments.js:127-130` (`showsCommentBubble`), menu só com `canWrite`/`canModerate` em `CourseDetailComments.jsx:185,208` |
| 3 | Critério 2 (professor): escreve, edita e apaga os seus; novo começa administrativo | OK | `PASS: 2: professor publica; o comentário novo começa "Só administradores"` (corpo `visibility: "admin"`, `courseComments.browser.mjs:220`) e `PASS: 2: professor edita e apaga o seu comentário…`. `NEW_COMMENT` em `comments.js:20`; rotas `CourseDetailComments.jsx:189-202` |
| 4 | Critério 2 (administrador): oculta e reexibe | OK | `PASS: 2 e 3: administrador vê todos, filtra os ocultos, oculta e reexibe; ninguém vê e-mail` (`POST /comments/5/unhide` e `/comments/2/hide`). `CourseDetailComments.jsx:261-265` |
| 5 | Critério 2: ninguém vê e-mail nem outro dado pessoal do autor | OK | A tela só mostra `author_name` (`CourseDetailComments.jsx:236`); a API real não manda e-mail nem código (`backend/routes/comments.py:99-107`); o teste nega `@` e `S1` no texto visível (`courseComments.browser.mjs:112,244,276`) |
| 6 | Critério 3: menu "Filtrar" (Quem vê, Sobre, Autor) para professor e administrador, sem "Ocultos" para o professor, com "Limpar filtros" | OK | `PASS: 3: professor filtra por Quem vê, Sobre e Autor, combinados, sem "Ocultos", e limpa`; no administrador as opções são `Todos, Só administradores, Públicos, Ocultos` (`courseComments.browser.mjs:257`). `comments.js:38-44`; `CourseDetailComments.jsx:47-51,87-94` |
| 7 | Critério 4: do 4º comentário em diante a lista rola dentro da janela | OK | `PASS: 4: com cinco comentários a lista tem a altura de três e rola; a janela não cresce`. `CourseDetailComments.jsx:21,157-172` |
| 8 | Critério 4: no pop-up do par a tela mostra só o título | OK | `PASS: 4: no par a tela mostra só o título, junta as duas versões e grava "Hands On" no curso Hands On` (nenhuma coluna visível, `courseComments.browser.mjs:290-292`) |
| 9 | Critério 4: texto de pelo menos 15 px; 1280, 1024 e 500 px conferidos | OK | `PASS: 4: Curso matriculado em 1280, 1024 e 500px…` e `PASS: 4: Agentes de IA em 1280, 1024 e 500px…` (menor letra medida ≥ 15 px, sem rolagem lateral, balão dentro da tela). `grep font-size CourseDetailComments.css` → só 15, 16 e 20 px. Captura de 500 px do par conferida: balão dentro da janela |
| 10 | Critério 5: telas do Bloco 20 (`AdminPage` e `RolePage`) seguem iguais | OK | `git status --short src/components/CourseComments.jsx src/pages/AdminPage.jsx src/pages/RolePage.jsx backend/routes/comments.py` → vazio. `follow.browser.mjs` → 8 PASS, saída 0; `adminRoles.browser.mjs` → 13 PASS, saída 0 |
| 11 | Critério 5: `npm run lint`, `npm run build` e `node --test tests/frontend/*.test.mjs` passam | OK | Lint: `0 errors, 6 warnings` (os antigos de `App.jsx` e `AdminPage.jsx`). Build: `✓ built in 880ms`; `dist/assets/app-*.js` cita `api.iaclube.help` e nenhum arquivo cita `127.0.0.1:8000`. Node: `tests 463 · pass 463 · fail 0` |
| 12 | Relatório: funções puras novas e testes (`mergeCourseComments`, `showsCommentBubble`, `writeAboutOptions`, `countFilterOption`; 7 testes em `comments.test.mjs`, 2 em `courseDetail.test.mjs`) | OK | `comments.js:95-150`; `comments.test.mjs:96-158`; `courseDetail.test.mjs:201,209`; todos passam na bateria do item 11 |
| 13 | Relatório: regressão ao lado e 403 ignorado | OK | `courseDetail.browser.mjs` 13 PASS, `coursePair.browser.mjs` 13, `restrictedCards.browser.mjs` 11, `trackDetail.browser.mjs` 10, `trackFavorite.browser.mjs` 5, todos com saída 0. `PASS: versão que responde 403 é ignorada; sem nada para ler, não há balão`; `PASS: Tab e Shift+Tab ficam no pop-up nas duas telas, foco visível no balão, Esc fecha` |
| 14 | Documentação de código do que foi tocado | OK | Cabeçalho e docstrings em `CourseDetailModal.jsx:1-4,16-27,73-81,130-137,185-191,216,225-241`, `CourseDetailComments.jsx:1-3,31,101-104,137-146`, `comments.js:87-150`; cabeçalhos de bloco em `CourseDetailModal.css:219-223,338-342`; fixture `course-detail.jsx:98-101,121-122`. Sem lógica alterada fora do pedido |
| 15 | Relatório: `src/pages/TrackDetail.jsx` ganhou `API_URL={API_URL}` no `<CourseDetailModal>` | NÃO PEDIDO | `git diff src/pages/TrackDetail.jsx` (linha `+ API_URL={API_URL}`). O arquivo não está em "Pode mexer"; o relatório declara (pendência 1). É uma linha e não toca a lista da trilha nem o favoritar; as outras mudanças do arquivo são das Fases 11 e 12 |
| 16 | O pop-up contra a API real (backend de pé, com comentários gravados) | NÃO VERIFICÁVEL | Tudo roda sobre a API fictícia da fixture. Por leitura, o formato bate com `backend/routes/comments.py:99-112,160-167,193-216` (`can_write`, `can_moderate`, `is_mine`, `visibility`, `hidden`, `success`), mas nenhuma requisição real foi feita |

## Falhas e lacunas

Nenhuma falha em critério de aceite. Ressalvas (divergências das Premissas, todas declaradas no relatório, nenhuma é critério do checklist):

- **Papel que lê comentários não é filtrado no cliente** (premissa "só se o usuário tem papel que lê comentários"): o pedido sai sempre ao abrir (`CourseDetailModal.jsx:144-163`); quem não lê gera um 403 por versão a cada abertura. O resultado na tela é o pedido (sem balão).
- **Balão "dentro da janela"**: fica em linha própria no fim do cartão, preso à borda de baixo (`CourseDetailModal.css:286-304`), e não flutuando sobre o conteúdo como no protótipo. No curso sem par o corte é 901 px (a premissa só fixa 1240 px para o par).
- **Rótulos de moderação** "Ocultar" / "Reexibir" (os do Bloco 20), não "Ocultar dos alunos" / "Mostrar de novo" do protótipo (`CourseDetailComments.jsx:263`).
- **Pé da tela de comentários no par** mostra os dois botões ("Ir para Essentials" e "Ir para Hands On"), não um "Ir para o curso" (`CourseDetailModal.jsx:312-316`).
- **Editar não muda o assunto** ("Sobre"): o formulário de edição não tem o campo (`CourseDetailComments.jsx:248`); o critério pede só "edita".
- **Professor e administrador veem o balão com zero comentários** (`comments.js:127-130`), como o protótipo e a linha de cobertura de testes.
- **Duplicação**: `send` em `CourseDetailModal.jsx:165-180` repete a gravação de `CourseComments.jsx:156` (mesmas rotas e mensagens), para não mexer no componente do Bloco 20.
- **Fora do escopo**: a linha em `TrackDetail.jsx` (item 15).
- `Modal.jsx` e `Modal.css` aparecem modificados no `git status`, mas o diff é só a opção `wide`, da Fase 11 (`_plan/Retorno/Bloco_10/Fase_11.md:11`); nesta fase não foram tocados, como o relatório diz.

## Não verificado

- O pop-up contra a API real (item 16): exige backend de pé com professor atribuído e comentários gravados.
- 375 px e leitor de tela: não pedidos no checklist; não conferidos.
- Deploy: só frontend (upload manual de `dist/assets/` e `dist/index.html`). VPS: ver Bloco X.
