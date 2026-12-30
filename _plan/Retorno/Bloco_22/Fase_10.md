# Retorno · Bloco 22 · Fase 10

Status: implementada

## O que foi feito

- `src/pages/admin/AcessosTab.jsx` (novo): a aba `Acessos e perfis` no visual do painel novo (cartão de filtros, números em destaque, "Perfis de cadastro" e "Cadastros por evento" à esquerda, "Últimos acessos" à direita, auditoria e origens em cartões recolhíveis com a tabela e o selo da base) e, embaixo, a seção `Cargos` provisória. Estados, rotas, filtros e `loadInsights` vieram de `AdminPage.jsx` sem mudança de regra.
  - A seção `Cargos` foi movida com marcação e estilo iguais; a única diferença é receber `sendWrite` e `apiMessage` por props (conferido por diff contra o original).
  - O componente fica sempre montado e devolve nada quando a aba está fechada (`open`): assim os filtros e os últimos números continuam guardados ao voltar para a aba, como antes.
- `src/pages/AdminPage.jsx`: saíram `RolesSection`, `renderAcessosTab`, `loadInsights`, os estados de indicadores, os estilos inline que só eles usavam e os imports sem uso; entrou `<AcessosTab>`. CRLF mantido.
- `src/components/admin/admin.css`: regras novas da aba, todas começando em `.adm` (`adm-filters`, `adm-stats--four`, `adm-access-columns`, `adm-lines`, `adm-collapse`, `adm-hash`); saiu o CSS `details.admin-collapse`, que só essa aba usava.
- `tests/frontend/adminAccess.browser.mjs` e `adminRoles.browser.mjs`: o título da aba agora é o `h1` da casca (o `h2` repetido saiu); em `adminRoles` passou a esperar também por "Logins bem-sucedidos", para continuar provando que o conteúdo desenhou.

Diferenças visíveis em relação à tela antiga (mesmos dados): sem o `h2` repetido; "Últimos acessos" é lista (nome, e-mail embaixo, data à direita), como no protótipo, em vez de tabela; "Resultado" e "Sinal" ganharam selo com o mesmo texto; a mensagem de erro dos indicadores ganhou `role="alert"`.

## Documentação de código

- `AcessosTab.jsx`: cabeçalho do módulo, docstrings de `AcessosTab`, `loadInsights` e `RolesSection`, comentários de porquê. · exceções: as funções de uma linha (`personTypeLabel`, `formatDateTime`, `setFilter`) e as internas de `RolesSection`, movidas sem mudança, ficaram sem docstring.

## Estruturas de dados

Nenhuma criada ou alterada.

## Bateria de testes (um item por linha do checklist)

Os testes de navegador pedem o canal `msedge`, que não há nesta máquina Linux. Foram rodados **sem alterar o canal no arquivo**, no Google Chrome, passando no lugar do `playwright-core` um módulo (na pasta temporária) que troca o canal por `chrome`. Em Edge: **não testado**. Os 12 rodados passavam antes da mudança e passam depois.

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | Arquivo novo; mesmos números, perfis, últimos acessos, filtros e auditoria, no visual novo | passou | Script de comparação: tela antiga (cópia de `HEAD` em outra porta) e nova, com os mesmos dados fictícios, para mestre, delegado e administrador de evento → `PASS` nos três: 84/443/61/2, perfis, cadastros por evento, 3 últimos acessos, opções dos filtros, 3 linhas de auditoria, 2 origens, mesma query nas rotas, filtros guardados ao sair e voltar, números mantidos na falha. Capturas em 1280, 1024 e 500 px olhadas |
| 2 | Seção `Cargos` funciona sem mudança | passou | `adminRoles.browser.mjs` → `PASS: mestre concede os cinco cargos`, `altera frequência e cursos do professor`, `revoga os cinco cargos, com confirmação` |
| 3 | Consulta não abre; administrador de evento como antes; dado pessoal só para quem via | passou | `node --test tests/frontend/roles.test.mjs` → 17 pass, 0 fail; `adminRoles.browser.mjs` e `adminAccess.browser.mjs` → exit 0; no comparador, o filtro de Evento do administrador de evento só traz o evento dele e não houve 403 |
| 4 | Fecha em 1280, 1024 e 500 px sem rolagem horizontal; telas do aluno não mudam | passou | `scrollWidth - clientWidth` = 0 nas três larguras, com nomes, e-mails e hashes longos e as tabelas abertas (as tabelas rolam dentro da própria caixa). Telas do aluno: o único CSS alterado é `admin.css`, e toda regra nova começa em `.adm` (conferido no diff; sem captura de tela do aluno) |
| 5 | Testes Node, `*.browser.mjs` do painel, lint e build | passou | `node --test tests/frontend/*.test.mjs` → 652 pass, 0 fail; `adminAccess`, `adminAlunos`, `adminEventos`, `adminFrequencia`, `adminHeader`, `adminHome`, `adminRegras`, `adminRoles`, `adminTrilhas`, `adminTurmas`, `courseCode`, `search` `.browser.mjs` → exit 0 (Chrome); `npm run lint` → 0 erros, 4 avisos antigos (antes 5); `npm run build -- --outDir <pasta temporária>` → ok, bundle com `api.iaclube.help` e sem `127.0.0.1:8000` |

## Pendências / dúvidas

- Handoff: só frontend, upload manual na Hostinger (`dist/assets/` e depois `dist/index.html`). O build desta fase foi para uma pasta temporária; `dist/` não foi tocado. Não muda API nem banco. VPS: ver Bloco X.
- A seção `Cargos` segue com o visual antigo, de propósito, até a Fase 09.
- Testes de navegador em Edge: não testado.
