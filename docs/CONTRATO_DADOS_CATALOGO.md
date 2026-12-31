# Contrato de dados do catálogo

Versão do contrato: **1.0**. Estado: **aprovado (24/12/2026)**. As rotas da seção 4.2 estão em `backend/routes/catalog_contract.py`; a coluna "Banco hoje" da seção 2 e a comparação da seção 3 são o retrato de antes da aprovação (o que passou a existir está na 4.5).

Já estão decididos pelo dono (22/12/2026) os valores de `access` e `publication`, o papel de `event` (seção 2.4), a identidade do curso (seção 1) e as regras de importação marcadas como decididas na seção 5.

Referência de estrutura: `areas.json`, `trails.json` e `courses_merge.json`, na raiz do repositório. Deles vale a **estrutura** (nomes, tipos, relações); os valores podem estar defasados. O mesmo contrato serve para a entrada (JSON para o banco) e para a saída (banco para a API e a exportação).

As respostas que o site usa hoje **não mudam de forma**. O contrato vale para as rotas novas da seção 4 e para campos acrescentados.

## 1. Recursos, chaves e relações

| Recurso | Arquivo | Itens hoje | Chave | Formato da chave |
|---|---|---|---|---|
| Área | `areas.json` | 8 | `slug` | minúsculas, números e hífen |
| Perfil (dentro da área) | `areas.json`, em `profiles[]` | 56 | `code` | letras maiúsculas e número (`PR1`, `PTE3`) |
| Trilha | `trails.json` | 54 | `code` | letras maiúsculas e número (`C1`, `T14`) |
| Curso | `courses_merge.json` | 133 | `slug` | letras, números, `_` e `-`, até 100 |
| Ferramenta (dentro do curso) | `courses_merge.json`, em `tools[]` | 110 vínculos | `slug` (pode ser `null`) | minúsculas, números e hífen |

Regras das chaves: única no recurso, estável, comparada exatamente (com maiúsculas) e nunca reaproveitada. Nome não é chave. Os ids internos do banco **não fazem parte do contrato**.

**Identidade do curso** (decidido): a aplicação é a fonte de verdade. O código dela (`courses.course_code`) é gerado do título, com número no final se repetir (`claude-chat-essentials-2`), e não muda depois; matrícula, sessões e frequência usam esse código. `lms_slug` e `lms_url` que vêm dos arquivos são **ignorados**.

No contrato o curso é identificado por `slug`, que é o que as trilhas citam:

- curso que veio de arquivo: o `slug` do arquivo, guardado em `courses.source_key` (coluna planejada para o importador, Bloco 15);
- curso cadastrado só na aplicação: o próprio `course_code`, calculado na resposta, sem gravar de novo.

Hoje a geração pelo título é só uma sugestão da tela do admin (`suggestCourseCode`, em `src/pages/AdminPage.jsx`): `POST /courses` e `POST /courses/upload` aceitam o código que receberem.

| Relação | Cardinalidade | Onde é declarada (fonte única) | Observação |
|---|---|---|---|
| Área e trilha | 1 área, N trilhas | `areas[].trails[]` (códigos) | hoje cada trilha está em exatamente uma área; a trilha não repete a área |
| Área e perfil | 1 área, N perfis | `areas[].profiles[]` (aninhado) | |
| Perfil e trilha | N para N, **ordenada** | `areas[].profiles[].path[]` | 16 dos 56 perfis passam por trilha de outra área |
| Trilha e curso | N para N, **ordenada** | `trails[].courses[]` (**`slug` do curso**) | 53 dos 133 cursos não estão em trilha |
| Trilha e curso planejado | 1 trilha, N nomes | `trails[].planned_courses[]` | texto livre, sem chave |
| Curso e ferramenta | N para N | `courses[].tools[]` | |
| Curso e evento | N para 1, opcional | `courses[].event` | hoje é o **nome** do evento (pergunta 7); `null` = curso do IAClube |
| Trilha e evento | N para 1, opcional | `trails[].event` | `null` nas 54 |

Área e perfil de um curso **não são campos do curso no contrato**: saem das trilhas em que ele aparece.

O banco tem também vínculos diretos de curso com área e perfil (`course_areas` e `course_profiles`, gravados pelo importador C1, `backend/c1_importer.py`), sem campo correspondente nos três arquivos. As rotas atuais os usam: `GET /courses/public` devolve área e perfis do próprio curso quando ele está fora de trilha ativa (`backend/routes/courses.py:307-313`), e `GET /tracks` monta `areas` a partir de `course_areas` (`backend/routes/tracks.py:97-110`). Isso continua assim; as rotas do contrato não expõem esses vínculos.

## 2. Estrutura de cada recurso

Convenções:

- Toda chave do contrato **sempre aparece** na resposta. Sem dado: `null` (valor único) ou `[]` (lista). Texto vazio não é usado.
- "Obrigatório: sim" quer dizer que o valor nunca é `null`.
- Datas em `AAAA-MM-DD`. Textos em UTF-8.
- "Banco hoje" diz onde o dado está em `backend/models.py`; "falta" = não há coluna.

### 2.1 Área

| Campo | Tipo | Obrigatório | Valores / regra | Banco hoje |
|---|---|---|---|---|
| `slug` | texto | sim | chave | `knowledge_areas.code` |
| `name` | texto (até 255) | sim | | `knowledge_areas.name` |
| `logo` | objeto ou `null` | não | `{type, value}` | falta |
| `logo.type` | texto | sim, se houver `logo` | `image` | falta |
| `logo.value` | texto | sim, se houver `logo` | endereço da imagem (pergunta 6) | falta |
| `summary` | texto | não | uma frase | falta |
| `description` | texto | não | parágrafo | falta |
| `trails` | lista de textos | sim | códigos de trilha | derivada de `tracks.area_id` |
| `profiles` | lista de objetos | sim | ver abaixo | `learning_profiles.area_id` |
| `profiles[].code` | texto | sim | chave | `learning_profiles.code` |
| `profiles[].name` | texto (até 255) | sim | | `learning_profiles.name` |
| `profiles[].logo` | objeto ou `null` | não | `{type, value}`, como na área | falta |
| `profiles[].logo.type` | texto | sim, se houver `logo` | `image` | falta |
| `profiles[].logo.value` | texto | sim, se houver `logo` | endereço da imagem (pergunta 6) | falta |
| `profiles[].summary` | texto | não | | falta |
| `profiles[].description` | texto | não | | falta |
| `profiles[].path` | lista de textos | sim | códigos de trilha, **na ordem** do percurso | `track_profiles`, **sem a ordem** |

```json
{
  "slug": "area-exemplo",
  "name": "Área de exemplo",
  "logo": { "type": "image", "value": "https://exemplo.invalid/areas/area-exemplo.png" },
  "summary": "Frase curta sobre a área.",
  "description": "Parágrafo sobre a área.",
  "trails": ["X1", "X2"],
  "profiles": [
    { "code": "PX1", "name": "Perfil de exemplo", "logo": null, "summary": null,
      "description": null, "path": ["X1", "X2"] }
  ]
}
```

### 2.2 Trilha

| Campo | Tipo | Obrigatório | Valores / regra | Banco hoje |
|---|---|---|---|---|
| `code` | texto (até 100) | sim | chave | `tracks.code` |
| `name` | texto (até 255) | sim | | `tracks.name` |
| `summary` | texto | não | uma frase | `tracks.summary` |
| `description` | texto | não | parágrafo | `tracks.description` |
| `theme` | texto (até 255) | não | 15 de 54 preenchidos | `tracks.theme` |
| `access` | texto | sim | `open`, `closed`, `paid` (seção 2.4); só `open` nas trilhas de hoje | falta; exigida antes das rotas (4.5) |
| `event` | texto | não | pode ser `null` (as 54 de hoje); mesmo formato do curso | falta |
| `publication` | texto | sim | `pending`, `published`, `hidden` (seção 2.4); só `published` nos arquivos | falta (há `tracks.active`, campo de sistema); exigida antes das rotas (4.5) |
| `competencies` | lista de textos | sim | competências de saída, em ordem; 3 a 5 hoje | `track_competencies.text` e `position` |
| `courses` | lista de textos | sim | `slug` dos cursos, em ordem; pode ser vazia | `track_courses.position` (liga ao curso por id) |
| `planned_courses` | lista de textos | sim | nomes de cursos ainda por fazer; pode ser vazia | falta |

```json
{
  "code": "X1",
  "name": "Trilha de exemplo",
  "summary": "Frase curta sobre a trilha.",
  "description": "Parágrafo sobre a trilha.",
  "theme": null,
  "access": "open",
  "event": null,
  "publication": "published",
  "competencies": ["Fazer a primeira coisa", "Conferir o resultado"],
  "courses": ["curso-exemplo-essentials", "curso-exemplo-hands-on"],
  "planned_courses": ["Curso que ainda não existe"]
}
```

### 2.3 Curso

| Campo | Tipo | Obrigatório | Valores / regra | Banco hoje |
|---|---|---|---|---|
| `slug` | texto (até 100) | sim | chave; é o que as trilhas citam (seção 1) | falta (`courses.source_key`); exigida antes das rotas (4.5) |
| `name` | texto (até 255) | sim | | `courses.title` |
| `company` | texto | não | texto livre (`iaclube`, nome do fornecedor ou do evento) | falta |
| `description` | texto | não | | `courses.description` |
| `language` | texto | não | `pt-BR`, `en` | falta |
| `version` | texto | não | `v` seguido de número | falta |
| `duration_minutes` | inteiro | não | maior que zero | falta (há `courses.duration_hours`, em horas inteiras; pergunta 8) |
| `chapters` | lista de objetos | sim | pode ser vazia | `course_chapters` |
| `chapters[].number` | inteiro | sim | a partir de 1, sem repetir | `course_chapters.position` |
| `chapters[].name` | texto | sim | | `course_chapters.title` |
| `chapters[].description` | texto | não | em 57 de 544 capítulos | falta |
| `published_at` | data | não | | falta (`courses.created_at` é a data da linha, outra coisa) |
| `lms_slug` | texto (até 100) | sim | código do curso na aplicação (seção 1); o valor do arquivo é ignorado | `courses.course_code` |
| `lms_url` | texto | não | **calculado**, o valor do arquivo é ignorado; `null` para o aluno em curso sem entrada (seção 2.4) | `courses.catalog_url` quando há exceção; senão montado de `course_code` e, em curso de evento, do slug do evento (hoje `GET /catalog` só monta o de curso sem evento: `default_course_url` em `backend/routes/catalog.py`) |
| `event` | texto | não | ver pergunta 7 | `courses.event_id` |
| `thumbnail_url` | texto (até 500) | não | endereço da capa (pergunta 6) | `courses.thumbnail_url` |
| `short_description` | texto (até 500) | não | | `courses.short_description` |
| `type` | texto | não | `theoretical`, `workshop` (os 30 sem tipo são de evento) | `courses.course_type` |
| `access` | texto | sim | `open`, `closed`, `paid` (seção 2.4); nos arquivos, 103 `open` e 30 `closed` (os de evento) | falta; exigida antes das rotas (4.5) |
| `sessions` | `null` | não | reservado: `null` nos 133, formato ainda não definido | falta |
| `tools` | lista de objetos | sim | pode ser vazia | `course_tools` e `tools` |
| `tools[].name` | texto | sim | | `tools.name` |
| `tools[].slug` | texto | não | `null` quando não há par | `tools.code` (ver nota) |
| `tools[].status` | texto | sim | `paired`, `unpaired`; **calculado**: `paired` se há `slug` | não gravado |
| `publication` | texto | sim | `pending`, `published`, `hidden` (seção 2.4); só `published` nos arquivos | falta (`catalog_status` é outro conceito); exigida antes das rotas (4.5) |
| `updated_at` | data | sim | última mudança do curso | `courses.updated_at` |

Nota sobre ferramentas: o carregador local grava, para ferramenta sem `slug`, um código derivado do nome (`backend/load_catalog_json_local.py:76-78`). Com isso o banco não sabe mais quais eram `unpaired`. Para cumprir o contrato, o esquema precisa distinguir os dois casos.

```json
{
  "slug": "curso-exemplo-essentials",
  "name": "Curso de exemplo - Essentials",
  "company": "iaclube",
  "description": "O que a pessoa aprende.",
  "language": "pt-BR",
  "version": "v1",
  "duration_minutes": 90,
  "chapters": [{ "number": 1, "name": "Primeiro capítulo", "description": null }],
  "published_at": "2000-01-31",
  "lms_slug": "curso-exemplo-essentials",
  "lms_url": "https://exemplo.invalid/curso-exemplo-essentials",
  "event": null,
  "thumbnail_url": null,
  "short_description": null,
  "type": "theoretical",
  "access": "open",
  "sessions": null,
  "tools": [{ "name": "Ferramenta X", "slug": "ferramenta-x", "status": "paired" }],
  "publication": "published",
  "updated_at": "2000-02-01"
}
```

`chapters[].description` é a única chave que pode ser omitida nos arquivos de hoje; nas respostas do contrato ela aparece como `null`.

### 2.4 Acesso, publicação e evento (curso e trilha)

Decisões do dono. Valem igual para curso e trilha.

| Chave | Valores | Significado |
|---|---|---|
| `publication` | `pending` | na tela, "Aguardando publicação" |
| `publication` | `published` | único valor que é apresentado |
| `publication` | `hidden` | oculto |
| `access` | `open` | aberto |
| `access` | `closed` | fechado, sem dizer o motivo |
| `access` | `paid` | pago; o pagamento é assunto do futuro |

- `publication` é sempre explícito: vazio não vale como publicado. Não existem `maintenance`, `draft` nem `archived` nesta chave. O arquivamento de curso (`courses.active`) é campo de sistema, à parte.
- O `access` da trilha **não é herdado** pelo curso.
- Quem decide o evento é `event`, não `access`: curso ou trilha com evento só aparece dentro do evento.
- Curso ou trilha `closed` ou `paid` sem evento aparece como vitrine, sem dar acesso.
- Trilha sem curso apresentável não é apresentada.

Nas rotas do contrato, "sem dar acesso" quer dizer `lms_url` `null` para o aluno. Impedir a entrada em si (matrícula e abertura do curso) é das rotas de acesso, que este contrato não descreve; desde o Bloco 15 elas recusam ao aluno curso `closed` ou `paid` sem evento.

## 3. JSON e API hoje

Conferido no código do repositório (não em produção). "Sim" = mesmo conceito e mesmo nome. "Outro nome" = mesmo conceito. "Parcial" = só parte, ou na direção inversa. "Não" = nenhuma das rotas citadas devolve.

### 3.1 Áreas (`areas.json`)

| Campo JSON | API hoje | Como aparece | Rota | Arquivo |
|---|---|---|---|---|
| `slug` | não | só o nome | `GET /catalog/filters` | `backend/routes/catalog.py` |
| `name` | sim | `areas[].name` e `profiles[].area` em `GET /catalog/filters`; `target_audience[].area` em `GET /tracks/{code}`; o nome também em `courses[].areas` e em `tracks[].area` e `tracks[].areas` | `GET /catalog/filters`; `GET /tracks/{code}`; `GET /courses/public`; `GET /tracks` | `backend/routes/catalog.py`; `backend/routes/tracks.py`; `backend/routes/courses.py` |
| `logo` | não | | `GET /catalog/filters` | `backend/routes/catalog.py` |
| `logo.type` | não | | `GET /catalog/filters` | `backend/routes/catalog.py` |
| `logo.value` | não | | `GET /catalog/filters` | `backend/routes/catalog.py` |
| `summary` | não | | `GET /catalog/filters` | `backend/routes/catalog.py` |
| `description` | não | | `GET /catalog/filters` | `backend/routes/catalog.py` |
| `trails` | parcial | inverso: `tracks[].area` (nome da área) | `GET /tracks` | `backend/routes/tracks.py` |
| `profiles` | parcial | `profiles[]` solto, com o nome da área em `area` | `GET /catalog/filters` | `backend/routes/catalog.py` |
| `profiles[].code` | não | | `GET /catalog/filters` | `backend/routes/catalog.py` |
| `profiles[].name` | sim | `profiles[].name`; também `target_audience[].name` e o nome em `courses[].profiles` e `tracks[].profiles` | `GET /catalog/filters`; `GET /tracks/{code}`; `GET /courses/public`; `GET /tracks` | `backend/routes/catalog.py`; `backend/routes/tracks.py`; `backend/routes/courses.py` |
| `profiles[].logo` | não | | `GET /catalog/filters` | `backend/routes/catalog.py` |
| `profiles[].logo.type` | não | | `GET /catalog/filters` | `backend/routes/catalog.py` |
| `profiles[].logo.value` | não | | `GET /catalog/filters` | `backend/routes/catalog.py` |
| `profiles[].summary` | não | | `GET /catalog/filters` | `backend/routes/catalog.py` |
| `profiles[].description` | não | | `GET /catalog/filters` | `backend/routes/catalog.py` |
| `profiles[].path` | parcial | inverso e sem ordem: `tracks[].profiles` (nomes) | `GET /tracks` | `backend/routes/tracks.py` |

### 3.2 Trilhas (`trails.json`)

| Campo JSON | API hoje | Como aparece | Rota | Arquivo |
|---|---|---|---|---|
| `code` | sim | `code`; `tracks[].code` em `journey`; `track.code` em `last-track` | `GET /tracks`; `GET /tracks/{code}`; `GET /students/{student_code}/journey`; `GET /students/{student_code}/last-track` | `backend/routes/tracks.py`; `backend/routes/students.py` |
| `name` | sim | `name`; `tracks[].name` em `journey`; `track.name` em `last-track` | `GET /tracks`; `GET /tracks/{code}`; `GET /students/{student_code}/journey`; `GET /students/{student_code}/last-track` | `backend/routes/tracks.py`; `backend/routes/students.py` |
| `summary` | não | | `GET /tracks/{code}` | `backend/routes/tracks.py` |
| `description` | não | | `GET /tracks/{code}` | `backend/routes/tracks.py` |
| `theme` | sim | `theme` | `GET /tracks/{code}` | `backend/routes/tracks.py` |
| `access` | não | | `GET /tracks/{code}` | `backend/routes/tracks.py` |
| `event` | não | sessão de evento recebe lista vazia ou 404 | `GET /tracks`; `GET /tracks/{code}` | `backend/routes/tracks.py` |
| `publication` | não | só filtra `tracks.active`, sem devolver | `GET /tracks` | `backend/routes/tracks.py` |
| `competencies` | outro nome | `exit_competencies` | `GET /tracks/{code}` | `backend/routes/tracks.py` |
| `courses` | parcial | objetos sem `slug`, só cursos ativos e sem evento: com `course_code` na ficha e em `journey`, com `title` em `last-track`; `courses_count` na lista, em `journey` e em `last-track` | `GET /tracks/{code}`; `GET /tracks`; `GET /students/{student_code}/journey`; `GET /students/{student_code}/last-track` | `backend/routes/tracks.py`; `backend/routes/students.py` |
| `planned_courses` | não | | `GET /tracks/{code}` | `backend/routes/tracks.py` |

Campos que a API de trilhas devolve e não estão no JSON: `id`, `area`, `areas`, `profiles`, `courses_count`, `target_audience`, `prerequisite` (sempre `null`).

### 3.3 Cursos (`courses_merge.json`)

Abreviações das rotas: **C** = `GET /catalog` (pública); **P** = `GET /courses/public` (com sessão); **A** = `GET /courses` (admin); **T** = `GET /tracks/{code}` (com sessão); **J** = `GET /students/{student_code}/journey` e **L** = `GET /students/{student_code}/last-track` (o próprio aluno ou admin).

| Campo JSON | API hoje | Como aparece | Rota | Arquivo |
|---|---|---|---|---|
| `slug` | não | o mais próximo é `course_code` | P, A, T, J | `backend/routes/courses.py`; `backend/routes/tracks.py`; `backend/routes/students.py` |
| `name` | outro nome | `title` | C; P, A; T; J, L | `backend/routes/catalog.py`; `backend/routes/courses.py`; `backend/routes/tracks.py`; `backend/routes/students.py` |
| `company` | não | | C, P, A | `backend/routes/catalog.py`; `backend/routes/courses.py` |
| `description` | sim | `description` | T | `backend/routes/tracks.py` |
| `language` | não | | P, A, T | `backend/routes/courses.py`; `backend/routes/tracks.py` |
| `version` | não | | P, A, T | `backend/routes/courses.py`; `backend/routes/tracks.py` |
| `duration_minutes` | outro nome e unidade | `duration_hours` (horas inteiras) | C; P, A; T; J | `backend/routes/catalog.py`; `backend/routes/courses.py`; `backend/routes/tracks.py`; `backend/routes/students.py` |
| `chapters` | sim | `chapters` | T | `backend/routes/tracks.py` |
| `chapters[].number` | outro nome | `chapters[].position` | T | `backend/routes/tracks.py` |
| `chapters[].name` | outro nome | `chapters[].title` | T | `backend/routes/tracks.py` |
| `chapters[].description` | não | | T | `backend/routes/tracks.py` |
| `published_at` | não | `added_at` é a data de criação da linha | C | `backend/routes/catalog.py` |
| `lms_slug` | outro nome | `course_code` (o da aplicação) | P, A, T, J | `backend/routes/courses.py`; `backend/routes/tracks.py`; `backend/routes/students.py` |
| `lms_url` | outro nome | `url` (calculado); `catalog_url` (só a exceção gravada) | C; A | `backend/routes/catalog.py`; `backend/routes/courses.py` |
| `event` | parcial | `event` em C (sempre `null`: a lista pública não traz curso de evento); `event_id` em P e A; P traz o evento da sessão no topo | C; P, A | `backend/routes/catalog.py`; `backend/routes/courses.py` |
| `thumbnail_url` | sim | `thumbnail_url` | C; P, A; T; J | `backend/routes/catalog.py`; `backend/routes/courses.py`; `backend/routes/tracks.py`; `backend/routes/students.py` |
| `short_description` | sim | `short_description` | C; P, A; T | `backend/routes/catalog.py`; `backend/routes/courses.py`; `backend/routes/tracks.py` |
| `type` | outro nome | `course_type` | T | `backend/routes/tracks.py` |
| `access` | não | | C, P, A, T | `backend/routes/catalog.py`; `backend/routes/courses.py`; `backend/routes/tracks.py` |
| `sessions` | não | | C, P, A, T | `backend/routes/catalog.py`; `backend/routes/courses.py`; `backend/routes/tracks.py` |
| `tools` | parcial | em P, `tools` (lista só de nomes) e `tool` (texto único antigo); em C, A e J, só `tool` | P; C; A; J | `backend/routes/courses.py`; `backend/routes/catalog.py`; `backend/routes/students.py` |
| `tools[].name` | parcial | os nomes, sem objeto | P | `backend/routes/courses.py` |
| `tools[].slug` | não | | P | `backend/routes/courses.py` |
| `tools[].status` | não | | P | `backend/routes/courses.py` |
| `publication` | não | `status` (C) e `catalog_status` (A) são `active`, `coming_soon`, `completed`: outro conceito | C; A | `backend/routes/catalog.py`; `backend/routes/courses.py` |
| `updated_at` | não (por curso) | C tem `updated_at` do catálogo inteiro, no topo | C; A | `backend/routes/catalog.py`; `backend/routes/courses.py` |

`GET /students/{student_code}/courses` (`backend/routes/enrollments.py`) devolve só `id`, `title`, `course_code`, `scorm_path`, `active` e `color_primary`; não acrescenta nenhum campo do contrato.

## 4. Rotas

### 4.1 Existentes (ficam como estão)

| Rota | Quem chama hoje | Arquivo |
|---|---|---|
| `GET /catalog`, `GET /catalog/last-update` | público | `backend/routes/catalog.py` |
| `GET /environments` | público | `backend/routes/catalog.py` |
| `GET /catalog/filters` | com sessão | `backend/routes/catalog.py` |
| `GET /tracks`, `GET /tracks/{code}` | com sessão | `backend/routes/tracks.py` |
| `GET /courses/public` | com sessão | `backend/routes/courses.py` |
| `GET /courses` | admin | `backend/routes/courses.py` |
| `GET /students/{student_code}/journey` | o próprio aluno ou admin | `backend/routes/students.py` |
| `GET /students/{student_code}/last-track` | o próprio aluno ou admin | `backend/routes/tracks.py` |

Não há hoje rota de um curso só, nem rota de áreas com os dados da área, nem exportação.

Desde o Bloco 15 essas rotas já conhecem `access` e `publication`: o aluno só recebe o que está `published`, e curso ou trilha `closed` ou `paid` sem evento aparece sem dar entrada. A forma das respostas continua a descrita na seção 3, com `access` (e, nas rotas de admin, `publication`) acrescentados.

### 4.2 Rotas do contrato (todas novas, só leitura)

| Recurso | Uso | Rota | Quem | Devolve |
|---|---|---|---|---|
| Áreas | lista | `GET /catalog/areas` | aluno, admin | `{"contract_version", "areas": [área]}` |
| Áreas | item | `GET /catalog/areas/{slug}` | aluno, admin | o objeto da área, com os perfis |
| Áreas | exportação | `GET /catalog/export/areas` | admin | lista na raiz, igual a `areas.json` |
| Trilhas | lista | `GET /catalog/trails` | aluno, admin | `{"contract_version", "trails": [trilha]}` |
| Trilhas | item | `GET /catalog/trails/{code}` | aluno, admin | o objeto da trilha |
| Trilhas | exportação | `GET /catalog/export/trails` | admin | lista na raiz, igual a `trails.json` |
| Cursos | lista | `GET /catalog/courses` | aluno, admin | `{"contract_version", "courses": [curso]}` |
| Cursos | item | `GET /catalog/courses/{slug}` | aluno, admin | o objeto do curso |
| Cursos | exportação | `GET /catalog/export/courses` | admin | lista na raiz, igual a `courses_merge.json` |
| Tudo | exportação | `GET /catalog/export` | admin | `{"contract_version", "generated_at", "areas", "trails", "courses"}` |

Perfis e ferramentas não têm rota própria: saem dentro da área e do curso, como nos arquivos.

O prefixo `/catalog/...` não colide com `/catalog/filters` nem com `/catalog/last-update`. Não se propõe `GET /courses/{código}`, que disputaria o caminho com `GET /courses/public`.

### 4.3 Autorização (na borda da rota)

| Rotas | Dependência (`backend/auth_utils.py`) | Sem sessão | Sem permissão |
|---|---|---|---|
| listas e itens | `get_current_user` | 401 | |
| exportações | `require_admin` | 401 | 403 |

Público (sem sessão) continua só com o que já existe: `GET /catalog`, `GET /catalog/last-update` e `GET /environments`.

### 4.4 O que cada sessão enxerga

"Apresentável" = `publication` `published` e, no caso de curso, não arquivado. `access` não tira o item da lista: `closed` e `paid` aparecem (seção 2.4).

| Sessão | Listas e itens | Exportação |
|---|---|---|
| Aluno do IAClube | cursos apresentáveis sem evento; trilhas apresentáveis sem evento e com ao menos um curso apresentável; áreas | não pode |
| Aluno de evento | cursos e trilhas apresentáveis do evento da sessão (hoje nenhuma trilha tem evento); `areas` vazio | não pode |
| Admin | o mesmo recorte do ambiente em que está | tudo do contrato, de todos os ambientes, com qualquer `publication` e `access` |

Item fora do que a sessão enxerga responde **404**, sem revelar que existe (como `GET /tracks/{code}`). `trails[].courses`, `areas[].trails` e `profiles[].path` trazem só o que a sessão enxerga. Para o aluno, curso `closed` ou `paid` sem evento sai com `lms_url` `null`; curso de evento, dentro do evento dele, leva o link.

Nunca saem, em nenhuma rota do contrato: ids internos, `scorm_path`, `passing_score`, `color_primary`, dados de aluno, matrícula ou progresso.

A lista não é paginada: os três arquivos somam cerca de 400 KB.

### 4.5 O que falta para a API cumprir o contrato

**Antes das rotas** (sem isto a resposta sairia sem um campo obrigatório ou com valor errado). Os cinco itens abaixo existem no código; cada banco precisa das migrações `migrate_add_estado_acesso.py` (itens 1 e 3) e `migrate_add_contrato_catalogo.py` (itens 4 e 5). `source_key`, a ordem do percurso e as ferramentas sem `slug` só ficam completos depois de rodar o importador no banco.

1. (existe, Bloco 15) **Coluna `courses.source_key`**, única, com o `slug` do arquivo. É a mesma planejada para o importador (Bloco 15): não criar outra. Precisa estar preenchida nos cursos que já existem (casamento da seção 5); sem isso, o curso sairia com o `course_code` no lugar do `slug`.
2. (existe) **Código e `source_key` sem colisão:** um `course_code` novo não pode repetir o `source_key` de outro curso, senão dois cursos sairiam com o mesmo `slug`.
3. (existe, Bloco 15) **Colunas `access` e `publication`**, em curso e trilha, sempre preenchidas. Tudo o que já está no banco, com ou sem par nos arquivos, recebe `open` e `published` (pergunta 2). O valor do arquivo vale para o `access` do item criado pela importação (seção 5).
4. (existe: `track_profiles.position`) **Ordem do percurso do perfil**. Vale para as rotas de áreas.
5. (existe: `tools.has_slug`) **Distinção entre ferramenta com e sem `slug`** (nota da seção 2.3). Vale para as rotas de cursos.

**Curso criado depois da migração.** `POST /courses` e `POST /courses/upload` não recebem `slug`, `access` nem `publication`, e o formato deles não muda. A aplicação grava `access` e `publication` nos dois caminhos (o upload cria o curso em `backend/scorm_publication.py`), com os valores da pergunta 2; o `slug` sai do `course_code` (seção 1); os demais campos novos ficam `null` ou `[]`. Trilha não tem rota de cadastro. Hoje quem a cria é o carregador local e o importador C1 (`backend/c1_importer.py:229-236`); depois, também o importador planejado (Bloco 15). Todos precisam deixar as duas chaves preenchidas.

**Importador C1.** Ele confere o esquema e recusa o banco que tenha coluna que não conhece: em `tools`, `tracks`, `learning_profiles` e `knowledge_areas` (`backend/c1_importer.py:76-86`) e nas tabelas de vínculo, como uma posição em `track_profiles` (`:101-108`, que hoje já a aceita). Os itens 3, 4 e 5, e depois os campos novos de área, perfil e trilha, exigem ajustar essa conferência na mesma entrega (o Bloco 15 Fase 01 já prevê o ajuste). Como ele insere só `code`, `name` e `active`, coluna obrigatória nova precisa de valor padrão no banco: `publication` `published` e `access` `open`. Só o importador planejado grava `pending` (pergunta 11).

**Pode vir depois** (até lá o campo sai `null`, ou `[]` se for lista): área e perfil (`logo`, `summary`, `description`); trilha (`summary`, `description`, `planned_courses`, `event`); curso (`company`, `language`, `version`, `duration_minutes`, `published_at`); capítulo (`description`). A coluna de `event` da trilha precisa existir antes da primeira trilha de evento. Já existem `planned_courses` (`track_planned_courses`) e `event` da trilha (`tracks.event_id`); os demais continuam sem coluna.

Cada mudança de banco exige um `backend/migrate_*.py` próprio.

## 5. Versão e evolução

- A versão é `MAIOR.MENOR`, em `contract_version`, nas listas e na exportação completa. As exportações por recurso não levam envelope, para continuarem iguais aos arquivos.
- **Muda a MENOR** (não quebra): campo novo, sempre **opcional** (pode ser `null` ou `[]`); valor novo numa lista de valores controlados.
- **Muda a MAIOR** (quebra): remover ou renomear campo, mudar tipo, unidade ou significado, mudar chave. A versão nova entra em rota nova e a anterior continua até o dono aprovar a retirada.
- Quem consome **ignora chave desconhecida** e não quebra com valor controlado desconhecido (trata como não informado; para `access` e `publication`, como o mais restrito).
- Campo preenchido pela aplicação (`lms_slug`, `lms_url`, `tools[].status`) é devolvido, mas a importação o ignora.
- Mesmo conceito, mesmo nome: as rotas do contrato usam os nomes dos arquivos, ainda que as rotas antigas usem outros (`title`, `course_type`, `exit_competencies`, `tracks`).

### Entrada (importação)

Decidido pelo dono:

- a importação manda nos textos descritivos;
- nunca sobrescreve campo de sistema: `active`, `event_id`, `color_primary`, `passing_score`, SCORM, código (`course_code`) e link (`catalog_url`);
- curso citado em trilha e ainda sem cadastro: basta o nome em `planned_courses`.

Proposta (perguntas 2 e 11), igual ao planejado no Bloco 15:

- item novo trazido pela importação entra com `publication` `pending`, mesmo que o arquivo diga `published`; o `access` é o do arquivo;
- em item que já existe, a importação não muda `publication` nem `access`.

Para não duplicar curso, cada item do arquivo é procurado nesta ordem:

1. `source_key` igual ao `slug` do arquivo;
2. entre os cursos sem `source_key`, `course_code` igual ao `slug`;
3. entre os cursos sem `source_key`, `course_code` igual ao `lms_slug` do arquivo (pergunta 10).

Ao casar, grava-se o `slug` em `source_key`; o `course_code` e o link não mudam. Se os passos 2 e 3 apontarem cursos diferentes, a importação não escolhe: relata o conflito e não grava o item.

O passo 3 existe porque o carregador local gravou o `lms_slug` como código, de forma provisória (`backend/load_catalog_json_local.py:149-151`). Em 39 dos 103 cursos públicos o `lms_slug` difere do `slug`; só com os passos 1 e 2, os 39 seriam cadastrados de novo. O `lms_slug` continua sem valer como identidade, código ou link: serve só para reconhecer o que já foi carregado.

## 6. Perguntas ao dono

1. **As rotas novas podem sair antes de todos os campos existirem no banco?** Recomendação: sim para os campos opcionais, com todas as chaves presentes e `null` ou `[]` no que não há. Antes delas, exigir o que a seção 4.5 lista, em especial `source_key` e `access` e `publication`, que são obrigatórios e mandam no que aparece.
2. **Que `access` e `publication` recebem os cursos e trilhas que já estão no banco, com ou sem par nos arquivos, e os cursos cadastrados depois pelo admin?** Recomendação: `open` e `published`, como o preenchimento planejado no Bloco 15: o que hoje aparece no site continua aparecendo. O risco é sair aberto algo que deveria estar fechado: os 30 cursos de evento são `closed` nos arquivos e ficariam `open` (dentro do evento, o link sai nos dois casos). As alternativas são dar o valor do arquivo a quem tem par, ou `closed` e `pending` ao que não tem, escondendo-o das rotas novas até a revisão.
3. **A exportação inclui o que é só de admin (`pending`, `hidden`, cursos de evento, `planned_courses`)?** Recomendação: sim, e por isso a exportação é só para admin.
4. **Listas e itens podem ser lidos sem login?** Recomendação: não. Exigem sessão; o catálogo público continua em `GET /catalog`. Abrir depois é fácil, fechar depois quebra quem já consome.
5. **`access`, `publication` e `planned_courses` aparecem para o aluno?** Recomendação: `access` sim (é o que distingue a vitrine); `publication` sim, sempre `published` para o aluno; `planned_courses` vazio para o aluno até existir uma tela que os mostre.
6. **`logo` e `thumbnail_url` saem com caminho relativo ou endereço completo, e onde ficam as imagens?** Recomendação: endereço completo (`https://...`), que funciona para qualquer consumidor. Os caminhos `../static/images/...` dos arquivos apontam para uma pasta que não existe neste repositório.
7. **`event` é o nome do evento (como nos arquivos) ou o `slug` dele?** Recomendação: o `slug`, que é único; o nome pode repetir e mudar.
8. **A duração passa a ser guardada em minutos?** Recomendação: sim, `duration_minutes` numa coluna nova; `duration_hours` continua para o site. Guardar só horas arredonda os cursos de duração fracionada.
9. **As rotas e a chave usam `trails` (arquivos) ou `tracks` (API e banco de hoje)?** Recomendação: `trails` nas rotas do contrato, para a exportação ser igual aos arquivos; `/tracks` continua como está.
10. **A importação pode ler o `lms_slug` só para reconhecer curso já cadastrado com esse código (passo 3 da seção 5)?** Recomendação: sim. Não muda a identidade nem o link e evita 39 cursos duplicados. A alternativa é recriar do zero o banco local antes da importação; isso não cobre curso que o admin tenha cadastrado com o `lms_slug` como código.
11. **Item novo trazido pela importação entra como `pending`, e item que já existe mantém `access` e `publication`?** Recomendação: sim, como no planejado do Bloco 15: nada aparece sem alguém liberar, e uma nova carga não desfaz o que foi ajustado na aplicação. Este contrato não tem rota de escrita, então será preciso um jeito de publicar os itens `pending`.

## 7. Observações sobre os valores atuais (não mudam o contrato)

- `language` está `en` em 102 cursos com título e descrição em português. Conferir antes de exibir.
- Há o mesmo `slug` de ferramenta com nomes diferentes: `claude-code` aparece como `Claude Code` e como `Claude`. O contrato pede um nome por `slug`.
