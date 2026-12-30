# Verificação · Bloco 22 · Fase 09

Veredito: APROVADO COM RESSALVAS
Contagem: OK 18 · FALHA 0 · NÃO VERIFICÁVEL 3 · NÃO PEDIDO 1

Os 5 critérios passaram. Ressalvas: (a) desligar `Dado pessoal` do delegado não esconde os e-mails (backend, confirmado; tratar antes de publicar); (b) pela tela não dá mais para conceder professor de "todos os cursos" (regra da Fase 07); (c) testes de navegador rodados só no Chrome.

Navegador: Google Chrome com `playwright-core`, por um módulo temporário que troca o canal `msedge`; arquivos de teste sem alteração. "API real" = bloco de preparo do roteiro, extraído do arquivo, só com o banco em pasta temporária e sem `--reload`, mais um roteiro próprio e descartável. Servidores encerrados; `git status` igual antes e depois das execuções.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: mestre vê indicadores, perfis e acessos; Conceder; matriz; Pessoas e cargos | OK | `src/pages/admin/AcessosTab.jsx:134-210`; `adminRoles.browser.mjs:152-155` passa; API real: ordem confirmada |
| 2 | Critério 2: delegado só com a matriz em tabela; consulta não abre a aba | OK | `AcessosTab.jsx:204-210`, `src/utils/roles.js:84`; API real: delegado sem interruptor nem os outros cartões, menu da consulta sem `Acessos e perfis` |
| 3 | Critério 3: seção `Cargos` removida; conceder, alterar e revogar pelos blocos novos | OK | sem `RolesSection` em `src/`; `adminRoles.browser.mjs` 15 PASS, saída 0; API real: conceder, mudar cargo/evento/detalhes e revogar (pop-up e ×) |
| 4 | Critério 4: 1280, 1024 e 500 px sem sobreposição nem tela quebrada por 403 | OK | teste passa para mestre, delegado e administrador de evento; capturas conferidas; API real: nenhum 403 nem erro de JavaScript (só as recusas 404/409/422 esperadas). O botão flutuante do cantinho cobre a quina de um cartão em 500 px; não é desta fase |
| 5 | Critério 5: roteiro, testes Node, navegador do painel, lint e build | OK | `node --test tests/frontend/*.test.mjs` 675/0; 15 `*.browser.mjs` listados no Retorno + `follow` e `switchEvent` saída 0; `npm run lint` 0 erros, 4 avisos; build ok |
| 6 | Roteiro cobre os temas pedidos e os passos 1 a 7 batem com o sistema | OK | API real: 35 conferências dos passos 1-7, 0 falhas, mensagens, contadores e etiquetas iguais aos escritos |
| 7 | Preparo do roteiro roda como escrito e as contas entram pela tela | OK | "banco do roteiro pronto"; mestre, delegado e pessoa fizeram login pela tela |
| 8 | Passo 8 do roteiro (larguras) | OK | cartões em 3, 2 e 1 coluna nas capturas; tabela rola na própria caixa (`admin.css:401-402`); não exercitado à mão no modo de dispositivo |
| 9 | `AcessosTab` sem a seção e com 215 linhas; `AdminPage` não passa `sendWrite` à aba; CRLF | OK | `wc -l` 215; `AdminPage.jsx:851-854`; 864 de 864 linhas com CRLF |
| 10 | CSS que só a seção usava saiu | OK | `grep -rnE "danger-action\|admin-table-wrap\|admin-collapse" src tests` sem resultado |
| 11 | `PeopleRoles.jsx` perdeu a propriedade `onChanged` | NÃO PEDIDO | o escopo cita só CSS para essa pasta; cabe no item 2 de "O que fazer" e foi declarado; `grep onChanged src` vazio, `peopleRoles.browser.mjs` passa |
| 12 | `grantRole` e `peopleRoles.browser.mjs` não olham mais a tabela removida | OK | ambos saída 0 (7 e 12 PASS) |
| 13 | Documentação de código | OK | cabeçalho e docstring de `AcessosTab.jsx:1-38`, docstring de `PeopleRoles`; nenhum público novo sem docstring |
| 14 | Escopo: `roles.js`, `public/` e `index.html` intocados; nada de "Protótipo" no site | OK | `git status` vazio para os três; capturas sem menu "Protótipo" |
| 15 | Build aponta para a API de produção | OK | `--outDir` temporário: tem `api.iaclube.help`, nenhum `127.0.0.1:8000` |
| 16 | Pendência: `Dado pessoal` desligado não esconde e-mails | OK | API real com `off: ['pessoal']`: delegado recebe 200 com e-mails em `/students`, `/admin/insights/summary` e `/access-log` |
| 17 | Pendência: a tela não lê os poderes retirados | OK | `src/utils/roles.js:39-47` decide só pelo cargo; as mensagens de falha citadas não foram reproduzidas |
| 18 | Pendência: professor de "todos os cursos" não se concede pela tela | OK | `src/utils/grantForm.js:45`; a seção antiga aceitava lista vazia (`HEAD`); regra escrita em `Implementacao/…/Fase_07.md:16` |
| 19 | Pendências: contagem da matriz só ao reabrir; comentários defasados em `roles.js` | OK | `RolePermissions.jsx:146`; `roles.js:18` e `:179` ainda dizem "seção Cargos" |
| 20 | Os `*.browser.mjs` como estão no repositório (`channel: 'msedge'`) | NÃO VERIFICÁVEL | não há Edge nesta máquina Linux |
| 21 | Comandos de Windows citados no roteiro | NÃO VERIFICÁVEL | ambiente Linux |
| 22 | "De 458 para 215 linhas" e "`AdminPage` só deixou de passar `sendWrite`" | NÃO VERIFICÁVEL | as fases anteriores não foram commitadas; o `git diff` mistura o que é desta fase |

## Falhas e lacunas
- Nenhuma falha nos critérios.
- Fora do escopo desta fase (backend): `Dado pessoal` desligado não tem efeito sobre os e-mails que o delegado recebe.
- A premissa "Nada do que o painel fazia some" tem uma exceção: conceder professor sem curso (= todos os do evento). Vem da regra de tela da Fase 07; o dono deve saber.

## Não verificado
- Edge: não instalado.
- Comandos de Windows: ambiente Linux.
- Estado dos arquivos antes da fase: não está no git.
