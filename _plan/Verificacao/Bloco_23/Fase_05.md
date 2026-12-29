# Verificação · Bloco 23 · Fase 05

Veredito: APROVADO COM RESSALVAS
Contagem: OK 15 · FALHA 2 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 1

Os 5 critérios de aceite passam. As 2 FALHAS estão fora dos critérios (uma desta fase, uma anterior a ela); por isso não reprovam.

Navegador: cópias dos `*.browser.mjs` no scratchpad, com `msedge` trocado por `chrome`, e um Vite próprio na porta 5199, encerrado ao fim. `git status` igual antes e depois.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: criar, editar, trocar arquivo, ativar, desativar e arquivar usam as mesmas rotas | OK | `courseCode.browser.mjs` 13 cenários; corpos capturados: `POST /courses/upload`, `PUT /courses/{code}` (ida e volta da janela de edição), `POST .../replace-file`; `DELETE` e `PUT {active}` em `AdminPage.jsx` (`deleteCourse`, `setCourseActive`); `backend/routes/courses.py:116` aceita `short_description` |
| 2 | Critério 2: delegado e admin de evento não veem `Novo curso` nem a troca de arquivo na aba Cursos (teste) | OK | `adminCursos.component.test.mjs` 4/4; no navegador, `delegate`, `eventAdmin`, `viewer` e `mixed`: 0 botões `+ Novo curso`, 0 `Trocar SCORM` na janela e na edição, 0 campo de arquivo. Ver linha 17 |
| 3 | Critério 3: a janela mostra os comentários, oculta e reexibe | OK | `courseCode.browser.mjs` ("oculta e reexibe"); `CourseWindow.jsx:194-196` mantém a regra anterior (`!readOnly && coversEvent`) |
| 4 | Critério 4: `courseCode.browser.mjs` atualizado | OK | diff do arquivo; 13 cenários aprovados |
| 5 | Critério 5: testes, lint e build | OK | `node --test tests/frontend/*.test.mjs` 569/569; `npm run lint` 0 erros, 6 avisos; `npm run build` ok, sem `127.0.0.1:8000`; `courseCode`, `adminRoles`, `adminAccess`, `adminHome`, `adminHeader`, `adminAlunos`, `search`, `follow`, `appHistory`, `switchEvent`, `courseComments` todos com saída 0 |
| 6 | Cartões com capa, contagem, busca, `Mostrar arquivados` e `+ Novo curso` | OK | `CursosTab.jsx:87-130`; captura em 1280 px comparada com o protótipo |
| 7 | Janela do curso: admin/aluno, dados, descrição, trilhas, comentários, troca, ativar, arquivar com `EXCLUIR`, edição com prévia | OK | `CourseWindow.jsx:94-212`; `courseCode.browser.mjs`; Esc na edição volta à janela com foco no lápis |
| 8 | `Novo curso`: sugestão, `Gerar código`, avisos, `Limpar`, `Enviar`, prévia | OK | `NewCourseWindow.jsx`; envio recusado pela API mantém a janela e os dados; `Limpar` esvazia inclusive o arquivo |
| 9 | Do Início, `+ Novo > Curso` e `Ver curso` abrem as janelas | OK | `AdminPage.jsx` (`renderInicioTab`); `adminHome.browser.mjs` PASS |
| 10 | `CourseComments.jsx`, `backend/`, `public/`, telas do aluno e dock não mudaram; CSS escopado | OK | `git diff --stat` vazio nesses caminhos; nenhum seletor de `admin.css` fora de `.adm` |
| 11 | Escolhas de tela declaradas (descrição, ferramenta, evento, cor, `EXCLUIR`, aviso de arquivo, cartão sem imagem) | OK | `CourseFields.jsx:17-50`, `NewCourseWindow.jsx:78-79`; protótipo V4 renderizado mostra só a capa colorida |
| 12 | Pendências declaradas (sem controle de publicação/acesso, sem `Baixar SCORM`, comportamentos antigos, subtítulo sem área e capítulos) | OK | `git grep publication d4839c7 -- src` vazio; `courses.py:264-297` não traz área nem capítulos; `replaceCourseFile` sem mudança |
| 13 | Sem rolagem horizontal em 1280, 500 e 375 px | OK | lista, janela, prévia, arquivar, editar e novo, com nomes longos: excesso 0 |
| 14 | Documentação de código nos arquivos novos | OK | cabeçalho e JSDoc em `CursosTab`, `CourseWindow`, `NewCourseWindow`, `CourseFields`, `courseRules.js` |
| 15 | Nada do que a aba fazia sumiu (glossário CUR-01 a CUR-08 e código anterior) | OK | comparação com `AdminPage.jsx` de `HEAD`; o ponto verde/cinza do cartão virou selo `Arquivado` |
| 16 | Trilhas em que o curso está, só "quando houver dado" | FALHA | curso arquivado que está numa trilha aparece como `Sem trilha` (cartão) e `Nenhuma trilha vinculada ainda.` (janela): `tracks.py:57-64,302-308` só devolve curso ativo, e `CursosTab.jsx:72-75` não considera `course.active` |
| 17 | Só o mestre troca arquivo SCORM (premissa), no painel inteiro | FALHA | aba Frequência > `Editar` numa parte com curso: `delegate` e `eventAdmin` veem `Trocar SCORM` (reproduzido); `AdminPage.jsx`, janela da parte, sem `access.shows.courseFiles`. Anterior à fase (está em `d4839c7`); a API recusa (`courses.py:157`) |
| 18 | Esc com o menu `Filtrar` dos comentários aberto | NÃO PEDIDO | fecha o menu e a janela inteira do curso (reproduzido: 0 janelas), perdendo rascunho; a janela antiga não fechava com Esc. O relatório não cita |
| 19 | Funcionamento contra a API e o banco reais | NÃO VERIFICÁVEL | só as APIs fictícias das fixtures; o backend não mudou |
| 20 | Testes de navegador no Edge | NÃO VERIFICÁVEL | não há Edge nesta máquina; rodados em Chrome |

## Falhas e lacunas
- Linha 16: falta não afirmar "sem trilha" para curso arquivado (ex.: `complete` falso quando `!course.active`). As trilhas também não são relidas depois de `Ativar`, só ao reabrir a aba.
- Linha 17: falta a mesma regra `shows.courseFiles` no `Trocar SCORM` da aba Frequência. Nenhum teste cobre.
- Subtítulo da janela sem `área` e `N capítulos` (declarado). Há dado parcial em `GET /courses/public` (áreas) e `GET /courses/{code}/detail` (capítulos), só para curso visível.
- `Novo curso` pode ser fechado (Esc, fundo ou X) durante o envio; o envio segue sem a janela.

## Não verificado
- API real e Edge (linhas 19 e 20).
