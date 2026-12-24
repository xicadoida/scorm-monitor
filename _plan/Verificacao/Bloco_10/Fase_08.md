# Verificação · Bloco 10 · Fase 08

Veredito: APROVADO COM RESSALVAS
Contagem: OK 13 · FALHA 0 · NÃO VERIFICÁVEL 1 · NÃO PEDIDO 1

Banco de testes revisado antes da bateria: o formato da fixture `journey-screen.jsx` bate com a API (`backend/routes/students.py:345-359`, `tracks.py:141-149`, `courses.py:319-335`; `test_journey` 12/12). Os dados são menos variados que o catálogo real (ressalva 1).

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: `T4`, `t4`, `T 4` mostram a T4 em primeiro lugar | OK | `search.browser.mjs` PASS (Trilhas). Sonda em `trails.json` (54 trilhas): T4 é a primeira nas três formas. Ver ressalva 1 |
| 2 | Critério 2: Cursos, palavras fora de ordem e acento | OK | `search.js:40-42`; browser PASS (`ia ética`, `bibliografica REVISAO`); `search.test.mjs` |
| 3 | Critério 3: código de curso acha o curso | OK | `catalogCards.js:35`; browser PASS (`c3`, `C 1`); no catálogo real, `agentes-web-essentials` traz 1 curso |
| 4 | Critério 4: comparação em `src/utils/search.js`, com teste unitário | OK | Cursos, Trilhas e jornada chamam `searchItems` (`Dashboard.jsx:614,630`, `journey.js:90`); 12 testes em `search.test.mjs`. O admin fica fora (ressalva 2) |
| 5 | Critério 5: jornada, aba Tudo traz a T4 e os cursos dela; outras abas, só o tipo | OK | `Journey.jsx:162-164`, `journey.js:68-95`; browser PASS; unitários "jornada" (o T1 com outro curso não entra na busca `T4`) |
| 6 | Critério 6: admin conferido, busca por código funciona | OK | `AdminPage.jsx:1314-1320`; `GET /courses` devolve os campos (`courses.py:239-250`); browser PASS; motivo registrado no Retorno |
| 7 | Critério 7: sem API nova, sem backend | OK | `git status` não lista nada em `backend/` |
| 8 | `filterByTitle` trocado em todos os chamadores | OK | Nenhuma ocorrência em `src/` e `tests/`; testes antigos migrados |
| 9 | Cursos: prioridade aplicada antes da busca; chave `code` no cartão | OK | `Dashboard.jsx:611-614`, `catalogCards.js:35` |
| 10 | Node 332/332, lint 0 erros e 7 avisos, build com a API publicada | OK | `--test-concurrency=4`: 332 pass. Na concorrência padrão, `journeyComponents` e `loginPage` estouraram o tempo (~40 s) e passaram isoladas (25/25). Build em pasta temporária: tem `api.iaclube.help`, não tem `127.0.0.1:8000` |
| 11 | 12 suítes de navegador passaram | OK | Rodadas em Vite próprio (porta 5232, encerrado): 12/12 com exit 0 |
| 12 | Banco de testes atualizado pelo implementador | OK | `catalogCards.test.mjs`, `dashboardTrilhas.test.mjs`, fixtures `journey-screen` e `admin-access` descrevem o código atual |
| 13 | Documentação de código | OK | `normalizeSearch` (`search.js:5-9`) e `searchItems` (`search.js:44-55`) com docstring |
| 14 | "Ver todas (N)" conta o que a aba de destino mostra e some se for zero | NÃO PEDIDO | `Journey.jsx:173-215`; declarado no Retorno; sem busca por código de trilha o número não muda. `Journey.jsx` estava fora do "Pode mexer", mas o critério 5 exige a chamada |
| 15 | API publicada, dados reais da VPS e conferência visual | NÃO VERIFICÁVEL | Só API simulada e JSONs locais do catálogo |

## Falhas e lacunas
Nenhuma falha. Ressalvas:

1. `T 4` não se comporta como `t4` no catálogo real: `t4` traz 1 trilha; `T 4` traz 9 (T4, C4, E4, F4, J4, R4, S4, T14, TE4), porque "t" e "4" valem como palavras soltas também no código (`search.js:40-41`). O Retorno cita só o caso de nome ("Indústria 4.0"). Os testes esperam um único resultado porque a fixture só tem códigos `T`. Na aba Tudo, com `T 4`, uma trilha como a C4 (se estiver na jornada) aparece entre a T4 e os cursos dela. O critério 1 continua atendido.
2. A premissa "mesma regra nas quatro barras" não vale no admin (não ignora acento, não aceita palavras soltas, não ordena por relevância). O Escopo proibia mexer. Decisão do planejador.
3. Ficaram com a busca antiga: "Meus Módulos" do evento (`Dashboard.jsx:580-584`, sensível a acento) e os filtros do relatório. Não estão na tabela do plano, mas o Pedido fala em "todas as barras".
4. Na jornada, "os cursos dela" são só os matriculados pelo aluno (a lista de cursos vem das matrículas, `students.py:295-308`).
5. `tools/run_regressions.py` não roda `search.browser.mjs`.

## Não verificado
- API publicada e banco da VPS (VPS: ver Bloco X).
- Conferência visual do dono.
- Falta o upload manual do frontend (`dist/assets/` e `dist/index.html`).
