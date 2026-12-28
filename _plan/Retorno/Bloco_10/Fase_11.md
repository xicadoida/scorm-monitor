# Retorno · Bloco 10 · Fase 11

Status: implementada

## O que foi feito
- `src/utils/trackDetail.js`: nova `groupCoursePairs(courses)`, função pura que agrupa os cursos da trilha por `pair_key` (um item por par, na posição do primeiro dos dois; Essentials antes da Hands On dentro do item). `buildTrackDetail` passa a devolver também `items`; `courses` continua igual.
- `src/utils/courseDetail.js`: novas `pairRoleLabel` (`pair_role` → "Essentials" / "Hands On"), `courseDetailTitle` (título do pop-up: `pair_name` quando o curso é uma versão; senão o título do curso) e `versionProgressLabel` ("Concluído", "Em andamento · 50%", "Não iniciado", pela `estimateProgress` já usada no site).
- `src/pages/TrackDetail.jsx`: a lista desenha `detail.items` (um item por par, só com o nome-base); o botão de entrada só vira "Acesso restrito" se **todas** as versões do item forem restritas; `onOpenCourseDetail` entrega o item; o pop-up recebe os cursos do item, `enrolledCourses`, `progressData` e `enrollingCode`.
- `src/components/CourseDetailModal.jsx`: reescrito no padrão P6. O nome (nome-base do par ou título do curso) fica no alto, na linha do X; abaixo, uma coluna (`<section>`) por versão com quatro células: chips de tipo e horas + nome da versão + progresso, descrição, capítulos e botão. Cada coluna tem a sua matrícula, o seu "Inscrevendo…", o seu erro e o seu botão ("Ir para Essentials", "Ir para Hands On"; "Ir para o curso" quando o curso não é versão). Props novas: `courses`, `enrolledCourses`, `progressData`, `enrollingCode` (saem `course`, `enrolledCourse`, `enrolling`).
- `src/components/CourseDetailModal.css`: duas colunas com `subgrid` (linhas alinhadas), divisória vertical de 2 px, sem cartões; uma coluna até 700 px, com a divisória na horizontal. Descrição e capítulos em 17 px, como nas colunas do protótipo.
- `src/components/Modal.jsx` e `Modal.css`: opção `wide` (classe `modal-card--wide`, 1000 px). O padrão de 674 px não mudou.
- `src/pages/Dashboard.jsx`: uma linha, passa `progressData` ao `TrackDetail`.
- Testes: `tests/frontend/trackDetail.test.mjs` (agrupamento, lista com par, restrito só com as duas versões; teste de cliques atualizado para o item), `courseDetail.test.mjs` (rótulos novos, pop-up do par, por versão, versão sem parceiro, CSS do par; os testes antigos passam a usar `courses`), `restrictedCards.test.mjs` (props novas do pop-up), `courseDetail.browser.mjs` (o nome agora fica acima dos chips), `fixtures/course-detail.jsx` (`?pares=1`: 5 pares e 1 curso comum, progresso de duas versões, e `window.fixtureSessions` com o curso de cada sessão iniciada) e o novo `coursePair.browser.mjs`.

Decisões pequenas tomadas na implementação (🤖), todas dentro das Premissas:
- Na **lista**, Essentials ou Hands On sem parceiro (`pair_key` nulo) aparece com o título inteiro do curso ("item comum"); no **pop-up** dele, o título é o `pair_name` e a coluna única leva o nome da versão e o botão "Ir para Essentials"/"Ir para Hands On" (interruptor "u").
- O progresso só é lido de `progressData` quando o aluno tem matrícula na versão; sem matrícula, "Não iniciado".
- O nome do pop-up foi para a linha do X (como no protótipo, que não tem faixa de chips acima do nome no P6). Vale também para o curso comum: nome no alto, chips logo abaixo.
- Cor da divisória: `color-mix(in srgb, var(--lms-navy) 22%, white)`, a mesma conta do `--line` do protótipo (sem hexadecimal no CSS).
- Espaçamento das colunas igual ao do protótipo (a primeira sem recuo à esquerda; a segunda com 26 px dos dois lados).

## Documentação de código
- Documentados: `src/utils/trackDetail.js` (`groupCoursePairs`, retorno de `buildTrackDetail`), `src/utils/courseDetail.js` (as três funções novas), `src/components/CourseDetailModal.jsx` (cabeçalho, `CourseVersion`, `CourseDetailModal`), `src/components/Modal.jsx` (`wide`), `src/pages/TrackDetail.jsx` (`CourseEntry`, props novas), cabeçalho e comentários de porquê em `CourseDetailModal.css` e `Modal.css`, cabeçalho de `coursePair.browser.mjs` e comentários da fixture · exceções: nenhuma.

## Estruturas de dados
- Estrutura: item da lista da trilha, devolvido por `groupCoursePairs` (em memória, derivado; nada é gravado) · Chaves: `key` (`course_code` do primeiro curso do item na trilha), `title` (`pair_name` do par ou `title` do curso sozinho), `courses` (os próprios objetos da API, 1 ou 2) · Valores controlados: `pair_role` ∈ {`essentials`, `hands_on`}, declarado em `PAIR_ROLE_LABELS` (`courseDetail.js`); rótulos de progresso ∈ {"Concluído", "Em andamento · N%", "Não iniciado"} · Origem única de: par = `pair_key` da API (`backend/course_pairs.py`, Fase 09); o front não reconhece o par pelo título nem corta o título.

## Bateria de testes (um item por linha do checklist)

Navegador: Vite próprio em `http://127.0.0.1:5199` (encerrado no fim; o da porta 5173 não foi tocado), Edge sem janela, `playwright-core` em `C:/Users/Cadu/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs`.

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | Lista: um item por par, só o nome-base, na posição do primeiro; curso sem parceiro é item comum | passou | `node --test tests/frontend/trackDetail.test.mjs` → "pares: os dois cursos viram um item, na posição do primeiro; curso sem pair_key fica sozinho", "pares: trilha sem par não muda…", "tela: o par é uma pílula só…" ✔ · `node tests/frontend/coursePair.browser.mjs <pw> http://127.0.0.1:5199` → `PASS: 1: lista com 5 pares e 1 curso comum mostra 6 itens, só com o nome-base` |
| 2 | Pop-up do par: duas versões lado a lado, alinhadas, com divisória; tipo, horas, progresso, descrição, capítulos e botão; botões abrem a versão certa | passou | `coursePair.browser.mjs` → `PASS: 2: pop-up do par com Essentials e Hands On lado a lado, linhas alinhadas e divisória`; `PASS: 2: progresso de cada versão (…)`; `PASS: 2: "Ir para Hands On" inscreve e abre a Hands On (um POST, só dela)`; `PASS: 2: "Ir para Essentials" abre a Essentials, sem novo POST`; `PASS: 2: a recusa aparece só na coluna da versão pedida…` · `courseDetail.test.mjs` → "pop-up do par: cartão largo…" e "…valem por versão" ✔ |
| 3 | Curso sem parceiro: uma coluna só, mesmo padrão, sem coluna vazia | passou | `coursePair.browser.mjs` → `PASS: 3: curso comum abre o pop-up com uma coluna só, sem coluna vazia` (cartão 674 px) · `courseDetail.test.mjs` → "pop-up de um curso…" e "pop-up de versão sem parceiro…" ✔ |
| 4 | Teclado (Tab, Esc), texto ≥ 15 px, 1280, 1024 e 500 px; colunas empilham até 700 px | passou | `coursePair.browser.mjs` → `PASS: 4: Tab percorre as duas colunas com foco visível; Esc fecha e devolve o foco à pílula`; `PASS: 4: 1280px: lado a lado, cartão de 1000px, menor letra 15px`; `1024px: lado a lado, cartão de 992px`; `701px: lado a lado`; `700px: empilhado`; `500px: empilhado, cartão de 468px, menor letra 15px` (sem rolagem lateral em nenhuma) |
| 5 | `npm run lint`, `npm run build` e `node --test tests/frontend/*.test.mjs` | passou (ver nota) | `npm run lint` → `0 errors, 6 warnings` (os 6 avisos antigos de `App.jsx` e `AdminPage.jsx`) · `npm run build` → `✓ built`, bundle com `api.iaclube.help` e sem `127.0.0.1:8000` · `node --test --test-concurrency=1 tests/frontend/*.test.mjs` → `tests 449 · pass 449 · fail 0` |

Nota do item 5: o comando literal `node --test tests/frontend/*.test.mjs` (arquivos em paralelo) foi rodado duas vezes e falhou nas duas com `EBUSY`/`EPERM` no cache do Vite (`node_modules/.vite/deps`), em arquivos diferentes a cada vez (`catalogPagination`, depois `dashboardHeader` e `homeIAClube`), nenhum tocado pela fase; é a armadilha descrita no perfil do projeto. `catalogPagination.test.mjs` sozinho: 9 de 9. Com um arquivo por vez (`--test-concurrency=1`): 449 de 449.

Fumaça e testes vizinhos (mesma fixture), todos com saída só de `PASS`: `courseDetail.browser.mjs` (13), `trackDetail.browser.mjs` (10), `restrictedCards.browser.mjs` (11), `trackExit.browser.mjs` (5). Capturas olhadas, fora do repositório: pop-up do par em 1280 e 500 px e pop-up do curso comum em 1280 px; as outras larguras (1024, 701, 700) foram conferidas só pelas medidas do teste.

## Pendências / dúvidas
- **Não testado:** nada com a API real; a lista só agrupa quando `GET /tracks/{code}` manda `pair_key` (Fase 09). VPS: ver Bloco X.
- Deploy: só frontend (upload manual de `dist/assets/` e `dist/index.html`), não feito.
- `coursePair.browser.mjs` não está em `BROWSER_CASES` de `tools/run_regressions.py` (fora do escopo; os outros testes de navegador da trilha também não estão).
- Par com três ou mais cursos no mesmo `pair_key` não é previsto pela Fase 09; se a API mandar, todos entram no mesmo item e o pop-up, desenhado para duas colunas, não foi testado com esse caso.
- A descrição e os capítulos do pop-up passaram de 18 px para 17 px também no curso comum (padrão das colunas do protótipo).
- O working tree já tinha mudanças das Fases 09 e 10 sem commit (`backend/…`, `src/utils/journey.js`, `JourneyTrackCard.jsx` e testes da jornada); esta fase não tocou nelas.
