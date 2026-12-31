# Importação do catálogo (três JSONs para o banco)

Comando `backend/import_catalog_json.py`. Lê `areas.json`, `trails.json` e `courses_merge.json` (da raiz, ou de `--areas`, `--trails`, `--courses`) e atualiza um banco SQLite.

## Antes

- O banco precisa das migrações `migrate_c1_02.py`, `migrate_add_track_area.py`, `migrate_add_trilha_ficha.py`, `migrate_add_estado_acesso.py`, `migrate_add_contrato_catalogo.py` (ordem do percurso do perfil e ferramenta sem `slug`) e `migrate_add_track_editing.py` (edição da trilha no painel).
- Para gravar, faça antes uma cópia do banco com a aplicação parada.

## Uso (em `backend/`)

```powershell
$banco = 'C:\dados\lms.db'
python import_catalog_json.py --database $banco --confirm-target $banco
python import_catalog_json.py --database $banco --confirm-target $banco --apply --backup C:\dados\lms-backup.db
```

A primeira linha é a prévia (padrão): mostra o que criaria e atualizaria e não grava. A segunda grava, numa transação única.

## O que ele faz

| Item | Novo | Já existente |
|---|---|---|
| Curso | código gerado do título (`-2` se repetir), `pending`, `access` do arquivo, `coming_soon` | atualiza título, resumo, descrição, tipo, capítulos, duração, capa e ferramentas |
| Trilha | `pending`, `access` do arquivo | atualiza nome, área, tema, competências, cursos e cursos planejados |

Nunca muda `active`, `event_id`, `color_primary`, `passing_score`, SCORM, código, link, `publication` nem `access` do que já existe. Não apaga curso, trilha nem vínculo: curso tirado de uma trilha no arquivo continua nela, e o relatório avisa. Listas de capítulos, competências e cursos planejados são substituídas pela do arquivo.

Grava também a ordem das trilhas no percurso de cada perfil (`track_profiles.position`, a do `path` no arquivo) e se a ferramenta tem `slug` (`tools.has_slug`, verdadeiro se qualquer ocorrência dela no arquivo tiver). Trilha que só está no banco continua no percurso; perde a posição se ela passou a ser de outra.

`lms_url` é ignorado. `lms_slug` só serve para reconhecer curso já cadastrado com esse código.

## Saída

| Código | Significa | O que fazer |
|---|---|---|
| 0 | tudo importado | nada |
| 1 | recusado, nada gravado | ler a mensagem (banco, backup, migração ou erro nos arquivos) |
| 2 | linha de comando incompleta | conferir `--database` e `--confirm-target` |
| 3 | algum item recusado, o restante segue (e é gravado com `--apply`) | ver "RECUSADOS": curso de evento que não existe no banco (criar o evento com o mesmo nome e rodar de novo) ou curso em conflito entre `slug` e `lms_slug` |
