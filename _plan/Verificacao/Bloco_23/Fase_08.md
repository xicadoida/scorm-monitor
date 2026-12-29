# Verificação · Bloco 23 · Fase 08

Veredito: APROVADO COM RESSALVAS
Contagem: OK 12 · FALHA 1 (nenhuma em critério de aceite) · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 3

Os 5 critérios de aceite passam, com a API fictícia e também com a API real local sobre um banco SQLite temporário. A ressalva que pede decisão é a linha 14: a lista de e-mails e `Todos ausentes` passam por cima da atividade substitutiva e baixam a frequência sem aviso.

Navegador: cópias dos `*.browser.mjs` no scratchpad, com `msedge` trocado por `chrome`, sobre um Vite na porta 5199; roteiros próprios sobre um segundo Vite (5197) e a API do repositório (8123). 5173 e 8000 estavam livres. Tudo encerrado ao fim.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: lançar e editar grava pelas rotas atuais e reabre com o salvo | OK | `adminFrequencia.browser.mjs` PASS; API real: `PUT /attendance/students/{código}/parts/{id}`, reabriu com o gravado, inclusive depois de recarregar a página; e-mail também gravou |
| 2 | Critério 2: calendário marca os dias com aula e abre o lançamento certo | OK | `attendanceCalendar.test.mjs` passa; navegador: dia com uma aula abre a dela, dia com duas pergunta qual; capturas conferidas; `FrequenciaTab.jsx:79-90,270-273` |
| 3 | Critério 3: criar, editar e excluir módulo e aula, relatório e CSV | OK | navegador PASS; API real: `POST`, `PUT` e `DELETE` de módulo e aula, relatório e CSV com a linha do aluno; troca de data em aula com presença mostra a recusa na janela |
| 4 | Critério 4: consulta vê a presença sem botão de gravar | OK | API real com cargo `consulta`: tabela `Presença por aluno`, janela só com `Fechar` e `×`, nenhuma escrita; `adminFrequencia` e `adminRoles` PASS |
| 5 | Critério 5: testes defasados revisados, testes, lint e build | OK | `node --test tests/frontend/*.test.mjs` 594/594; `npm run lint` 0 erros, 6 avisos; build (saída no scratchpad) ok, sem `127.0.0.1:8000`; `adminFrequencia` (9 PASS), `adminRoles`, `adminAccess`, `courseCode`, `adminHome`, `adminHeader`, `adminAlunos`, `adminTrilhas`, `adminEventos`, `switchEvent`, `search`, `follow`, `appHistory` com saída 0 |
| 6 | Desenho: cartões, calendário, aulas, janelas, `Plataforma`, aulas sem data | OK | capturas em 1280 e 375 px comparadas com `painel_admin_v2.html` (`v=fr`); sem sobra lateral em 1280, 500 e 375 |
| 7 | Acesso: `panelAccess` manda, só o mestre troca SCORM, administrador de evento no evento dele | OK | `FrequenciaTab.jsx:121,169`, `roles.js:31-35`; API real: administrador de evento só vê o evento dele e lança, sem 403 |
| 8 | Nada do que a aba fazia sumiu (salvo as linhas 15 e 16) | OK | glossário FRQ-01 a FRQ-09 e `HEAD:AdminPage.jsx` conferidos; presença de aula sem evento para alunos de um evento segue por `Plataforma` > `Alunos de` |
| 9 | Relatório: `Realizada`, participantes atuais, `a_realizar` ao desmarcar, grava só o que mudou, cursos ofertados | OK | `attendanceRules.js:26,69-90`, `AttendanceForms.jsx:113-117,128-133`; conferido no navegador |
| 10 | Relatório: em evento arquivado ou inativo, "Editar e excluir continuam" | FALHA | `editar` da aula fica habilitado (`FrequenciaTab.jsx:244`), mas salvar é sempre recusado: `Módulo não encontrado ou inativo.` (reproduzido na API real; `attendance.py:374-375`). Excluir e renomear módulo seguem. A recusa da API é anterior à fase |
| 11 | `backend/`, `public/`, telas do aluno e `AttendanceTable.jsx` sem mudança; CSS sob `.adm` | OK | `git status`; nenhum seletor de `admin.css` fora de `.adm` |
| 12 | Falha antiga da API: a data de uma aula não se apaga | OK | `attendance.py:399` ignora `date` nulo |
| 13 | Documentação de código | OK | cabeçalho nos arquivos novos e docstring nos componentes e funções exportados |
| 14 | Lista de e-mails (com o padrão "quem não está fica Ausente") e `Todos ausentes` gravam `falta` sobre `Atividade substitutiva` | NÃO PEDIDO | reproduzido na API real: aluno aprovado no curso da aula, fora da lista, passou de substitutiva (conta presença) para `falta`. `attendanceRules.js:77-82,113-115`, `AttendanceWindow.jsx:49`. O padrão vem do protótipo, que não tem substitutiva; antes o e-mail só mudava os colados |
| 15 | A lista de e-mails deixou de oferecer `A realizar` | NÃO PEDIDO | `attendanceRules.js:5-9`; antes havia (FRQ-04). Resta desmarcar aluno por aluno ou `Limpar` todos |
| 16 | Aulas do módulo ordenadas por data; `Ordem` só desempata no painel | NÃO PEDIDO | `FrequenciaTab.jsx:283`; antes seguiam `position` |
| 17 | Testes de navegador no Edge | NÃO VERIFICÁVEL | não há Edge nesta máquina; rodados em Chrome |
| 18 | Desempenho com muitos eventos e alunos | NÃO VERIFICÁVEL | só poucos registros; uma chamada por evento aberto com aula (`FrequenciaTab.jsx:130-134`) |

## Falhas e lacunas
- Aula de evento arquivado ou inativo: o `editar` abre e o salvar é sempre recusado; o Retorno diz que editar continua (linha 10).
- Atividade substitutiva vira falta por ação em lote, sem aviso (linha 14). Para desfazer: clicar em `Ausente` do aluno e salvar, o que grava `a_realizar` e a substitutiva volta a contar.
- Menor, só visto no código: na aula da `Plataforma`, mudanças feitas antes de trocar o filtro `Alunos de` são salvas junto, mesmo fora da lista à mostra (`AttendanceWindow.jsx:72`).
- Nenhuma falha em critério de aceite.

## Não verificado
- Edge (linha 17).
- Volume (linha 18).
- API e banco de produção: a conferência usou a API do repositório com dados de teste.
