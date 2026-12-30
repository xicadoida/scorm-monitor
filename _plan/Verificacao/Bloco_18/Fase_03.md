# Verificação · Bloco 18 · Fase 03

Veredito: APROVADO COM RESSALVAS
Contagem: OK 11 · FALHA 0 · NÃO VERIFICÁVEL 1 · NÃO PEDIDO 1

Testes de navegador rodados no Google Chrome, por adaptador próprio fora do repositório (só troca `msedge` por `chrome`), com Vite próprio na porta 5197, já encerrado.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Botão só em cursos em andamento ou concluídos; API só após confirmar no pop-up | OK | `src/pages/admin/AlunosTab.jsx:132` e `:185`; `adminAlunos.browser.mjs` → PASS "percentual por curso e botão..."; sonda própria: `pedidos antes de confirmar: 0` |
| 2 | Cancelar não faz pedido; falha aparece no pop-up e a lista não muda | OK | teste → PASS "Cancelar, Esc e X..." e "403, 500 e queda de rede..."; `AdminPage.jsx:569-573` devolve a mensagem sem reler a lista |
| 3 | Depois de zerar: curso não iniciado e aviso com a quantidade | OK | teste → PASS "sucesso volta à ficha..."; sonda na API real (banco de teste): jornada `100, completed` → `reset {'archived': 2}` → `0, not_started` |
| 4 | A linha mostra o percentual que a API mandou | OK | `AlunosTab.jsx:131`; teste lê `100%`, `50%`, `0%`; a jornada real traz `progress` (`backend/routes/students.py`, `get_student_journey`) |
| 5 | Testes, `*.browser.mjs` do painel, lint e build | OK | `node --test` 722/722; 14 arquivos do painel `exit=0` (mais `appHistory`, `follow`, `search`, `switchEvent`); lint 0 erros, 4 avisos em `useEffect`; `vite build` ok (saída fora de `dist/`), 0 arquivos com `127.0.0.1:8000`, 1 com `api.iaclube.help` |
| 6 | Botão só com `accountActions` e sem `readOnly`; delegado vê, consulta e admin de evento não | OK | `AlunosTab.jsx:305`; teste → PASS "delegado vê o botão..." |
| 7 | Pop-up toma o lugar da ficha, diz aluno, curso, o que some e que a matrícula continua | OK | `AlunosTab.jsx:168-196` e `:264-267`; teste conta um só `dialog`; captura 1280 conferida |
| 8 | Sem texto novo abaixo de 15 px | OK | `admin.css:636-647`; sonda: parágrafos, itens, botões e a recusa em 15px, título em 20px |
| 9 | Sem rolagem horizontal em 1280, 500 e 375 px | OK | teste → PASS "ficha e pop-up de zerar..."; capturas conferidas |
| 10 | Sem segundo pedido com o primeiro no ar | OK | teste (botões desligados); sonda: fundo e X não fecham, pedidos não aumentam |
| 11 | Documentação do que foi tocado | OK | cabeçalho e docstrings em `AlunosTab.jsx:1-3`, `:81-87`, `:104-108`, `:147-156`, `:370-375`; comentário em `AdminPage.jsx:567` |
| 12 | Enquanto o pedido está no ar, o pop-up não fecha | NÃO PEDIDO | `AlunosTab.jsx:173-174`; o relatório declara. `adminRequest.js` não limita o tempo: pedido preso só sai recarregando a página |
| 13 | Tela contra a API real e no Edge | NÃO VERIFICÁVEL | a fase pede API simulada; Edge não existe nesta máquina |

## Falhas e lacunas
- Nenhuma falha nos critérios.
- Lacuna fora dos critérios, confirmada no código: zerar chama só `loadData()` (`AdminPage.jsx:575`); as sessões da aba `Início` só são relidas por `reloadHomeData()` (`AdminPage.jsx:646`), então ela pode contar a sessão zerada até o painel ser reaberto.

## Não verificado
- A tela ligada à API real no navegador: o contrato foi conferido só pela API, em banco de teste.
- Navegador Edge: os `*.browser.mjs` rodaram no Chrome.
