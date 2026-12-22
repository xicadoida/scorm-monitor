# Retorno · Bloco 06 · Fase 02

Status: parcial

O script de carga e os testes estão prontos e provados, mas o **banco local não foi carregado**. O passo 2 da fase (preparar o esquema com `migrate_c1_02.py`) foi recusado e, pela regra da fase ("parar e registrar, sem forçar"), parei antes de gravar no banco local.

## O que foi feito
- `backend/load_catalog_json_local.py` (novo): carga dos 3 JSONs. Trava de SQLite local (recusa `DATABASE_URL` não SQLite antes de importar os modelos, e recusa URL com host/usuário), `--dry-run` por padrão, `--apply`, idempotente, confere os totais esperados antes de gravar, resumo por entidade, `touch_catalog` no fim da gravação. Recusa banco sem `tracks.area_id`/`learning_profiles.area_id`.
- `backend/tests/test_load_catalog_json_local.py` (novo): 10 testes (cria, repete sem duplicar, prévia não grava, `slug` → `course_code` com posição, código de ferramenta derivado e conflito, `coming_soon`, não apaga o que já existe, recusa banco remoto, totais divergentes, trilha com curso fora da carga).
- Backup: `.venv-c001/local-dev.db.bak-20261222` (cópia do banco local antes de qualquer tentativa; ignorado pelo git por `.venv*/`).
- Banco local `.venv-c001/local-dev.db`: **não alterado** (a migração recusou e foi revertida; nenhuma escrita).

## Por que o banco local não foi carregado
`python migrate_c1_02.py --database <local-dev.db> --confirm-target <local-dev.db>` → `Migração recusada: Colunas legadas ausentes em events: icon_url, show_in_chooser`. O banco local está atrasado em migrações legadas de `events` (não do C1). As tabelas C1 já existem (vazias, sem `c1_schema_migrations`), sem `area_id`. Resolver exigiria rodar outras migrações (por exemplo `migrate_add_event_branding.py`), fora do que a fase autoriza. Não forcei.

Alternativa para o planejador decidir: autorizar as migrações legadas faltantes no banco local (ou recriar o banco local descartável) e então rodar `migrate_c1_02.py`, `migrate_add_track_area.py` e a carga.

## Prova numa cópia descartável (não é o banco local real)
Copiei o banco local para o scratchpad, rodei só `migrate_add_track_area.py` na cópia (não exige a versão C1) e a carga:
- Prévia: criar 8 áreas, 56 perfis, 54 trilhas, 22 ferramentas, 103 cursos, 336 `track_courses`, 205 `track_profiles`, 110 `course_tools`; nada gravado.
- `--apply`: mesmas contagens gravadas. Segunda `--apply`: 0 criar, 0 atualizar (tudo "igual").
- Consulta direta na cópia: 8/56/54/22 e 123 cursos (103 novos + 20 `demo-*`), 336, 205, 110; `area_id` nulo: 0 trilhas e 0 perfis; 20 `demo-*` mantidos.
- `DATABASE_URL=postgresql://...` → `Carga recusada: DATABASE_URL não é SQLite local` (código de saída 1).
- API (`/tracks`, `/courses/public`, `/catalog/filters`) **não exercitada**: o banco local real não foi carregado.

## Estruturas de dados
- Nenhuma tabela ou coluna nova. Mapeamento: área `slug` → `knowledge_areas.code`; perfil/trilha `code` → `code` (+ `area_id`); ferramenta `slug` ou nome em minúsculas → `tools.code`; curso `lms_slug` (ou `slug`, se não houver) → `courses.course_code`, `name` → `title`, `duration_minutes` → `duration_hours` (arredondado, mínimo 1), `catalog_status` `active` (ou `coming_soon` sem `lms_slug`); `thumbnail_url`/`short_description` só se preenchidos.
- Observação: as trilhas citam o `slug` do curso, que **difere** do `lms_slug` em vários casos (ex.: `claude-chat-essentials` → `curso_ClaudeChatESS`); o script resolve `slug` → `course_code`. Valores fechados: `catalog_status` ∈ {`active`, `coming_soon`}.
- `course_areas` e `course_profiles` não foram gravados (a herança por trilha de `catalog_utils.py` cobre, conforme a fase).
- Origem única: os três JSONs da raiz (nada editado).

## Fora da carga e conflitos
- Fora: 30 cursos de evento, `planned_courses`, logos, `language`, `access`, `chapters`, `competencies`, `theme`, `summary`, `description`, `lms_url`/`catalog_url`.
- Conflito de ferramenta: `claude-code` com nomes `Claude` e `Claude Code`; vale o primeiro que aparece (`Claude`). O conflito `codex`/`ChatGPT` citado na fase **não apareceu** nos JSONs (só um nome por código).
- Curso sem `lms_slug`: `claude-desktop-para-engenharia` → `coming_soon`.
- 102 `lms_slug` únicos entre 102 cursos; `course_tools` (110 vínculos) é um extra não listado nos totais da fase, necessário para as ferramentas aparecerem nos cartões.

## Documentação de código
- `backend/load_catalog_json_local.py` e `backend/tests/test_load_catalog_json_local.py`: cabeçalho de módulo, docstrings, comentários de porquê · exceções: nenhuma.

## Bateria de testes

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | Banco local com 8/56/54/22/336/205 e `demo-*` | não testado no banco local (carga não aplicada); passou na cópia descartável | consulta à cópia → 8, 56, 54, 22, 336, 205, 20 `demo-*` |
| 2 | `area_id` em 54 trilhas e 56 perfis; API `/catalog/filters`, `/tracks` | não testado no banco local; cópia: 0 nulos; API não exercitada | consulta à cópia → `(0,) (0,)` |
| 3 | Segunda execução = 0 criar; recusa banco não local | passou (na cópia) | segunda `--apply` → tudo `igual`; `DATABASE_URL=postgresql://` → recusado, rc=1 |
| 4 | Backup antes da escrita; `git status` limpo além dos novos | passou | backup `local-dev.db.bak-20261222`; `git status` mostra só `load_catalog_json_local.py`, o teste novo e `_plan/` |
| 5 | Suíte do backend inteira; models/importador/rotas intactos | passou | `python -m unittest discover -s tests` → `Ran 323 tests ... OK`; `git diff -- backend src public *.json` vazio |
| 6 | Retorno com contagens, exclusões e lista visual | passou | este arquivo |

## Pendências / dúvidas
- Banco local sem as migrações legadas de `events` (`icon_url`, `show_in_chooser`): o planejador decide como proceder (item bloqueante para carregar o banco local e fechar os itens 1 e 2 do checklist).
- Conferência visual do dono (só depois de carregar): aba Cursos e aba Trilhas do catálogo com cartões reais; filtros Área (8) e Perfil (56) com contagens; trilha com cursos na ordem da lista; curso "Claude Desktop para Engenharia" como "em breve".
- Nada a publicar: carga só local, sem VPS nem Hostinger.
