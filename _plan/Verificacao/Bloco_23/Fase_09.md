# Verificação · Bloco 23 · Fase 09

Veredito: APROVADO COM RESSALVAS
Contagem: OK 9 · FALHA 1 (nenhuma em critério de aceite) · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 2

Os 4 critérios de aceite passam, com a API fictícia e também com a API do repositório sobre um banco SQLite temporário. Duas ressalvas: o número do cartão sai errado para quem administra um evento e também consulta (linha 10), e o `AdminPage.jsx` perdeu o fim de linha CRLF no arquivo inteiro, já antes desta fase (linha 12).

Navegador: cópias dos `*.browser.mjs` no scratchpad, com `msedge` trocado por `chrome`, sobre um Vite na porta 5199; roteiros próprios sobre um segundo Vite (5197) e a API (8123, com uma camada de CORS só para o teste). Tudo encerrado ao fim.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: criar turma, adicionar alunos e matricular chamam as mesmas rotas de antes | OK | diff das três funções de `AdminPage.jsx`: mesmas rotas, corpos e alertas. API real: `POST /classes {"name":"Turma Nova"}`, `POST /classes/3/students {"student_codes":["S1","S2"]}`, `POST /classes/3/enroll {"course_code":"C1"}`; alertas de nome repetido, de alunos adicionados e `Matrículas criadas: 2`. `adminTurmas.browser.mjs` 5 PASS, com o caso `{name, event_id}` |
| 2 | Critério 2: `Acessos e perfis` e `Cargos` sem mudança; `AcessosTab.jsx` não existe | OK | ignorando o CR, `renderAcessosTab` (61 linhas), `RolesSection` (158), formulário vazio, `sendWrite`, `apiMessage` e estilos inline são iguais ao `HEAD`; `src/pages/admin/AcessosTab.jsx` não existe e não há referência a ele. Sobre o `git diff` cru, ver linha 12 |
| 3 | Critério 3: `adminRoles` e `adminAccess` continuam passando | OK | `adminRoles.browser.mjs` 14 PASS, `adminAccess.browser.mjs` 1 PASS; o trecho do teste que concede, altera e revoga cargo não mudou em relação ao `HEAD` |
| 4 | Critério 4: testes defasados revistos, testes, lint e build | OK | `node --test tests/frontend/*.test.mjs` 599/599; `npm run lint` 0 erros, 5 avisos; `vite build` (saída no scratchpad) ok, com `api.iaclube.help` e sem `127.0.0.1:8000`; `courseCode` 13 PASS; `adminHeader`, `adminHome`, `adminAlunos`, `adminTrilhas`, `adminEventos`, `adminFrequencia`, `switchEvent`, `search`, `follow`, `appHistory` com saída 0 |
| 5 | Visual novo: cartões, janela `Nova turma`, janela da turma; o V4 não tem tela de Turmas | OK | `TurmasTab.jsx`, `ClassWindow.jsx`, `NewClassWindow.jsx`; no protótipo `go('tm')` cai em `ev` e o menu não lista Turmas; capturas em 1280 e 375 px; sem sobra lateral em 1280, 1024, 500 e 375; `Esc` fecha a janela |
| 6 | `panelAccess` manda: consulta vê sem escrever; quem só administra evento precisa escolher o evento | OK | API real com `consulta`: os dois botões da janela desligados, sem e-mail, sem resposta 4xx; `+ Nova turma` desligado (`adminRoles`); `TurmasTab.jsx:77`, `NewClassWindow.jsx` |
| 7 | Nada do que a aba fazia sumiu (TUR-01 a TUR-03) | OK | glossário `02_turmas_e_frequencia.md` e diff: criar, adicionar (quem já está primeiro e desligado) e matricular em qualquer curso da lista |
| 8 | `Pesquisar aluno`, contagem de selecionados, releitura após adicionar, marcação não passa de turma | NÃO PEDIDO | declarados no Retorno; não mudam rotas; conferidos no navegador (`ClassWindow.jsx:29-30,91`; `TurmasTab.jsx:68-70,100`) |
| 9 | `backend/`, `public/`, telas do aluno sem mudança; CSS sob `.adm`; `WriteGuard` removido sem sobra | OK | `git status`; nenhum seletor de `admin.css` fora de `.adm`; `grep` sem `WriteGuard`, `classForm` ou `selectedClassId` em `src/` |
| 10 | Cartão com o número de alunos da turma | FALHA | API real, conta com `admin_evento` + `consulta`: turma da plataforma com 2 vínculos no banco mostra `0 alunos` (o mestre vê 2). Essa conta lê todas as turmas, mas `/students` só traz os alunos do evento dela, e `countLabel` descarta o resto (`TurmasTab.jsx:39`). Não é critério de aceite |
| 11 | Documentação de código | OK | cabeçalho nos três arquivos novos e docstring nos componentes e em `useClassMembers` |
| 12 | `AdminPage.jsx` convertido de CRLF para LF no arquivo inteiro | NÃO PEDIDO | `HEAD` tem 3057 linhas com CR, a cópia de trabalho tem 0; `git diff --stat` do arquivo: 4149 linhas, contra 2799 com `--ignore-space-at-eol`. A cópia feita no começo desta fase já não tinha CR, então vem de fase anterior. O Retorno não cita; a Fase 02 tinha restaurado isso |
| 13 | Testes de navegador no Edge | NÃO VERIFICÁVEL | não há Edge nesta máquina; rodados em Chrome |
| 14 | Muitas turmas ou alunos, e API de produção | NÃO VERIFICÁVEL | só poucos registros locais; há um `GET student-codes` por turma, repetido a cada recarga das listas (`TurmasTab.jsx:28-30`) |

## Falhas e lacunas
- Cartão com contagem menor que a real para a conta que administra um evento e também consulta (linha 10). A janela dessa turma também não marca quem é de fora do evento, como já acontecia na tela antiga.
- O Retorno (e o comentário em `TurmasTab.jsx:38`) sugere que conta excluída não aparece. Aparece: excluir só desativa, `/students` continua trazendo a conta, e o mestre a vê na janela e na contagem. Adicioná-la é recusado pela API (`Um ou mais alunos não existem ou estão desativados.`), como antes.
- `AdminPage.jsx` sem CRLF (linha 12): um commit assim mostra o arquivo inteiro como reescrito. Vale restaurar antes de commitar.
- Nenhuma falha em critério de aceite.

## Não verificado
- Edge (linha 13).
- Volume e produção (linha 14).
