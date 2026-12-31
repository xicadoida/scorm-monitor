# Verificação · Bloco 10 · Fase 10

Veredito: APROVADO COM RESSALVAS
Contagem: OK 13 · FALHA 0 · NÃO VERIFICÁVEL 0 · NÃO PEDIDO 1

Verificação isolada (28/12/2026): sem o histórico de quem implementou; tudo abaixo foi relido no código e rodado de novo.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: 16 unidades desenham 10 pontos, o último é o ponto final, a capa mostra a contagem recebida | OK | `src/utils/journey.js:123-124` (corte em `JOURNEY_PATH_LIMIT`), `src/components/journey/JourneyTrackCard.jsx:28,36-38,49`; teste "caminho: no máximo 10 pontos, o último é o final, e a capa mostra a contagem recebida" → ok (16 → 10 pontos, `--journey-steps:9`, ">16 cursos<"); no navegador (Edge, 7 larguras) a trilha de 16 desenha 10 pontos, só o último com `journey-dot-end`, capa "16 cursos" |
| 2 | Critério 2: o par desenha um só ponto; até 10 unidades, um ponto por unidade | OK | `src/utils/journey.js:107-115` (agrupa só por `pair_key`); testes "unidades: o par vale um ponto, na posição do primeiro dos dois..." e "caminho: o par Essentials e Hands On desenha um só ponto" (4 cursos, 1 par → 3 pontos) → ok; no navegador a trilha `TP` desenha 3 pontos e as de 1 a 10 desenham de 1 a 10 |
| 3 | Critério 3: catálogo (limite 8) e home (limite 6) não mudaram | OK | `git diff --stat -- src/utils/catalogCards.js src/utils/homeCourses.js src/components/catalog src/components/home` → vazio; `src/utils/catalogCards.js:68` (`MAX_PATH_POINTS = 8`), `src/utils/homeCourses.js:28` (`HOME_PATH_LIMIT = 6`); testes de catálogo e home dentro da suíte que passou (item 6) |
| 4 | Critério 4: lint | OK | `npm run lint` → `0 errors, 6 warnings` (avisos antigos de `App.jsx`/`AdminPage.jsx`) |
| 5 | Critério 4: build | OK | `npm run build` → `built in 842ms`; `dist/assets/app-DZy65Ga_.js` contém `api.iaclube.help`; nenhum arquivo de `dist/` contém `127.0.0.1:8000` |
| 6 | Critério 4: testes Node do frontend | OK | `node --test tests/frontend/*.test.mjs` → 1ª vez `tests 439, pass 438, fail 1` (arquivo `journeyComponents.test.mjs`, armadilha do cache do Vite); 2ª vez `tests 438, pass 438, fail 0` (com um `EPERM` do cache no log); `journey.test.mjs` e `journeyComponents.test.mjs` sozinhos → `tests 34, pass 34, fail 0` |
| 7 | Critério 4: teste de navegador da jornada com a conferência nova | OK | Vite próprio em `127.0.0.1:5199`: `node tests/frontend/journeyComponents.browser.mjs <playwright-core> http://127.0.0.1:5199` → 6 linhas `PASS`, saída 0, entre elas `PASS: caminho de 1 a 24 cursos com no máximo 10 pontos, um ponto por par, intervalo de 16px ou mais e sem sobreposição`; a conferência nova está em `tests/frontend/journeyComponents.browser.mjs:202-209` |
| 8 | Relatório: `JOURNEY_PATH_LIMIT = 10`, `journeyUnits` e `journeyPathPoints` em `src/utils/journey.js`; o título não é lido | OK | `src/utils/journey.js:98,107,123`; teste com títulos "IA - Essentials"/"IA - Hands On" sem `pair_key` → 2 unidades |
| 9 | Relatório: `--journey-steps` usa o número de pontos desenhados; "N cursos" vem de `courses_count` | OK | `src/components/journey/JourneyTrackCard.jsx:30,53` e `:27,49` (`buildTrackCard`); teste com 12 cursos → 10 pontos e ">12 cursos<" |
| 10 | Relatório: testes defasados atualizados (12 e 20 → 10 pontos) e fixture com a 25ª trilha | OK | `git diff tests/frontend/journeyComponents.test.mjs` (linhas 99 e 128), `tests/frontend/fixtures/journey.jsx:27-33`; cobre a lista de "Cobertura de testes" do pedido (3, 10, 11, 16 e lista vazia) |
| 11 | Relatório: `journey.css` não foi alterado; escopo respeitado | OK | `git status --short src` → só `JourneyTrackCard.jsx` e `utils/journey.js`; em `tests/frontend`, os 4 arquivos da fase (o `homeCourses.test.mjs` é da Fase 09) |
| 12 | Relatório: fumaça da tela inteira (`journeyScreen.browser.mjs`) | OK | `node tests/frontend/journeyScreen.browser.mjs <playwright-core> http://127.0.0.1:5199` → só linhas `PASS` |
| 13 | Documentação de código do que foi tocado | OK | JSDoc da constante e das duas funções em `src/utils/journey.js:97,100-106,117-122`; JSDoc do componente e comentário do `steps` em `JourneyTrackCard.jsx:13-25,29` |
| 14 | Conferência de quebra de linha do teste de navegador reescrita | NÃO PEDIDO | `tests/frontend/journeyComponents.browser.mjs:222-223`: o pedido dizia que com 10 pontos não haveria quebra; o teste passou a exigir quebra exatamente em `10@1100` e `10@561`. Declarado no relatório |

## Falhas e lacunas
- Nenhuma falha em critério de aceite.
- Ressalva de desenho (confirmada no navegador, item 7): a premissa "com no máximo 10 pontos não há quebra" não vale nas capas mais estreitas. A trilha de exatamente 10 pontos quebra em duas linhas com a janela em 1100 px e em 561 px; com até 9 pontos não quebra em nenhuma das 7 larguras. O CSS não foi tocado (`src/components/journey/journey.css:74`, largura `100% - 96px`). Não fere os critérios 1 a 4, mas fica para o dono ou o design decidir (encolher o intervalo, baixar o limite para 9 ou aceitar).
- Teste que fixa o estado atual: a linha 223 do teste de navegador reprova se a quebra em `10@1100`/`10@561` deixar de existir; quem corrigir o CSS precisa atualizar essa linha.
- `pair_role` não é lido pelo cartão (o pedido citava o campo como entregue, não como obrigatório no desenho); sem efeito.
- A árvore tem mudanças de outras fases não commitadas (backend e `homeCourses.test.mjs` da Fase 09; `CHANGELOG.md`, `NEXT.md`, Bloco 22): não são desta fase.

## Não verificado
- Tela real com a API no ar e dados do banco: só fixtures (`journey.html`, `journey-screen`); a ligação com `pair_key` da Fase 09 foi conferida por teste de componente e fixture, não ponta a ponta.
- O Vite que subi na porta 5199 foi encerrado ao fim; a 5173 do dono não foi tocada.
