# Verificação · Bloco 22 · Fase 06

Veredito: APROVADO COM RESSALVAS
Contagem: OK 14 · FALHA 0 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 1

Ambiente: Linux, Node 24.18.0. Os `*.browser.mjs` rodaram no Google Chrome, por um atalho fora do repositório que só troca o `channel`. Vite próprio na porta 5297, encerrado depois.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: cinco cartões, interruptor só no teto, cadeado "Fora do teto" ou texto fixo, "Restaurar padrão" envia `off: []` | OK | `RolePermissions.jsx:43-74`, `permissions.js:64-69`; `rolePermissions.browser.mjs` → `PASS: mestre vê cinco cartões...`; captura em 1280 px conferida |
| 2 | Critério 2: `PUT` com a lista completa, cascata, volta ao anterior com a mensagem | OK | `permissions.js:90-106`, `RolePermissions.jsx:152-182`; teste de navegador passa. Sonda própria: erro de rede, `success:false` com 200, 403 com `detail` e 502 em HTML voltam a `6/6` com a mensagem |
| 3 | Critério 3: delegado vê a tabela, sem interruptor nem botão; os demais não veem a matriz | OK | `RolePermissions.jsx:116-117,148`, `roles.js` (`viewer` sem a aba `acessos`); sonda: administrador de evento e conta mista não têm matriz nem pedem a rota; poder retirado aparece "Desligado" |
| 4 | Critério 4: 1280, 1024 e 500 px; telas do aluno não mudam | OK | Teste: 3, 2 (1 a 1023 px) e 1 coluna, sem rolagem lateral; sonda: sobra 0 também em 375 px; todo seletor do bloco novo de `admin.css` começa em `.adm` |
| 5 | Critério 5: testes Node, navegador do painel, lint e build | OK | `node --test tests/frontend/*.test.mjs` → 660/660; `admin*`, `rolePermissions`, `courseCode` e `search` `.browser.mjs` → saída 0 (no Chrome, ver 15); `npm run lint` → 0 erros, 4 avisos em `App.jsx` e `AdminPage.jsx`; `npm run build -- --outDir <temp>` → ok |
| 6 | Textos das células, colunas, rótulos, alcances, faixa do mestre, caixa "Regra" e subtítulo do delegado iguais ao pedido | OK | `permissions.js:6-56`, `RolePermissions.jsx:192-200`; `permissions.test.mjs` → 8/8 (tabela inteira, cargo a cargo) |
| 7 | Interruptor acessível (`role="switch"`, `aria-pressed`, nome com cargo e poder) | OK | `RolePermissions.jsx:52-61` (também `aria-checked`); acionamento por teclado passa no teste |
| 8 | Componente pendurado abaixo da seção `Cargos`, nada removido | OK | `AcessosTab.jsx:377-378`; sonda: "O que cada cargo pode" vem depois de "Cargos" |
| 9 | Contra `validate_removals`: 664 pedidos alcançáveis pela tela, 0 recusados | OK | Refeito: `PUT` real (TestClient, banco de teste) → `transições 664 recusadas/divergentes 0`; delegado 403; dependência quebrada 422 "Ligue primeiro «Ver o painel»." |
| 10 | Matriz fictícia repete o teto do backend | OK | `GET /roles/permissions` real comparado com `permissions-matrix.js`: 5 cargos e colunas iguais |
| 11 | Carga com erro mostra mensagem, sem tela vazia | OK | Teste (403) e sonda (rede e 502 em HTML): título e mensagem em português |
| 12 | Pacote aponta para a API de produção; `dist/` do repositório não foi regerado | OK | Build temporário contém `api.iaclube.help` e não contém `127.0.0.1:8000`; `dist/index.html` é de 29/12, anterior à fase |
| 13 | Documentação de código | OK | Cabeçalho e docstrings em `permissions.js`, `RolePermissions.jsx` e `permissions-matrix.js`; sem TODO, `console` ou código comentado |
| 14 | Escopo respeitado | OK | `git status` sem mudança em `public/` e `roles.js`; arquivos gravados junto com a fase são só `permissions.js`, `RolePermissions.jsx`, `AcessosTab.jsx`, `admin.css` e `tests/frontend/` |
| 15 | Testes de navegador no Edge | NÃO VERIFICÁVEL | Não há Edge neste Linux; o perfil manda registrar como não testado o que depende dele. A prova acima é do Chrome |
| 16 | Tela e API real rodando juntas, no navegador, com login | NÃO VERIFICÁVEL | A API foi simulada no navegador; o contrato foi conferido à parte (itens 9 e 10) |
| 17 | Cliques ignorados (`aria-disabled`) no cartão enquanto ele grava | NÃO PEDIDO | `RolePermissions.jsx:154-155`; declarado no retorno. Sonda: 1 `PUT` com o cartão travado, outros cliques ignorados, destrava depois |

## Falhas e lacunas
- Nenhuma falha.
- Desvio sem efeito: `toRequestBody(off, cells)` recebe também as células, e o pedido citava só `off` (`permissions.js:109`). Declarado no retorno.
- O número de pessoas do cartão não muda ao conceder ou revogar em `Cargos` até reabrir a aba (declarado; para as Fases 07 a 09).
- "Só o nome" é texto fixo, como manda o pedido; a prévia desenha um interruptor, então os contadores de Consulta, Professor e Empresa ficam um abaixo dos dela.
- Diferença visual pequena: na prévia a borda lateral das caixas de aviso é laranja; na tela é amarela (`admin.css`, `.adm-perm-note`).

## Não verificado
- Edge e aparelho real (itens 15 e a largura de 500 px só em janela do Chrome).
- Tela ligada à API real (item 16). Publicação na Hostinger não faz parte desta verificação.
