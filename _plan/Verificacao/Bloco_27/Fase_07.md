# Verificação · Bloco 27 · Fase 07

Veredito: APROVADO COM RESSALVAS
Contagem: OK 16 · FALHA 0 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 0

Segunda verificação (30/12/2026), depois do retrabalho; substitui a anterior, REPROVADA só por linhas que faltavam no `ressalvas.csv`. Os 5 critérios passam. Navegador: Chrome, por adaptador no rascunho; Vite próprio (5601) sobre cópia do frontend, encerrado. Correções desfeitas só em cópias. `git status` e o hash de `local-dev.db` iguais antes e depois das execuções (antes de gravar este arquivo).

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: uma linha para cada ressalva dos Blocos 10, 09 e 08, com `Situação` | OK | 136 linhas da onda 7 (69, 45, 22), nenhuma sem `Situação`; conferidas contra os itens marcados e as "Falhas e lacunas" dos 28 vereditos e as pendências dos Retornos; os 9 itens "NÃO PEDIDO" e os 4 não verificáveis que faltavam agora têm linha |
| 2 | Critério 2: `corrigida` e `já resolvida` com evidência | OK | 9 + 33 linhas, nenhuma sem `Evidência`; as 9 correções conferidas por teste com a correção desfeita (menos docstrings, no diff); as resolvidas conferidas no código, nos testes de navegador, no banco local (`mode=ro`) e em sonda (Conta a 320 px: sobra 0) |
| 3 | Critério 3: `precisa de você` com recomendação em uma frase | OK | 21 linhas, todas com uma frase |
| 4 | Critério 4: testes, lint e build | OK | `unittest discover -s tests` → `Ran 988 tests`, `OK`; `node --test tests/frontend/*.test.mjs` → 740 de 740; `npm run lint` → 0 erros, 4 avisos; build para o rascunho → ok, com `api.iaclube.help` e sem `127.0.0.1:8000` |
| 5 | Critério 5: nada fora do escopo; nenhuma correção sem ressalva | OK | gravados depois do veredito da Fase 06: `src/`, `backend/tests/`, `tests/frontend/`, o CSV, o Retorno e o veredito anterior; `backend/routes/tracks.py` só mudou de data (o diff é o filtro de trilha arquivada, de outra fase) |
| 6 | Troca de ambiente tira a lista pública e a frequência do anterior | OK | `src/pages/Dashboard.jsx:279-289`; sem cada metade do bloco, `switchEvent.browser.mjs` falha |
| 7 | "Cursos" e "Meus {itens}" mostram "Carregando" | OK | `Dashboard.jsx:1227` (sem ela falha `homeIAClube.browser.mjs`) e `:1667` (sem ela falha `dashboardHeader.test.mjs`) |
| 8 | Voltar da jornada leva à aba de origem depois de F5 ou de abrir um curso | OK | `src/utils/appHistory.js` (`journeyEntryState`, `journeyFromState`) e `Dashboard.jsx:174`; sem a correção falham `appHistory.test.mjs` e `appHistory.browser.mjs` |
| 9 | "1 concluído" no singular | OK | `JourneyPanel.jsx:58`; desfeito, `journeyComponents.test.mjs` falha |
| 10 | Lupa não sai do centro | OK | `catalog.css` `.catalog-search-b5`, `overflow: clip`; sem a linha, `catalog.browser.mjs` falha ("a lupa saiu do centro") |
| 11 | Teste pega a falta do `ORDER BY`; docstrings em `test_journey.py` | OK | `test_track_detail.py`: sem cada um dos dois `order_by`, o teste novo falha; docstrings no diff |
| 12 | 44 arquivos `*.browser.mjs` passam | OK | 44 de 44 no Chrome (`rise360Progress` rodado na raiz); `scormGateway` e `scormIsolation` fora |
| 13 | Rolagem de 64 px: tentativa desfeita | OK | `pageBackground` de `theme.js` sem diferença; sonda a 1280 px: sobra 64 px, como na linha `precisa de você` |
| 14 | Documentação de código | OK | comentários em `Dashboard.jsx` e `catalog.css`, JSDoc em `appHistory.js`, docstrings nos testes |
| 15 | Handoff: só o frontend pede publicação | OK | desta onda, no backend só mudaram testes |
| 16 | Separar por diff o que é desta onda | NÃO VERIFICÁVEL | ondas sem commit; a separação é por data de gravação |
| 17 | Site publicado, Edge, Safari e celular | NÃO VERIFICÁVEL | só fixtures, testes locais e Chrome |

## Falhas e lacunas
- Nenhuma falha em critério de aceite.
- `Dashboard.jsx:312` (origem lida no `popstate`) não tem teste: sem a linha, `appHistory.browser.mjs` continua passando. O Retorno declara.
- Resposta atrasada depois da troca de ambiente (só por leitura): `loadPublicCourses` e `loadAttendance` não descartam o pedido anterior. Se a resposta antiga chegar depois da nova, ela fica na tela, e não só "até a resposta nova chegar", como diz o Retorno. Sem linha no CSV.
- CSV, "Banco da VPS pode não ser SQLite" (Bloco 08, 02/03): está `já resolvida`, mas o risco só foi registrado em `pendencias_vps.md`; o banco segue por confirmar.
- CSV, "Voltar com o pop-up aberto" (Bloco 08, 05): cobre também o item 19 do Bloco 10 Fase 14, mas o texto só cita a trilha; vale para qualquer tela com o pop-up.
- CSV, "Resumo mostrava 0h" (Bloco 09, 04): o rótulo "Na plataforma" está em `HomeIAClube.jsx:32`, não em `homeCourses.js`, que só calcula o valor.

## Não verificado
- Itens 16 e 17.
