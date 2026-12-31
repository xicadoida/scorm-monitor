# Verificação · Bloco 27 · Fase 02

Veredito: APROVADO COM RESSALVAS
Contagem: OK 17 · FALHA 0 · NÃO VERIFICÁVEL 1 · NÃO PEDIDO 0

Os cinco critérios passaram. Ressalvas: (a) nada foi conferido no Edge; (b) `adminErrors.browser.mjs` falhou uma vez e passou nas quatro repetições; (c) duas das 9 decisões abertas pesam antes de publicar o Bloco 22 (e-mails visíveis com `Dado pessoal` desligado; delegado sem poderes grava em nome de outro aluno).

Verificação em 30/12/2026, sem o contexto de quem implementou. Linux; navegador: Google Chrome, por um adaptador fora do repositório que só troca o canal `msedge`, com Vite próprio (portas 5233 e 5234, encerrados). `git status`, `local-dev.db` e `dist/index.html` iguais antes e depois das execuções.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: uma linha por ressalva do Bloco 22, com `Situação` | OK | cruzamento com os 10 vereditos e 10 Retornos: cada ressalva, lacuna e item não verificado acionável tem linha, sozinho ou agrupado; 46 linhas da onda 2, todas com um dos cinco valores |
| 2 | Critério 2: `corrigida` e `já resolvida` com evidência que comprova | OK | 13 linhas, nenhuma sem `Evidência`; conferidas no código, nos testes, em `pendencias_vps.md:28`, no veredito 22/09 e por sonda na API (422 agora em português) |
| 3 | Critério 3: `precisa de você` com recomendação em uma frase | OK | 9 linhas, lidas por script |
| 4 | Critério 4: testes do backend e do frontend, lint e build | OK | backend `Ran 973 tests ... OK`; `node --test tests/frontend/*.test.mjs` 736/736; `npm run lint` 0 erros, 4 avisos; build em pasta temporária ok, com `api.iaclube.help` e sem `127.0.0.1:8000` |
| 5 | Critério 5: nada fora do escopo; nenhuma correção sem ressalva | OK | os arquivos gravados depois do veredito da Fase 01 estão em `backend/`, `src/`, `tests/`, mais o CSV e o Retorno; cada mudança de código casa com uma linha do CSV |
| 6 | CSV com BOM, CRLF, 140 linhas; onda 2: 6, 7, 9, 21 e 3 | OK | bytes `ef bb bf`; contagem por `csv.DictReader` igual à do relatório; onda 1 com as contagens do veredito anterior |
| 7 | A matriz reconta as pessoas; na releitura só a contagem muda | OK | `AcessosTab.jsx:204,207`, `RolePermissions.jsx:138,143`, `PeopleRoles.jsx:69`; `peopleRoles.browser.mjs` passa (revogar e conceder) |
| 8 | Fechar o pop-up devolve o foco ao nome, com a linha recriada | OK | `PeopleRoles.jsx:86-87,111-112`; teste passa |
| 9 | O que muda durante a gravação não se apaga (cartão e pop-up) | OK | `GrantRoleForm.jsx:58`, `PersonRolesModal.jsx:134`; `grantRole` e `peopleRoles.browser.mjs` passam |
| 10 | `PUT` simultâneos no mesmo cargo não dão 500 | OK | `backend/routes/roles.py:495` e `:573-579`; `test_simultaneous_writes_of_the_same_column_do_not_fail` passa |
| 11 | Comentários de `roles.js` sem a seção Cargos | OK | `grep "seção Cargos" src` sem resultado |
| 12 | Teste da corrida no `PATCH`, que já respondia certo | OK | `test_change_that_loses_the_race_keeps_the_old_grant` passa, também com o `roles.py` do `HEAD` |
| 13 | Os testes novos falham sem a correção | OK | em cópia temporária: `roles.py` antigo dá `IntegrityError`; `RolePermissions.jsx` antigo não chega a "0 pessoas"; `close()` antigo dá foco `false`; pop-up antigo fica `admin_delegado`; cartão antigo apaga o e-mail |
| 14 | Testes de navegador passam no Chrome | OK | 42 de 43 na primeira rodada; `adminErrors.browser.mjs` falhou num clique do menu ("element is not visible", `:102`) e passou 4 de 4 repetido |
| 15 | As afirmações das linhas `precisa de você` se confirmam | OK | sonda com banco temporário: 105 (200 com e-mails), 126 (`enroll` e `sessions/start` 200, cancelar 403), 127 (leituras 200, jornada 403), 128 e 129 (403), 135 (contagem não muda ao arquivar); 107 em `grantForm.js:45`, 115 em `PeopleRoles.jsx:147` |
| 16 | Handoff diz que mexeu no backend e no frontend | OK | Retorno, "Pendências" |
| 17 | Documentação de código do que foi tocado | OK | docstring de `_store_removals`, JSDoc de `peopleVersion` e `onChanged`, de `GrantRoleForm` e `AddRole`; nenhum público novo sem documentação |
| 18 | Funcionamento no Edge | NÃO VERIFICÁVEL | não há Edge nesta máquina |

## Falhas e lacunas
- Nenhuma falha.
- `adminErrors.browser.mjs` é intermitente: a falha foi na abertura de um item do menu, e a fase não mexeu no menu. Não está no CSV.
- Sem peso no veredito: a escolha "mestre primeiro, depois ordem de nome", marcada "(conferir)" no Retorno 22/08, não tem linha no CSV; o veredito daquela fase não a apontou.

## Não verificado
- Edge e aparelho real.
- `scormGateway`, `scormIsolation` e `rise360Progress.browser.mjs`: pedem servidor ou argumento próprio; a fase não mexeu no player nem no conteúdo SCORM.
