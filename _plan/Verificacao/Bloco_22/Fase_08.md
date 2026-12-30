# Verificação · Bloco 22 · Fase 08

Veredito: APROVADO COM RESSALVAS
Contagem: OK 14 · FALHA 1 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 3

Os 5 critérios de aceite passaram. A única FALHA é de uma premissa do pedido (foco devolvido ao nome), em um caso de borda fora do checklist, e por isso não reprova a fase.

Ambiente: Linux, Google Chrome (os testes fixam `msedge`; troquei o canal por um módulo na pasta temporária, sem alterar os testes), Vite próprio na porta 5231, já encerrado. `git status` igual antes e depois da execução.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: uma linha por pessoa, etiquetas, ×, detalhes de professor, mestre fixo sem × | OK | `PeopleRoles.jsx:110-155`; `peopleRoles.browser.mjs` passo "uma linha por pessoa" PASS; captura da tabela conferida |
| 2 | Critério 2: revogar confirma e chama `DELETE /roles/{id}`; Cancelar não grava | OK | `PeopleRoles.jsx:84-90,157-161`; PASS "o × pede confirmação" (corpo conferido: `DELETE /roles/3`, nenhuma escrita ao cancelar) |
| 3 | Critério 3: um `PATCH` (cargo, evento, frequência, cursos), revoga, dá outro cargo, mostra recusas, fecha por Esc, Fechar e clique fora | OK | `PersonRolesModal.jsx:163-199`, `roleGroups.js:89-101`; 12 PASS, saída 0; corpos batem com `backend/schemas.py:339-368` |
| 4 | Critério 4: recarrega depois de gravar, pop-up na mesma pessoa, mestre só leitura | OK | `PeopleRoles.jsx:63-82,90`; PASS "segue na mesma pessoa" (usa o id novo `/roles/4`) e "mestre no pop-up é só leitura" |
| 5 | Critério 5: testes Node, navegador do painel, lint e build | OK | `node --test tests/frontend/*.test.mjs` → 675 pass, 0 fail; 13 `*.browser.mjs` do painel → saída 0; `npm run lint` → 0 erros, 4 avisos; build em pasta temporária ok, com `api.iaclube.help` e sem `127.0.0.1:8000` |
| 6 | Textos do cartão, da confirmação, do pop-up e das mensagens | OK | `PeopleRoles.jsx:100-104`, `PersonRolesModal.jsx:23,207-218`, `roleGroups.js:109-114` |
| 7 | Só o mestre vê o cartão | OK | `AcessosTab.jsx:397`, `utils/roles.js` (`shows.roles` só em `master`); PASS "delegado e administrador de evento não veem" |
| 8 | Lista vazia: "Ninguém tem cargo ainda." | OK | Sondagem própria com `/roles` e `/roles/masters` vazios → mensagem presente, 0 linhas (o teste do retorno não cobre) |
| 9 | Celular: tabela rola de lado; pop-up quase em tela cheia em 500 px | OK | `admin.css:2619` e `:2776`; PASS "tabela rola de lado"; captura em 500 px conferida |
| 10 | Os três pontos que gravam cargo avisam uns aos outros | OK | `AcessosTab.jsx:232,394-399`; conceder → tabela no teste; revogar na seção `Cargos` → Bruno some da tabela (sondagem própria) |
| 11 | Contrato com a API real (id novo no `PATCH`, `/roles/masters`, recusas) | OK | `test_roles.py` 34 OK, `test_role_permissions.py` 9 OK, `test_role_views.py` 29 OK; `backend/routes/roles.py` `update_role` |
| 12 | Escopo: `backend/`, `GrantRoleForm.jsx` e `CourseChips.jsx` não mexidos nesta fase | OK | datas de modificação anteriores aos vereditos das Fases 05 e 07 (as mudanças no `git status` são de fases anteriores) |
| 13 | Testes novos pedidos | OK | `tests/frontend/roleGroups.test.mjs` e `peopleRoles.browser.mjs` existem e cobrem a lista do pedido |
| 14 | Documentação de código | OK | cabeçalhos em `roleGroups.js`, `PeopleRoles.jsx`, `PersonRolesModal.jsx` e `AcessosTab.jsx`; exportados com docstring; lint limpo nos arquivos |
| 15 | Premissa: foco "devolvido ao nome ao fechar" | FALHA | Revogar o único cargo, adicionar outro no mesmo pop-up e fechar → foco vai para o `BODY` (sondagem própria). `PeopleRoles.jsx:94` só leva o foco ao título se a pessoa sumiu da lista; como a linha foi recriada, `Modal.jsx:67` não acha o botão antigo |
| 16 | Testes de navegador no Edge | NÃO VERIFICÁVEL | não há Edge nesta máquina; rodaram no Chrome |
| 17 | Tela contra a API publicada (ponta a ponta) | NÃO VERIFICÁVEL | o navegador usou API fictícia; nada foi publicado |
| 18 | `admin.css` alterado, fora do "Pode mexer" | NÃO PEDIDO | declarado no retorno; regras novas escopadas em `.adm` |
| 19 | `AcessosTab.jsx` além de incluir o cartão: envoltório `sendSectionWrite` e a seção `Cargos` remontada após gravação no cartão novo | NÃO PEDIDO | `AcessosTab.jsx:232-236,394`; declarado em parte. Efeito: o que estiver digitado na seção provisória se perde |
| 20 | "todos os cursos" no lugar de "0 cursos" e mensagem com os eventos quando só o evento muda | NÃO PEDIDO | `roleGroups.js:42-48,109-114`; declarado; coerente com a API |

## Falhas e lacunas
- Foco perdido (item 15): depois de revogar todos os cargos e adicionar um novo no mesmo pop-up, fechar deixa o foco no `BODY`, e não no nome. Afeta teclado e leitor de tela; não afeta dados.
- Professor com mais de um cargo de professor: as linhas em Detalhes não dizem de qual evento são (`PeopleRoles.jsx`, coluna Detalhes).
- Pendências do retorno confirmadas: a contagem de pessoas na matriz não se atualiza ao gravar (`AcessosTab.jsx:396`, sem gatilho); professor com "todos os cursos" precisa escolher ao menos um curso para salvar qualquer mudança.

## Não verificado
- Edge: não instalado.
- API publicada e ponta a ponta real: só API fictícia no navegador e testes do backend.
