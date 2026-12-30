# Retorno · Bloco 22 · Fase 06

Status: implementada

## O que foi feito
- `src/utils/permissions.js` (novo, puro): colunas e rótulos, textos de cada célula, `cascade`, `countPowers`, `toRequestBody`, e o apoio `powerView`, `cellText`, `offColumns`, `withOff`.
- `src/components/admin/RolePermissions.jsx` (novo): lê `GET /roles/permissions`; mestre vê os cinco cartões, delegado vê a tabela, os demais não veem nada nem pedem a rota. Cada interruptor grava na hora e volta ao estado anterior, com a mensagem da API, se for recusado.
- `src/pages/admin/AcessosTab.jsx`: inclui o componente no fim da aba, abaixo da seção `Cargos`; nada removido.
- `src/components/admin/admin.css`: bloco novo no fim, todo sob `.adm .adm-perm*`. Uma coluna abaixo de 1024 px.
- `tests/frontend/`: `permissions.test.mjs`, `rolePermissions.browser.mjs` e `fixtures/permissions-matrix.js` (novos); `fixtures/admin-roles.jsx` e `fixtures/admin-access.jsx` passam a responder `/roles/permissions` (sem isso o fixture dava 403 ao delegado).

## Escolhas de implementação (para o verificador conferir)
- O CSS foi para o `admin.css`, onde está todo o estilo do painel, e não para um arquivo novo.
- `toRequestBody(off, cells)` recebe também as células da API: o teto vem de `editable`, sem cópia no frontend. O pedido citava só `off`.
- O interruptor leva `aria-checked` além de `aria-pressed`: é o atributo que o leitor de tela usa em `role="switch"`.
- Enquanto um cargo grava, os cliques naquele cartão são ignorados (`aria-disabled`), para dois pedidos não se atropelarem.
- "Só o nome" é texto fixo, como diz o pedido. A prévia desenha um interruptor nessa linha; por isso o contador da tela fica um abaixo do da prévia em Consulta, Professor e Empresa.
- Subtítulo dos cartões ("Um cartão por cargo. ...") e legendas dos cargos na tabela do delegado vieram da prévia.

## Documentação de código
- `permissions.js` e `RolePermissions.jsx` (cabeçalho e docstrings), cabeçalho de `AcessosTab.jsx`, `permissions-matrix.js`, `rolePermissions.browser.mjs` e o comentário de `admin-roles.jsx` · exceções: nenhuma.

## Estruturas de dados
- Estrutura: `PERMISSION_COLUMNS` (`permissions.js`) · Chaves: `key`, `label`, `personalData` · Valores controlados: `painel, editar, scorm, contas, freq, lanca, pessoal, coment, conceder` · Origem única de: ordem e rótulos na tela.
- Estrutura: textos de célula (`permissions.js`) · Chaves: cargo e coluna · Valores controlados: `master, admin_delegado, admin_evento, consulta, professor, empresa` · Origem única de: apresentação. Teto, ligado/desligado e pessoas vêm só da API.
- Estrutura: `powerView` · Chaves: `kind`, `text` · Valores controlados: `switch, locked, fixed`.
- `permissions-matrix.js` repete o teto de `ROLE_COLUMNS` só para os testes (conferido igual ao backend).

## Bateria de testes

Ambiente Linux. Os `*.browser.mjs` fixam o Edge, que não há aqui: rodaram no **Google Chrome** por um atalho fora do repositório (troca só o `channel`). Vite próprio na porta 5199, encerrado depois.

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | Cinco cartões, interruptor só no teto, cadeado ou texto fixo, "Restaurar padrão" envia `off: []` | passou | `node tests/frontend/rolePermissions.browser.mjs <chrome> http://localhost:5199` → `PASS: mestre vê cinco cartões...` e `PASS: cada interruptor envia a lista completa...` |
| 2 | `PUT` com a lista completa, cascata, volta ao anterior na recusa | passou | mesmo comando → `PASS: cada interruptor...` e `PASS: recusa da API devolve o cartão...`. Contra `validate_removals` do backend: 664 pedidos gerados a partir de todos os estados alcançáveis pela tela, 0 recusados |
| 3 | Delegado vê a tabela sem interruptor nem botão; os demais não veem | passou | mesmo comando → `PASS: delegado vê a tabela...`, `PASS: administrador de evento não vê a matriz nem a pede`, `PASS: 403 na carga mostra a mensagem`. Consulta não tem a aba (`adminRoles.browser.mjs`) |
| 4 | 1280, 1024 e 500 px; telas do aluno não mudam | passou | mesmo comando → cartões em 3, 2 (e 1 a 1023 px) e 1 coluna, sem rolagem lateral; tabela rola dentro da caixa em 500 px. Todo seletor novo começa em `.adm`; nenhum arquivo de tela do aluno foi alterado. Capturas conferidas |
| 5 | Testes Node, navegador do painel, lint e build | passou | `node --test tests/frontend/*.test.mjs` → 660 passam, 0 falham; 11 arquivos (`admin*.browser.mjs` e `rolePermissions.browser.mjs`) → saída 0 em todos (no Chrome); `npm run lint` → 0 erros, 4 avisos em `App.jsx` e `AdminPage.jsx`, fora do que foi mexido; `npm run build -- --outDir <pasta temporária>` → ok, pacote aponta para `https://api.iaclube.help`, sem `127.0.0.1:8000` |

Não testado: Edge; API real rodando junto com a tela (a API foi simulada no navegador; só a regra de recusa foi conferida contra o código do backend).

## Pendências / dúvidas
- O número de pessoas de cada cartão é lido ao abrir a aba: conceder ou revogar na seção `Cargos` só o atualiza ao reabrir. As Fases 07 a 09 podem querer recarregar a matriz.
- Deploy: falta o upload manual do frontend (`dist/assets/` e depois `dist/index.html`), só depois do backend das Fases 01 a 05 publicado. O `dist/` do repositório não foi regerado. VPS: ver Bloco X.
