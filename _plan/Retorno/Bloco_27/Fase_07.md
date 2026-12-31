# Retorno · Bloco 27 · Fase 07

Status: implementada

## O que foi feito

Onda 7 (Blocos 10, 09 e 08): 136 linhas novas em `_plan/Implementacao/Bloco_27/ressalvas.csv` (69, 45 e 22). São 9 `corrigida`, 33 `já resolvida`, 21 `precisa de você`, 66 `não vale corrigir` e 7 `só dá para conferir na mão`. Os vereditos do Bloco 10 foram lidos em `_plan/Verificacao/Bloco_03/Bloco_10/`.

Retrabalho (veredito REPROVADO no critério 1): faltavam linhas para itens "NÃO PEDIDO" de nove vereditos. Entraram essas nove e mais quatro de itens não verificáveis de execuções antigas, todas reconferidas no código. Só o CSV e este relatório mudaram.

Correções:

- `src/pages/Dashboard.jsx`:
  - na troca de ambiente, a lista pública e a frequência do anterior saem antes do desenho da tela (cobre três ressalvas);
  - as abas "Cursos" e "Meus {itens}" do evento mostram "Carregando" enquanto a lista do aluno não chega;
  - o Voltar da jornada leva à aba de origem também depois de F5 ou de abrir um curso.
- `src/utils/appHistory.js`: a entrada de histórico da jornada guarda `origin`.
- `src/components/journey/JourneyPanel.jsx`: "1 concluído" no singular.
- `src/components/catalog/catalog.css`: a lupa da busca não sai do centro (`overflow: clip`).
- `backend/tests/test_track_detail.py`: teste que pega a falta do `ORDER BY` de competências e capítulos.
- `backend/tests/test_journey.py`: docstring nas duas classes de teste.
- Testes novos ou acertados em `tests/frontend/`: `appHistory.test.mjs`, `appHistory.browser.mjs`, `switchEvent.browser.mjs`, `homeIAClube.browser.mjs`, `catalog.browser.mjs`, `dashboardHeader.test.mjs` e `journeyComponents.test.mjs`.

Tentada e desfeita: tirar os 64 px de rolagem da página curta (`src/styles/theme.js`). Sem a sobra, a tela do aluno perde a barra de rolagem, o cabeçalho desloca 7,5 px em relação ao painel e `adminHeader.browser.mjs` reprova. Ficou como `precisa de você`, e `theme.js` está como antes desta fase.

## Documentação de código

- Comentários e JSDoc nos trechos alterados de `Dashboard.jsx`, `appHistory.js`, `catalog.css` e nas classes e no teste novo do backend · exceções: nenhuma.

## Estruturas de dados

- Estrutura: `history.state` da jornada (`src/utils/appHistory.js`) · Chaves: `lms`, `tab`, `depth`, `origin` (opcional) · Valores controlados: `origin` é a chave de uma aba do menu · Origem única de: a aba de onde a pessoa entrou na jornada.

## Bateria de testes

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | Uma linha para cada ressalva, com `Situação` | passou | leitura do CSV em Python → 136 linhas da onda 7, 7 colunas, 0 sem situação; BOM e linhas anteriores intactos; varredura dos itens marcados nos vereditos dos três blocos |
| 2 | `corrigida` e `já resolvida` com evidência | passou | mesma leitura → 0 sem evidência |
| 3 | `precisa de você` com recomendação | passou | mesma leitura → 0 sem recomendação |
| 4 | Testes do backend | passou | em `backend/`: `../.venv-c001/bin/python -m unittest discover -s tests` → 988 testes, OK (antes: 987) |
| 4 | Testes do frontend | passou | `node --test tests/frontend/*.test.mjs` → 740 de 740 (antes: 738) |
| 4 | Lint | passou | `npm run lint` → 0 erros, 4 avisos que já existiam |
| 4 | Build | passou | `npm run build -- --outDir <scratchpad>` → concluído; aponta para `api.iaclube.help`, sem `127.0.0.1:8000`. `dist/` não foi regravado |
| 5 | Nada fora do escopo; nenhuma correção sem ressalva | passou | `git status --porcelain` antes e depois → o código da fase está só em `src/`, `backend/tests/` e `tests/frontend/`; no retrabalho, a bateria não mudou a árvore; cada correção tem linha no CSV |

Testes de navegador (fora da cobertura pedida): 44 arquivos `*.browser.mjs` rodados no Chrome por um adaptador no scratchpad, todos passaram antes e depois das correções. `scormGateway` e `scormIsolation` não foram rodados. Depois da última mudança (o "Carregando" de "Meus {itens}"), foram repetidos seis deles, os das telas de evento, da home e da troca de ambiente.

As correções foram desfeitas uma vez para confirmar que o teste correspondente falha sem elas (menos as docstrings). Exceção, apontada na verificação: a leitura da origem no `popstate` (`src/pages/Dashboard.jsx:312`) não tem teste próprio; sem essa linha, `appHistory.browser.mjs` continua passando.

No retrabalho foram repetidos os testes do backend (988, OK), os do frontend (740 de 740), o lint (0 erros, 4 avisos) e o build no scratchpad. Os testes de navegador não foram repetidos, porque o código não mudou.

## Pendências / dúvidas

- 21 linhas `precisa de você`, cada uma com recomendação no CSV. As de maior efeito: trilha favorita restrita que não dá para desmarcar; trilha com curso em andamento aparecendo como "Iniciar"; Avançar do navegador reabrindo a trilha de outra conta.
- Visto no código, sem teste: um pedido da lista pública ainda em curso no momento da troca de ambiente pode responder depois e valer até a resposta nova chegar. O mesmo vale para `loadAttendance` (`src/pages/Dashboard.jsx`), que não cancela o pedido anterior. Nenhum dos dois tem linha no CSV, por não ser ressalva dos Blocos 10, 09 ou 08.
- Falta o teste da origem lida no `popstate` (ver "Bateria de testes").
- O painel da jornada escreve "1h estudadas"; não havia ressalva sobre isso, e não foi mexido.
- Handoff: a onda mudou o frontend (upload manual de `dist/assets/` e depois `dist/index.html`). No backend mudaram só testes: não pede publicação na VPS.
