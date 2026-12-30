# Retorno · Bloco 22 · Fase 05

Status: implementada

## O que foi feito
- `backend/auth_utils.py`: `has_admin_capability` (mestre ou delegado **e** a capacidade em todos os ambientes), `require_admin_capability(capacidade)` e `require_self_or_admin_capability(capacidade)`. `require_admin` e `require_self_or_admin` seguem com o mesmo comportamento, porque rotas fora do escopo os usam.
- `backend/routes/auth.py`, `catalog_contract.py`, `events.py`, `students.py`: rotas ligadas à capacidade, com comentário da coluna do painel. Mesmas mensagens de recusa. Os fins de linha mistos de `students.py` foram mantidos.
- `backend/routes/role_views.py`: `_visible_courses` passa `current_user.removals` para `capability_scopes`; docstring ajustada.
- `backend/tests/test_admin_powers.py` (novo, 6 testes).
- `backend/tests/test_roles.py`: a varredura das rotas de administrador reconhece a nova dependência; sem isso deixaria de cobrir as rotas trocadas.
- `backend/tests/test_role_views.py`: caso da `freq` retirada no teste do professor com cursos atribuídos.

## Tabela rota, capacidade e motivo

| Rota | Capacidade (coluna) | Motivo |
|---|---|---|
| `POST /auth/switch-event` | `admin_read` (`painel`) | troca de ambiente para olhar |
| `GET /catalog/export/areas` | `admin_read` (`painel`) | só lê |
| `GET /catalog/export/trails` | `admin_read` (`painel`) | só lê |
| `GET /catalog/export/courses` | `admin_read` (`painel`) | só lê |
| `GET /catalog/export` | `admin_read` (`painel`) | só lê |
| `POST /events` | `admin_write` (`editar`) | cria evento |
| `DELETE /events/{event_id}` | `admin_write` (`editar`) | arquiva evento |
| `POST /students` | `manage_accounts` (`contas`) | cadastra conta |
| `POST /students/{code}/reset-password` | `manage_accounts` (`contas`) | redefine senha |
| `DELETE /students/{code}` | `manage_accounts` (`contas`) | desativa conta |
| `PUT /students/{code}` | própria conta, ou `manage_accounts` (`contas`) | renomeia conta |
| `POST /students/{code}/delete-account` | própria conta, ou `manage_accounts` (`contas`) | desativa conta |
| `GET /students/{code}/journey` | própria conta, ou `admin_read` (`painel`) | leitura de outra pessoa |
| `GET /roles/permissions` | sem mudança (`require_admin`) | só lê; `routes/roles.py` está fora do escopo |
| `POST /students/{code}/enroll/{course}`, `GET` dos cursos e do tempo de estudo do aluno (`enrollments.py`), `sessions.py`, `tracks.py`, `attendance.py` | sem mudança (cargo) | arquivos fora do escopo; ver Pendências |
| `is_admin` em `courses.py`, `enrollments.py`, `catalog_contract.py`, `tracks.py`, `sessions.py`, `attendance.py`, `journey.py` | sem mudança | premissa da fase: ver mais continua pelo cargo |

Em todas as rotas trocadas o cargo de mestre ou delegado continua exigido, além da capacidade. Só a capacidade abriria essas rotas à consulta (que tem `admin_read` na plataforma) e não bastaria para barrar o administrador de evento.

## Documentação de código
- Docstrings nas três funções novas de `auth_utils.py` e em `require_self_or_admin`; docstring de `_visible_courses` atualizada; comentário de coluna em cada rota alterada; cabeçalho em `test_admin_powers.py`. Exceções: nenhuma.

## Estruturas de dados
- Nenhuma criada ou alterada.

## Bateria de testes (um item por linha do checklist)

Comandos rodados em `backend/`, com `python` = `../.venv-c001/bin/python`. Antes da mudança: `Ran 897 tests ... OK`.

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | Sem `require_admin` decidindo escrita; tabela no retorno | passou | `grep -rn "require_admin\b" backend/routes` → só `roles.py` (import e `GET /roles/permissions`, leitura); tabela acima |
| 2 | Sem retirada, delegado e mestre como antes | passou | `python -m unittest discover -s tests` → 903 OK (897 anteriores e 6 novos); `test_admin_powers.py` confere as 13 rotas sem retirada antes e depois de cada retirada |
| 3 | Retirar `editar`, `contas` ou `painel` fecha as rotas na requisição seguinte; mestre não é afetado | passou | `python -m unittest discover -s tests -p 'test_admin_powers.py'` → 6 OK, mesmo token antes e depois. Com as retiradas ignoradas (simulado em memória), 22 subtestes falham |
| 4 | Próprio nome e própria senha sem `contas` | passou | mesmo comando, `OwnAccountTests`: `PUT /students/delegado` e `POST /auth/change-password` com sucesso |
| 5 | Suíte inteira passa | passou | `python -m unittest discover -s tests` → `Ran 903 tests in 91.151s OK`; `test_role*.py` 76 OK; `test_authorization_c007.py` 11, `test_admin_switch_event.py` 7 e `test_auth_security.py` 14 OK |
| 6 | `freq` retirada deixa o professor só com os cursos atribuídos | passou | `test_role_views...test_professor_with_assigned_courses_follows_only_them` OK; sem passar `removals` (simulado em memória), falha |

## Pendências / dúvidas
- **Inscrição de outro aluno não obedece à matriz.** `POST /students/{code}/enroll/{course}` (`enrollments.py`) grava e continua decidindo só pelo cargo: o delegado sem `editar` ou `contas` ainda inscreve. O arquivo está fora do escopo; o planejador decide qual coluna controla.
- As leituras de outro aluno em `enrollments.py`, `sessions.py`, `tracks.py` e `attendance.py` continuam abertas ao delegado sem `painel`, enquanto a jornada passa a recusar.
- A premissa diz que `require_self_or_admin` é usado em `students.py` e `courses.py`; `courses.py` não o usa. Os usos são `students.py`, `enrollments.py`, `sessions.py`, `tracks.py` e `attendance.py`.
- `POST /students/{code}/reset-password` na própria conta passa a exigir `contas` (a fase lista "redefinir senha" como `manage_accounts`). A própria senha continua trocável por `POST /auth/change-password`, com a senha atual.
- Capacidades somam entre cargos: delegado que também é consulta continua passando nas rotas de `painel` depois de `painel` ser retirado do delegado.
- Sem `painel`, o delegado não troca de ambiente, nem para voltar à plataforma a partir de uma sessão de evento.
- `GET /students` (lista de alunos) continua em `admin_write`: retirar `editar` esconde a lista mesmo com `contas` ligado. Rota não alterada nesta fase.
- O frontend não foi alterado nem conferido: se a tela ainda mostrar ações sem o poder, a API responde 403.
- Deploy: VPS: ver Bloco X. Publicar junto com as Fases 03 e 04 (a migração da Fase 03 vem primeiro). Sem upload de frontend.
