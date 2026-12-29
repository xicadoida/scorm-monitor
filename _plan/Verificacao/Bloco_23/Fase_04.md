# Verificação · Bloco 23 · Fase 04

Veredito: APROVADO COM RESSALVAS
Contagem: OK 13 · FALHA 0 · NÃO VERIFICÁVEL 1 · NÃO PEDIDO 2

Os 5 critérios passaram. Ressalvas: o lote não tem as fichas numeradas por item do desenho; depois de ler um único item o foco sai da janela; testes de navegador só em Chrome (sem Edge).

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: testes de objeto único, lista, JSON inválido, chave desconhecida, evento inexistente e código gerado | OK | `tests/frontend/batchJson.test.mjs:13-74`; `node --test` do arquivo: 10 passam, 0 falham |
| 2 | Critério 2: e-mail repetido falha sozinho, mostra o motivo e não impede os outros | OK | `NewStudentWindow.jsx:19-33,73-97`; `adminAlunos.browser.mjs` (cópia Chrome) passou; roteiro próprio: repetido dentro do próprio lote (maiúsculas) e código já existente recusados, só 1 `POST /students` |
| 3 | Critério 3: `Copiar modelo` devolve JSON que o leitor aceita | OK | `batchJson.js` (`studentTemplate`); `batchJson.test.mjs:76-84`; no navegador: copiar, colar e ler dá `Item 1 de 2` |
| 4 | Critério 4: botão só para quem pode cadastrar | OK | `AlunosTab.jsx` (`creating && accountActions && !access.readOnly`); teste de componente; navegador: delegado vê; consulta, administrador de evento e evento+consulta não |
| 5 | Critério 5: testes, lint e build | OK | `node --test tests/frontend/*.test.mjs`: 565 passam, 0 falham; `npm run lint`: 0 erros, 6 avisos; build em pasta temporária: ok |
| 6 | Bundle sem `127.0.0.1:8000`, com `api.iaclube.help` | OK | `grep` no build temporário |
| 7 | Testes de navegador do painel e vizinhos | OK | cópias com `channel: 'chrome'`, Vite próprio em 5199 (encerrado): `adminAlunos`, `adminRoles`, `adminHome`, `adminHeader`, `adminAccess`, `courseCode`, `search`, `appHistory`, `follow`, `switchEvent` passaram |
| 8 | Um objeto ou lista de um preenche o formulário; vários viram uma página por item | OK | `NewStudentWindow.jsx:62-70`; navegador: lista de 1 sem `Item N de M`, lista de 3 paginada |
| 9 | Erro diz item e chave; chave desconhecida vira aviso | OK | `batchJson.js` (`readBatch`); mensagens conferidas no navegador |
| 10 | Cada item usa as rotas do cadastro um a um | OK | `AlunosTab.jsx` passa `actions.create`; `AdminPage.jsx` `createStudent` (`POST /students` e convite) |
| 11 | Repetido não sobrescreve também na API | OK | `backend/routes/students.py:520-529`; API real com SQLite temporário: e-mail repetido devolve `success: false`, que `sendWrite` trata como recusa |
| 12 | Escopo: sem mudança de API, banco, permissão, `public/` ou telas do aluno; leitor sem React | OK | `git status --porcelain`; `batchJson.js` só importa `search.js` |
| 13 | Documentação de código dos arquivos novos | OK | cabeçalho e docstrings em `batchJson.js`, `NewStudentWindow.jsx`, `AdminBatchPaste.jsx`; docstring de `AdminWindow` |
| 14 | Os `*.browser.mjs` como estão no repositório (`channel: 'msedge'`) | NÃO VERIFICÁVEL | não há Edge nesta máquina; só as cópias com Chrome rodaram |
| 15 | Navegação do lote com `Anterior`/`Próximo` e "Item N de M", sem as fichas numeradas (com ✓ no enviado) do desenho | NÃO PEDIDO | `painel_admin_v2.html:751`; `NewStudentWindow.jsx` (rodapé e `adm-batch-page`); o Retorno cita o `Próximo`, mas não a falta das fichas |
| 16 | Recusa de e-mail ou código repetido passa a valer também no cadastro um a um | NÃO PEDIDO | `NewStudentWindow.jsx:19-33`; declarado no Retorno |

## Falhas e lacunas
- Nenhuma falha em critério.
- Desenho: faltam as fichas numeradas que pulam direto para um item (`painel_admin_v2.html:751`).
- Teclado: ao ler um único item, o foco vai para o `body`, fora da janela (o botão focado some com a tela de colagem, `NewStudentWindow.jsx:99-105`). O `Tab` traz de volta (`Modal.jsx`).
- Fechar a janela descarta sem aviso os itens ainda não enviados (declarado no Retorno).

## Não verificado
- Testes de navegador no Edge.
- A tela ligada à API real: a interface rodou com a API fictícia; na real só foi conferido `POST /students` (criação e repetido).
