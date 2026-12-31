# Verificação · Bloco 29 · Fase 03

Veredito: APROVADO COM RESSALVAS
Contagem: OK 18 · FALHA 0 · NÃO VERIFICÁVEL 1 · NÃO PEDIDO 0

Ambiente: Linux, Google Chrome (canal forçado por um módulo intermediário fora do repositório), API e banco descartáveis. O banco local do dono não mudou (mesmo SHA-256 antes e depois).

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério: cada defeito do mapa para esta fase está corrigido ou tem motivo | OK | Defeitos 2 a 7 conferidos nas linhas 6 a 11; o 1 é da Fase 02; o resto do 6 (API recusar o progresso) o mapa não atribui a fase nenhuma |
| 2 | Critério: `courses` em 500 mostra aviso, oferece tentar de novo e não afirma que não há cursos | OK | API real sem `enrollments.source`: `500 /students/S1/courses`, "500 Erro interno" com botão, sem lista vazia nem Resumo; coluna de volta e um clique recuperaram. `homeFailures.browser.mjs`: PASS em IAClube e evento |
| 3 | Critério: com banco vazio o Início abre sem erro | OK | API real, esquema completo e só uma conta: Resumo `0 / 0 / 0h`, "Você ainda não acessou nenhum curso.", sem botão e sem aviso. Banco sem tabelas não é "vazio" (mapa 2.1) |
| 4 | Critério: testes, lint e build passam | OK | backend `Ran 1000 tests ... OK`; `node --test` 750 passam, 0 falhas; lint 0 erros e 4 avisos; build passa (saída fora do repositório) |
| 5 | Defeito 1 não é desta fase; o "Tentar de novo" do 500 refaz a página | OK | `src/pages/Dashboard.jsx:924` (`retryHome`); recuperação vista com a API real |
| 6 | Defeito 2: progresso que falha não vira zero, no Início e no pop-up aberto dele | OK | `Dashboard.jsx:919`, `:1634`; `src/utils/homeCourses.js:185`; `CourseDetailModal.jsx:133`. API real sem `suspend_data`: aviso, "—" / "—", sem barra; um clique recuperou. Ver lacunas 1 e 2 |
| 7 | Defeito 3: um clique refaz a página inteira | OK | PASS nas duas homes (cursos, lista pública, trilha, horas, preferência, frequência). Filtros e ambientes só por leitura: `homeAttempt` nas dependências dos efeitos |
| 8 | Defeito 4: pedido sem resposta termina em erro com nova tentativa | OK | `App.jsx:265`, `:474`; `Dashboard.jsx:474`, `:596`. API real congelada (`SIGSTOP`): "Demorou demais" em 20,6 s, um clique recuperou. PASS com cursos, progresso, lista e evento presos |
| 9 | Defeito 5: link de evento não mostra o Início do IAClube antes do evento | OK | `App.jsx:33`, `:972`; PASS (sem `.lms-nav`) e captura conferida: só o esqueleto |
| 10 | Defeito 6: concluído que vira restrito não aparece com 0% nem "0 Concluídos" | OK | API real com `access='closed'`: `403 /progress/S1/C2`, "—" / "—", sem barra no curso restrito, sem aviso |
| 11 | Defeito 7: sem nenhum curso, o aviso fica sem botão | OK | `Dashboard.jsx:1654`, `:1674`; `HomeNotice.jsx:87`; PASS em IAClube e evento, e API real |
| 12 | `homeRequests.js`: prazo, até 6 pedidos por vez, nenhum novo depois de prazo estourado, recusa não pede nova tentativa | OK | `src/utils/homeRequests.js:28-53`; 5 testes de progresso em `homeFailures.test.mjs` |
| 13 | Testes antigos atualizados refletem o comportamento novo, sem enfraquecer | OK | `git diff tests/`: progresso saiu da lista silenciosa; contagem parcial virou "—" com aviso; `?courses=fail` espera a falha em vez do título |
| 14 | `homeFailures.browser.mjs` passa | OK | 11 PASS |
| 15 | Os 48 `*.browser.mjs` passam; `courseCode` tem 17 cenários e o executor espera 10 | OK | 45 direto e `scormGateway` 10, `scormIsolation` 12 com os servidores de `run_regressions.py`, `homeFailures` à parte; `courseCode` sai com 0 (17 PASS) e o executor o marca como falha (`tools/run_regressions.py:30`) |
| 16 | `dist/` aponta para produção; nada em `backend/`, `public/` nem no banco do dono nesta fase | OK | `dist/assets` com os mesmos nomes do build refeito, sem `127.0.0.1:8000`; o diff de `backend/` é o aviso de esquema (Fase 02) |
| 17 | Documentação de código do que foi tocado | OK | módulo novo com cabeçalho e JSDoc; props novas documentadas; sem código comentado |
| 18 | Escopo respeitado, sem redesenho e sem mudança não pedida | OK | só `src/` e `tests/`; aviso reaproveita `ErrorScreen` compacto e `serverErrors.js` |
| 19 | Comportamento no Edge e no frontend publicado | NÃO VERIFICÁVEL | sem Edge aqui; o upload para a Hostinger ainda não foi feito |

## Falhas e lacunas
Nenhuma falha nos critérios. Lacunas que o relatório não lista nas Pendências:

1. Em "Minha jornada", o pop-up de um curso inscrito diz "Não iniciado" quando `/progress` dá 500 (reproduzido com a API real). `Dashboard.jsx:797-817` deixa a chave ausente, e `CourseDetailModal.jsx:133` só esconde a linha com `null`. É fora do Início e já era assim, mas a frase "o pop-up não diz 'Não iniciado'" vale só para o Início.
2. Com o progresso em 500, o destaque continua com "Continue de onde parou" e "Continuar" num curso escolhido sem data de acesso (no teste, o já concluído). Há o aviso acima; mudar o texto é escolha do dono.
3. Link `?curso=`: o `POST .../enroll` não tem prazo (`App.jsx:521-524`) e o carregamento só termina depois dele (`App.jsx:572`), então um pedido preso deixa o esqueleto. Não está na lista do defeito 4 do mapa; visto só no código.

## Não verificado
- Edge e o site publicado.
- Nova tentativa dos filtros e da lista de ambientes (dock): só por leitura.
