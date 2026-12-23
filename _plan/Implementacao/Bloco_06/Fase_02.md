# Bloco 06 · Fase 02: Carga dos JSONs no banco local (para os cartões do catálogo)

Status: pendente

> **Só banco local.** Esta fase carrega os três JSONs da raiz no banco SQLite local, usando **só as colunas que já existem**, para os cartões, filtros e trilhas do Bloco 05 aparecerem com dado real. **Não muda esquema novo, não toca produção, não publica nada.** Tabela de consequências em linguagem simples: [tabela_implicacoes.md](tabela_implicacoes.md).

## Pedido
Pôr no banco local, de forma repetível e segura, o que os JSONs trazem de áreas, perfis, trilhas, ferramentas e cursos públicos, com as ligações entre eles. Ao abrir o site local, a aba Cursos e a aba Trilhas do catálogo devem mostrar cartões reais, e os filtros "Área" e "Perfil" devem ter opções e contagens.

## Premissas
- **Decisão do dono (Bloco 06, prioridade absoluta, 22/12/2026):** a carga pode ser temporária. Serve para validar o planejamento dos cartões antes dos blocos 07 a 09.
- **Respostas adotadas** (recomendações da Fase 01, ainda não confirmadas pelo dono; ele pode corrigir):
  1. Identidade do curso: `courses.course_code = lms_slug` (o link `lms_url` do curso termina nele). **Provisório, só desta carga local:** no futuro a aplicação gera o próprio código e o link do curso, e os `lms_slug`/`lms_url` dos JSONs serão ignorados (decisão do dono, dúvida 5 em `_plan/_duvidas/Bloco_06_carga_dos_jsons.md`). Por isso o script não deve tratar o `lms_slug` como identidade definitiva. Fora desta carga: os **30 cursos de evento** (8 deles têm `lms_slug` codificado, fora do formato do `course_code`).
  2. Curso público `claude-desktop-para-engenharia` (sem `lms_slug`): carregar com `course_code = slug` e `catalog_status = coming_soon`.
  3. Ferramentas sem `slug` (`Cursor`, `LLMs`, `MCP`, `NotebookLM`, `Python`): código derivado do nome em minúsculas (`cursor`, `llms`, `mcp`, `notebooklm`, `python`). A ferramenta `claude-code` chama-se **`Claude Code`** (decisão do dono): o nome `Claude`, que também aparece nos JSONs, não vale, e o script pronto precisa ser corrigido, inclusive num banco que já o tenha. `codex` fica com o nome que vier (`ChatGPT`).
  4. `planned_courses`, logos (`logo.value`), `language`, `access`, `chapters`, `competencies`, `theme`, `summary`, `description`: **não carregar** (não há coluna ou a decisão é adiar).
- **Trilha sem curso fica escondida (22/12/2026):** `C4` e `E4` não têm `courses` no `trails.json`. Elas são gravadas no banco (54), mas `GET /tracks` e a aba Trilhas mostram **52**. É o comportamento atual da rota e não muda nesta fase.
- **Curso "em breve" não tem selo na tela:** `catalog_status = coming_soon` é gravado no banco, mas o cartão do curso sai igual aos outros. A lista de conferência visual não deve prometer o selo; criar o selo está fora desta fase.
- **Fontes:** `areas.json` (8 áreas, 56 perfis, `trails[]` e `profiles[].path[]`), `trails.json` (54 trilhas, `courses[]` com `slug` de curso), `courses_merge.json` (133 cursos; usar os 103 públicos). Resultado esperado: 8 áreas, 56 perfis, 54 trilhas, 22 ferramentas, 103 cursos, 336 `track_courses` (com posição pela ordem da lista), 205 `track_profiles` (posição pela ordem de `path`), `tracks.area_id` e `learning_profiles.area_id`. **Conferir esses números por script antes de gravar**; se algum diferir, parar e registrar no Retorno.
- **Mapeamento mínimo:**
  - Área: `slug` → `knowledge_areas.code`; `name` → `name`.
  - Perfil: `code` → `learning_profiles.code`; `name` → `name`; `area_id` pela área que o lista em `profiles`.
  - Trilha: `code` → `tracks.code`; `name` → `name`; `area_id` pela área que a lista em `trails`.
  - Ferramenta: `tools[].slug` (ou derivado, premissa 3) → `tools.code`; `tools[].name` → `name`.
  - Curso: `lms_slug` → `courses.course_code`; `name` → `title`; `duration_minutes` → `duration_hours` (inteiro, arredondado para o mais próximo, no mínimo 1 se houver minutos); `catalog_status` ativo (`active`), exceto o da premissa 2; `thumbnail_url` e `short_description` só se vierem preenchidos. Ferramentas do curso → `course_tools`.
  - Vínculos: `track_courses` (trilha cita o `slug` do curso; resolver para o `course_code`), `track_profiles`. Os vínculos `course_areas` e `course_profiles` **não** vêm dos JSONs: derivar da trilha (cada curso em trilha herda a área e os perfis das suas trilhas, como `backend/catalog_utils.py` já faz); a carga não precisa gravá-los se a herança já cobre.
- **Verificar os nomes reais das colunas e tabelas em `backend/models.py` antes de escrever** (`KnowledgeArea`, `LearningProfile`, `Track`, `Course`, `Tool`, `TrackCourse`, `TrackProfile`, `CourseTool`). Os nomes acima são de trabalho.
- **Idempotente:** rodar duas vezes dá "0 criar" na segunda. Chave de cada entidade = o `code`/`course_code` acima, comparação exata.
- **Não apagar nada.** Os 20 cursos `demo-*` e o evento `Test` ficam. Só inserir e atualizar o que veio dos JSONs.
- **Trava de segurança:** o script **recusa rodar** se o banco apontado não for o SQLite local (por exemplo, se `DATABASE_URL` indicar PostgreSQL ou um host remoto). Banco de produção é proibido.
- **Backup antes:** copiar o `.db` local (por exemplo `local-dev.db.bak-AAAAMMDD`) antes de qualquer escrita. O arquivo de backup **não** entra no git.
- **Ordem no banco local** (atrasado em migrações): **primeiro** rodar `backend/migrate_add_event_branding.py` (autorizado pelo dono em 22/12/2026, porque `migrate_c1_02.py` recusou o banco por faltarem `events.icon_url` e `events.show_in_chooser`); depois `backend/migrate_c1_02.py` e `backend/migrate_add_track_area.py`, tudo **no banco local** (ler cada um antes, com a opção de pré-visualização se houver); depois a carga; depois conferir `area_id` preenchido. Já existe o backup `.venv-c001/local-dev.db.bak-20261222`. O script e os testes da primeira rodada já existem: corrigir o que for preciso, sem recomeçar. Se ainda faltar outra coluna ou migração, parar e registrar no Retorno, sem forçar.
- Regra do projeto: script avulso `backend/*.py`, executado à mão, com saída que diz quantos criou, atualizou e deixou de fora. Chamar `touch_catalog` (`backend/catalog_utils.py`) no fim, se existir, para invalidar o cache do catálogo.

## Depende de
- Fase 01 deste bloco (diagnóstico, já verificada).
- Bloco 05 pronto no código (`/tracks` e `/catalog/filters` com `area`).

## Escopo
- Pode mexer: criar `backend/load_catalog_json_local.py` (nome de trabalho) e `backend/tests/test_load_catalog_json_local.py`; gravar no banco **local** (só depois do backup); criar `_plan/Retorno/Bloco_06/Fase_02.md`.
- Não mexer: `backend/models.py`, `backend/c1_importer.py`, as rotas, `src/`, `public/`, os três `.json`, qualquer banco que não seja o SQLite local, `.env`, produção, `Fase_NN.md` de qualquer bloco.

## O que fazer
1. Ler os três JSONs e validar os números esperados (premissa "Fontes"). Divergiu: parar.
2. Fazer o backup do `.db` local; preparar o esquema com as duas migrações existentes.
3. Escrever o script de carga com a trava de segurança, a prévia (`--dry-run`, padrão) e a gravação (`--apply`), idempotente, com resumo por entidade.
4. Rodar a prévia, depois `--apply`, depois `--apply` de novo (deve dar 0 criar).
5. Testes `unittest` com um banco SQLite em memória e JSONs pequenos de exemplo (não os reais): cria, repete sem duplicar, recusa banco remoto, resolve `slug` → `course_code`, derivação do código de ferramenta, `coming_soon` do curso sem `lms_slug`.
6. Subir a API local só para conferir `GET /tracks`, `GET /courses/public` e `GET /catalog/filters` com sessão local (ou, se não der, conferir por consulta direta ao banco e dizer que a API não foi exercitada).
7. Rodar a suíte inteira do backend: `python -m unittest discover -s tests -v` em `backend/`.
8. Registrar no Retorno: contagens antes e depois, o que ficou de fora e por quê, os conflitos de ferramenta, e o que o dono deve conferir no navegador (só o que a tela de fato mostra; ver premissa do "em breve").

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Depois da carga, o banco local tem 8 áreas, 56 perfis, 54 trilhas, 22 ferramentas, 336 vínculos trilha-curso e 205 trilha-perfil; os 20 cursos `demo-*` seguem lá (consulta somente leitura).
- [ ] 2. Todas as 54 trilhas e os 56 perfis têm `area_id` preenchido; `GET /catalog/filters` lista as 8 áreas com seus perfis e `GET /tracks` devolve 52 trilhas com `area`, ficando de fora apenas `C4` e `E4`, que não têm curso (ou, sem a API, a consulta equivalente).
- [ ] 3. Rodar o script uma segunda vez resulta em "0 criar" e não muda nenhuma contagem; o script recusa rodar com um banco que não seja o SQLite local.
- [ ] 4. Existe backup do `.db` local feito antes da escrita; nenhum arquivo `.db`, `.bak` ou os três `.json` aparecem alterados em `git status` além dos arquivos novos esperados.
- [ ] 5. `python -m unittest discover -s tests -v` em `backend/` passa por inteiro, incluindo os testes novos; `backend/models.py`, `c1_importer.py` e as rotas não foram alterados (`git diff`).
- [ ] 6. O Retorno traz as contagens, o que ficou de fora (30 cursos de evento, `planned_courses`, logos, `language`) e a lista de conferência visual para o dono.

## Handoff de deploy
- **Nada a publicar.** Carga só local; não vai para a VPS nem para o Hostinger.
- Para produção existe uma fase futura (esquema, importador e tela de admin); esta carga **não** é o caminho de produção.
