# Retorno · Bloco 27 · Fase 02

Status: implementada

## O que foi feito
- `_plan/Implementacao/Bloco_27/ressalvas.csv`: 46 linhas da onda 2 (Bloco 22, da Fase 10 à 01; todas as fases têm veredito). `corrigida` 6, `já resolvida` 7, `precisa de você` 9, `não vale corrigir` 21, `só dá para conferir na mão` 3. Ressalva repetida entre fases aparece uma vez.

Correções de comportamento:
- `src/pages/admin/AcessosTab.jsx`, `src/components/admin/RolePermissions.jsx`, `src/components/admin/PeopleRoles.jsx`: a contagem de pessoas da matriz é lida de novo depois de conceder, mudar ou revogar um cargo. Na releitura só a contagem muda, os interruptores não.
- `src/components/admin/PeopleRoles.jsx`: fechar o pop-up devolve o foco ao nome, mesmo com a linha recriada.
- `src/components/admin/GrantRoleForm.jsx` e `PersonRolesModal.jsx`: o que se muda enquanto o cargo grava não é mais apagado no sucesso. A ressalva citava o cartão; o pop-up tinha o mesmo defeito.
- `backend/routes/roles.py`: dois `PUT /roles/permissions/{role}` simultâneos não respondem mais 500; a gravação é relida e refeita uma vez.

Sem mudança de comportamento:
- `src/utils/roles.js`: dois comentários que citavam a seção Cargos.
- `backend/tests/test_roles.py`: teste da corrida no `PATCH`, que já respondia certo.
- `backend/tests/test_role_permissions.py`, `tests/frontend/peopleRoles.browser.mjs`, `grantRole.browser.mjs`: testes das correções.
- `tests/frontend/fixtures/admin-roles.jsx`: com `&people=1`, a matriz conta as pessoas a partir das concessões.

## Documentação de código
- Docstring de `_store_removals`, JSDoc das propriedades novas (`peopleVersion`, `onChanged`), de `GrantRoleForm` e de `AddRole`, e comentários de porquê · exceções: métodos de teste sem docstring, como nos vizinhos.

## Estruturas de dados
- Nenhuma criada ou alterada. O CSV segue as chaves e os cinco valores da Fase 01, com `Onda` = 2.

## Bateria de testes (um item por linha do checklist)

Linux. Linha de base antes de mexer: backend `Ran 971 tests ... OK`; frontend 736/736; lint 0 erros e 4 avisos.

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | `ressalvas.csv` com uma linha por ressalva e `Situação` preenchida | passou | script que acrescenta e relê o CSV → 140 linhas no total, 46 da onda 2, nenhuma `Situação` fora dos cinco valores; BOM `ef bb bf`, só CRLF |
| 2 | `corrigida` e `já resolvida` com evidência | passou | mesmo script → nenhuma sem `Evidência` |
| 3 | `precisa de você` com recomendação | passou | mesmo script → nenhuma sem `Recomendação` |
| 4 | Testes do backend e do frontend, lint e build | passou | em `backend/`: `../.venv-c001/bin/python -W ignore -m unittest discover -s tests` → `Ran 973 tests ... OK`; `node --test tests/frontend/*.test.mjs` → 736/736; `npm run lint` → 0 erros, 4 avisos antigos; `npm run build -- --outDir <temporário>` → ok, com `api.iaclube.help` e sem `127.0.0.1:8000` |
| 5 | Nada fora do escopo; nenhuma correção sem ressalva | passou | mudanças só em `backend/`, `src/`, `tests/`, no CSV e neste relatório; cada correção tem linha `corrigida` no CSV |

Testes novos sem a correção correspondente:
- `test_simultaneous_writes_of_the_same_column_do_not_fail` → `IntegrityError` em `role_permission_removals`;
- `peopleRoles.browser.mjs` → a matriz não chega a "0 pessoas"; com cada correção desfeita à parte, falha no foco (`false` em vez de `true`) e no cargo do pop-up (`admin_delegado` em vez de `empresa`);
- `grantRole.browser.mjs` → o e-mail digitado vira vazio.
Os arquivos desfeitos para a prova foram restaurados e conferidos por hash.

O teste da corrida no `PATCH` passa antes e depois: cobre um caminho que já funcionava.

Navegador: os 43 `*.browser.mjs` que rodam sem argumento extra passaram no Google Chrome (adaptador fora do repositório que só troca o canal `msedge`), com Vite próprio na porta 5212, encerrado. Não rodados: `scormGateway`, `scormIsolation`, `rise360Progress` e Edge.

## Pendências / dúvidas
- As 9 linhas `precisa de você` da onda 2 esperam decisão do dono. As de maior peso: desligar `Dado pessoal` não esconde e-mails, e o delegado sem nenhum poder ainda inscreve outro aluno e grava sessão em nome dele. As duas foram reproduzidas na API com banco temporário.
- A onda mexeu nos dois: **backend** (VPS: ver Bloco X; sem migração) e **frontend** (upload manual de `dist/assets/` e depois `dist/index.html`). O `dist/` do repositório não foi regravado. `_plan/Implementacao/Bloco_X/pendencias_vps.md` é do `planejador` e não foi alterado. Nada foi publicado nem commitado.
