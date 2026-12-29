# Verificação · Bloco 23 · Fase 02

Veredito: APROVADO COM RESSALVAS
Contagem: OK 15 · FALHA 0 · NÃO VERIFICÁVEL 1 · NÃO PEDIDO 0

Segunda verificação, depois do retrabalho. Os 5 critérios passaram e as duas falhas anteriores (ambiente de evento e fim de linha) foram corrigidas. Ressalva principal: para o cargo Consulta, havendo trilha `closed`/`paid`, o Início não lista "sem trilha" e mostra um aviso de erro.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: painel abre em `Início` nos quatro cargos; teste de `roles` atualizado | OK | `src/utils/roles.js:15`, `src/pages/AdminPage.jsx` (`useState("inicio")`), `tests/frontend/roles.test.mjs:7`; API real: mestre, delegado, administrador de evento e consulta abriram em `Início` |
| 2 | Critério 2: testes de `adminHome.js` (parada contada, concluída ignorada, sem trilha, lista vazia) | OK | `tests/frontend/adminHome.test.mjs`, na rodada completa |
| 3 | Critério 3: `+ Novo` respeita o cargo; nenhum botão sem efeito | OK | API real: mestre Aluno/Curso/Evento, delegado Aluno/Evento, evento e consulta sem o botão; `adminHome.browser.mjs`: cada item, `Ver alunos` e `Ver curso` abrem o destino |
| 4 | Critério 4: busca acha aluno e curso pelo nome e abre a aba | OK | `adminHome.browser.mjs` passou; na API real a lupa devolveu aluno, curso e trilha |
| 5 | Critério 5: testes, lint e build | OK | `node --test` arquivo a arquivo: 45 arquivos, 551 passam, 0 falham; `npm run lint`: 0 erros, 6 avisos; `vite build` em pasta temporária: ok |
| 6 | Bundle sem `127.0.0.1:8000`, com `api.iaclube.help` | OK | `grep` no build temporário: 0 arquivos com o local, 1 com o de produção |
| 7 | Testes de navegador do painel e vizinhos | OK | cópias com `channel: 'chrome'`: `adminHome`, `adminRoles`, `adminAccess`, `courseCode`, `adminHeader`, `appHistory`, `switchEvent`, `search`, `follow` passaram; `appHistory` não falhou nesta rodada |
| 8 | Retrabalho: em ambiente de evento, sem número de trilhas nem "sem trilha" | OK | `src/utils/adminHome.js` (`seesTracks`); API real, mestre em `evento-a`: dois números, só "sessões paradas", nenhuma chamada a `/tracks` |
| 9 | Retrabalho: CRLF de `AdminPage.jsx` restaurado | OK | 51 linhas acrescentadas, 51 com CR; `git diff --stat` dá 346/93 com e sem `--ignore-space-at-eol` |
| 10 | Início só com dado real (API e banco SQLite temporários) | OK | mestre: 6 cursos, 5 alunos, 2 trilhas; 2 sessões paradas (30 e 15 dias; 13 dias, `passed` e `completed` fora); "sem trilha" sem o arquivado e o de evento |
| 11 | Desenho V4 (disposição, `+ Novo`, três números, cartão) e sem rolagem em 1280, 500 e 375 px | OK | captura do protótipo `#s=V4&v=home` comparada com a da tela; assertivas de `adminHome.browser.mjs` |
| 12 | Selo `Perfil:` e cartões antigos saíram | OK | diff de `AdminShell.jsx` e `AdminPage.jsx` |
| 13 | Escopo: `backend/`, `public/`, telas do aluno e dock intocados; CSS sob `.adm` | OK | `git status --short`; diff de `admin.css` |
| 14 | Documentação de código dos arquivos novos | OK | cabeçalho e docstrings em `adminHome.js`, `InicioTab.jsx`, `AdminSearch.jsx` |
| 15 | Pendência declarada: consulta com trilha `closed`/`paid` | OK (confirmada, ver Ressalvas) | API real: `403 /tracks/T2`; cartão mostra "Não foi possível carregar: cursos das trilhas." e nenhum "sem trilha" |
| 16 | Os `*.browser.mjs` como estão no repositório (`channel: 'msedge'`) | NÃO VERIFICÁVEL | não há Edge nesta máquina Linux; só as cópias com Chrome rodaram |

## Falhas e lacunas
- Nenhuma falha.

## Ressalvas
- Consulta: enquanto existir uma trilha `closed`/`paid` publicada, o Início dela nunca lista "Curso X sem trilha" e mostra o aviso de erro toda vez. Não há dado inventado. Resolver pede mudança na API (fora do escopo desta fase) ou esconder o "sem trilha" sem aviso para esse cargo; decisão do planejador.
- Declaradas no Retorno e a confirmar pelo planejador: resultado de trilha na lupa abre `Cursos`; "trilhas cadastradas" não conta trilha vazia; "sessões paradas" conta tentativas antigas; em ambiente de evento a lupa não acha trilhas.

## Não verificado
- Testes de navegador no Edge (item 16).
- Os demais `*.browser.mjs` que não tocam o painel não foram rodados.
- A causa da falha intermitente de `appHistory.browser.mjs`, citada no Retorno.
