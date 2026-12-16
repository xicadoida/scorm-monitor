# M1-01 — Dicionário consolidado de planejamento

**Situação: M1-01 = Concluído por decisão do responsável pelo planejamento.** O responsável informou que as definições organizacionais já foram estabelecidas anteriormente e aprovou o encerramento da tarefa nesta conversa. Esta aprovação é atribuída exclusivamente ao responsável pelo planejamento, não a Carlo ou a outros integrantes. Não significa que todas as listas originais tenham sido recuperadas neste checkout, que C1 esteja implementada ou que a validação técnica da C0-08 esteja concluída. Os exemplos são fictícios.

Fontes: [planejamento M1-01](auditoria-v3/PLANILHA_REFERENCIA.json), [modelos](../../backend/models.py), [esquemas de entrada](../../backend/schemas.py), [cadastro de cursos](../../backend/routes/courses.py) e [catálogo](../../backend/routes/catalog.py). A referência do planejamento solicita tipo, obrigatoriedade, origem, enum, exemplo e sistema dono para cada campo; o dono definitivo dos novos dados e as listas de Carlo ainda não foram encontrados.

**Definições informadas pelo responsável:** o planejamento anterior considera **14 trilhas e 7 perfis**. A confirmação nesta conversa é a fonte desses quantitativos; as listas nominais e seus identificadores não foram localizados nos materiais pesquisados, e os números não são uma contagem verificada no LMS. A recuperação da fonte/listas é uma pendência específica para a implementação/importação C1, não uma reabertura da aprovação da M1-01.

## 1. Curso — cadastro existente

Curso é um registro existente no LMS. A tabela abaixo descreve a **situação técnica atual**, não uma exigência pedagógica aprovada. “Entrada obrigatória” refere-se às rotas indicadas, não a uma garantia geral do banco. Campos opcionais podem estar vazios em cadastros anteriores. Onde não há enum, vale texto livre ou o tipo indicado.

| Campo | Tipo | Obrigatoriedade atual | Origem e responsável técnico atual | Enum / exemplo fictício |
|---|---|---|---|---|
| `id` | inteiro | gerado | LMS | sem enum; `12` |
| `title` | texto até 255 | exigido na criação | administrador no LMS | texto livre; `Introdução à ferramenta` |
| `course_code` | texto até 100, único | exigido na criação | administrador no LMS | código validado; `curso_exemplo` |
| `scorm_path` | texto até 500 | exigido na criação por JSON; gerado na publicação por upload | publicação/administração no LMS | caminho; `/scorm/curso_exemplo/index.html` |
| `event_id` | inteiro ou nulo | opcional | administrador no LMS | ID de evento existente ou `null` para plataforma padrão; `2` |
| `tool` | texto até 255 ou nulo | opcional | administrador no LMS | texto livre, sem enum; `Ferramenta Exemplo` |
| `duration_hours` | inteiro ou nulo | opcional | administrador no LMS | horas inteiras; `4` |
| `short_description` | texto até 500 ou nulo | opcional | administrador no LMS | texto livre; `Apresenta funções iniciais.` |
| `catalog_url` | texto até 500 ou nulo | opcional | administrador no LMS; catálogo calcula URL alternativa quando vazio | URL; `https://example.invalid/curso` |
| `thumbnail_url` | texto até 500 ou nulo | opcional | administrador no LMS | URL; `https://example.invalid/capa.webp` |
| `catalog_status` | texto até 30 | opcional na criação; padrão `active` | administrador no LMS | `active`, `coming_soon`, `completed`; `active` |
| `passing_score` | inteiro | opcional na criação; padrão `80` | administrador no LMS | nota configurada; `80`; sem aprovação pedagógica universal presumida |
| `color_primary` | texto até 20 ou nulo | opcional | administrador no LMS | cor; `#63bf7f` |
| `active` / `archived_at` | booleano / data e hora ou nulo | controlados pelo LMS | administração do LMS | `true` / `null` |
| `created_at` / `updated_at` | data e hora | preenchimento padrão pelo LMS | LMS | sem enum; `2026-01-01T12:00:00` |

O catálogo `GET /catalog` utiliza esses dados, mas não é um cadastro independente: por exemplo, `added_at` deriva de `created_at`, `event` do evento e `url` de `catalog_url` ou da URL gerada. `catalog_status` é estado do **catálogo**, não estado de conclusão ou aprovação de um aluno. Alunos se matriculam em cursos; sessões e progresso são registrados separadamente.

## 2. Ferramenta, Trilha, Perfil e Área — consolidação e detalhes a recuperar

Não foram encontradas entidades estruturadas correspondentes no modelo atual. Em particular, `Course.tool` é apenas texto livre e `RegistrationProfile` descreve cadastro PF/PJ e aceite, **não** perfil pedagógico. Turmas e módulos de frequência também não comprovam a existência de uma trilha pedagógica.

Os campos abaixo são **marcadores técnicos ilustrativos**, não listas de nomes nem campos cuja definição anterior tenha sido recuperada. Tipo, obrigatoriedade, valores, fonte e sistema dono dos dados devem ser conciliados com os materiais existentes durante C1; exemplos são ilustrativos, não listas reais. A aprovação de M1-01 não comprova esses detalhes.

| Entidade / campo candidato | Tipo sugerido | Obrigatório | Origem / sistema dono | Enum / exemplo fictício | Fonte a localizar |
|---|---|---|---|---|---|
| Ferramenta — identificador | texto | pendente | pendente | lista pendente; `ferramenta-exemplo` | definição anterior não recuperada |
| Ferramenta — nome | texto | pendente | pendente | lista pendente; `Ferramenta Exemplo` | definição anterior não recuperada |
| Trilha — identificador | texto | pendente | pendente | lista pendente; `trilha-exemplo` | definição anterior não recuperada |
| Trilha — nome | texto | pendente | pendente | lista pendente; `Trilha Exemplo` | definição anterior não recuperada |
| Perfil — identificador | texto | pendente | pendente | lista pendente; `perfil-exemplo` | definição anterior não recuperada |
| Perfil — nome | texto | pendente | pendente | lista pendente; `Perfil Exemplo` | definição anterior não recuperada |
| Área — identificador | texto | pendente | pendente | lista pendente; `area-exemplo` | definição anterior não recuperada |
| Área — nome | texto | pendente | pendente | lista pendente; `Área Exemplo` | definição anterior não recuperada |

Para essas quatro entidades, os significados e os detalhes estabelecidos anteriormente precisam ser recuperados e conciliados com a implementação. As listas finais e sua origem não foram encontradas no repositório inspecionado. O sistema dono deve ser identificado durante essa consolidação, sem presumir que seja necessariamente o LMS.

O planejamento [C1-03 e C1-05](auditoria-v3/PLANILHA_REFERENCIA.json) menciona `trilhas.json` final e, para a evolução do catálogo, `area`, `theme`, `levels`, `duration`, `status`, `tracks` e `profiles`. Esses nomes são comprovados pelo planejamento; seus tipos, obrigatoriedade, listas, exemplos e donos não foram recuperados aqui. A referência ao JSON não comprova que o arquivo final esteja presente ou implementado.

## 3. Vínculos e compatibilidade

| Vínculo | Situação encontrada / decisão pendente |
|---|---|
| Curso → evento | Existente: `event_id` opcional. Não confundir evento com trilha. |
| Aluno ↔ curso | Matrícula existente por aluno e curso; progresso e sessões são separados. |
| Curso → ferramenta | Hoje há somente um texto opcional `tool`; não há entidade ou vínculo estruturado. Recuperar os detalhes da relação antes de implementá-la. |
| Curso ↔ trilha | Recuperar os vínculos, cardinalidades e eventual ordem/pré-requisitos estabelecidos; o plano C1-01 menciona relações curso-ferramenta/trilha. |
| Trilha, perfil e área | Recuperar relações, cardinalidades e opcionalidade das fontes anteriores; não presumir hierarquia. |

Qualquer contrato futuro deve preservar códigos, cursos, matrículas e histórico existentes, aceitando metadados antigos vazios até definição de uma transição. Como tratar o texto `tool` existente ao estruturar ferramentas é decisão futura; nenhum vínculo deve ser inferido automaticamente por este documento.

## 4. Pendências específicas de consolidação e implementação

1. Localizar as listas anteriores das 14 trilhas e dos 7 perfis, seus identificadores e a fonte dos nomes; não inventar os itens ausentes.
2. Recuperar das definições existentes os vínculos, cardinalidades e eventual ordem; conciliar os detalhes com os metadados do catálogo e identificar o sistema dono de cada campo.
3. Na modelagem C1, planejar compatibilidade com cursos antigos e tratamento do texto `tool` atual, preservando históricos e sem conversão automática presumida.
4. A regra geral de resultado e nota mínima foi informada pelo responsável pelo planejamento; as lacunas técnicas de escala, persistência e validação continuam tratadas em C0-08. A aprovação da M1-01 não valida tecnicamente essa implementação.

**Registro preparado para a planilha:** M1-01 = **Concluído**, por aprovação do responsável pelo planejamento; detalhes/listas não recuperados permanecem pendências específicas de consolidação e implementação C1. Nenhuma alteração da planilha é presumida.
