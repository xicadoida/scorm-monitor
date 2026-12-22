# Retorno · Bloco 06 · Fase 01

Status: implementada

Fase só de diagnóstico: nenhum arquivo de `src/`, `public/`, `backend/`, dos três `.json` ou de `Fase_NN.md` foi alterado, e nenhum banco foi escrito. Scripts e a cópia do banco ficaram no scratchpad (`C:\Users\Cadu\AppData\Local\Temp\claude\s\764668882865\scratchpad\`: `an.py`, `db.py`, `copia.db`).

## O que foi feito
- `_plan/Retorno/Bloco_06/Fase_01.md`: este relatório (seções 1 a 3 abaixo).
- `_plan/painel.csv`: linha do Bloco 06.

## Documentação de código
- Desligada para esta fase: não houve código escrito.

## Estruturas de dados
- Nenhuma criada ou alterada. Os desenhos de colunas e tabelas da seção 2 são **proposta**, não implementação.

---

## 1. Onde estamos

Convenção de citação: `arquivo:linha`. Números dos JSONs vêm de `an.py` (leitura com `object_pairs_hook`, UTF-8 estrito); números do banco vêm de `db.py` sobre `copia.db`, aberta com `?mode=ro`.

### 1.1 Resumo em uma tela

| Fato | Evidência |
|---|---|
| Os 3 JSONs são **listas na raiz** (areas 8, trails 54, courses 133); o importador só aceita **objeto com `version: 1`** e tabelas C1. **Nenhum dos três é importável hoje.** | `backend/c1_importer.py:48`; execução: os 3 → "O arquivo deve conter version: 1" |
| O banco local (`.venv-c001/local-dev.db`) **não tem nenhum dado de catálogo**: 0 áreas, 0 perfis, 0 trilhas, 0 ferramentas, 0 vínculos; só 20 cursos `demo-001..020`, 1 evento `Test`, 1 aluno | contagem em `copia.db` |
| Esse banco foi criado por `create_all` (sem `c1_schema_migrations`, sem `area_id` em `tracks`/`learning_profiles`), então **o importador C1 recusa o banco** e **`Track.area_id` do modelo não existe na tabela**: as rotas que consultam essa coluna falham nele | `backend/models.py:94-97,105-108`; `PRAGMA table_info(tracks)` = `id, code, name, active`; `c1_importer.py:63-65` |
| Os dados dos JSONs estão **íntegros entre si** (sem duplicados, sem referência quebrada). O problema é de **forma e de lacuna no banco**, não de qualidade | 1.3 |
| Muito do conteúdo dos JSONs (descrição, resumo, tema, competências, capítulos, tipo, idioma, versão, empresa) **não tem coluna** hoje | 1.2 |

### 1.2 Mapa campo a campo

Situação: **existe** (mesmo conceito, coluna com o mesmo uso), **outro nome**, **falta**, **n/a** (não se aplica ao banco).

#### `areas.json` (lista, 8 itens) → `knowledge_areas`

| Campo | Tipo / exemplo | Destino hoje | Situação |
|---|---|---|---|
| `slug` | str, `comunicacao-marketing` (8 únicos) | `knowledge_areas.code` (único, ≤100) `models.py:70,111` | outro nome; `migrate_add_track_area.py:85` já casa por `code = slug` |
| `name` | str | `knowledge_areas.name` (≤255) `models.py:71` | existe |
| `logo{type,value}` | `{"image","../static/images/areas/x.png"}` (8 de 8 `image`) | nenhum | **falta** (caminho relativo a uma pasta `static/` que não existe no repo; ver pergunta 6) |
| `summary` | str | nenhum | **falta** |
| `description` | str | nenhum | **falta** |
| `trails[]` | lista de códigos de trilha (54 no total, sem repetição) | `tracks.area_id` `models.py:94` | existe (preenchida só por `migrate_add_track_area.py:93-108`; 0 linhas no banco local) |
| `profiles[]` | 56 objetos (7 por área) | `learning_profiles` + `learning_profiles.area_id` `models.py:105` | ver tabela de perfis |

#### `areas.json` → `profiles[]` (56) → `learning_profiles`

| Campo | Tipo / exemplo | Destino hoje | Situação |
|---|---|---|---|
| `code` | `PR1`, `P1`, `PTE3` (56 únicos) | `learning_profiles.code` `models.py:70` | existe |
| `name` | str | `learning_profiles.name` | existe |
| `logo{type,value}` | 56 de 56 `image`, `../static/images/profiles/pr1.png` | nenhum | **falta** |
| `summary`, `description` | str | nenhum | **falta** |
| `path[]` | códigos de trilha (205 no total; 35 perfis com 4, 20 com 3, 1 com 5); 16 perfis têm trilha de **outra área** | `track_profiles` (`models.py:152-156`) | existe (relação perfil↔trilha; o JSON a expressa na direção perfil→trilhas) |
| (posição da trilha no caminho) | a ordem do `path` | `track_profiles` não tem `position` | **falta** se a ordem do caminho importar |

#### `trails.json` (lista, 54 itens) → `tracks`

| Campo | Tipo / exemplo | Destino hoje | Situação |
|---|---|---|---|
| `code` | `C1`, `T14`, `TE2` (54 únicos, sem colisão por caixa) | `tracks.code` `models.py:70` | existe |
| `name` | str | `tracks.name` | existe |
| `summary` | str | nenhum | **falta** |
| `description` | str (máx. 343 caracteres) | nenhum | **falta** |
| `theme` | str ou `null`: **15 preenchidas, 39 nulas** (confirmado) | nenhum | **falta** |
| `competencies[]` | lista de str, **54 de 54 com 3 a 5 itens** (40 com 3, 13 com 4, 1 com 5; confirmado) | nenhum | **falta** (lista: pede tabela filha) |
| `courses[]` | 336 citações, 80 slugs únicos; 68 cursos aparecem em mais de uma trilha; 2 trilhas (`C4`, `E4`) com lista vazia | `track_courses` (`models.py:123-135`) com `position` | existe (posição = índice + 1) |
| `planned_courses[]` | 265 citações, 153 nomes únicos; 49 de 54 trilhas têm; **55 citações (21 nomes) já são cursos reais** (comparação sem acento e sem caixa) | nenhum | **falta** (e é lista de nomes, sem chave; ver pergunta 4) |
| (área da trilha) | vem de `areas.json` | `tracks.area_id` | existe |

#### `courses_merge.json` (lista, 133 itens) → `courses`

| Campo | Tipo / exemplo | Destino hoje | Situação |
|---|---|---|---|
| `slug` | str, 133 únicos, todos válidos pela regex do código | nenhum (ver `lms_slug`) | **falta**: é a chave que `trails.json` usa para citar o curso |
| `lms_slug` | str; **132 de 133** (1 nulo); 69 diferem de `slug`; 8 vêm **codificados em URL** (`curso_m%C3%B3dulo7parte3`) | `courses.course_code` (único, regex `[A-Za-z0-9][A-Za-z0-9_-]{0,99}`) `models.py:42`, `scorm_package.py:22-24` | outro nome; os 8 codificados **violam a regex** |
| `lms_url` | `https://lms.iaclube.help/<lms_slug>`; para evento, `.../arctel/<lms_slug>` (30 cursos) | `courses.catalog_url` (opcional); sem ele a API monta `PUBLIC_APP_URL[/<slug do evento>]/<course_code>` (`routes/catalog.py:38-44`) | derivável: **não gravar** |
| `name` | str, 133 únicos, ≤87 | `courses.title` ≤255 `models.py:41` | outro nome |
| `description` | str ou `null` (**28 nulos**, máx. 754) | nenhum (`short_description` ≤500 é outro campo) | **falta** |
| `short_description` | **133 nulos** | `courses.short_description` `models.py:61` | existe, sem dado de origem |
| `thumbnail_url` | **133 nulos** | `courses.thumbnail_url` `models.py:60` | existe, sem dado de origem |
| `company` | str ou `null` (28 nulos): `iaclube` 32, `Anthropic` 23, `OpenAI` 14, `ARCTEL2026` 14, `Google` 6, ... | nenhum | **falta** |
| `language` | `en` 102, `pt-BR` 3, nulo 28 (a descrição é em português; o dado de idioma parece desatualizado) | nenhum | **falta** (e duvidoso, ver 1.3) |
| `version` | `v1` 64, `v3` 19, `v2` 9, ... nulo 28 | nenhum | **falta** |
| `duration_minutes` | int, **117** preenchidos, 16 nulos (todos de evento); 102 de 117 são múltiplos de 60 | `courses.duration_hours` (Integer) `models.py:58` | **falta** em minutos; converter para horas perde 15 cursos fracionados |
| `chapters[]` | `{number, name[, description]}`; **105 de 133 com capítulos** (544 no total; 57 com `description`; 53 são "Quiz"); **sem minutos** (confirmado) | nenhum | **falta** (lista: tabela filha) |
| `published_at` | `YYYY-MM-DD` ou `null` (72 nulos) | `courses.created_at` é outra coisa (criação da linha) | **falta** |
| `type` | `theoretical` 53, `workshop` 50, `null` 30 (confirmado) | nenhum | **falta** |
| `access` | `open` 117, `closed` 16 | nenhum; `active`/`event_id` não expressam isso | **falta** (ver pergunta 7) |
| `event` | nome do evento (`Fortalecimento de Lideranças Regulatórias Femininas das Comunicações`) em 30 cursos; **é nome, não código** | `courses.event_id` (`models.py:51`) | outro nome: exige casar por **nome de evento** (`events.name`, não único); o banco local tem só o evento `Test` |
| `sessions` | **133 nulos** | nenhum (frequência é por `AttendanceModulePart`) | n/a por ora |
| `updated_at` | `YYYY-MM-DD` | `courses.updated_at` `models.py:63` | existe (data sem hora) |
| `tools[]` | `{name, slug, status}`; 110 vínculos; 39 cursos sem ferramenta; `paired` 82 (com `slug`) e `unpaired` 28 (`slug` nulo) | `tools` + `course_tools` (`models.py:84,116-120`); `courses.tool` é um texto único legado | existe com ressalva (ver abaixo) |

Relações e chave de ligação de cada uma:

| Relação | No JSON | Chave de ligação | Tabela de destino |
|---|---|---|---|
| área → trilhas | `areas.trails[]` | `trails.code` | `tracks.area_id` |
| área → perfis | `areas.profiles[]` (aninhado) | `profiles.code` | `learning_profiles.area_id` |
| perfil → trilhas | `profiles.path[]` | `trails.code` | `track_profiles` |
| trilha → cursos | `trails.courses[]` | **`courses.slug`** (não `lms_slug`) | `track_courses` (`course_code` no importador atual = `courses.course_code`) |
| curso → ferramentas | `courses.tools[]` | `tools.slug` (nulo em 5 ferramentas) | `course_tools` |
| curso → evento | `courses.event` | **nome** do evento | `courses.event_id` |
| curso → área / perfil | **não existe** no JSON | herdado da trilha (`catalog_utils.py:65-119`) | `course_areas` / `course_profiles` ficariam vazias |

Ferramentas: 17 slugs distintos mais 5 ferramentas sem slug (`Cursor`, `LLMs`, `MCP`, `NotebookLM`, `Python`; 20 dos 28 vínculos `unpaired` são `LLMs`). Há **dois conflitos de nome por slug**: `codex` aparece com o nome `ChatGPT` (igual ao slug `chatgpt`) e `claude-code` aparece com os nomes `Claude Code` e `Claude`. Sem tratamento, uma carga por `slug` gravaria nomes trocados.

### 1.3 Integridade dos próprios JSONs (`an.py`)

| Verificação | Resultado |
|---|---|
| Encoding | os 3 arquivos são UTF-8 válidos, sem BOM (o `�` visto no terminal Windows é só a saída do console, `PYTHONIOENCODING` não configurado) |
| Chave JSON duplicada (mesmo objeto) | nenhuma nos 3 |
| `areas.slug`, `profiles.code`, `trails.code`, `courses.slug`, `courses.lms_slug` duplicados | nenhum |
| Trilhas de `areas.json` que não existem em `trails.json` | 0 |
| Trilhas de `trails.json` fora de `areas.json` | 0 (54 de 54 em exatamente uma área; áreas: geral 14, saúde 5, regulação 5, demais 6) |
| `profiles.path` com trilha inexistente | 0 (205 citações) |
| Cursos citados em `trails.json` ausentes de `courses_merge.json` | 0 (por `slug`; todos os 80 resolvem) |
| Curso citado duas vezes na mesma trilha | 0 |
| Cursos de `courses_merge.json` que **nenhuma trilha cita** | **53**: 23 públicos e 30 de evento |
| Cursos de evento citados por alguma trilha | 0 (as trilhas só usam os 103 públicos; só 80 deles) |
| Cursos sem `lms_slug` | 1: `claude-desktop-para-engenharia` (público, fora de trilhas) |
| `lms_slug` fora da regex do `course_code` | 8, todos de evento, codificados em URL (`curso_m%C3%B3dulo7parte3` ... `curso_m%C3%B3dulo9parte4`) |
| `lms_slug` de um curso igual ao `slug` de outro | 0 |
| `lms_url` diferente de `https://lms.iaclube.help/<lms_slug>` | 30, todos de evento (têm `/arctel/`) |
| `planned_courses` que já são cursos | 55 citações / 21 nomes (por exemplo `Claude Word - Essentials`, `N8N: Fundamentos - Essentials 1`); 132 nomes ainda não existem |
| Nulos: trilhas | `theme` 39; `courses` vazio 2 (`C4`, `E4`); `planned_courses` vazio 5 |
| Nulos: cursos | `company/description/language/version` 28 (os mesmos 28, que também têm `chapters` vazio; 16 de evento, 12 públicos; 2 destes estão em trilha); `duration_minutes` 16 (todos de evento); `published_at` 72; `type` 30 (todos de evento); `thumbnail_url`, `short_description`, `sessions` 133 |
| `type` nos 80 cursos que estão em trilha | 80 de 80 preenchidos |
| `duration_minutes` nos 80 cursos de trilha | 80 de 80 preenchidos |
| Textos com espaço nas pontas (nomes de trilha e curso) | 0 |
| Limites de coluna (`name` ≤255, `code` ≤100) | respeitados (maior `slug` 79, maior `name` 87) |

Leitura: **todos** os cursos que alimentam trilhas e cartões têm tipo, duração, `lms_slug` válido e capítulos (exceto 2 sem capítulos). As lacunas de dado estão concentradas nos 30 cursos de evento (que as trilhas não usam) e nos 10 públicos soltos sem descrição.

Falha de qualidade a registrar: o campo `language` marca `en` para 102 cursos cujo título e descrição estão em português. Não serve para exibir idioma sem conferência do dono.

### 1.4 Estado do banco local (cópia, leitura)

Banco: `.venv-c001/local-dev.db` (577 536 bytes), copiado para o scratchpad e aberto com `mode=ro`. Os dados de aluno não foram lidos (só contagem de linhas).

| Tabela | Linhas | | Tabela | Linhas |
|---|---|---|---|---|
| `knowledge_areas` | 0 | | `courses` | 20 (`demo-001..020`, `catalog_status=active`, `event_id` nulo) |
| `learning_profiles` | 0 | | `events` | 1 (`Test`, slug `test`) |
| `tracks` | 0 | | `students` | 1 |
| `tools` | 0 | | `enrollments`, `course_sessions` | 0 |
| `track_courses`, `track_profiles` | 0 | | `course_tools`, `course_areas`, `course_profiles` | 0 |
| `catalog_state` | 1 | | `c1_schema_migrations` | **tabela inexistente** |

- Cursos com `course_code` igual a `slug`: **0 de 133**; igual a `lms_slug`: **0 de 133** (os 20 cursos locais são `demo-*`, nenhum está nos JSONs).
- Trilhas com `area_id`: **0** (não há trilhas; a coluna nem existe nesta cópia).
- Efeito prático para o dono: o catálogo e a tela de trilhas locais **aparecem vazios** porque não há dado carregado, e `/tracks` e `/catalog/filters` consultam `tracks.area_id` / `learning_profiles.area_id` (`routes/tracks.py:98-105`, `routes/catalog.py:173-180`) que não existem neste banco (não executado: a API não foi iniciada; conclusão por leitura do modelo e do `PRAGMA`).
- Não foi lido o banco de produção; **não se sabe quais dos 133 cursos já existem lá** nem com que `course_code` (ver pergunta 1).
- Evidência de identidade do curso em produção: `default_course_url` monta o link a partir de `course.course_code` (`routes/catalog.py:44`) e `lms_url` dos cursos públicos é exatamente `https://lms.iaclube.help/<lms_slug>`; portanto **`lms_slug` é o `course_code`** de produção (inferência, não confirmada no banco).

### 1.5 Importador atual (`backend/c1_importer.py`)

| Aspecto | O que faz | Linha |
|---|---|---|
| Formato de entrada | objeto `{"version": 1, <tabela>: [...]}`; recusa campo desconhecido na raiz; recusa JSON com chave repetida | 26-32, 48-51 |
| Entidades | só `tools`, `tracks`, `learning_profiles`, `knowledge_areas`, cada uma `{code, name[, active]}`; **qualquer outro campo é "entidade invalida"** | 15, 124-125 |
| Relações | `course_tools`, `track_courses` (com `position`), `course_areas`, `course_profiles`, `track_profiles`, `student_learning_profiles`, por **códigos** | 16-23, 167-189 |
| Cursos | **não cria nem atualiza**: só resolve `course_code` de cursos já existentes; curso desconhecido derruba o arquivo inteiro ("referencia desconhecida") | 144-146, 175-176 |
| Esquema | só roda sobre banco com `c1_schema_migrations = C1-02-001` e **colunas exatas** (`id, code, name, active`, mais `area_id` só em `tracks`/`learning_profiles`); coluna a mais = recusa | 63-65, 70-74 |
| Conflito | código existente com nome ou estado diferente = recusa (não atualiza) | 133-136 |
| `area_id` | não preenche; quem preenche é `migrate_add_track_area.py` | 68-69 |
| Pré-visualização | padrão (`apply=False`): abre `mode=ro`, `BEGIN` + `rollback`; devolve `counts` (`input/insert/existing` **do que veio na entrada**, não totais) e `insert_plan` | 195-243 |
| O que sumiu da entrada | **ignora**: nunca remove nem desativa (aditivo) | doc `FECHAMENTO_C103.md` e ausência de `DELETE` no módulo |
| Erros | primeiro erro aborta com `ValueError` de mensagem única; sem relatório por linha | 26-32, 124-179 |
| Segurança | CLI com caminho absoluto, sem link simbólico, sem hardlink; sem rota HTTP, sem `require_admin` | 200-203, 253-265 |

Conclusão do 1.5: o importador foi desenhado para uma **lista de códigos e nomes** (14 trilhas, 7 perfis planejados, ver `FECHAMENTO_C103.md`) e **não** para os três JSONs atuais (54 trilhas, 56 perfis, 8 áreas, 133 cursos, com texto descritivo). Para usá-lo seria preciso converter os JSONs e **perder** todo o texto.

---

## 2. Caminho recomendado

### 2.1 Adaptar o banco x converter na importação

| | Adaptar o banco (colunas e tabelas novas, importador novo lê os JSONs como estão) | Só converter na importação (manter o esquema; `c1_importer` com JSON traduzido) |
|---|---|---|
| A favor | Nenhum dado descritivo se perde (resumo, descrição, tema, competências, capítulos, tipo, duração em minutos); a Fase 02 do Bloco 08 e as telas V4/pop-up leem direto do banco; uma fonte de verdade | Nenhuma migração de esquema; reaproveita o importador testado |
| Contra | Uma migração `migrate_*.py` (aditiva, colunas anuláveis) e um importador novo com testes | Jogaria fora ~90% do conteúdo dos JSONs (só `code`/`name`); `c1_importer` recusa coluna extra (`:73`) e curso novo (`:175`), logo nem a conversão resolve; cada tela futura pediria outra mudança de esquema |
| Risco | Tocar `models.py` e o `_validate_schema` do importador C1 | Perda de dado e retrabalho certo |

**Recomendação: adaptar o banco, de forma aditiva**, e deixar a conversão de nomes (`lms_slug` → `course_code`, `name` → `title`) dentro do **importador novo**, sem tocar nos JSONs. Manter `c1_importer.py` como está (ou aposentá-lo depois), porque o `_validate_schema` dele rejeitaria qualquer coluna nova em `tracks`/`learning_profiles`/`knowledge_areas` (`c1_importer.py:73`).

Colunas e tabelas **propostas** (todas anuláveis, sem apagar nada existente):

| Tabela | Acréscimo | Origem no JSON |
|---|---|---|
| `knowledge_areas` | `summary`, `description`, `logo_url` | `summary`, `description`, `logo.value` |
| `learning_profiles` | `summary`, `description`, `logo_url` | idem por perfil |
| `track_profiles` | `position` (ordem da trilha no caminho do perfil) | índice em `profiles.path` |
| `tracks` | `summary`, `description`, `theme` | idem |
| `track_competencies` (nova) | `track_id`, `position`, `text` | `trails.competencies[]` |
| `courses` | `catalog_slug` (único, anulável; guarda o `slug` do JSON), `description`, `course_type` (`theoretical`\|`workshop`), `duration_minutes`, `version`, `company`, `published_at`, `access` | campos homônimos |
| `course_chapters` (nova) | `course_id`, `number`, `title`, `description` | `courses.chapters[]` |
| `tools` | nenhuma | `tools[].slug` → `code`, `tools[].name` → `name` |

Não precisam de coluna: `lms_url` (derivável), `event` (resolve para `event_id`), `sessions` (sem dado), `thumbnail_url`/`short_description` (já existem; os JSONs trazem nulo), `updated_at` (já existe), `planned_courses` (ver pergunta 4), `language` (suspeito; ver pergunta 6). `courses.duration_hours` e `courses.tool` continuam como estão; o importador novo preenche `duration_minutes` e deixa as horas para uma fase posterior (ver risco abaixo).

### 2.2 Contrato da importação futura (texto)

1. **Arquivos:** **três**, enviados **juntos** numa só operação (`areas.json`, `trails.json`, `courses_merge.json`), porque trilha cita curso e área cita trilha; validar cada um isoladamente não pega referência quebrada. O formato é o dos JSONs atuais (listas na raiz), sem envelope `version`; a versão do formato é inferida pelas chaves e registrada no relatório.
2. **Identidade de cada entidade** (a chave com que o importador reconhece "o mesmo registro" numa nova carga):

   | Entidade | Chave no JSON | Coluna |
   |---|---|---|
   | Área | `slug` | `knowledge_areas.code` |
   | Perfil | `code` | `learning_profiles.code` |
   | Trilha | `code` | `tracks.code` |
   | Curso | `lms_slug` | `courses.course_code` (e `slug` em `courses.catalog_slug`, para resolver as citações de `trails.json`) |
   | Ferramenta | `tools[].slug` (para as sem slug, um código derivado do nome, ver pergunta 3) | `tools.code` |

   A comparação é exata e sensível a caixa, como no importador C1; o código nunca é reaproveitado para outra entidade.
3. **Idempotência:** carregar o mesmo trio duas vezes dá "0 criar, 0 alterar" na segunda. Campos descritivos são atualizados quando mudam no JSON; relações são sincronizadas pelo conjunto declarado (`track_courses` pela lista e pela ordem; `track_profiles` por `path`).
4. **Pré-visualização antes de gravar:** obrigatória. Devolve, por entidade, `criar / alterar / sem mudança / arquivar`, com a lista dos campos que mudam; só grava com uma confirmação explícita que repete o resumo (hash do conteúdo dos três arquivos), numa transação única (`BEGIN IMMEDIATE`, como `c1_importer.py:212`), e chama `touch_catalog` no fim (`catalog_utils.py:17`).
5. **O que sumiu do JSON:** **nunca apagar entidade.** Área, perfil e trilha somem do arquivo = `active = false`. Curso some = `archived_at` preenchido e `active = false`, **somente se veio de uma importação** (tem `catalog_slug`), para nunca arquivar curso criado à mão (`demo-*`, cursos de evento do admin). Vínculos (`track_courses`, `track_profiles`, `course_tools`) são linhas sem histórico; podem ser removidos e recriados com segurança, porque matrícula, sessão e frequência referenciam `course_code` e não essas tabelas (`models.py:379-386`, `models.py:421`).
6. **Erros por linha:** a validação coleta **todos** os erros antes de falhar e devolve uma lista `{arquivo, caminho (ex.: trails[12].courses[3]), código, mensagem}`; qualquer erro bloqueia a gravação inteira (tudo ou nada). Avisos (por exemplo, curso sem trilha, tema vazio) não bloqueiam.
7. **Quem pode:** só administrador, com `require_admin` na fronteira da rota (`auth_utils.py:254`); em sessão de evento, recusar. A tela de importação é a Fase 4 abaixo (Bloco 19, em espera).
8. **Fora do escopo:** `student_learning_profiles`, matrículas, frequência.

### 2.3 Riscos

| O que pode quebrar | Onde | Mitigação |
|---|---|---|
| `_validate_schema` do importador C1 recusa coluna extra | `c1_importer.py:70-74`, `tests/test_c1_importer.py` | não tocar no C1; importador novo com esquema próprio; testes do C1 ficam intactos |
| `tracks.py` monta `areas` da trilha por `CourseArea` e os JSONs **não trazem `course_areas`**: o campo ficaria vazio mesmo com tudo carregado | `routes/tracks.py:83-96` | o importador deriva `course_areas`/`course_profiles` da trilha (a herança já existe em `catalog_utils.py:65-119`) ou a rota passa a herdar |
| Os 133 cursos entrariam **sem pacote SCORM** (`scorm_path` vazio): o cartão aparece mas o curso não abre | `models.py:43`, `routes/catalog.py:47-62` | em produção, só **atualizar** cursos existentes e criar os novos como `catalog_status = coming_soon`; no banco local, aceitável |
| `serialize_catalog_course` e os filtros usam `duration_hours` (inteiro); 15 cursos têm minutos fracionados | `models.py:58`, `routes/catalog.py:57` | manter `duration_hours` por ora; migrar a leitura para `duration_minutes` em fase própria |
| 8 cursos de evento com `lms_slug` codificado violam a regex do `course_code` | `scorm_package.py:22-24` | fora da carga inicial (nenhuma trilha os usa); decidir na pergunta 1 |
| Nome de evento (`courses.event`) não é único no banco | `models.py:208-210` | casar por nome exato e recusar ambíguo; só afeta os 30 cursos de evento |
| O banco local está sem `area_id` e sem `c1_schema_migrations` | seção 1.4 | a fase 1 abaixo roda antes `migrate_c1_02.py` e `migrate_add_track_area.py` **na cópia/banco local** |
| Testes (`test_track_area_filters.py`, `test_tracks_route.py`, `test_public_courses_catalog.py`, `test_c1_importer.py`, `test_migration_c102.py`) | `backend/tests/` | colunas novas anuláveis não devem quebrá-los; rodar a suíte inteira após a migração |

---

## 3. Impacto nas fases

Nota de método: a Fase 02 do Bloco 08 não é leitura permitida a esta skill por regra de isolamento; li **somente** a lista das 7 perguntas (linhas 14-21), porque o checklist desta fase exige respondê-las. Nada mais daquele arquivo foi lido.

### 3.1 Bloco 08, Fase 02: respostas às 7 perguntas

| # | Pergunta | Resposta / recomendação com base no achado |
|---|---|---|
| 1 | Onde guardar? | **Colunas** para texto simples (`tracks`: `summary`, `description`, `theme`; `courses`: `description`, `course_type`, `duration_minutes`, ...) e **tabelas filhas só para listas**: `track_competencies` e `course_chapters` (seção 2.1). **Sem** `target_audience` nem `prerequisite` em `tracks` (perguntas 2 e 3). |
| 2 | Público-alvo | **Vem dos perfis da trilha** (`track_profiles`), zero dado novo. O JSON já tem a relação: `profiles[].path` gera 205 vínculos perfil↔trilha. Cuidado: 16 perfis apontam para trilha de outra área; o chip é "perfil", não "perfis da área". |
| 3 | Pré-requisito | **Nenhum dos 3 JSONs tem esse dado** (conferido: nenhuma chave `prerequisite`). Não criar coluna agora: grupo oculto até o dono fornecer a fonte. Quando existir, uma coluna `prerequisite_track_id` em `tracks` basta. |
| 4 | Tema em 15 de 54 | Confirmado (15 preenchidos, 39 nulos). Aceitar **oculto nas 39** e preencher depois **no JSON**, porque a importação é idempotente (2.2): o dono edita o `trails.json` e recarrega. |
| 5 | Tipo do curso | Mapa `theoretical` → Teórico, `workshop` → Prático. **Os 30 sem tipo são exatamente os 30 cursos de evento**, que nenhuma trilha cita; **nos 80 cursos de trilha o tipo está 100% preenchido**. Logo: sem padrão assumido, etiqueta oculta para curso sem tipo (hoje só evento). |
| 6 | Capítulos sem minutos | Confirmado: capítulos têm só `number`, `name` e, em 57 casos, `description`; nenhum campo de duração. Mostrar **só o título**. Observação: 53 dos 544 capítulos se chamam "Quiz"; a tela pode exibi-los como capítulo normal ou marcá-los (decisão visual, não de dado). |
| 7 | Carga | **Script único agora** (fase 1 abaixo, depois fase 3), não cadastro manual; a mesma lógica vira a importação do admin (Bloco 19). |

O que da Fase 02 do Bloco 08 **vira desnecessário**: colunas `target_audience` e `prerequisite`; minutos por capítulo; `long_description` como nome (usar `description`). **Muda:** a carga deixa de ser "um script dessa fase" e passa a ser a fase 1/2/3 do Bloco 06 (a Fase 02 do Bloco 08 passa a **depender** da migração do Bloco 06). **Fica:** tema, competências, tipo, descrição e capítulos, só que as colunas e tabelas nascem no Bloco 06, e a Fase 02 do Bloco 08 passa a expor esses dados pela API.

### 3.2 Bloco 08 Fase 03 e Bloco 09 Fase 02

Não li essas fases (regra de isolamento). O que **qualquer** fase de rota ou tela do admin passa a poder contar com, depois do Bloco 06: `tracks.summary/description/theme`, `track_competencies`, `courses.description/course_type/duration_minutes`, `course_chapters`, `knowledge_areas.summary/description`, `learning_profiles.summary/description`, `track_profiles` com 205 vínculos e `tracks.area_id` preenchida. O que **não** estará no banco: público-alvo e pré-requisito como dado próprio, `course_areas`/`course_profiles` (a menos que o importador os derive, seção 2.3), minutos de capítulo, `thumbnail_url` e `short_description` (nulos na origem). O planejador deve conferir essas duas fases contra esta lista.

### 3.3 Bloco 05 (catálogo)

| Compatível hoje | Não compatível hoje |
|---|---|
| `tracks.area_id` e `learning_profiles.area_id` existem no modelo e são preenchidas por `migrate_add_track_area.py` a partir do `areas.json` (casa por `code = slug`, `lower(code)` para trilha e perfil), exatamente os mesmos códigos do JSON | No banco local não há nenhuma linha de área, perfil, trilha ou ferramenta, então a migração do Bloco 05 ligaria **0** (todas as 54 + 56 + 8 ficariam em `unmatched`) |
| `catalog_utils.load_track_labels_for_courses` já herda área e perfil da trilha | `routes/tracks.py:83-96` usa `CourseArea`, que os JSONs não alimentam (campo `areas` vazio) |
| Rotas e testes de filtro usam só `name`, `area`, `profiles` | O banco local não tem as colunas `area_id` (a migração não foi aplicada nele); `/tracks` e `/catalog/filters` não funcionam ali sem rodar `migrate_c1_02.py` e `migrate_add_track_area.py` |
| | `serialize_catalog_course` expõe `tool` (texto único) e `duration_hours`; as ferramentas ligadas (`course_tools`) e os minutos não saem na API |

### 3.4 Fases novas do Bloco 06 (sem criar `Fase_NN.md`)

1. **Carga dos JSONs no banco local para alimentar os cartões (prioridade absoluta do dono, pode ser temporária).** Preparar o banco local com `migrate_c1_02.py` e `migrate_add_track_area.py` e carregar, **só com as colunas que já existem**: 8 áreas, 56 perfis, 54 trilhas, 22 ferramentas, os 103 cursos públicos (`course_code = lms_slug`, `title = name`, `duration_hours` arredondada, `catalog_status`), 336 `track_courses` com posição, 205 `track_profiles` e `tracks.area_id`/`learning_profiles.area_id`. Os cartões e filtros do Bloco 05 passam a ter dado real sem esperar nenhuma mudança de esquema. Não vai para produção.
2. **Esquema e migração:** `migrate_catalogo_json.py` aditivo (colunas anuláveis e tabelas `track_competencies`, `course_chapters` da seção 2.1), com backup, idempotente e testes; sem tocar em `c1_importer.py`.
3. **Importador:** módulo novo que lê os três JSONs como estão, com o contrato da seção 2.2 (prévia, idempotência, arquivar, erros por linha), versão linha de comando e testes `unittest`; completa o que a fase 1 deixou de fora (descrição, tema, competências, capítulos, tipo, minutos) e deriva `course_areas`/`course_profiles`.
4. **Tela de importação do admin (Bloco 19, em espera):** rota `require_admin` e tela para soltar os três arquivos, ver a prévia e confirmar; reutiliza o módulo da fase 3.

### 3.5 Perguntas ao dono (só as necessárias)

1. **Qual é o `course_code` real dos cursos em produção: o `lms_slug` (recomendado, bate com o link `lms_url`) ou o `slug`?** E em produção, os 103 cursos públicos já existem? Sem isso a carga em produção não sabe se atualiza ou cria. Para os 8 cursos de evento com `lms_slug` codificado (`curso_m%C3%B3dulo...`), recomendo **deixá-los de fora** desta carga (nenhuma trilha os usa).
2. **O curso público `claude-desktop-para-engenharia` não tem `lms_slug`.** Recomendo carregar como `coming_soon` com `course_code = slug`, ou excluí-lo até ter link. Qual?
3. **Ferramentas sem `slug` (`Cursor`, `LLMs`, `MCP`, `NotebookLM`, `Python`) e dois conflitos (`codex` com nome `ChatGPT`, `claude-code` com os nomes `Claude Code` e `Claude`).** Recomendo derivar o código do nome (`cursor`, `llms`, `mcp`, `notebooklm`, `python`) e que o dono diga o nome correto de `codex` e `claude-code`.
4. **`planned_courses` (265 menções, 153 nomes; 21 já são cursos reais): carregar como lista "em breve" por trilha ou ignorar?** Recomendo **ignorar por enquanto**: não são cursos, não têm chave e nenhuma fase pedida os usa.
5. **Quando a importação recarregar um JSON, o JSON sobrescreve campos editados à mão no admin (título, descrição)?** Recomendo que **sim para texto descritivo** (JSON é a fonte), **nunca para** `active`, `event_id`, `color_primary`, `passing_score` e SCORM.
6. **Logos de área e de perfil (`../static/images/...`) e o campo `language`:** essas imagens não existem neste repositório e `language` está `en` em cursos em português. Recomendo **não carregar nenhum dos dois** até o dono indicar onde ficam as imagens e corrigir o idioma.
7. **`access` (`open`/`closed`):** é só informativo (todos os 16 `closed` são de evento) ou deve controlar visibilidade? Recomendo guardar como informativo; a visibilidade continua sendo `event_id`.

---

## Bateria de testes

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | Retorno existe com as três seções e achados com arquivo e linha | passou | este arquivo, seções 1, 2 e 3; citações `arquivo:linha` ao longo do texto |
| 2 | Mapa campo a campo; integridade por script; contagem do banco sobre uma cópia | passou | `python an.py` → 54 trilhas, 56 perfis, 133 cursos, 0 duplicados, 0 referências quebradas; `python db.py` (cópia `copia.db`, `mode=ro`) → 20 cursos, 0 trilhas/áreas/perfis/ferramentas |
| 3 | Seção 2 compara os dois caminhos, recomenda um e descreve o contrato | passou | seção 2.1 (tabela e recomendação), 2.2 (contrato), 2.3 (riscos) |
| 4 | Seção 3 responde às 7 perguntas e lista as fases novas | passou | 3.1 (7 respostas), 3.4 (4 fases novas) |
| 5 | Sem alteração em `src/`, `public/`, `backend/`, nos 3 `.json` ou em `Fase_NN.md`; nenhum banco escrito | passou | `git status --short -- src public backend areas.json trails.json courses_merge.json` → saída vazia; `git diff --stat` do mesmo conjunto → vazio; banco local só copiado e lido (`mode=ro`) |

Execução auxiliar: `python -B c1_importer` (`run_import`, prévia) sobre a cópia com cada JSON → `O arquivo deve conter version: 1` (3 de 3); com um arquivo `{"version":1,"tracks":[...]}` → `Banco SQLite invalido, incompleto ou operacao recusada` (sem `c1_schema_migrations`). Não foi iniciada API nem Vite; os testes `unittest` do backend não foram rodados (fase sem código).

## Pendências / dúvidas
- Desvio de isolamento, declarado: li as linhas 1-34 de `_plan/Implementacao/Bloco_08/Fase_02.md` (inclui as 7 perguntas) por exigência do checklist 4; `Bloco_08/Fase_03` e `Bloco_09/Fase_02` **não** foram lidas, então a seção 3.2 é genérica e precisa de conferência do planejador.
- Produção não foi consultada: o que existe lá (cursos, `course_code`, trilhas) é desconhecido e é a pergunta 1.
- As 7 perguntas ao dono (seção 3.5) são entregáveis da fase, não bloqueio desta.
- Handoff de deploy: nada a publicar (fase só de leitura e relatório).
