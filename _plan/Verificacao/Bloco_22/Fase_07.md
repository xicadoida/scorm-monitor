# Verificação · Bloco 22 · Fase 07

Veredito: APROVADO COM RESSALVAS
Contagem: OK 15 · FALHA 0 · NÃO VERIFICÁVEL 3 · NÃO PEDIDO 2

Ambiente: Linux. Os `*.browser.mjs` rodaram no Google Chrome, por um atalho fora do repositório que só troca o `channel`. Vite próprio na porta 5311, encerrado depois. Build gerado em pasta temporária.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: mestre concede os cinco cargos; o corpo do `POST /roles` traz só o que o cargo aceita | OK | `roles.js` (`buildGrantRequest`), `GrantRoleForm.jsx`; `grantRole.browser.mjs` → 7 PASS, corpo por igualdade exata. Sonda própria: os cinco corpos da tela enviados à API real (TestClient, banco temporário) → 200 cada, e 409 ao repetir |
| 2 | Critério 2: cursos do evento escolhido, busca sem acento e caixa, balões com ×, recusa sem curso com a mensagem da premissa | OK | `grantForm.js` (`grantProblem`, `searchCourses`), `CourseChips.jsx`; teste de navegador (sem curso não sai `POST`) e `grantForm.test.mjs` |
| 3 | Critério 3: sucesso e erro da API aparecem; só o mestre vê o cartão | OK | Sonda: rede, 404, 422, 403 com `detail`, 422 em lista, 200 com `success:false` e 502 em HTML mostram mensagem em português e mantêm o digitado; delegado, administrador de evento, conta mista e consulta sem cartão; `AcessosTab.jsx:381` |
| 4 | Critério 4: a seção `Cargos` continua funcionando e as telas do aluno não mudam | OK | `adminRoles.browser.mjs` → 14 PASS (concede, altera, revoga); `git status` em `src/` só mostra arquivos do painel; o bloco `.adm-grant*`/`.adm-course-chip*` é todo escopado em `.adm` |
| 5 | Critério 5: testes Node, navegador do painel, lint e build | OK | `node --test tests/frontend/*.test.mjs` → 667/667; `grantRole`, `adminRoles`, `adminAccess`, `rolePermissions`, `search`, `courseCode`, `adminHeader`, `adminHome`, `adminAlunos`, `adminEventos`, `adminFrequencia`, `adminRegras`, `adminTrilhas`, `adminTurmas` → saída 0; `npm run lint` → 0 erros, 4 avisos (`App.jsx`, `AdminPage.jsx`); `vite build` → ok |
| 6 | Título, subtítulo, campos e botão do cartão como no pedido e na prévia G1 | OK | `GrantRoleForm.jsx`, `grantForm.js` (`grantSubtitle`, `GRANT_ROLES`); captura da tela conferida contra a captura da prévia `#cab-E1-m-cmk-g1-x2-u1` |
| 7 | Enter escolhe a primeira sugestão, Esc fecha a lista, `aria-label` em cada ×, Enter na busca não envia | OK | `CourseChips.jsx`; teste de navegador. Sonda: × acionado pelo teclado; a lista fecha ao sair do campo e reabre ao voltar |
| 8 | Trocar o cargo ou o evento limpa os cursos (e o texto da busca) | OK | `grantForm.js` (`changeGrant`), `key={form.event_id}` em `GrantRoleForm.jsx`; teste de navegador |
| 9 | Depois de conceder, o formulário limpa e a lista de quem tem cargo recarrega; mensagem verde | OK | `AcessosTab.jsx:382-383`; teste confere o novo `GET /roles` e a cor `rgb(21, 128, 61)` |
| 10 | Campos em uma coluna abaixo de 1024 px | OK | Sonda: 1280 → 4 colunas, 1024 → 3, 1023, 500 e 375 → 1; sem rolagem lateral em nenhuma |
| 11 | Envio repetido enquanto grava | OK | Sonda: Enter duas vezes e clique durante o envio → 1 `POST`; botão "Concedendo…" desligado |
| 12 | `adminRoles.browser.mjs` só teve os seletores restritos, sem perder verificação; fixture com `&grant=1`, `grant` na resposta e 409 como a API | OK | `git diff` do teste (as trocas de `h2` por `h1` são de fase anterior); a mensagem do 409 é igual à da API real |
| 13 | Documentação de código | OK | Cabeçalho e docstrings em `grantForm.js`, `CourseChips.jsx`, `GrantRoleForm.jsx`; cabeçalho de `AcessosTab.jsx` cita o cartão; sem TODO nem `console` |
| 14 | Escopo: `backend/`, `public/` e a seção `Cargos` intocados por esta fase | OK | Arquivos gravados no horário da fase são só os do retorno; as mudanças em `backend/` são anteriores (fases 01 a 05); `test_role*.py` → 76 OK |
| 15 | Pacote aponta para a API de produção | OK | Build temporário e `dist/` atual contêm `api.iaclube.help` e o cartão, sem `127.0.0.1:8000` |
| 16 | Testes de navegador no Edge | NÃO VERIFICÁVEL | Não há Edge neste Linux; a prova acima é do Chrome |
| 17 | Tela e API real rodando juntas no navegador, com login | NÃO VERIFICÁVEL | API simulada no navegador; o contrato foi conferido à parte (item 1) |
| 18 | "Antes da mudança, os 12 testes de navegador do painel passavam" | NÃO VERIFICÁVEL | Estado anterior não é reproduzível sem mexer no repositório |
| 19 | Conceder pelo cartão remonta a seção `Cargos` e descarta o que estiver em edição nela | NÃO PEDIDO | `AcessosTab.jsx:225,382-383`; declarado no retorno; some na Fase 09 |
| 20 | Só eventos ativos e cursos ativos são oferecidos; evento começa sem escolha, com a recusa "Selecione o evento do cargo." | NÃO PEDIDO | `GrantRoleForm.jsx` (`openEvents`, `eventCourses`); o pedido falava só em filtrar por `event_id`; declarado no retorno |

## Falhas e lacunas
- Nenhuma falha.
- Os campos continuam editáveis enquanto grava; o que for digitado nesse intervalo é apagado quando o sucesso limpa o formulário (`GrantRoleForm.jsx`, `setForm(EMPTY_GRANT)`).
- Pela leitura do código, a seção `Cargos`, ao remontar, mostra "Nenhum cargo concedido." até a lista chegar (`AcessosTab.jsx:46,182`); some com a seção na Fase 09.
- A contagem de pessoas da matriz só atualiza ao reabrir a aba (declarado).

## Não verificado
- Edge e aparelho real (item 16; as larguras foram só em janela do Chrome).
- Tela ligada à API real (item 17). Publicação na Hostinger não faz parte desta verificação.
