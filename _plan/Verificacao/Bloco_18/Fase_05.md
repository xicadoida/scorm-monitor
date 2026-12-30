# Verificação · Bloco 18 · Fase 05

Veredito: APROVADO COM RESSALVAS
Contagem: OK 11 · FALHA 0 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 0

Os 5 critérios conferem (testes de navegador no Google Chrome, com API fictícia). Ficam sem prova o Edge e o roteiro com curso e API reais.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: 40% nas barras da home e da lista; sem o campo, a estimativa antiga | OK | `src/utils/homeCourses.js:40-46`; barras em `HomeIAClube.jsx:95` e `Dashboard.jsx:1028`; `studentProgress.browser.mjs` rc=0 (destaque 40, depois 50 sem o campo; "Meus Cursos" do evento 40%) |
| 2 | Critério 2: curso aberto em 0% é "Em andamento" na home, na jornada e no detalhe, e conta no Resumo | OK | `homeCourses.js:180-186`, `journey.js:47-52`, `courseDetail.js:35-38`; teste de navegador: Resumo "1 Curso em andamento", jornada "Continuar", anel 0%, pop-up "Em andamento · 0%", home de evento "Em andamento". Ver a ressalva dos rótulos abaixo |
| 3 | Critério 3: voltar do curso atualiza sem recarregar | OK | `App.jsx` só monta o `Dashboard` com `currentPage === "dashboard"`, então a volta busca de novo; teste passa pelo menu do player; sonda própria com o Voltar do navegador: Início 0 → 40 e jornada → 67%, mesmo documento |
| 4 | Critério 4: `docs/TESTE_PROGRESSO.md` com passos e resultado esperado | OK | 11 passos, todos com resultado; rótulos batem com `AlunosTab.jsx:70,120,134,309`; `read_percent` sobre `amostras.json` dá 0, 17, 33, 50, 67, 83, quiz reprovado 83 e aprovado 100, como no roteiro |
| 5 | Critério 5: testes, navegador, lint e build | OK | `node --test tests/frontend/*.test.mjs` → 725/725; 27 `*.browser.mjs` das telas do aluno rc=0 no Chrome; `npm run lint` → 0 erros, 4 avisos; build em pasta temporária ok |
| 6 | `journeyStatus` e `actionLabel` recebem o item; `status` manda, sem ele vale o percentual; cartões da jornada atualizados | OK | `journey.js:47-61`, `JourneyCourseCard.jsx:28`, `JourneyTrackCard.jsx:89`; `status` vem de `backend/journey.py` (`course_status`) |
| 7 | Não sobrou outra comparação de status por percentual nas telas do aluno | OK | busca em `src/` por `=== 50`, `=== 100` e comparações de `percent`/`progress`: nada nas telas do aluno |
| 8 | Os testes novos cobrem a mudança | OK | em cópia com as 5 fontes do commit anterior: `node --test` dos 3 arquivos → 4 falhas; `studentProgress.browser.mjs` → falha (`'50'` no lugar de `'0'`) |
| 9 | Pendências do retorno: pop-up diz "Ir para o curso", cartões laterais "Acessar", destaque diz "Continuar" até em curso nunca aberto; progresso guardado enquanto o `Dashboard` está montado | OK | confirmado: sonda (destaque "Continuar" com 0 sessões; pop-up "Ir para o curso"); `HomeSideCard.jsx:31`, `HomeFeatured.jsx:33`, `Dashboard.jsx` (`progressRequestedForRef`) |
| 10 | Documentação de código | OK | JSDoc atualizado nas funções alteradas; arquivos de teste novos com cabeçalho; nenhum público novo sem docstring, sem comentário de histórico ou código comentado |
| 11 | Escopo, e bundle sem `127.0.0.1:8000` | OK | depois do veredito da Fase 04 só mudaram `src/utils/`, `src/components/journey/`, `tests/frontend/` e `docs/TESTE_PROGRESSO.md`; bundle contém `api.iaclube.help` e não contém `127.0.0.1:8000`; `dist/` (14:53) é anterior à fase |
| 12 | Testes de navegador no Edge (canal fixo no código) | NÃO VERIFICÁVEL | não há Edge nesta máquina |
| 13 | Roteiro na mão com curso Rise e API reais | NÃO VERIFICÁVEL | exige backend e frontend publicados e aluno de teste |

## Falhas e lacunas
- Nenhuma falha.
- Ressalva do critério 2: o botão "Continuar" existe na jornada e no destaque do Início. No detalhe o botão é "Ir para o curso", e na home do IAClube não há texto "Em andamento" (só a barra em 0%). `CourseDetailModal.jsx` estava fora do escopo.
- Comportamento anterior, sem mudança na fase: na jornada, o pop-up mostra "Não iniciado" por um instante, até o progresso do curso chegar.

## Não verificado
- Edge: não instalado.
- Roteiro com dados reais: depende da publicação da Fase 04 e do frontend.
- Volta do curso contra a API real (se o último registro chega antes da nova busca): a fixture responde na hora.
