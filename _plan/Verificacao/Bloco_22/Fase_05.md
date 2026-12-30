# Verificação · Bloco 22 · Fase 05

Veredito: APROVADO COM RESSALVAS
Contagem: OK 12 · FALHA 1 · NÃO VERIFICÁVEL 1 · NÃO PEDIDO 0

Ressalva principal: o delegado com todos os poderes retirados ainda inscreve outro aluno e grava sessão e progresso em nome dele. Os arquivos estavam fora do escopo da fase. A FALHA é de uma afirmação do retorno, não de um critério de aceite.

Comandos rodados em `backend/` com `../.venv-c001/bin/python`. Simulações feitas só em memória, por script fora do repositório. `git status` igual antes e depois dos testes.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: sem `require_admin` decidindo escrita; capacidades e tabela no retorno | OK | `grep require_admin\b backend/routes` acha só `roles.py:36` e `roles.py:496` (`GET /roles/permissions`, leitura); tabela presente no retorno (ver item 13) |
| 2 | Critério 2: sem retirada, delegado e mestre como antes | OK | `auth_utils.py:412` (cargo e alcance total, que mestre e delegado têm sem retirada); suíte 903 OK; mudanças em testes antigos só acrescentam casos |
| 3 | Critério 3: retirar `editar`, `contas` ou `painel` fecha as rotas na requisição seguinte; mestre não é afetado | OK | `test_admin_powers.py` 6 OK (13 rotas, mesmo token); com as retiradas ignoradas em memória, 22 falhas |
| 4 | Critério 4: próprio nome e própria senha sem `contas` | OK | `OwnAccountTests` (`PUT /students/delegado` e `POST /auth/change-password` com `contas` retirada) passa |
| 5 | Critério 5: suíte inteira passa | OK | `python -m unittest discover -s tests`: `Ran 903 tests in 91.056s OK` |
| 6 | Critério 6: `freq` retirada deixa o professor só com os cursos atribuídos | OK | `role_views.py:66`; `test_role_views.py:305` passa; sem `removals` em memória, o teste falha |
| 7 | Três funções novas em `auth_utils.py`; `require_admin` e `require_self_or_admin` sem mudança de comportamento | OK | `auth_utils.py:406`, `:416`, `:455`, `:463`; o diff de `require_self_or_admin` só extrai a mensagem |
| 8 | Rotas ligadas à capacidade, com comentário da coluna, mesmas mensagens e fins de linha mantidos | OK | `auth.py:530`, `catalog_contract.py:376-400`, `events.py:213,515`, `students.py:93-531`; `students.py` com 93 linhas CRLF antes e depois |
| 9 | `_visible_courses` passa as retiradas e docstring ajustada | OK | `role_views.py:54-68` |
| 10 | Testes novos e ajustados; contagens por arquivo | OK | `test_role*.py` 76, `c007` 11, `switch_event` 7, `auth_security` 14, todos OK; `test_roles.py` inclui a nova dependência na varredura |
| 11 | Documentação de código | OK | docstrings nas funções novas, cabeçalho em `test_admin_powers.py:1-5` |
| 12 | Pendências: inscrição alheia e leituras seguem pelo cargo; `courses.py` não usa `require_self_or_admin`; `GET /students` depende de `editar` | OK | com todas as colunas retiradas: `enroll` de outro, `courses` e `study-time` de outro dão 200; `GET /students` dá 403; no HEAD os usos são `attendance`, `enrollments`, `sessions`, `students`, `tracks` |
| 13 | Tabela: `is_admin` em `sessions.py` fica sem mudança porque só serve para "ver mais" | FALHA | `sessions.py:101,161,376,417` decidem escrita; delegado sem nenhum poder: `POST /sessions/start`, `update` (`status: completed`), `heartbeat` e `finish` de outro aluno dão 200 |
| 14 | Antes da mudança: `Ran 897 tests ... OK` | NÃO VERIFICÁVEL | o estado anterior não foi executado; 903 menos os 6 testes novos bate com 897 |

## Falhas e lacunas
- O retorno não lista a escrita de sessão e progresso de outro aluno (`backend/routes/sessions.py`) nas pendências. Ela continua decidida só pelo cargo, junto com `POST /students/{code}/enroll/{course}` (`backend/routes/enrollments.py:103`). O planejador precisa dizer qual coluna controla as duas.
- O passo 3 de "O que fazer" (administrador confere a capacidade em quem chama `require_self_or_admin`) foi cumprido só em `students.py`. O escopo não deixava mexer em `enrollments.py`, `sessions.py`, `tracks.py` e `attendance.py`, e a premissa da fase lista os chamadores errados.

## Não verificado
- O resultado da suíte antes da mudança (897).
