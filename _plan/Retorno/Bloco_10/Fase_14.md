# Retorno · Bloco 10 · Fase 14

Status: implementada

## O que foi feito

Backend
- `backend/routes/courses.py`: rota nova `GET /courses/{course_code}/detail` (só com login). Devolve o mesmo formato de um item de `courses[]` de `GET /tracks/{code}`, com `pair_key` sempre nulo. Responde 404 para curso inexistente, arquivado, não publicado, de outro ambiente ou, em sessão de evento sustentada só por cargo, curso que a pessoa não pode abrir (a mesma regra de `GET /courses/public`). Curso `closed`/`paid` visível responde 200. Sem `scorm_path` na resposta.
- `backend/tests/test_course_detail.py` (novo): 9 testes.

Frontend
- `src/components/CourseDetailPopup.jsx` (novo): busca o detalhe e mostra o `CourseDetailModal` em uma coluna. Abre na hora com o que o cartão sabe e completa com a resposta; na falha mostra "Não foi possível carregar os detalhes." e mantém o botão de entrar.
- `src/components/catalog/CatalogCard.jsx`: `CardOpenButton` (botão que vai dentro do título) e a opção `onOpenDetail` do `CatalogCard`.
- `src/components/home/HomeFeatured.jsx` e `HomeSideCard.jsx`: opção `onOpenDetail`.
- `src/components/home/HomeIAClube.jsx` e `HomeEvento.jsx`: opção `onOpenCourseDetail`, repassada ao destaque, aos laterais e aos cartões de "Outros".
- `src/components/journey/JourneyCourseCard.jsx` e `src/pages/Journey.jsx`: opções `onOpenDetail` e `onOpenCourseDetail`.
- `src/pages/Dashboard.jsx`: guarda o curso com o pop-up aberto, liga as cinco listas (Início do IAClube e do evento, aba Cursos nos dois ambientes, Minha jornada e "Meus módulos" do evento) e mostra o `CourseDetailPopup`. O Voltar do navegador fecha o pop-up.
- CSS dos cartões: `catalog.css` (regras do cartão clicável), `Home.css` (raio do contorno de foco) e `journey.css` (o clique no anel passa para o cartão).
- Testes: `tests/frontend/courseDetailCards.test.mjs` (novo, 13 testes), `tests/frontend/courseDetailCards.browser.mjs` (novo, 13 linhas `PASS`), e a rota de detalhe nas fixtures `course-detail.jsx` e `home-evento.jsx`.

Decisões tomadas dentro do pedido
- **`renderCourseCard` ainda é usada** (aba "Meus módulos" do evento), então entrou na regra: título-botão e pop-up, com os mesmos estilos.
- **Cartão sem a opção não muda.** Cartões de trilha (catálogo, home e jornada) e qualquer outro uso do `CatalogCard` continuam com o HTML de antes.
- **`event_id` vai do cartão para o pop-up.** O detalhe não traz `event_id` (formato fixado na fase), e é ele que separa o módulo de evento gravado como `closed` do curso restrito da plataforma. O `Dashboard` completa com o evento da sessão.
- **Progresso na jornada.** A "Minha jornada" não roda o laço de progresso; ao abrir o pop-up de um curso matriculado sem progresso em memória, o `Dashboard` pede só o daquele curso.
- **Abrir o curso pelo pop-up, na jornada,** marca a entrada do histórico como o botão do cartão faz (`markJourneyEntry`): o Voltar devolve à jornada.
- **Matrícula pelo pop-up** usa `enrollCourse`, a função que `handleEnroll` chama: o `CourseDetailModal` precisa da mensagem de erro de volta, e `handleEnroll` só mostra `alert`.
- **Administrador:** passa pela publicação, mas não pelo ambiente. É o que `GET /courses/public` já faz com ele.

## Documentação de código
- Documentados: `get_course_detail` (docstring com formato e regras de 404), `CourseDetailPopup.jsx` (cabeçalho e JSDoc), `CardOpenButton` e a opção nova em `CatalogCard`, `HomeFeatured`, `HomeSideCard`, `HomeIAClube`, `HomeEvento`, `JourneyCourseCard` e `JourneyView`; comentários de porquê no `Dashboard.jsx` e nos CSS; cabeçalho dos dois arquivos de teste novos.
- Exceções: nenhuma.

## Estruturas de dados
- Estrutura: resposta de `GET /courses/{course_code}/detail` · Chaves: `course_code`, `title`, `access`, `short_description`, `description`, `course_type`, `duration_hours`, `thumbnail_url`, `chapters` (`[{position, title}]`, em ordem de `position`), `pair_key`, `pair_role`, `pair_name` · Valores controlados: `access` (`open`, `closed`, `paid`), `course_type` (`theoretical`, `workshop` ou nulo), `pair_role` (`essentials`, `hands_on` ou nulo), `pair_key` sempre nulo · Origem única: tabelas `courses` e `course_chapters`; `pair_*` saem de `course_pairs.pair_fields`, como na trilha. Nada novo é gravado. Sem migração.
- Estado de tela: `detailCourse` no `Dashboard` (o curso como o cartão o conhece, mais `event_id`); `null` = pop-up fechado.

## Bateria de testes

Navegador: Edge, `playwright-core` de `C:/Users/Cadu/Documents/GitHub/xrpg-assistant/node_modules/playwright-core/index.mjs`, Vite próprio em `http://127.0.0.1:5199` (encerrado ao fim).

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | Minha jornada, Início e aba Cursos (IAClube e evento): clicar fora do botão vermelho abre o pop-up com descrição e capítulos | passou | `node tests/frontend/courseDetailCards.browser.mjs <playwright> http://127.0.0.1:5199 <pasta>` → 13 `PASS`, saída 0. Cobre destaque, lateral e "Outros" do Início (IAClube e evento), aba Cursos (IAClube), "Todos os Módulos" e "Meus Módulos" (evento), carrossel e grade da jornada, inclusive o clique no anel |
| 2 | O botão vermelho continua abrindo o curso ou inscrevendo, sem pop-up | passou | mesmo comando → "Inscrever" faz o `POST .../enroll/...` sem pop-up; "Continuar", "Acessar" e "Revisar" abrem o player sem pop-up; o botão é o elemento de cima no próprio centro (`elementFromPoint`) |
| 3 | `GET /courses/{code}/detail`: 404 para o que a pessoa não vê, 200 para o restrito visível, com teste | passou | em `backend/`: `python -m unittest discover -s tests -p "test_course_detail.py"` → `Ran 9 tests ... OK`. `test_role_leaks.py` (varre toda rota GET) → `Ran 4 tests ... OK` |
| 4 | Tudo por teclado; 1280, 1024 e 500 px sem rolagem horizontal | passou | mesmo teste de navegador → Enter no título abre, Esc fecha e devolve o foco ao título, contorno de foco no cartão, Tab vai do título ao botão do cartão, nenhum controle dentro de outro; sem rolagem horizontal em 1280, 1024 e 500 px no Início e na jornada (com e sem pop-up) e no evento |
| 5 | Backend, lint, build e testes Node | passou | `python -m unittest discover -s tests` → `Ran 691 tests in 434.884s OK` · `npm run lint` → 0 erros, 6 avisos antigos (`App.jsx`, `AdminPage.jsx`) · `npm run build` → `built in 876ms`; o pacote aponta para `api.iaclube.help` e não contém `127.0.0.1:8000` · `node --test tests/frontend/*.test.mjs` → 476 testes, 476 passaram |

Fumaça e testes já existentes
- Arraste no carrossel da jornada não abre o pop-up (no teste novo).
- Falha da rota: `?detalhe=falha` → o pop-up mostra a mensagem e "Ir para o curso" abre o player.
- Módulo de evento com `access: closed` no detalhe não vira "Acesso restrito".
- Suítes de navegador que tocam os cartões alterados, rodadas depois da mudança, todas com saída 0: `homeIAClube` (44 PASS), `homeEvento` (25), `journeyScreen` (21), `journeyComponents` (6), `catalog` (7), `restrictedCards` (11), `courseDetail` (13), `catalogPagination` (7), `search` (4), `coursePair` (13), `trackDetail` (10). Nenhum teste estava defasado; os tamanhos dos cartões conferidos por elas não mudaram.
- Não rodados: `courseComments.browser.mjs` e `trackFavorite.browser.mjs` (não tocam cartões de lista) e a regressão completa (`tools/run_regressions.py`).

## Pendências / dúvidas
- **Aviso de falha no lugar da descrição.** `CourseDetailModal.jsx` está fora do "Pode mexer", então a mensagem "Não foi possível carregar os detalhes." entra como o texto da descrição, sem `role="alert"`: aparece na tela, mas o leitor de tela não a anuncia sozinha. O acerto limpo é uma opção de aviso no próprio `CourseDetailModal`.
- **Linhas do título repetidas.** `CatalogTitle.jsx` também está fora do escopo; o `CatalogCard` repete as cinco linhas que montam as quebras de `breakTitle` quando o título é botão. Dá para unificar passando o clique ao `CatalogTitle`.
- **Título do pop-up muda ao carregar** em curso com fim "Essentials" ou "Hands On": abre com o título do cartão e passa ao nome-base com a versão embaixo, porque `pair_role` e `pair_name` só chegam no detalhe.
- **Administrador e curso de outro ambiente.** A lista de matriculados do administrador traz cursos de todos os ambientes; a rota de detalhe segue o ambiente da sessão. Para um curso desses o pop-up mostra o aviso de falha e o botão de entrar continua valendo.
- **Painel "Continue de onde parou" da jornada** (`JourneyPanel`) não é cartão de lista e ficou como estava.
- **Depois de fechar o pop-up por Esc**, o foco volta ao título e o contorno amarelo aparece em volta do cartão. É o comportamento de foco por teclado; fica o registro para o design.
- Deploy: backend sem migração (VPS: ver Bloco X) e, depois, upload manual do frontend.
