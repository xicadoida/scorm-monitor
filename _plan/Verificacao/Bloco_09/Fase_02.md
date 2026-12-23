# Verificação · Bloco 09 · Fase 02

Veredito: APROVADO COM RESSALVAS
Contagem: OK 10 · FALHA 0 · NÃO VERIFICÁVEL 1 · NÃO PEDIDO 1

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: limites 3 e 4; `splitFeatured` separa destaque e 2 ao lado; lista vazia ou com 1 item não quebra | OK | `src/utils/homeCourses.js:17,20,85,95,106-108`. Sonda própria com 10 cursos: últimos `c9,c8,c7`, outros 4; listas de 0, 1, 2, 3 e 5 itens dão `featured`/`side` corretos |
| 2 | Critério 2: `buildHomeSummary` e `buildEventSummary` | OK | `homeCourses.js:126-184`. Sonda: `{inProgress:1, completed:1, hours:'2h'}`, com "PT1H30M" e "abc" valendo 0 e curso sem progresso; frequência 79.5 vira "80%", 100 vira "100%", `null`, `undefined`, `{}` e `{stats:{}}` viram "—" |
| 3 | Critério 3: `mergeCovers` e `buildOtherEventModules` | OK | `homeCourses.js:117-123,224-227`. Sonda: capa `['x.png', null]`; 500 sementes com 0 ordem instável, 0 acima de 4 e 0 inscrito vazado. `/courses/public` não filtra por inscrição (`backend/routes/courses.py:299-304`), então a junção encontra os inscritos |
| 4 | Critério 4: testes, lint e escopo | OK | `node --test tests/frontend/*.test.mjs`: 228 passaram, 0 falharam; `npm run lint`: 0 erros, 7 avisos (`App.jsx`, `AdminPage.jsx`). `git status`: desta fase só `homeCourses.js`, `homeCourses.test.mjs` e `_plan/`; `lmsFont.css` e `dashboardHeader.test.mjs` são o diff da Fase 01 (espaço do cabeçalho), gravados às 14:51, antes dos arquivos desta fase (15:04) |
| 5 | Retorno: `HOME_SECTION_LIMIT` saiu; entraram `HOME_LATEST_LIMIT` e `HOME_OTHERS_LIMIT` e as 7 funções | OK | `git diff src/utils/homeCourses.js`; nenhuma referência a `HOME_SECTION_LIMIT` em `src`, `tests` e `tools`; nenhuma lógica antiga alterada além dos dois limites |
| 6 | Retorno: limites ajustados nos testes, 7 testes novos, testes antigos iguais, `homeSummary.test.mjs` não criado | OK | `git diff tests/frontend/homeCourses.test.mjs`; o arquivo roda 13 de 13; `sortByLastAccess`, `estimateProgress` e `formatHours` sem mudança |
| 7 | Documentação de código | OK | Cabeçalho em `homeCourses.js:1-3`; docstring em toda função e constante nova (`:16,19,101,110,132,156,169,198,215`); sem código comentado nem comentário de histórico |
| 8 | Retorno: estruturas de dados e aviso sobre a semente `Math.random()` | OK | Retornos conferem (`:107,163-166,180-183,119-122`); `seed >>> 0` (`:188`) zera número entre 0 e 1 |
| 9 | Retorno: build concluído | OK | `vite build` em pasta temporária (sem copiar `public/`): `BUILD OK`; `git status` igual depois |
| 10 | A tela atual muda, contra o "funções ainda não usadas pela tela" do pedido | NÃO PEDIDO | `src/pages/Dashboard.jsx:429-436` usa o limite padrão. No próximo build: IAClube com 3 em "Últimos acessos" e 4 em "Outros cursos"; a home de **evento** também cai de 6 para 3 (`Dashboard.jsx` passa `latestCourses` a `HomeEvento`), o que o Retorno não destaca |
| 11 | Retorno: horas de estudo saem menores que o real | OK | `backend/routes/sessions.py:299` devolve `latest_session.session_time`. Além disso, sessão nova nasce com `session_time` "" (`backend/models.py:32`): reabrir um curso sem gravar tempo zera as horas dele no Resumo |
| 12 | Retorno: tempo no formato SCORM 2004 vale 0h | NÃO VERIFICÁVEL | Pelo código procede (`src/App.jsx:685-686` envia o valor cru, `sessions.py:153-154` grava cru, `homeCourses.js:127` só aceita "HH:MM:SS"); não há pacote SCORM 2004 real para exercitar |

## Falhas e lacunas
- Nenhuma falha nos critérios.
- Ressalva: subir o frontend (pendente da Fase 01) com este código leva junto os limites 3 e 4 às homes atuais, ainda sem o cartão em destaque.
- Ressalva: "Horas de estudo" segue a premissa do plano, mas o número não representa o total estudado (itens 11 e 12). Decidir antes de a Fase 04 mostrar o número.
- Observação para a Fase 05: a semente repete a ordem só com as mesmas listas. Ao inscrever-se num módulo sugerido, os demais podem mudar de lugar (sonda: `c6,c8,c3,c4` virou `c5,c8,c3,c4`). Não contraria o critério 3.

## Não verificado
- Pacote SCORM 2004 real (item 12).
