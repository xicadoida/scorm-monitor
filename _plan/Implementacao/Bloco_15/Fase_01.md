# Bloco 15 · Fase 01: Backend, esquema do estado, do acesso e do evento da trilha (migração e modelos)

Status: pendente (planejada em 23/12/2026; liberada pelo dono em 24/12/2026)

## Pedido
Dar ao banco as chaves que o dono decidiu em 22/12/2026 (dúvidas 5 a 11 do Bloco 06) e que hoje não existem: estado de publicação do curso e da trilha, tipo de acesso do curso e da trilha, evento da trilha, cursos planejados da trilha e uma chave de origem para reconhecer o mesmo curso em cargas futuras. Esta fase só cria colunas, tabela e preenchimento inicial; **nenhuma regra de tela ou de rota muda** (isso é a Fase 02).

## Premissas
- **Decisões do dono, por extenso** (valores e nomes de chave estão escritos abaixo):
  - `publication` existe no **curso e na trilha**, com três valores: `pending` ("Aguardando publicação"), `published` e `hidden`. Fluxo: inserido pela importação → `pending` → alguém publica → `published` ou `hidden`. Não existe `maintenance`. Valor vazio **não** vale como publicado.
  - `access` existe no **curso e na trilha**: `open`, `closed` ou `paid`. `closed` não diz o motivo; o evento vem só da chave de evento. Pagamento é futuro distante: `paid` e `closed` são só informação guardada.
  - A trilha ganha **evento próprio** (mesmo que vazio), como o curso já tem `event_id`.
  - `planned_courses` (cursos citados na trilha sem curso correspondente) são **só títulos**: "um nome é suficiente".
  - A **aplicação é a fonte de verdade da identidade do curso** (código e link): `lms_slug` e `lms_url` dos JSONs serão ignorados pelo importador.
- Esquema novo (nomes de trabalho; conferir `backend/models.py` e os `migrate_*.py` existentes antes):
  - `courses.publication` (texto curto, não nulo), `courses.access` (texto curto, não nulo, padrão `open`), `courses.source_key` (texto, nulo, único; guarda o `slug` do JSON só para reconhecer o mesmo curso na próxima importação; **não** é identidade nem link).
  - `tracks.publication`, `tracks.access` (iguais às do curso) e `tracks.event_id` (inteiro nulo, referência ao evento, como `courses.event_id`).
  - Tabela `track_planned_courses(track_id, position, title)` com chave primária `(track_id, position)`, no padrão de `track_competencies`.
- 🤖 **Preenchimento inicial:** todo curso e toda trilha que já existe vira `publication = 'published'` (senão o catálogo inteiro sumiria); `access = 'open'`. Motivo: é o que o plano do Bloco 43 do `uv-data-structure` prevê e é o comportamento de hoje.
- 🤖 **Padrão para quem cria depois:** o valor padrão da coluna e o do cadastro pelo admin (`POST /courses`) ficam `published`, para o fluxo atual do admin não esconder curso novo. Só o **importador** (Fase 03) grava `pending`. Motivo: ainda não existe tela do admin para publicar; trocar o padrão agora esconderia cursos criados à mão.
- 🤖 **Coluna de estado já existente:** `courses.catalog_status` (`active`, `coming_soon`) **continua como está**; é outro eixo (selo "em breve") e não é substituído por `publication`.
- **Migração:** novo `backend/migrate_add_estado_acesso.py` no padrão de `backend/migrate_add_trilha_ficha.py` e `migrate_add_track_area.py` (`--database`, `--confirm-target`, uma transação, idempotente, recusa caminho relativo). `AUTO_CREATE_SCHEMA` é `false`: este script é o único que altera o esquema.
- 🤖 **Compatibilidade C1:** `c1_importer.py` (só a validação de esquema) e `migrate_c1_02.py` (só a lista de tabelas) já tiveram de aceitar colunas extras na Fase 02 do Bloco 08. Repetir o mínimo para as colunas e a tabela desta fase, com teste de banco sem elas. O comportamento de importação C1 não muda.
- Depois dos testes: **backup** de `.venv-c001/local-dev.db` (não entra no git) e rodar a migração nele. Modelos novos quebram a API contra um banco sem a migração, então isso é parte da entrega.
- **Contrato aprovado pelo dono (24/12/2026):** `docs/CONTRATO_DADOS_CATALOGO.md` usa as mesmas colunas (`source_key`, `access`, `publication`). A seção 4.5 dele ainda diz que o padrão de `publication` no banco é `pending`; o certo é `published` (só o importador grava `pending`). Corrigir esse ponto do documento nesta fase.

## Depende de
- Bloco 08 Fase 02 (migração `migrate_add_trilha_ficha.py` e os modelos `TrackCompetency` e `CourseChapter` já existem no código); nada além.

## Escopo
- Pode mexer: `backend/models.py`, `backend/migrate_add_estado_acesso.py` (novo), `backend/c1_importer.py` (só a validação de esquema), `backend/migrate_c1_02.py` (só a lista de tabelas), `backend/tests/` (testes novos e os de C1), `.venv-c001/local-dev.db` (com backup), `docs/CONTRATO_DADOS_CATALOGO.md` (só o padrão de `publication`), `_plan/Retorno/Bloco_15/Fase_01.md`.
- Não mexer: rotas, `schemas.py`, `src/`, `public/scorm/`, os três JSONs da raiz, `load_catalog_json_local.py`, qualquer banco que não seja o local.

## Cobertura de testes (obrigatória, `unittest`)
- A migração cria as colunas e a tabela em banco de teste, roda duas vezes sem erro nem duplicação e recusa caminho relativo.
- Linhas que já existiam ficam `published` e `open`; trilha ganha `event_id` nulo.
- `source_key` aceita nulo repetido e recusa valor repetido.
- Banco sem a migração: a validação de esquema do C1 continua aceitando o que aceitava.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. A migração cria `courses.publication`, `courses.access`, `courses.source_key`, `tracks.publication`, `tracks.access`, `tracks.event_id` e a tabela `track_planned_courses`, e roda duas vezes sem erro num banco de teste.
- [ ] 2. Depois da migração todos os cursos e trilhas já existentes estão `published` e `open` (consulta somente leitura no banco migrado).
- [ ] 3. `.venv-c001/local-dev.db` está migrado, com backup ao lado, e `GET /courses/public` e `GET /tracks` continuam devolvendo o mesmo número de itens de antes (a API sobe contra o banco migrado).
- [ ] 4. `python -m unittest discover -s tests -v` (dentro de `backend/`) passa por inteiro, incluindo os testes novos e os de C1.

## Handoff de deploy
Backend: **backup do banco e migração antes de reiniciar a API** (sem a migração a API falha ao ler cursos e trilhas); migração só SQLite, confirmar a engine do banco da VPS antes (ver `Bloco_X/pendencias_vps.md`). Sem upload de frontend. O implementador não publica nada.
