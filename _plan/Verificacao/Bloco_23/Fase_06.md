# Verificação · Bloco 23 · Fase 06

Veredito: APROVADO COM RESSALVAS
Contagem: OK 13 · FALHA 0 · NÃO VERIFICÁVEL 1 · NÃO PEDIDO 2

Os 5 critérios de aceite passam. As ressalvas são o desvio (justificado) da premissa sobre a leitura do estado, o selo de publicação fora do desenho e os testes de navegador sem Edge.

Navegador: cópias dos `*.browser.mjs` no scratchpad, com `msedge` trocado por `chrome`. Além das fixtures, o critério 1 foi conferido no Chrome contra a API real (porta 8000, SQLite temporário) com Vite na 5173; as portas estavam livres e tudo o que foi iniciado foi encerrado.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: mestre e delegado publicam e ocultam; a lista reflete o estado depois de recarregar | OK | API real no navegador, `admin` e `delegado`: Publicada, `PATCH /tracks/T1` 200, recarregar, Oculta; publicar, recarregar, Publicada. `adminTrilhas.browser.mjs` PASS para os dois |
| 2 | Critério 2: consulta vê sem o botão; administrador de evento não vê a aba (teste de `roles`) | OK | `roles.js:83`, `TrilhasTab.jsx:148`; `roles.test.mjs` e `adminTrilhas.component.test.mjs` passam; na API real, consulta e admin de evento recebem 403 no `PATCH` e na exportação |
| 3 | Critério 3: filtros de área e perfil mudam a lista e a contagem | OK | `TrilhasTab.jsx:89,111`; navegador: 3 de 3, 2, 1, 0, `Limpar filtros`, 3 de 3 |
| 4 | Critério 4: em sessão de evento a tela explica por que não há trilhas | OK | `TrilhasTab.jsx:82`; teste de componente e de navegador, sem chamar `/tracks` nem `/catalog`; API real: `GET /tracks` de evento devolve lista vazia |
| 5 | Critério 5: testes, lint e build | OK | `node --test tests/frontend/*.test.mjs` 575/575; `npm run lint` 0 erros, 6 avisos; build (saída no scratchpad) ok, sem `127.0.0.1:8000`; `adminTrilhas`, `adminRoles`, `adminAccess`, `courseCode`, `adminHome`, `adminAlunos`, `adminHeader`, `search` todos com saída 0 |
| 6 | Cartões com capa (código, `N cursos`, pontos), `Mostrando N de M`, Montserrat e Ubuntu | OK | capturas em 1280 px; sem selo `Com SCORM`, `Parear` nem `+ Nova trilha` |
| 7 | Janela: tema, público, competências, cursos em ordem, `Ver curso`, publicar ou ocultar | OK | `TrackWindow.jsx:63-137`; capturas em 1280 e 375 px; `Ver curso` abre a janela do curso |
| 8 | Consulta em trilha `closed`/`paid` mostra a recusa da API | OK | API real: `GET /tracks/T3` 403 "Esta trilha tem acesso restrito."; navegador com a fixture: a janela exibe o texto |
| 9 | Estado de publicação lido de `GET /catalog/export/trails` (mestre e delegado), e não de `GET /catalog/trails` como na premissa | NÃO PEDIDO | declarado e justificado: `catalog_contract.py:73-82` só devolve publicadas fora da exportação; na API real a `T1` oculta some de `/catalog/trails` e fica `hidden` na exportação. Sem mudança de API |
| 10 | Selo `Publicada` / `Oculta` / `Pendente` no cartão e na janela | NÃO PEDIDO | declarado; `trackRules.js:6-10`, valores iguais a `PUBLICATION_STATES` (`models.py:25`) |
| 11 | `Trilhas` no menu `Conteúdo`; resultado de trilha da lupa abre Trilhas | OK | `adminNav.js`; `AdminPage.jsx:2528`; `adminHome.browser.mjs` PASS |
| 12 | Escopo: `backend/`, `public/`, telas do aluno e dock não mudaram; CSS escopado em `.adm` | OK | `git diff --stat` vazio nesses caminhos; nenhum seletor novo fora de `.adm` |
| 13 | Sem rolagem horizontal nem conteúdo fora da janela em 1280, 500 e 375 px | OK | `adminTrilhas.browser.mjs` PASS, com nomes longos |
| 14 | Documentação de código | OK | cabeçalho nos três arquivos novos e docstring nos componentes e funções exportados |
| 15 | Limitação declarada: trilha sem curso ativo não aparece | OK | `tracks.py:191-197` pula `courses_count == 0` em `GET /tracks` |
| 16 | Testes de navegador no Edge | NÃO VERIFICÁVEL | não há Edge nesta máquina; rodados em Chrome |

## Falhas e lacunas
- Nenhuma falha.
- Delegado com o poder `editar` retirado ainda vê `Publicar`/`Ocultar`; a API recusa (403, "Acesso administrativo obrigatório.") e `GET /roles/me` não informa os poderes retirados. Fora do escopo da fase; vale tratar junto da tela de permissões (Bloco 22).
- `src/utils/adminHome.js:85,99` ainda diz que trilha não tem aba e marca o resultado como `cursos`; `adminHome.test.mjs:100` confirma o valor antigo. A tela acerta porque `AdminPage.jsx:2528` redireciona pelo prefixo da chave.
- A premissa da Fase 06 sobre `GET /catalog/trails` precisa ser corrigida pelo `planejador`.

## Não verificado
- Edge (linha 16).
