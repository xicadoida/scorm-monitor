# Verificação · Bloco 09 · Fase 04

Veredito: APROVADO COM RESSALVAS
Contagem: OK 17 · FALHA 0 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 1

Os 5 critérios passam no código atual. Medidas no Edge sem janela, com a API fictícia e Vite próprio na porta 5199 (encerrado ao fim).

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: destaque e 2 laterais, 4 cartões, Resumo com 3 números; reflui a 1024, 768 e 500; sem rolagem; nada abaixo de 15 px | OK | `HomeIAClube.jsx:123-147`; sonda própria em 1440, 1024, 768 e 500: 1 + 2 + 4 + 3; grade de 4, 2, 2 e 1 colunas; `scrollWidth` igual à janela; nenhum texto da página abaixo de 15 px; capturas de 1440 e 500 conferidas |
| 2 | Critério 2: "Inscrever" com "Inscrevendo..." desativado; "Acessar" e "Continuar" abrem o curso; dois links "Ver todos" | OK | `homeIAClube.browser.mjs`: PASS (1 `POST /students/S1/enroll/O1`, o curso sai da grade, links levam a Meus Cursos e Cursos); sonda: "Continuar" abre M1 e os dois "Acessar" abrem M2 e M3 |
| 3 | Critério 3, carregando: esqueleto sem salto de altura | OK | `HomeNotice.jsx:27-34`, `Home.css:347-354,380-382,393-401`; teste: diferença de até 1 px em 10 larguras com 3, 2 e 1 inscritos; varredura própria (64 larguras de 360 a 1500, títulos longos e curtos, 128 casos): nenhum salto acima de 2 px nem rolagem. Ver ressalva da recarga |
| 4 | Critério 3: vazio, 1 inscrito e erro da lista pública com "Tentar de novo" | OK | Teste: PASS nos três; sonda: erro HTTP 500 e falha de rede mostram o aviso, segunda falha volta ao aviso, recuperação traz 4 cartões |
| 5 | Critério 4: cabeçalho e fundo inalterados; nenhum cartão com "0h" | OK | `x=32`, `y=52` (24 até 1024), 1376x109 a 1440, iguais à verificação da Fase 01; fundo `rgb(242,242,242)`; cartões sem horas (`HomeIAClube.jsx:62-69,103-115`) |
| 6 | Critério 5: lint, testes Node e de navegador | OK | `npm run lint`: 0 erros, 7 avisos (arquivos não alterados); `node --test`: 248/248; `browser_suite`: 49/49; `appHistory` 6, `switchEvent` 1, `trackExit` 5, `courseDetail` 13, `homeIAClube` 22 |
| 7 | Retorno: home reescrita com `HomeFeatured`, `HomeSideCard`, `CatalogGrid`, `HomeSummary`, `HomeNotice` | OK | `HomeIAClube.jsx:1-10,71-148`; título 24 px/800/cor secundária e link de 15 px conferidos no teste |
| 8 | Retorno: `Dashboard.jsx` passa capas, Resumo, erro e nova tentativa; falha mantém a lista anterior | OK | `Dashboard.jsx:306-320,451-454,1033-1048`; sonda com capas: imagens no destaque (1), laterais (2) e grade (4) |
| 9 | Retorno: limite de linhas nos títulos e esqueletos de 112, 259 e 357 px | OK | `Home.css:38-59,347-354,380-382`; alturas medidas 281, 112, 259 e 357 |
| 10 | Retrabalho: esqueleto com 0, 1 ou 2 laterais; lateral empilhado abaixo de 440 px; testes novos | OK | `HomeNotice.jsx:9-38`, `HomeIAClube.jsx:73,98`, `Home.css:393-417`; `homeIAClube.test.mjs:64-71` (8 testes no arquivo); fixture com `short` e `others` |
| 11 | Retorno: `courseCode.browser.mjs` acha o cartão pelo cabeçalho; comentário em `homeComponents.test.mjs` | OK | `courseCode.browser.mjs:68-70` (10 PASS); `homeComponents.test.mjs:112` |
| 12 | Retorno: build OK, sem `127.0.0.1:8000`, `dist/` intocado | OK | `vite build --outDir <pasta temporária>`: concluído; bundle com `api.iaclube.help` e sem `127.0.0.1:8000` nem `localhost:8000` |
| 13 | Retorno: `HomeCourseCard.jsx` mantido; home de evento sem grade | OK | `HomeEvento.jsx:2,48-49,66` usa `HomeSkeletonCard` e `home-section-grid`, sem regra em `Home.css` |
| 14 | Retorno: estado novo (`publicError`, `publicRetrying`, `publicAttempt`) | OK | `Dashboard.jsx:103-105` |
| 15 | Documentação de código | OK | JSDoc em `HomeIAClube.jsx:12,24-43` e `HomeNotice.jsx:47-48`; cabeçalhos nos testes novos; sem código comentado |
| 16 | Escopo: nada em `catalog/`, `Navbar.jsx`, `HomeEvento.jsx`, `HomeEventCard.jsx` ou `backend/` | OK | `git status`; `lmsFont.css`, `dashboardHeader.test.mjs` e `homeCourses.*` são das Fases 01 e 02 |
| 17 | Retorno: pendências (vazio pisca na recarga; altura muda sem quantidade conhecida; 19 px em 320 px) | OK | Reproduzidas: cursos com 1,5 s de atraso mostram o vazio; em 320 px o destaque vai de 357 a 376 px |
| 18 | `loadPublicCourses` trata resposta não-OK como erro (além de "só as props"; vale também para a aba Cursos) | NÃO PEDIDO | `Dashboard.jsx:306`; declarado no Retorno e necessário ao estado de erro do critério 3 |
| 19 | Retorno: fatos de execuções anteriores (teste falhava antes; `adminDock` falhou uma vez; servidor da 5173 intocado) | NÃO VERIFICÁVEL | Não há como reexecutar o estado anterior sem mexer na árvore |
| 20 | API real, capas reais e aparência aprovada pelo dono | NÃO VERIFICÁVEL | Só API fictícia; julgamento visual é do dono |

## Falhas e lacunas
- Nenhuma falha nos critérios.
- Ressalva (origem anterior à fase): na recarga, se `/students/{code}/courses` demora mais que `/courses/public`, a home mostra "Você ainda não acessou nenhum curso." antes do esqueleto. O Resumo, novo nesta fase, afirma junto "0 · 0 · 0h" (o Retorno cita só a frase). `App.jsx:32` começa com `courses = []`; corrigir exige `App.jsx`, fora do escopo.
- Ressalva: o Resumo mostra "0h" para quem estudou menos de 1 hora (`homeCourses.js`, `sumStudyHours`). Foi lido que "sem 0h" vale para os cartões de curso; o dono precisa confirmar.
- Ressalva: em 320 px (fora das larguras do critério) o destaque cresce 19 px ao carregar.
- Ressalva: não gerar build para upload antes da Fase 05 (item 13).

## Não verificado
- Execuções anteriores citadas no Retorno (item 19).
- API e banco reais, capas vindas da API, aparelho real e conferência visual do dono (item 20).
- `tools/run_regressions.py` completo (pede Python 3.12); só a função `browser_suite` foi chamada.
