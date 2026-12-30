# Bloco 26 · Fase 01: Registrar quem fez cada inscrição (backend)

Status: pendente

## Pedido
Cada inscrição passa a guardar a origem. É a base para saber o que o aluno pode cancelar.

## Premissas
- Decisão do dono (29/12/2026): o aluno não cancela curso de evento nem curso atribuído por turma ou administrador.
- Decisão do dono (30/12/2026): as inscrições que já existem ficam **travadas** (não podem ser canceladas).
- 🤖 Coluna nova `enrollments.source`, texto, não nula, com os valores `self`, `admin`, `class` e `legacy` (anterior a esta fase, origem desconhecida). O padrão da coluna é `legacy`, para que um caminho esquecido nunca libere cancelamento.
- 🤖 Atribuição prevalece: admin ou turma sobre uma inscrição existente, ativa ou não, muda a origem para `admin` ou `class`.
- 🤖 Em `POST /students/{student_code}/enroll/{course_code}`, a origem só é `self` quando quem chama é o próprio aluno da URL. Administrador inscrevendo outra pessoa grava `admin`.
- 🤖 O aluno que repete a inscrição numa inscrição **ativa** não muda a origem (uma `legacy` continua travada). Reativar uma inativa pela própria pessoa grava `self`.

## Depende de
- Nada neste bloco. Na fila, o bloco roda depois do Bloco 18.

## Escopo
- Pode mexer: `backend/models.py`, `backend/migrate_add_enrollment_source.py` (novo), `backend/routes/enrollments.py`, `backend/routes/classes.py`, `backend/tests/`.
- Não mexer: `src/`, regras de acesso e de visibilidade.

## O que fazer
1. Adicionar a coluna ao modelo `Enrollment`.
2. Escrever a migração no padrão das `migrate_add_*.py`, repetível; as linhas existentes recebem `legacy`.
3. Gravar a origem em `self_enroll` e `create_enrollment` (`routes/enrollments.py`) e na inscrição por turma (`routes/classes.py`), inclusive nos ramos de linha já existente. Na turma, o aluno já inscrito continua contado como `skipped`, mas a origem passa a `class`.
4. Conferir com `grep` se algum outro caminho cria `Enrollment`; se houver, tratar do mesmo modo e relatar.

## Cobertura de testes
- Cada caminho grava a origem certa, inclusive administrador usando a rota de autoinscrição de outra pessoa.
- Turma e admin sobre inscrição própria ativa mudam a origem.
- Aluno repetindo inscrição `legacy` ativa não a libera.
- Migração rodada duas vezes não dá erro nem muda o que já foi preenchido.

## Handoff de deploy
VPS: backup, rodar `migrate_add_enrollment_source.py` e só depois reiniciar a API (ver Bloco X). No banco local, rodar a migração antes de subir a API.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Os caminhos de inscrição gravam `source` conforme as premissas (teste).
- [ ] 2. A migração é repetível e deixa as linhas antigas como `legacy` (teste).
- [ ] 3. Na pasta `backend/`, `python3 -m unittest discover -s tests` passa no ambiente `.venv-c001`.
