# Bloco 13 · Fase 02: Backend, rotas por item, rota de áreas e exportação do catálogo

Status: pendente

## Pedido
Implementar no backend as 10 rotas do contrato aprovado, `docs/CONTRATO_DADOS_CATALOGO.md` (seções 2, 4 e 5): listas, um item por chave e exportação de áreas, trilhas e cursos, no formato dos três JSONs. Antes das rotas, completar o que a seção 4.5 exige do banco.

Leia o contrato inteiro: os nomes, os tipos e a ordem dos campos de cada recurso estão na seção 2. Onde esta fase for mais específica que ele, vale esta fase.

## Premissas

### Decisões do dono (contrato aprovado em 24/12/2026)
- As rotas saem mesmo com campos opcionais sem coluna: a chave sempre aparece, com `null` ou `[]`.
- O que já existe no banco é `open` e `published`. Item novo trazido pela importação entra `pending`; item existente não muda `access` nem `publication`.
- Listas e itens exigem login. A exportação é só do administrador e inclui `pending`, `hidden`, cursos de evento e `planned_courses`.
- Aluno vê `access` e só itens `published`; `planned_courses` sai `[]` para o aluno.
- `thumbnail_url` e imagens saem como endereço completo (`https://...`).
- `event` é o `slug` do evento.
- As rotas novas usam `trails`; `/tracks` não muda.
- O importador pode ler `lms_slug` só para reconhecer curso já cadastrado (já implementado).
- O padrão de `publication` no banco é `published`.

### O que o banco já tem (Bloco 15, não recriar)
`courses.publication/access/source_key`, `tracks.publication/access/event_id`, tabela `track_planned_courses`, `PATCH` de publicação e as regras de visibilidade em `backend/routes/tracks.py`.

### Banco novo desta fase (`backend/migrate_add_contrato_catalogo.py`)
- `track_profiles.position`: inteiro, nulo, maior que zero. É a ordem da trilha no percurso do perfil (`areas[].profiles[].path`). Sem restrição de unicidade. 🤖
- `tools.has_slug`: booleano, obrigatório, padrão verdadeiro. Falso = a ferramenta não tem `slug` no arquivo (o código dela foi derivado do nome). 🤖 Ao criar a coluna, a migração grava falso nas ferramentas cujo `code` tem caractere fora de `a-z`, `0-9` e `-`.
- Segue o padrão de `migrate_add_estado_acesso.py`: caminho absoluto, `--confirm-target`, transação única, idempotente.
- `backend/import_catalog_json.py` passa a gravar as duas colunas (a posição é a do `path` no arquivo; `has_slug` é verdadeiro se qualquer ocorrência da ferramenta no arquivo tiver `slug`). Vínculo perfil x trilha que só está no banco continua, sem ser apagado.
- O importador C1 (`backend/c1_importer.py`) e `backend/migrate_c1_02.py` continuam aceitando o banco com e sem as colunas novas.
- Aplicar a migração no banco local de desenvolvimento (`.venv-c001/local-dev.db`), com cópia antes em `.venv-c001/local-dev.db.bak-antes-contrato`. A API local do usuário usa esse banco: **não rodar o importador nele** e não parar os servidores que já estão abertos.
- Não criar outras colunas. `company`, `language`, `version`, `duration_minutes`, `published_at`, `sessions`, descrição de capítulo, `logo`/`summary`/`description` de área, perfil e trilha saem `null`.

### Código de curso sem colisão
Curso novo não pode receber `course_code` igual ao `source_key` de outro curso (comparação exata). Vale em `POST /courses` (mesma resposta 409 do código repetido) e em `POST /courses/upload` (em `backend/scorm_publication.py`, recusa antes de qualquer operação remota, no formato de erro que a rota já usa). O formato das duas rotas não muda.

### Rotas (módulo novo `backend/routes/catalog_contract.py`, registrado em `main.py`)
| Rota | Quem | Devolve |
|---|---|---|
| `GET /catalog/areas` | `get_current_user` | `{"contract_version": "1.0", "areas": [...]}` |
| `GET /catalog/areas/{slug}` | `get_current_user` | a área |
| `GET /catalog/trails` | `get_current_user` | `{"contract_version", "trails": [...]}` |
| `GET /catalog/trails/{code}` | `get_current_user` | a trilha |
| `GET /catalog/courses` | `get_current_user` | `{"contract_version", "courses": [...]}` |
| `GET /catalog/courses/{slug}` | `get_current_user` | o curso |
| `GET /catalog/export/areas`, `/trails`, `/courses` | `require_admin` | lista na raiz, sem envelope |
| `GET /catalog/export` | `require_admin` | `{"contract_version", "generated_at", "areas", "trails", "courses"}` |

Sem paginação. Item inexistente ou fora do que a sessão vê: 404, sem revelar que existe. Número de consultas não cresce com o número de itens.

### O que cada sessão vê
- **Curso apresentável:** `publication` `published`, `active` verdadeiro e `archived_at` nulo. `closed` e `paid` aparecem.
- **Sessão do IAClube:** cursos apresentáveis sem evento; trilhas ativas, `published`, sem evento e com ao menos um curso apresentável; áreas ativas.
- **Sessão de evento** (`active_event_id`): cursos apresentáveis daquele evento; trilhas ativas, `published`, daquele evento e com curso apresentável dele; `areas` vazio e item de área 404.
- **Admin nas listas e itens:** o mesmo recorte do ambiente em que está (contrato 4.4), inclusive só `published`. A diferença é que `lms_url` sempre vem preenchido e `planned_courses` vem com os nomes. 🤖 Leitura literal do contrato; `pending` e `hidden` aparecem pela exportação.
- `trails[].courses`, `areas[].trails` e `profiles[].path` trazem só o que a sessão vê.
- **Exportação:** todos os ambientes, qualquer `publication` e `access`. Ficam de fora cursos arquivados e entidades inativas, porque o contrato não tem campo para dizer que estão arquivados. 🤖
- **Nunca sai:** id interno, `scorm_path`, `passing_score`, `color_primary`, `active`, dado de aluno, matrícula ou progresso.

### Como preencher cada campo
- Curso: `slug` = `source_key`, ou `course_code` se não houver (na busca por item, curso com `source_key` só é achado por ele). `name` = `title`; `lms_slug` = `course_code`; `type` = `course_type`; `updated_at` = data de `updated_at` (ou de `created_at`), `AAAA-MM-DD`; `chapters` = `number` (posição), `name` (título), `description` `null`.
- `lms_url`: `catalog_url` se houver; senão `{PUBLIC_APP_URL}/{course_code}` ou, em curso de evento, `{PUBLIC_APP_URL}/{slug do evento}/{course_code}` (padrão de `default_course_url` em `routes/catalog.py`). `null` para o aluno em curso `closed` ou `paid` sem evento.
- `tools`: vínculos de `course_tools` com ferramenta ativa, por nome. `slug` = `code`, ou `null` se `has_slug` for falso; `status` = `paired` se há `slug`, senão `unpaired`. Curso sem vínculo e com texto em `courses.tool`: um item `{name: texto, slug: null, status: "unpaired"}`, como o site já faz. 🤖
- `thumbnail_url`: valor que começa com `http://` ou `https://` sai como está; que começa com `/` ganha `PUBLIC_APP_URL` na frente; outro formato ou vazio sai `null`. 🤖
- `event` (curso e trilha): `slug` do evento; se o evento não tiver `slug`, o nome (o importador aceita os dois); sem evento, `null`. 🤖
- Texto vazio vira `null`.
- Trilha: `competencies` e `courses` na ordem de `position` (sem posição no fim); `planned_courses` na ordem da tabela.
- Área: `slug` = `code`; `profiles` = perfis ativos com `area_id` da área; `path` por `track_profiles.position`, sem posição no fim.
- Ordem das listas (os arquivos não guardam a ordem original): áreas por nome; trilhas e perfis por `code` em ordem natural (`C2` antes de `C10`); cursos por `slug`. 🤖
- `generated_at`: ISO-8601 no fuso de São Paulo, como `catalog_datetime`.

### Documentos
- `docs/CONTRATO_DADOS_CATALOGO.md`: trocar o estado para aprovado (24/12/2026); corrigir a frase da seção 4.1 que diz que as rotas existentes não conhecem `access` e `publication` (já conhecem, desde o Bloco 15); marcar na 4.5 o que passou a existir. Não mudar nome nem tipo de campo.
- `docs/IMPORTACAO_CATALOGO.md`: citar a migração nova e as duas colunas que o importador grava.

## Depende de
Nada em aberto: contrato aprovado e Bloco 15 concluído.

## Escopo
- Pode mexer: `backend/routes/catalog_contract.py` (novo), `backend/main.py`, `backend/routes/courses.py` (só a recusa de código repetido), `backend/scorm_publication.py` (idem), `backend/models.py`, `backend/migrate_add_contrato_catalogo.py` (novo), `backend/migrate_c1_02.py`, `backend/c1_importer.py` (só a conferência de esquema), `backend/import_catalog_json.py`, `backend/load_catalog_json_local.py` (só se necessário para os testes), `backend/tests/`, os dois documentos de `docs/` acima e o banco local com cópia.
- Não mexer: `src/`, `public/scorm/`, os três JSONs da raiz, forma das respostas já usadas pelo site.

## Testes
Antes de fechar, conferir se algum teste existente ficou defasado com as colunas novas (inclusive os auxiliares de esquema antigo em `backend/tests/schema_fixtures.py`).

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. As 10 rotas existem e devolvem exatamente as chaves e os tipos da seção 2 do contrato (testes comparam o conjunto de chaves e os tipos), com `tools[].slug`/`status` e a ordem de `profiles[].path` corretos.
- [ ] 2. Sem sessão, 401 em todas; aluno recebe 403 nas 4 exportações; aluno não vê `pending`, `hidden`, arquivado nem item de outro ambiente (404 no item, ausente das listas e das relações) e recebe `lms_url` `null` em `closed`/`paid` sem evento; a exportação do admin traz tudo isso.
- [ ] 3. Nenhuma resposta das rotas novas contém id interno, `scorm_path`, `passing_score`, `color_primary` ou dado de aluno.
- [ ] 4. A migração roda duas vezes sem erro, o importador grava posição do percurso e `has_slug`, o importador C1 aceita o banco migrado, e `POST /courses` e o upload recusam código igual ao `source_key` de outro curso.
- [ ] 5. As respostas que o site já usa não mudaram e `python -m unittest discover -s tests -v` passa dentro de `backend/`.

## Handoff de deploy
- Backend: na VPS, **primeiro** a cópia do banco e `migrate_add_contrato_catalogo.py`, **depois** publicar o código e reiniciar o serviço da API (sem assumir o nome do serviço). O código novo não funciona em banco sem as colunas. Sem upload do frontend. O implementador não publica nada.
- Depois da migração, `source_key`, ordem do percurso e ferramentas sem `slug` só ficam completos quando o dono rodar o importador no banco.
