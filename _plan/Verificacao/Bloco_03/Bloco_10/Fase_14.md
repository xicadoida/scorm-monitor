# Verificação · Bloco 10 · Fase 14

Veredito: APROVADO COM RESSALVAS
Contagem: OK 17 · FALHA 0 · NÃO VERIFICÁVEL 1 · NÃO PEDIDO 2

Verificação isolada (28/12/2026), sem a conversa de quem implementou. Navegador: Edge, `playwright-core` de `xrpg-assistant`, Vite próprio em `http://127.0.0.1:5199` (encerrado ao fim). Testes revistos antes de rodar: `courseDetailCards.test.mjs`, `courseDetailCards.browser.mjs` e as fixtures `course-detail.jsx` e `home-evento.jsx` descrevem a tela atual; nenhum teste defasado encontrado. Além da bateria do projeto, rodei duas sondas próprias no navegador (teclado e larguras nas listas que o teste do projeto só cobre em 1280 px; comentários dentro do pop-up).

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: Início do IAClube (destaque, lateral e "Outros cursos"): clicar fora do botão abre o pop-up com descrição e capítulos | OK | `node tests/frontend/courseDetailCards.browser.mjs` → `PASS: 1: Início (IAClube): destaque, cartão lateral e "Outros cursos" abrem o pop-up com descrição e capítulos`, saída 0. Ligação: `Dashboard.jsx:1579`, `HomeIAClube.jsx:98,147`, `HomeFeatured.jsx:41,49`, `HomeSideCard.jsx:39,46`. Captura conferida (título, etiquetas, descrição, 3 capítulos, "Ir para o curso") |
| 2 | Critério 1: Início do evento (destaque, laterais e "Outros módulos") | OK | mesmo teste → `PASS: 1: Início (evento): destaque, lateral e "Outros módulos" abrem o pop-up`. `Dashboard.jsx:1559`, `HomeEvento.jsx:81,129` |
| 3 | Critério 1: aba Cursos do IAClube e "Todos os Módulos" do evento | OK | `PASS: 1 e 2: aba Cursos (IAClube): o cartão abre o pop-up…` e `PASS: 1 e 2: abas do evento: cartões abrem o pop-up…`. `Dashboard.jsx:1109` (`renderCatalogCard`, usado nos dois ambientes) |
| 4 | Critério 1: Minha jornada (carrossel, grade e clique no anel); arrastar não abre | OK | `PASS: 1 e 2: Minha jornada: cartão (e anel) abrem o pop-up, arraste não abre, o botão abre o curso direto`. `Dashboard.jsx:1595`, `Journey.jsx:149`, `JourneyCourseCard.jsx:29`, `journey.css:55` |
| 5 | Critério 2: o botão vermelho inscreve ou abre o curso sem pop-up, e fica acima da área de clique | OK | `PASS: 2: Início (IAClube): "Inscrever" inscreve e "Continuar" abre o curso, sem passar pelo pop-up`; "Acessar", "Revisar" e "Inscrever" do evento nas demais linhas `PASS`. `catalog.css:198-204` (área, z-index 1) e `216-221` (botões, z-index 2). Sonda própria: 0 de 4 botões cobertos na aba Cursos em 1280, 1024 e 500 px |
| 6 | Critério 3: `GET /courses/{code}/detail` dá 404 para o que a pessoa não vê e 200 para o restrito visível, com teste | OK | `backend/routes/courses.py:396-457`. Em `backend/`: `python -m unittest discover -s tests -p "test_course_detail.py" -v` → `Ran 9 tests in 10.739s OK` (inexistente, não publicado, arquivado, outro ambiente e outro evento → 404; `closed` e `paid` → 200 sem `scorm_path`) |
| 7 | Rota: só com login; formato igual ao item de `courses[]` da trilha, capítulos em ordem, `pair_key` nulo, sem dado pessoal | OK | `test_requires_login`, `test_visible_course_returns_the_detail_with_chapters_in_order` (compara o corpo inteiro), `test_response_has_no_personal_data` → ok. `test_role_leaks.py` → `Ran 4 tests OK` |
| 8 | Critério 4: teclado (título é `button`, Enter abre, Esc fecha e devolve o foco, Tab vai ao botão do cartão, nenhum controle dentro de outro) | OK | `PASS: 4: Enter no título abre, Esc fecha e devolve o foco; nenhum controle dentro de outro`. Sonda própria: Enter no título abre o pop-up também na aba Cursos, na jornada e na grade do evento; foco volta ao título. `CatalogCard.jsx:49-55,95-106`; foco visível em `catalog.css:207-214` |
| 9 | Critério 4: 1280, 1024 e 500 px sem rolagem horizontal | OK | `PASS: 4: 1280, 1024 e 500 px sem rolagem horizontal, com e sem o pop-up` e `PASS: 4: evento em 1024 e 500 px sem rolagem horizontal`. Sonda própria na aba Cursos (que o teste só mede em 1280): sobra horizontal 0 nas três larguras, com e sem pop-up. Captura de 500 px conferida |
| 10 | Critério 5: testes do backend | OK | em `backend/`: `python -m unittest discover -s tests` → `Ran 691 tests in 537.889s OK`, saída 0 |
| 11 | Critério 5: lint | OK | `npm run lint` → `0 errors, 6 warnings` (os antigos de `App.jsx` e `AdminPage.jsx`) |
| 12 | Critério 5: build | OK | `npm run build` → `built in 975ms`; `dist/assets/app-*.js` contém `api.iaclube.help` e nenhum arquivo contém `127.0.0.1:8000` |
| 13 | Critério 5: testes Node do frontend | OK | `node --test tests/frontend/*.test.mjs` → `tests 476 · pass 476 · fail 0` |
| 14 | Premissa: mesmo `CourseDetailModal`, uma coluna, comentários da Fase 13 dentro | OK | `CourseDetailPopup.jsx:48` (um só curso em `courses`); teste Node "pop-up: abre na hora…" confere `course-detail-versions--single`. Sonda própria com `?comentarios=aluno`: balão "Ver comentários do curso (3)" no pop-up aberto pelo destaque do Início, e a lista abre |
| 15 | Premissa: abre na hora com o título do cartão; na falha mostra "Não foi possível carregar os detalhes." e mantém o botão de entrar | OK | `CourseDetailPopup.jsx:43-46`; `PASS: falha na rota mostra "Não foi possível carregar os detalhes." e mantém o botão de entrar` |
| 16 | Relatório: `renderCourseCard` ainda é usada ("Meus módulos" do evento) e entrou na regra | OK | `Dashboard.jsx:1062,1076,1601` (só no evento), `983-1011`; `PASS: 2: "Acessar" do cartão de "Meus Módulos" abre o módulo direto` |
| 17 | Relatório: suítes de navegador já existentes continuam passando; cartão sem a opção não muda | OK | rodadas aqui, todas com saída 0: `homeIAClube` 44 PASS, `homeEvento` 25, `journeyScreen` 21, `journeyComponents` 6, `catalog` 7, `restrictedCards` 11, `courseDetail` 13, `catalogPagination` 7, `search` 4, `coursePair` 13, `trackDetail` 10. Teste Node "CatalogCard: sem onOpenDetail nada muda" passa |
| 18 | Escopo: só os arquivos de "Pode mexer" | NÃO VERIFICÁVEL | as Fases 09 a 14 estão juntas, sem commit, na mesma árvore: `git diff` não separa o que é desta fase em `Dashboard.jsx`, `journey.css` e nas fixtures. `CourseDetailModal.jsx/.css` e `Modal.jsx/.css` aparecem alterados e são das Fases 11 e 13. `public/scorm/`, `AdminPage.jsx`, `CatalogTitle.jsx` e `CatalogTrackCard.jsx` sem diferença |
| 19 | O Voltar do navegador fecha o pop-up (`Dashboard.jsx:266`) | NÃO PEDIDO | relatado. Abrir o pop-up não cria entrada no histórico: o Voltar fecha o pop-up **e** sai da tela em que ele estava |
| 20 | Pedido de progresso sob demanda ao abrir o pop-up na jornada (`Dashboard.jsx:727-748`) | NÃO PEDIDO | relatado, dentro do arquivo permitido. Funciona: o teste confere "Concluído" no pop-up da jornada |

## Falhas e lacunas
- Nenhuma falha em critério de aceite.
- Documentação de código conferida: docstring em `get_course_detail` (`courses.py:398-414`), cabeçalho e JSDoc em `CourseDetailPopup.jsx:1-18`, JSDoc de `CardOpenButton` e das opções novas nos cartões, comentários de porquê nos CSS. Sem lógica alterada só para documentar.
- Ressalvas de comportamento, todas já listadas no relatório e nenhuma contra critério:
  - O aviso de falha entra como texto da descrição, sem `role="alert"`: o leitor de tela não o anuncia sozinho.
  - Administrador vê na lista de matriculados cursos de outro ambiente; para eles a rota responde 404 e o pop-up mostra o aviso de falha (o botão de entrar continua valendo). Coberto por `test_admin_sees_unpublished_course_of_the_session_environment_only`.
  - O título do pop-up muda ao carregar em curso terminado em "Essentials" ou "Hands On".
  - `CatalogCard.jsx:98-104` repete as linhas de `CatalogTitle` (fora do escopo desta fase).
- Lacuna de teste, sem efeito no veredito: o teste de navegador do projeto só mede a aba Cursos e as abas do evento em 1280 px e só usa o teclado no destaque do Início e em "Meus Módulos". A sonda desta verificação cobriu o resto e passou, mas não ficou no repositório.

## Não verificado
- Separação do escopo por fase (item 18): depende de commit por fase, que não existe neste bloco.
- A rota contra banco real e o comportamento em produção: só o mundo sintético dos testes e a API simulada das fixtures. VPS: ver Bloco X.
- Regressão completa (`tools/run_regressions.py`) e as suítes `courseComments.browser.mjs` e `trackFavorite.browser.mjs` não foram rodadas nesta verificação.
