# Retorno · Bloco 20 · Fase 04

Status: implementada

## O que foi feito

- `backend/auth_utils.py`: `require_capability(capacidade)` entrega o alcance (403 se vazio), `require_in_scope` recusa o que está fora, `user_scope` e `event_student_codes` (aluno do evento = vínculo confirmado ou convite ativo, no e-mail atual).
- `backend/routes/` (`events`, `courses`, `tracks`, `students`, `classes`, `enrollments`, `attendance`, `insights`, `sessions`): as rotas da tabela trocam `require_admin` por `require_capability("admin_write")` e filtram ou recusam pelo alcance. Registro inexistente responde 403 ao administrador de evento, como o alheio.
- Seguem só com mestre e delegado: criar e arquivar evento, cadastrar, redefinir senha e excluir conta, exportação do catálogo, `switch-event`. `/roles` segue só com o mestre.
- `backend/schemas.py`: `ClassCreateRequest.event_id` (ausente ou 0 = turma da plataforma). Evento inexistente ou inativo responde `success: false`.
- `backend/tests/`: `test_event_admin.py` (novo). Atualizados por ficarem defasados: `test_role_leaks.py` (o administrador de evento agora recebe dado do próprio evento), `test_roles.py` (rota administrativa também é a que pede a capacidade), `test_scorm_api.py` e `test_student_event_groups.py` (substituíam `require_admin`).

Escolhas onde a fase não dizia (conferir):

- Carteira de um aluno (`GET /attendance/students/{code}`): o administrador de evento recebe os módulos globais, como no relatório, mais os de um só evento (o da sessão dele, se o aluno for desse evento; senão o de menor id em comum).
- Relatório de frequência: para ele, só os alunos atuais do evento. Quem saiu some (premissas 11 e 12); mestre e delegado continuam vendo.
- Indicadores (`/admin/insights/*`): para ele, só linhas de alunos atuais dos eventos dele. Tentativa sem conta identificada e ex-participante não entram, nem na contagem.
- `event_id` de outro evento nos indicadores e nos módulos responde 403, não lista vazia.
- `GET /sessions`: curso e aluno precisam estar no alcance, mas não no mesmo evento, quando ele tem mais de um.
- `POST /enrollments`: aluno de qualquer evento dele, curso de qualquer evento dele. Turmas exigem o evento da turma.
- `GET` e `POST /classes` não devolvem `event_id`, para não mudar a resposta do mestre e do delegado.

## Documentação de código

- `auth_utils.py`, os nove arquivos de rota, `schemas.py` e `test_event_admin.py` · exceções: métodos de teste e auxiliares curtos dos testes sem docstring.

## Estruturas de dados

- Nenhuma tabela ou coluna nova.
- Estrutura: corpo de `POST /classes` · Chaves: `name`, `event_id` (opcional) · Valores controlados: `event_id` de evento ativo · Origem única: `class_groups.event_id`.
- "Aluno do evento" é calculado (`event_student_codes`) a partir de `event_memberships` e `event_emails`; nada gravado.

## Bateria de testes (um item por linha do checklist)

Rodados em `backend/`, Python do `.venv-c001`.

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | Cada rota da tabela filtra ou recusa, com teste permitido (A) e recusado (B e plataforma) | passou | `test_event_admin.py` → `Ran 33 tests ... OK` |
| 2 | Nenhuma resposta ao administrador do A traz dados do B, inclusive contagens e eventos de aluno dos dois | passou | mesmo módulo (toda chamada dele é varrida contra marcadores do B e da plataforma) e `test_role_leaks.py` (todas as rotas GET) → OK |
| 3 | 403 em cadastrar, renomear, redefinir senha, excluir conta, criar ou arquivar evento, exportação e `/roles` | passou | mesmo módulo (`test_does_not_register_change_or_delete_accounts`, `test_does_not_create_or_archive_events`, `test_platform_only_routes_answer_403`) → OK |
| 4 | Suíte inteira | passou | `python -m unittest discover -s tests` → `Ran 582 tests ... OK` (548 antes da fase) |

Mestre e delegado sem mudança: 230 chamadas GET no cenário sintético, comparadas entre as rotas de antes (versão do git) e as atuais; só `/openapi.json` difere (docstrings novas).

Fumaça: `uvicorn main:app` sobre SQLite temporário → `GET /` 200; oito rotas de gestão sem token 401; servidor encerrado.

## Pendências / dúvidas

- **Convite dá visibilidade e tira acesso.** O administrador de evento que convida o e-mail de uma conta da plataforma passa a ver o cadastro dela antes de qualquer confirmação, e ela deixa de entrar no IAClube (testado: jornada 200 antes do convite, 401 depois). É como o convite já funciona; agora um cargo restrito a um evento o usa.
- **Pacote SCORM.** O administrador de evento passa a enviar e trocar pacotes. Sem o gateway isolado, o script do pacote roda na origem do LMS e pode alcançar a sessão do mestre ou do delegado que abrir o curso (risco já anotado na Fase 03 para o delegado; produção não conferida). `POST /courses` também aceita qualquer `scorm_path`, inclusive o de pacote de outro evento.
- **Nome de turma** é único entre ambientes: repetir o de outro evento responde 500, como já acontecia; agora o administrador de evento pode esbarrar nisso.
- A fase das telas pode precisar de `event_id` em `GET /classes`.
- Processo: li o Retorno da Fase 03 para copiar o formato, o que a skill não permite; o item do pacote SCORM veio de lá.

VPS: ver Bloco X. Sem upload de frontend.
