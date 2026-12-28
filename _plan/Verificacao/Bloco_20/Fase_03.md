# Verificação · Bloco 20 · Fase 03

Veredito: APROVADO COM RESSALVAS
Contagem: OK 15 · FALHA 0 · NÃO VERIFICÁVEL 1 · NÃO PEDIDO 0

Comandos rodados com `.venv-c001/Scripts/python.exe` (Python 3.14.10), na pasta `backend/`, em 27/12/2026.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: mestre concede, lista, altera e revoga; os demais 403; `/roles/me` só os próprios | OK | `routes/roles.py:87-246` (`require_master` em GET, POST, PATCH e DELETE); `test_roles.py:73-201` cobre o ciclo, 403 das sete contas não mestre, 401 sem token e `/roles/me`; `discover -p test_roles.py` → `Ran 20 tests OK` |
| 2 | Critério 2: delegado usa as rotas de administrador e não mexe em `/roles` | OK | `auth_utils.py:226-228`, `:282`, `:317-330`; `test_roles.py:236-262` compara delegado e mestre em GETs e na troca de ambiente; `:165-180` 403 em `/roles`; sonda própria: delegado em `POST /roles` → 403 |
| 3 | Critério 3: delegado não redefine, renomeia, exclui nem cadastra para ganhar acesso de mestre ou remover administrador | OK | `routes/students.py:65-80`, `:89-94`, `:199`, `:230`, `:301`; `test_roles.py:390-422`. Com `_guard_account` desligado em memória, a classe dá 13 falhas e 1 erro (o teste pega). Sonda própria: `change-password` de outro → 403, `change-email` para e-mail reservado recusado, cadastro público com e-mail reservado não criou conta |
| 4 | Critério 4: `test_role_leaks.py` varre todas as rotas GET com os cargos não administradores e passa | OK | `test_role_leaks.py:46-107`; `Ran 3 tests OK`. Medido: 48 rotas GET, 98 URLs por conta, 26 a 29 com 200, códigos só 200/403/404, 0 vazamentos; o teste do mestre (`:109-116`) e o da rota nova (`:118-128`) provam que o detector acusa |
| 5 | Critério 5: suíte inteira passa | OK | `python -m unittest discover -s tests` → `Ran 548 tests in 330.199s OK` (525 na Fase 02) |
| 6 | `is_admin` = mestre ou delegado, `is_master` só mestre; usos de `is_admin_email` conforme o pedido; delegado exige e-mail confirmado | OK | Poder: `routes/auth.py:393`, `:396`, `:1006`, `:1010`, `scorm_content.py:144`. Proteção e confirmação: `routes/auth.py:466`, `:677`, `:925`, `:1164`, `scorm_content.py:142`, `auth_utils.py:273`. `test_roles.py:282-314` |
| 7 | Concessão de evento inativo ou arquivado não vale e não é apagada; revogar derruba o poder na requisição seguinte | OK | `auth_utils.py:195-208`; `test_roles.py:316-348` (mesmo token, arquivamento pela própria rota, linha sem `revoked_at`) |
| 8 | Recusas do `POST /roles`, `PATCH` só de professor, `DELETE` preenche `revoked_at` e `revoked_by` | OK | `routes/roles.py:128-188`, `:206-222`, `:238-243`; `test_roles.py:100-163` |
| 9 | Login e troca de ambiente devolvem `is_admin`, `is_master`, `roles` no formato de `/roles/me` | OK | `routes/auth.py:370-382`, `:513`, `:578`; `test_roles.py:203-232` |
| 10 | Desativar a conta revoga os cargos | OK | `routes/students.py:269-276`; `test_roles.py:458-469` (pelo delegado e pela própria pessoa) |
| 11 | Cobertura: delegado numa rota de cada arquivo de `routes/` | OK | `test_roles.py:238-262`. `scorm_access.py` não é chamado por HTTP: a regra de poder dele é `authorize_grant`, testada em `:282-297`; `roles.py` entra pelo 403 |
| 12 | `test_admin_switch_event.py`, `test_authorization_c007.py` e `test_auth_security.py` continuam passando | OK | 7, 11 e 14 testes, todos OK; nenhum dos três foi alterado (`git status`) |
| 13 | Fumaça: `GET /` 200, rotas `/roles` sem token 401, três URLs no OpenAPI | OK | Repetida com `uvicorn` sobre SQLite temporário: `GET /` 200; 5 rotas → 401; `/roles`, `/roles/me`, `/roles/{grant_id}`; servidor encerrado |
| 14 | Escopo: nada em `src/` ou `public/`; arquivos citados existem | OK | `git status --short`: fora do escopo da fase só há as mudanças da Fase 02 (`models.py`, `migrate_*`, `access_control.py` e testes dela) |
| 15 | Documentação de código | OK | `routes/roles.py` com cabeçalho e docstrings; funções e schemas novos documentados; sem comentário de histórico nem código comentado. As classes de teste novas e `email_of` não têm docstring (auxiliares de teste; 46 de 59 classes de teste do repo também não) |
| 16 | 'O delegado não pode virar mestre' fora das rotas (pacote SCORM enviado por ele) | NÃO VERIFICÁVEL | Ver abaixo: o caminho existe no código no modo sem gateway; o modo usado em produção não dá para conferir daqui |

## Falhas e lacunas
- Nenhuma falha nos critérios.
- Risco (item 16, também citado no Retorno): o delegado envia pacotes por `/courses/upload`, que vão para `/public_html/scorm` (`routes/courses.py:38`); no modo `legacy` o iframe fica sem `sandbox` (`src/App.jsx:1035`) e o token fica em `localStorage` (`src/App.jsx:245`). Se o LMS servir o pacote na mesma origem, o script do pacote lê o token do mestre que abrir o curso. O gateway isolado vem desligado por padrão (`backend/.env.example:59`). Pede decisão antes de conceder o cargo de delegado a alguém.
- Ressalva do pedido (não é erro de implementação): o 'Pedido' diz que o delegado não remove cargos, mas ele remove os de professor, empresa e consulta ao desativar a conta. Sonda: `DELETE /students/professor` pelo delegado → 200, concessão com `revoked_by='delegado'`. Decorre do item 5 de 'O que fazer' com a proteção limitada a mestre, delegado e administrador de evento. Não há rota para reativar a conta.
- O delegado também suspende, sem revogar, os cargos de um evento ao arquivá-lo (`DELETE /events/{id}`), o que é do dia a dia de administrador previsto na fase.

## Não verificado
- Modo de entrega SCORM e origem dos pacotes em produção (item 16).
- PostgreSQL: não testado (o projeto usa SQLite).
