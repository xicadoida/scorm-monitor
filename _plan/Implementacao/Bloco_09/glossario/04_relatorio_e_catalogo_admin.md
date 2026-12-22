# Relatório do professor, catálogo, trilhas, SCORM e manutenção (REL, CAT, SCO, OPS)

**Onde está no código.** Este arquivo cobre o que o modo administrador faz **fora** das seis abas do `src/pages/AdminPage.jsx`:
- Tela "Relatório do professor" (`src/pages/ReportPage.jsx`, 265 linhas) e sua rota `GET /sessions` (`backend/routes/sessions.py:191`): prefixo **REL**.
- Catálogo e trilhas: `backend/routes/catalog.py`, `backend/catalog_utils.py`, `backend/routes/tracks.py`, `backend/c1_importer.py`, tabelas C1 em `backend/models.py` e campos de catálogo de `Course` (editados na aba Cursos, ver arquivo 01): prefixo **CAT**.
- Publicação e acesso a conteúdo SCORM: `backend/routes/scorm_access.py`, `scorm_content.py`, `scorm_content_app.py`, `scorm_publication.py`, `scorm_package.py`, `scorm_manifest.py`, `ftp_storage.py`, `recover_scorm_publication.py` e o upload em `backend/routes/courses.py`: prefixo **SCO**.
- Manutenção e itens sem tela (`backend/migrate_*.py`, importador, homologação, rotas só por script): prefixo **OPS**.

Acesso, token, `require_admin` e o quadro completo de rotas estão em `00_acesso_e_estrutura_do_admin.md` (ACS-17). Números de linha são aproximados. Quando uma capacidade não tem tela, a seção diz "sem tela no painel atual".

Observação sobre o estado do repositório: durante a leitura havia alterações **não commitadas** em `backend/models.py`, `routes/catalog.py`, `routes/tracks.py`, `routes/courses.py`, `catalog_utils.py` e `c1_importer.py`, mais o arquivo novo `backend/migrate_add_track_area.py` (área única por trilha e por perfil, filtros do catálogo). Elas estão marcadas como "em desenvolvimento (não commitado)" nas seções CAT-04, CAT-05, CAT-07 e OPS-01.

---

## REL-01 · Entrada na tela "Relatório do professor"

**O que faz.** Abre uma tela inteira própria (não é aba do painel) acessada pelo botão **"Ver relatório do professor"** da barra de admin do Dashboard. Cabeçalho com botão **"Voltar"** (volta ao dashboard), botão **"Exportar concluídos"**, título **"Relatório de Progresso"** e o texto **"Acompanhamento geral das sessões dos alunos."**. Código: `ReportPage.jsx:134-152`; renderizada em `src/App.jsx:~811` somente se `currentPage === "report" && isAdmin`.

**Objetivo aparente.** Dar a um professor/admin uma visão consolidada de todas as sessões SCORM (tentativas) dos alunos (inferido do título e do nome do botão).

**Regras e validações.** Só aparece para admin (`loggedStudent.is_admin`); sem papel "professor" separado (ver ACS-01). Tem entrada no histórico do navegador como tela interna (ACS-11). Props: `API_URL` e `onBack`.

**Dados e API.** Nenhuma chamada além de REL-02.

**Pontos de atenção.** Visual próprio e inconsistente com o resto: estilos inline, fonte `Arial`, fundo `#f4f6fb`, sem o cabeçalho do painel. Não há abas, sem busca por evento, sem paginação.

---

## REL-02 · Carga das sessões (`GET /sessions`)

**O que faz.** Ao montar, `loadSessions` (`ReportPage.jsx:8-17`) faz `fetch(`${API_URL}/sessions`)` e guarda o JSON em `sessions`. O backend (`routes/sessions.py:191-219`, `require_admin`) devolve **todas** as linhas de `course_sessions` (sem paginação nem filtro de evento/curso ativo), cada uma com: `id`, `student_id`, `student_name` (nome do aluno, ou o próprio `student_id` se o aluno não existir mais), `student_email` (vazio se não achar), `course_id` (código do curso), `status`, `completed`, `session_time`, `score_raw`, `started_at`, `updated_at`, `completed_at`, `suspend_data`, `lesson_location`.

**Objetivo aparente.** Fonte única de dados da tela; o filtro e as métricas são todos calculados no navegador (inferido).

**Regras e validações.**
- A rota **não** devolve `ended_at` (campo existe no modelo `CourseSession`), o que afeta a coluna "Fim" (REL-05).
- Não há tratamento de erro nem estado de carregamento: se a API responder 401/403, `data` não será lista e `sessions.filter` quebra a tela (o 401 também dispara o retorno ao login pelo fetch global, ver ACS-12).
- Inclui alunos desativados (a tabela `students` mantém o registro) e cursos arquivados, pois lê direto de `course_sessions`.

**Dados e API.** `GET /sessions` (só admin). Tabelas `course_sessions` e `students`.

**Pontos de atenção.** O payload inclui `suspend_data` (até 5000 caracteres por sessão) e `lesson_location` mesmo sem uso na tela: a resposta cresce com o histórico e é carregada inteira. Uma reimplementação deve decidir se pagina, filtra no servidor e omite esses campos.

---

## REL-03 · Cartões de resumo

**O que faz.** Três cartões (`SummaryCard`) acima dos filtros (`ReportPage.jsx:~67-77`, `153-160`):
- **"Sessões totais"** = `sessions.length` (sem aplicar filtros).
- **"Conclusões"** = número de sessões com `status === "passed"`.
- **"Em andamento"** = número de sessões com `!session.completed`.

**Objetivo aparente.** Indicadores rápidos do volume de atividade (inferido).

**Regras e validações.**
- A contagem é de **sessões**, não de alunos ou de pessoas únicas; um aluno com 3 tentativas conta 3 vezes.
- "Conclusões" considera só `passed` (aprovado); o status `completed` do SCORM sem aprovação não entra. "Em andamento" usa o booleano `completed`, que é um critério diferente do status; a soma dos dois cartões não fecha com o total.
- Os cartões **não** reagem aos filtros da tela.

**Dados e API.** Derivados de REL-02.

**Pontos de atenção.** A definição "aprovação = `status === "passed"`" é a mesma de `GET /progress/...` (`completed = any(status == "passed")`), logo é a regra oficial de conclusão do sistema.

---

## REL-04 · Filtros

**O que faz.** Três controles (`ReportPage.jsx:~162-195`), combinados com E lógico:
- Campo texto, placeholder **"Filtrar por aluno"**: procura (sem diferenciar maiúsculas) dentro de `"<student_name> <student_email>"`.
- Campo texto, placeholder **"Filtrar por curso"**: procura em `course_id` (o **código** do curso, não o título).
- Lista **"Todos os status"** com opções: "Em andamento" (`incomplete`), "Concluído" (`completed`), "Aprovado" (`passed`), "Reprovado" (`failed`).

**Objetivo aparente.** Localizar rapidamente sessões de uma pessoa, curso ou situação (inferido).

**Regras e validações.** Particularidade do código (`ReportPage.jsx:~79-103`): escolher **"Concluído"** (`completed`) filtra sessões com `status === "passed"`, e **"Aprovado"** (`passed`) também filtra `status === "passed"`. Ou seja, as duas opções dão o mesmo resultado e **não existe filtro para o status SCORM `completed`** real; "Em andamento" filtra `status === "incomplete"` e "Reprovado" filtra `status === "failed"`. `not_attempted` e `completed` não têm filtro próprio.

**Dados e API.** Local (sem chamada).

**Pontos de atenção.** Filtro por evento, por data, por turma e por nota **não existem**. O filtro de curso por código exige que o admin conheça o código.

---

## REL-05 · Tabela de sessões

**O que faz.** Tabela com colunas **Nome**, **E-mail**, **Curso** (código), **Status**, **Concluiu**, **Tempo**, **Início**, **Fim**, ordenada por `started_at` decrescente (mais recente primeiro). Linhas: `ReportPage.jsx:~196-243`.

**Objetivo aparente.** Lista de tentativas detalhada (inferido).

**Regras e validações.**
- **Status** via `formatStatus`: `completed` -> "Concluído", `passed` -> "Aprovado", `incomplete` -> "Em andamento", `failed` -> "Reprovado", `not_attempted` -> "Não iniciado"; outro valor aparece cru; vazio -> "-".
- **Concluiu**: "Sim" se `completed` for verdadeiro, senão "Não".
- **Tempo** via `formatSessionTime`: converte `HH:MM:SS(.cc)` em `"Xh Ymin Zs"` omitindo zeros, `"0s"` quando tudo é zero, devolve o texto original se não tiver 3 partes, "-" se vazio.
- **Início/Fim** via `formatDate`: `dd/mm/aaaa hh:mm` em pt-BR; "-" se vazio.
- A coluna **Fim** lê `session.ended_at`, que `GET /sessions` não envia (REL-02): ela aparece sempre como "-" no estado atual. A informação de conclusão (`completed_at`) é devolvida mas não exibida na tabela (só no CSV, REL-06). A nota (`score_raw`) também é devolvida e **não é exibida**.
- Datas são strings UTC sem fuso gravadas pelo servidor; o navegador as interpreta como horário local (não há sufixo "Z" neste endpoint, diferente de `/progress`).

**Dados e API.** Derivados de REL-02.

**Pontos de atenção.** Quem comparar com um relatório novo deve notar: sem nota, sem título do curso, sem evento, sem tempo total por aluno, sem agrupamento por aluno.

---

## REL-06 · Exportação "Exportar concluídos" (CSV)

**O que faz.** Botão **"Exportar concluídos"** (`exportCompletedCSV`, `ReportPage.jsx:~105-132`). Gera no navegador, via `Blob`, o arquivo **`aprovados.csv`** com cabeçalho `Nome, E-mail, Curso, Status, Tempo, Início, Conclusão` e uma linha por sessão com `status === "passed"`.

**Objetivo aparente.** Entregar a lista de aprovados (para certificados ou controle) (inferido do nome do arquivo e dos campos).

**Regras e validações.**
- Exporta **todas** as sessões aprovadas, **ignorando os filtros** da tela e a ordenação.
- Coluna "Conclusão" usa `completed_at` formatado; "Tempo" e "Status" usam os mesmos formatadores da tabela.
- Todos os campos entre aspas duplas, aspas internas duplicadas, valores nulos viram "-", separador vírgula, quebra `\r\n`. `type: "text/csv;charset=utf-8;"`. **Sem BOM**: no Excel em português os acentos podem sair errados.
- Sessões repetidas do mesmo aluno/curso (várias aprovações) geram várias linhas.

**Dados e API.** Local; nenhuma rota de exportação existe no backend (o relatório de presença tem rota própria, ver arquivo 02).

**Pontos de atenção.** Não existe exportação do relatório filtrado nem de outras visões (alunos, cursos, acessos). Isso é uma capacidade **do relatório do professor**, e não das abas do painel.

---

## CAT-01 · Catálogo público de cursos (`GET /catalog`, `GET /catalog/last-update`)

**O que faz.** Duas rotas **públicas** com CORS aberto (`Access-Control-Allow-Origin: *`, métodos `GET, OPTIONS`) em `backend/routes/catalog.py:74-118`:
- `GET /catalog`: `{updated_at, courses: [...]}` com todos os cursos `active == True` (ordem: criação decrescente), excluindo cursos de evento arquivado/inativo. Cada item: `event` (nome do evento ou `null`), `title`, `tool`, `added_at` (data ISO), `duration_hours`, `url`, `status`, `thumbnail_url`, `short_description`.
- `GET /catalog/last-update`: apenas `{updated_at}`.
- `OPTIONS` para as duas rotas devolvem 204.

**Objetivo aparente.** Alimentar um site externo (vitrine/portal) com os cursos disponíveis, e permitir que ele saiba se precisa recarregar (inferido; o código chama de "catálogo público" e "consumido por qualquer site").

**Regras e validações.**
- `updated_at` vem de `CatalogState` (linha `id=1`), formatado em ISO-8601 com fuso `-03:00` (America/Sao_Paulo). Criado sob demanda se não existir.
- `url`: `catalog_url` do curso, ou, se vazio, `PUBLIC_APP_URL` (padrão `https://lms.iaclube.help`) + `/<slug do evento>` (se houver) + `/<course_code>`.
- `status`: `catalog_status` do curso ou `active`/`completed` conforme `active`; valores fora de `{"active","coming_soon","completed"}` viram `active`.
- Qualquer mudança de curso chama `touch_catalog(db)` (`catalog_utils.py:~19`), na mesma transação, para avançar `updated_at`: criar, editar, arquivar curso, publicar/substituir pacote.

**Dados e API.** Tabelas `courses`, `events`, `catalog_state`. Sem tela no painel atual (consumo por sites externos); a edição dos campos é feita na aba Cursos (CAT-02).

**Pontos de atenção.** Não há autenticação: nunca incluir dado de aluno ou e-mail aqui. Reimplementar o painel não pode esquecer de chamar `touch_catalog` ao editar cursos, senão o catálogo externo não atualiza.

---

## CAT-02 · Campos de catálogo do curso (edição na aba Cursos)

**O que faz.** O `Course` tem campos exclusivos do catálogo, gravados pelas rotas de curso (formulário na aba Cursos, detalhado no arquivo 01): `tool` (texto), `duration_hours` (inteiro), `catalog_url` (link, 500 caracteres), `thumbnail_url` (500), `short_description` (500), `catalog_status` (`active`, `coming_soon` ou `completed`), além de `passing_score` (padrão 80) e `color_primary`.

**Objetivo aparente.** Enriquecer cursos antigos "aos poucos pelo admin" (comentário em `models.py`) para a vitrine pública e para o cartão do aluno.

**Regras e validações.** `routes/courses.py`: `catalog_status` inválido -> `{"success": False, "message": "Status de catálogo inválido."}`; `passing_score` fora de 0 a 100 -> "A nota mínima deve ficar entre 0 e 100."; `duration_hours` negativo -> "A carga horária não pode ser negativa."; ao editar, campos `None` são ignorados (não limpam valor); `event_id = 0` desvincula do evento; mudar o evento de um curso com matrículas, sessões ou partes de frequência -> 409 "Curso possui matrículas, sessões ou partes vinculadas; não altere seu evento.".

**Dados e API.** `POST /courses/upload` (campos como `Form`), `PUT /courses/{course_code}` (JSON), `POST /courses` (JSON, CAT-08), `GET /courses`. Migrações: `migrate_add_catalog_fields.py`, `migrate_add_quiz_scores.py`, `migrate_add_course_color.py` (OPS-01).

**Pontos de atenção.** O arquivo 01 cobre a interface; aqui fica o vínculo com o catálogo: toda gravação deve chamar `touch_catalog`.

---

## CAT-03 · Lista de cursos do aluno com etiquetas (`GET /courses/public`)

**O que faz.** Rota usada pelo Dashboard (aba "Todos os cursos" e home do IAClube, `Dashboard.jsx:~227`) em `routes/courses.py:260`. Para o admin, devolve os cursos do ambiente **escolhido** no token (evento ou plataforma padrão) e o objeto `event` correspondente.

**Objetivo aparente.** Mostrar o catálogo do ambiente atual com cartões ricos (inferido).

**Regras e validações.**
- Admin pode passar qualquer `email`; aluno só o próprio (403 "Você não tem acesso aos cursos de outra pessoa.").
- Filtra `Course.active == True` e `event_id == active_event_id` (ou `event_id IS NULL` na plataforma padrão).
- Cada curso devolve `id, title, course_code, scorm_path, active, event_id, color_primary, passing_score, tool, duration_hours, thumbnail_url, short_description` e listas de nomes `tools`, `areas`, `profiles` (só entidades ativas, ordenadas sem diferenciar maiúsculas). `tools` cai para o texto `Course.tool` se não houver vínculo C1.
- Em desenvolvimento (não commitado): `areas` e `profiles` passam a ser herdados das **trilhas ativas** em que o curso aparece (`load_track_labels_for_courses`), e curso fora de trilha mantém os vínculos próprios.

**Dados e API.** `GET /courses/public?email=...` (logado), `load_course_catalog_labels` em `catalog_utils.py`. Tabelas `courses`, `course_tools`, `course_areas`, `course_profiles`, `tools`, `knowledge_areas`, `learning_profiles`.

**Pontos de atenção.** Não existe tela para o admin gerenciar `tools/areas/profiles` de um curso (CAT-05).

---

## CAT-04 · Trilhas de aprendizagem (`GET /tracks`, leitura apenas)

**O que faz.** `GET /tracks` (`backend/routes/tracks.py:29`, `get_current_user`) lista as trilhas ativas que têm ao menos um curso contável. Resposta: `{"tracks": [{id, code, name, courses_count, areas, profiles}]}`, ordenada por nome. Consumida pelo Dashboard (`Dashboard.jsx:~248`, "Todas as trilhas"). Em desenvolvimento (não commitado) acrescenta `area` (nome da área única da trilha, `tracks.area_id`).

**Objetivo aparente.** Exibir trilhas ao aluno; para o admin é só a mesma visão.

**Regras e validações.** Em sessão de evento (aluno **ou** admin) devolve `{"tracks": []}`. Contagem considera cursos `active`, `archived_at IS NULL` e `event_id IS NULL`. Trilha com contagem 0 não aparece. `areas` são as áreas ativas dos cursos contados; `profiles` são os perfis ativos da trilha.

**Dados e API.** Tabelas `tracks`, `track_courses` (com `position` única por trilha), `track_profiles`, `courses`, `course_areas`, `knowledge_areas`, `learning_profiles`. **Não há rota nem tela para criar, editar, ordenar ou excluir trilhas** (sem tela no painel atual; as trilhas entram só pelo importador C1, CAT-06).

**Pontos de atenção.** Uma versão nova do admin que ofereça "gerenciar trilhas" estaria criando uma capacidade que hoje só existe como carga por script. Também não existe rota de detalhe de trilha no backend (o comentário do código menciona uma tela de detalhe "da trilha" que não foi encontrada no backend).

---

## CAT-05 · Entidades do catálogo de aprendizagem C1 (sem tela)

**O que faz.** Modelo de dados C1 em `backend/models.py`: `Tool` (`tools`), `Track` (`tracks`), `LearningProfile` (`learning_profiles`), `KnowledgeArea` (`knowledge_areas`), cada uma com `id`, `code` único, `name`, `active`; e vínculos `course_tools`, `track_courses` (com `position`), `course_areas`, `course_profiles`, `track_profiles` e `student_learning_profiles` (perfil de aprendizagem de cada aluno), mais `catalog_state`.

**Objetivo aparente.** Organizar o catálogo por ferramenta, área, perfil e trilha, para filtros e cartões (inferido).

**Regras e validações.** `CHECK` de `code` (1 a 100 caracteres) e `name` (até 255). Em desenvolvimento (não commitado): `tracks.area_id` e `learning_profiles.area_id` (chave estrangeira para `knowledge_areas`, `ON DELETE RESTRICT`, opcional), preenchidos por `migrate_add_track_area.py` a partir do arquivo `areas.json` da raiz.

**Dados e API.** Nenhuma rota de escrita. Leitura indireta em `GET /courses/public`, `GET /tracks` e `GET /catalog/filters` (CAT-07). A tabela `student_learning_profiles` não é lida por nenhuma rota atual (não encontrado uso fora do modelo, da migração e do importador).

**Pontos de atenção.** Toda manutenção dessas entidades hoje é por JSON + script (CAT-06). **Sem tela no painel atual.**

---

## CAT-06 · Importador aditivo do catálogo C1 (`backend/c1_importer.py`)

**O que faz.** Script de linha de comando que lê um JSON versionado (`"version": 1`) e insere ferramentas, trilhas, perfis, áreas e vínculos no SQLite. **Prévia por padrão**; só grava com `--apply`.

**Objetivo aparente.** Carga e atualização controlada do catálogo sem interface (inferido do cabeçalho: "Importacao aditiva C1... a pre-visualizacao e o padrao").

**Regras e validações.**
- Uso: `python c1_importer.py --database <caminho absoluto do .db> --input <arquivo.json> [--apply]`.
- JSON: raiz só com `version`, entidades `tools`, `tracks`, `learning_profiles`, `knowledge_areas` (cada item com `code`, `name`, opcional `active` booleano) e relações `course_tools`, `track_courses`, `course_areas`, `course_profiles`, `track_profiles`, `student_learning_profiles` (referenciando por `*_code`/`student_code`).
- Recusa: chave JSON duplicada, campo desconhecido, texto vazio/com espaços nas pontas/longo demais/com caracteres de controle, código duplicado na entrada, banco que não seja caminho absoluto de arquivo existente, link simbólico ou com hardlinks, esquema C1 incompatível, `PRAGMA integrity_check` diferente de `ok`.
- Aditivo: se um código já existe com nome ou `active` diferente, falha (não atualiza). Executa em transação única `BEGIN IMMEDIATE`; sem `--apply` abre o banco em `mode=ro` e devolve só contagens (`counts` e `insert_plan`).
- Referencia `FECHAMENTO_C103.md` para o formato, arquivo que **não foi encontrado** no repositório durante esta leitura.
- Teste: `backend/tests/test_c1_importer.py`.

**Dados e API.** Sem rota. Tabelas C1 (CAT-05). **Sem tela no painel atual.**

**Pontos de atenção.** O importador não preenche `area_id` (a coluna é tratada por `migrate_add_track_area.py`); ele aceita a coluna extra no esquema. Rodar sempre após backup e com escritores parados (diretriz repetida nos docstrings das migrações).

---

## CAT-07 · Filtros Área/Perfil do catálogo (`GET /catalog/filters`) e áreas das trilhas (em desenvolvimento)

**O que faz.** Em `routes/catalog.py:162` (arquivo modificado e **não commitado**): `GET /catalog/filters` (logado) devolve `{"areas": [{"name"}], "profiles": [{"name", "area"}]}`, só entidades ativas, ordenadas por nome sem diferenciar maiúsculas; `area` é o nome da área do perfil ou `null`. Nenhuma tela do frontend a chama ainda (busca por `catalog/filters` em `src/` não encontrou uso).

**Objetivo aparente.** Alimentar os filtros "Área" e "Perfil" do catálogo do aluno (inferido do docstring: "Opções dos filtros Área e Perfil do catálogo do aluno").

**Regras e validações.** Requer sessão válida; uma consulta por tabela; só leitura.

**Dados e API.** `GET /catalog/filters`. `catalog_utils.load_track_labels_for_courses` (também não commitado) calcula áreas e perfis herdados de trilhas.

**Pontos de atenção.** Trabalho em andamento: confirmar com o dono se entra no escopo da comparação. Não é função do admin; foi listada por existir no backend.

---

## CAT-08 · Criar curso por JSON (`POST /courses`) (sem tela)

**O que faz.** `routes/courses.py:158` (`require_admin`) cria um curso **sem enviar pacote**, informando `scorm_path` diretamente (`CourseCreateRequest`: `title`, `course_code`, `scorm_path`, `event_id`, `color_primary`, `passing_score`, `tool`, `duration_hours`, `catalog_url`, `thumbnail_url`, `short_description`, `catalog_status`).

**Objetivo aparente.** Cadastrar cursos cujo conteúdo já está hospedado, ou via script/curl (inferido); a aba Cursos usa `POST /courses/upload` (SCO-01), não esta rota.

**Regras e validações.** `catalog_status` inválido -> `{"success": False, "message": "Status de catálogo inválido."}`; evento inexistente/inativo -> "Evento não encontrado ou inativo."; `course_code` com publicação pendente -> 409 "Curso possui publicação pendente."; código já usado (inclusive arquivado) -> 409 "Código de curso já utilizado, inclusive por curso arquivado. Use um código novo; o título pode se repetir."; `passing_score` padrão 80; chama `touch_catalog`; erro de integridade concorrente -> 409 "Conflito de cadastro. Verifique o código do curso e use um código novo.". **Não valida o formato do `course_code`** (a rota de upload valida com `validate_course_code`).

**Dados e API.** `POST /courses`. Tabela `courses`. **Sem tela no painel atual.**

**Pontos de atenção.** Se a versão nova do painel quiser "cadastrar curso por link externo", esta rota já existe, mas hoje ninguém a chama pela interface.

---

## SCO-01 · Publicação de curso novo (`POST /courses/upload`)

**O que faz.** Recebe um formulário multipart (`title`, `course_code`, `file` ZIP, `event_id`, `color_primary`, `passing_score` padrão 80, `tool`, `duration_hours`, `catalog_url`, `thumbnail_url`, `short_description`, `catalog_status` padrão `active`) e executa `prepare_package` + `publish_course` em thread separada (`routes/courses.py:78-121`). A interface é o formulário da aba Cursos (arquivo 01).

**Objetivo aparente.** Colocar um novo curso SCORM no ar com segurança (a descrição do pipeline está nas seções SCO-03 a SCO-05).

**Regras e validações.**
- Respostas de negócio com HTTP 200: `{"success": False, "message": ...}` para status de catálogo inválido, evento inativo, `InvalidPackage` (mensagem do erro) e `PublicationError`.
- `PublicationBusy` -> 409 (mensagem do erro, p.ex. "Curso possui publicação pendente; verificar recuperação."). `RecoveryRequired` ou erro SQL -> 503 "Publicação indisponível ou pendente de reconciliação. Consulte o journal SCORM.".
- Sucesso: `dict(result, message="Course uploaded successfully")` com `id, title, course_code, scorm_path, event_id, color_primary, passing_score, catalog_status, recovery_pending`.
- Falha se o código já existe: "Código de curso já cadastrado."; se a pasta FTP do código já existe para um curso novo: "Pasta FTP já existe para um novo curso; não será sobrescrita.".

**Dados e API.** `POST /courses/upload` (só admin). Tabelas `courses`, `scorm_publications`, `catalog_state`. FTP (`SCORM_FTP_*`).

**Pontos de atenção.** O `scorm_path` gravado é `SCORM_PUBLIC_BASE_URL` (padrão `https://lms.iaclube.help/scorm`) + `/<course_code>/<launcher do manifesto>`. A requisição é síncrona e longa (sobe todos os arquivos por FTP): a interface deve mostrar progresso/bloqueio e tratar timeout.

---

## SCO-02 · Substituição do arquivo de um curso (`POST /courses/{course_code}/replace-file`)

**O que faz.** Substitui o pacote de um curso existente mantendo código, vínculos, progresso, conclusões e presenças (`routes/courses.py:124-155`). Interface: botão de substituir arquivo na aba Cursos (arquivo 01).

**Objetivo aparente.** Corrigir o conteúdo do curso sem recriá-lo (inferido da mensagem de sucesso).

**Regras e validações.** Curso inexistente ou arquivado -> `{"success": False, "message": "Curso não encontrado ou arquivado."}`; mesmos erros 409/503 do upload (mensagem 503: "Substituição pendente de reconciliação. Consulte o journal SCORM."). Sucesso: `{"success": True, "recovery_pending": ..., "message": "Arquivo SCORM substituído. Progresso, conclusões e presenças foram preservados."}`. Atualiza `scorm_path` com o novo launcher e chama `touch_catalog`.

**Dados e API.** `POST /courses/{course_code}/replace-file` (só admin, multipart `file`). Tabelas `courses`, `scorm_publications`.

**Pontos de atenção.** A troca tem janela sem transação distribuída (documentado em `docs/SCORM_PUBLICACAO_RECUPERACAO.md`); alunos podem ver erro durante a troca. `recovery_pending: true` indica que o banco confirmou a versão mas a limpeza FTP não terminou (ver SCO-06).

---

## SCO-03 · Validação do pacote ZIP (`backend/scorm_package.py`)

**O que faz.** `prepare_package` grava o upload em arquivo temporário em blocos de 64 KB e `extract_package` valida **todas** as entradas antes de extrair em pasta nova.

**Objetivo aparente.** Impedir ZIP malicioso ou malformado (zip bomb, path traversal, executáveis) e garantir pacote SCORM íntegro.

**Regras e validações (mensagens exatas de `InvalidPackage`).**
- Tamanho: `SCORM_MAX_UPLOAD_BYTES` (padrão 100 MiB) -> "ZIP excede o limite de upload."; entradas: `SCORM_MAX_ENTRIES` (10000) -> "ZIP excede o limite de entradas."; por arquivo `SCORM_MAX_FILE_BYTES` (100 MiB), total extraído `SCORM_MAX_EXTRACTED_BYTES` (500 MiB), razão de expansão `SCORM_MAX_EXPANSION_RATIO` (200) -> "ZIP excede os limites de extração.".
- Caminho: "ZIP contém caminho inseguro." (barra invertida, `..`, caminho absoluto, `:`, nomes reservados do Windows `CON/PRN/AUX/NUL/COM1-9/LPT1-9`, caracteres `<>"|?*`, terminando em ponto ou espaço); "ZIP contém caminhos duplicados." (sem diferenciar maiúsculas); "ZIP contém link ou arquivo especial."; "ZIP criptografado não é aceito.".
- Extensões proibidas e arquivos ocultos: `.php .phtml .phar .cgi .asp .aspx .exe .sh .bat .cmd` ou qualquer segmento iniciado por `.` -> "ZIP contém arquivo não permitido.".
- Exatamente um `imsmanifest.xml` -> "ZIP deve conter exatamente um imsmanifest.xml."; ZIP corrompido -> "Envie um ZIP SCORM íntegro e compatível.".
- `validate_course_code`: regex `[A-Za-z0-9][A-Za-z0-9_-]{0,99}` -> "Código do curso inválido: use letras, números, _ ou -.".
- A raiz do pacote é a pasta do manifesto (o ZIP pode ter uma subpasta).

**Dados e API.** Sem tabela; usado por SCO-01 e SCO-02. Testes: `tests/test_scorm_package.py`.

**Pontos de atenção.** Mensagens de erro vão direto para a interface do admin; uma reimplementação deve preservá-las ou traduzi-las de forma equivalente.

---

## SCO-04 · Validação do manifesto SCORM (`backend/scorm_manifest.py`)

**O que faz.** `validate_manifest` lê `imsmanifest.xml` com `defusedxml` (sem DTD, entidades ou recursos externos) e devolve `ManifestInfo(version, launcher)`.

**Objetivo aparente.** Aceitar apenas SCORM 1.2 ou 2004 válidos e descobrir o arquivo de entrada (launcher) para gravar em `scorm_path`.

**Regras e validações (`InvalidManifest`).** Limite `SCORM_MAX_MANIFEST_BYTES` (2 MiB) -> "Manifesto excede o limite de tamanho."; vazio -> "imsmanifest.xml está vazio."; XML inválido ou com DTD/entidades -> "Manifesto XML inválido ou contém DTD/entidades não permitidas."; precisa identificar SCORM 1.2 (`imscp_rootv1p1p2`) ou 2004 (`imscp_v1p1`) com `identifier` -> "Manifesto deve identificar um pacote SCORM 1.2 ou 2004."; precisa de `organizations` e `resources`; identificadores de recurso ausentes/duplicados; dependências existentes; referências devem ser locais e dentro da raiz ("Referência SCORM deve apontar para arquivo local.", "Referência SCORM contém caminho inseguro.", "Referência SCORM sai da raiz do pacote.", "Arquivo referenciado pelo manifesto não encontrado."); `xml:base` seguro; recursos de aprendizagem com `type="webcontent"` e `scormType` `sco` ou `asset`; a organização padrão precisa ter um SCO local executável ("Organização padrão não contém SCO local executável.").

**Dados e API.** Sem tabela. Testes: `tests/test_scorm_manifest.py`.

**Pontos de atenção.** O launcher escolhido é o primeiro SCO da organização padrão; pacotes com vários SCOs abrem só o primeiro.

---

## SCO-05 · Publicação recuperável por FTP com journal (`backend/scorm_publication.py`)

**O que faz.** `publish_course(root, code, metadata=None)` publica o conteúdo no FTP (`SCORM_FTP_HOST/PORT/USER/BASE_DIR/TLS`; defaults legados `147.93.37.72`, `/public_html/scorm`, TLS desligado) com um **journal** na tabela `scorm_publications` (`course_code` PK, `token`, `state` `pending|committed`, `target_key`, `had_previous`).

**Objetivo aparente.** Atomicidade possível sem transação distribuída: nunca perder a versão anterior e permitir recuperar uma publicação interrompida.

**Regras e validações.**
1. Valida código e manifesto; grava intenção `pending` (a PK impede duas publicações simultâneas do mesmo curso: `PublicationBusy`).
2. Descobre se havia versão anterior (`had_previous`); curso novo com pasta existente é recusado.
3. Envia para `.stage-<code>-<token>` com marcador `.iaclube-publication`, confere a lista de arquivos e relê cada arquivo comparando SHA-256.
4. Testa renomeação de diretório (stage -> probe -> stage), move final -> `.backup-...` (se havia) e stage -> final; confirma identidade pelo marcador.
5. Numa **única transação SQL**: cria/atualiza `Course` (`scorm_path`, `updated_at`), `touch_catalog` e marca `committed`.
6. Reconcilia e limpa backup/stage; se a limpeza falhar após o commit, devolve sucesso com `recovery_pending: true` e mantém o journal.
- Falha em qualquer ponto chama `recover_publication` automaticamente; resultado diferente de `finalized` gera `PublicationError("Publicação cancelada; estado anterior recuperado.")` ou `RecoveryRequired("Publicação pendente de reconciliação; preserve staging/backup e consulte o journal.")`.
- A configuração do destino (`target_key`) é fingerprint de host/porta/usuário/base/TLS; mudar o destino com operação pendente bloqueia a recuperação ("Configuração FTP difere do destino registrado.").
- Também rechecagens finais: evento do curso ainda ativo ("Evento não encontrado ou inativo durante a publicação.", "Evento do curso foi arquivado durante a publicação.").

**Dados e API.** Chamado por SCO-01/SCO-02. Tabelas `scorm_publications`, `courses`, `catalog_state`. Testes: `test_scorm_publication*.py`, `test_scorm_ftp_*.py`, workers de queda em `tests/publication_crash_worker.py`.

**Pontos de atenção.** O gateway SCORM nega entrega de curso com journal não `committed` (`authorize_grant`). Em `routes/courses.py` há constantes e auxiliares legados (`FTP_HOST`, `FTP_USER`, `FTP_BASE_DIR`, `upload_dir_ftp`, `remove_dir_ftp`) que o fluxo atual não usa: `DELETE /courses/{code}` **só arquiva** no banco e não apaga arquivos do FTP.

---

## SCO-06 · Recuperação manual de publicação (`recover_scorm_publication.py`) (sem tela)

**O que faz.** Script de operador: `python recover_scorm_publication.py --course <codigo> [--apply]`. Sem `--apply` apenas imprime o estado (`nothing_pending` ou `<codigo>: <state>; ação não executada`). Com `--apply` chama `recover_publication` (idempotente) e imprime `nothing_pending`, `finalized` ou `rolled_back`.

**Objetivo aparente.** Reconciliar BD e FTP após queda no meio de uma publicação ("Executar somente com escritores de cursos parados").

**Regras e validações.** Tabela de recuperação por estado (resumo de `docs/SCORM_PUBLICACAO_RECUPERACAO.md`): `committed` -> confirma a versão final e remove o backup; `pending` com backup -> move a versão nova para `.failed-...` e restaura o backup; `pending` sem backup e `had_previous=false` -> remove a versão nova identificada; situações ambíguas levantam `RecoveryRequired` e preservam tudo.

**Dados e API.** Sem rota HTTP. **Sem tela no painel atual** (um 503 do upload manda "consultar o journal SCORM", mas o painel não oferece ação de recuperação).

**Pontos de atenção.** Capacidade que não pode ser perdida: quem opera o painel depende deste script quando o upload retorna 503.

---

## SCO-07 · Listagem FTP segura (`backend/ftp_storage.py`)

**O que faz.** `list_directory(ftp, path)` devolve `{nome: "file"|"dir"}` com MLSD; se o servidor não suporta MLSD, usa `LIST -a` somente em servidores Unix reconhecidos (`SYST` "215 UNIX"); qualquer ambiguidade (links, tipos especiais, nomes inseguros, duplicados) levanta `UnsafeListing`.

**Objetivo aparente.** Impedir que a limpeza ou a verificação do publicador interprete mal um erro de FTP como "pasta ausente" e apague ou sobrescreva dados.

**Regras e validações.** Caminho deve ser absoluto, sem `..`, `\`, caracteres de controle. Erro 550 não é tratado como ausência. Testes: `tests/test_ftp_storage.py`, `tests/ftp_legacy_fixtures.py`.

**Dados e API.** Sem rota. Usado por `Remote.listing` (SCO-05).

**Pontos de atenção.** Infraestrutura sem tela; mudar de servidor FTP exige revalidar este módulo.

---

## SCO-08 · Concessão de acesso ao conteúdo (`POST /scorm/launches` e `/revoke`)

**O que faz.** `backend/routes/scorm_access.py`: o player do LMS pede, antes de abrir um curso, uma **concessão** (`ScormContentGrant`) para a sessão (`session_id`). A resposta traz `grant_id`, `course_code`, `expires_at`, `player_origin`, `src` (`<origem>/bootstrap?ticket=...`) e `launch_url`. `POST /scorm/launches/{grant_id}/revoke` revoga (grava `revoked_at`). O frontend chama em `App.jsx:~700-710` e revoga ao sair.

**Objetivo aparente.** Servir o conteúdo SCORM de uma origem isolada, com ticket de uso único e cookie, em vez de arquivos públicos (inferido de `docs/SCORM_GATEWAY_PRIVADO.md`).

**Regras e validações.**
- Habilitado por `SCORM_CONTENT_ENABLED=1`; senão 503 "Gateway SCORM desabilitado."; configuração inválida -> 503 "Configuração do gateway SCORM inválida.".
- Exige `Origin` igual ao do LMS (`SCORM_CONTENT_LMS_ORIGIN`) e token com expiração; qualquer falha -> 403 "Acesso SCORM não autorizado.".
- A sessão precisa pertencer ao usuário do token (**o admin também só abre as próprias sessões**: "Administrar outro aluno não concede acesso aos seus arquivos privados.").
- Concessão: `ticket_expires_at` = 30 s, `expires_at` = menor entre TTL (`SCORM_CONTENT_TTL_SECONDS`, 60 a 28800, padrão 3600) e expiração do token; guarda `auth_version`, `auth_epoch` (HMAC derivado de `AUTH_SECRET`) e `active_event_id`.
- Revogar concessão de outra pessoa -> 404 "Lançamento não encontrado.".
- Cabeçalho `Cache-Control: no-store`.

**Dados e API.** Tabela `scorm_content_grants` (migração `migrate_add_scorm_content_grants.py`). Variáveis: `SCORM_CONTENT_ENABLED`, `SCORM_CONTENT_BASE_ORIGIN`, `SCORM_CONTENT_LMS_ORIGIN`, `SCORM_PRIVATE_ROOT`, `SCORM_PLAYER_BUILD_ROOT`, `SCORM_CONTENT_TTL_SECONDS`.

**Pontos de atenção.** Mecanismo de leitura de curso para qualquer usuário, não só admin; entra aqui porque a publicação (SCO-05, que grava no FTP público) e o gateway (que lê de `SCORM_PRIVATE_ROOT`) são dois caminhos de hospedagem que a versão nova do admin precisa considerar. Não foi encontrado, neste recorte, código que copie do FTP para `SCORM_PRIVATE_ROOT` (a publicação atual grava somente no FTP).

---

## SCO-09 · Gateway privado de conteúdo (`scorm_content.py`, `scorm_content_app.py`)

**O que faz.** Serviço ASGI **separado** (`scorm_content_app:app`, "nunca montar no LMS/API") que serve os arquivos do curso e o player em um host exclusivo por concessão (`<grant_id>.<SCORM_CONTENT_BASE_ORIGIN>`). Fluxo: `GET /bootstrap?ticket=...` troca o ticket (uso único) por cookie `__Host-scorm_access` e redireciona para `/scorm-player.html`; demais arquivos exigem cookie, cabeçalho `Sec-Fetch-Site: same-origin` (exceto o primeiro carregamento do iframe), `Origin` permitido e caminho dentro de `scorm/<course_code>/`.

**Objetivo aparente.** Isolar o conteúdo SCORM do LMS (cookies, `localStorage`) e impedir acesso sem sessão (inferido).

**Regras e validações.** `authorize_grant` revalida a cada arquivo: concessão não revogada/expirada, `auth_epoch` atual, publicação em estado `committed`, aluno ativo e com `auth_token_version` igual, sessão ainda sem `ended_at`, e vínculo/matrícula (admin dispensa e-mail verificado e matrícula, mas curso e aluno devem estar ativos). `safe_file` bloqueia `..`, ocultos, links simbólicos e fora da raiz. Cabeçalhos: `Cache-Control: private, no-store`, `Content-Security-Policy: frame-ancestors ...`, `Cross-Origin-Resource-Policy: same-origin`, `X-Content-Type-Options: nosniff`. Origem base nunca pode ser `lms.iaclube.help` ou `api.iaclube.help`, IP ou o mesmo host do LMS.

**Dados e API.** Sem rota admin. Documentos: `docs/SCORM_GATEWAY_PRIVADO.md`, `docs/SCORM_ISOLAMENTO.md`, exemplos em `docs/infra/` (nginx, Apache, `.htaccess` da Hostinger). Testes: `tests/test_scorm_content.py`.

**Pontos de atenção.** O frontend também tem modo "player isolado" sem gateway (`VITE_SCORM_PLAYER_ORIGIN`) e modo legado com injeção de `API` no iframe (`utils/scormIsolation.js`); o painel admin não configura nada disso (operador, por variáveis).

---

## SCO-10 · Conteúdo SCORM estático legado (`public/scorm/`)

**O que faz.** Pasta de conteúdo publicado diretamente no frontend: `public/scorm/` com `curso`, `curso2`, `curso3`, `curso_004`, `curso_005`, `curso_006`, `mat1`, `teste2`, `teste3`, e `public/.htaccess` para que as URLs `/scorm/...` ignorem o fallback do React.

**Objetivo aparente.** Origem antiga/manual de cursos, hoje substituída pela publicação por FTP (inferido).

**Regras e validações.** Segundo `AGENTS.md`, não alterar pacotes nem `.htaccess` sem cuidado. O painel não lista nem edita esses arquivos: o que existe em `courses.scorm_path` determina o que aparece.

**Dados e API.** Nenhuma. **Sem tela no painel atual.**

**Pontos de atenção.** Cursos antigos podem ter `scorm_path` apontando para essas pastas; "substituir arquivo" para esses cursos grava no FTP e muda o `scorm_path`.

---

## OPS-01 · Scripts de migração e manutenção do banco (`backend/migrate_*.py`)

**O que faz.** Ao todo 17 scripts de linha de comando, executados manualmente a partir de `backend/` (o schema não é criado automaticamente em produção, `AUTO_CREATE_SCHEMA` só para desenvolvimento). **Sem tela no painel atual.**

**Objetivo aparente.** Evoluir o schema SQLite de forma explícita, idempotente e revisável (AGENTS.md: "Database changes use one-off backend/migrate_*.py scripts").

**Regras e validações.** Quase todos são idempotentes (`IF NOT EXISTS`/checagem de coluna). Os dois mais rígidos (`migrate_c1_02.py` e `migrate_add_track_area.py`) exigem `--database` com caminho absoluto de arquivo existente, `--confirm-target` repetindo o caminho, backup prévio e escritores parados.

| Script | Propósito |
|---|---|
| `migrate_add_event_id.py` | Adiciona `courses.event_id` (vincula curso a evento; rodar uma vez no VPS antes do deploy). |
| `migrate_add_event_slug.py` | Adiciona `events.slug` e índice único `ix_events_slug` (endereço público do evento). |
| `migrate_add_course_color.py` | Adiciona `courses.color_primary`. |
| `migrate_add_quiz_scores.py` | Adiciona `courses.passing_score` (padrão 80) e `course_sessions.score_raw`. |
| `migrate_add_catalog_fields.py` | Adiciona `courses.tool`, `duration_hours`, `catalog_url`, `thumbnail_url`, `short_description`, `catalog_status`, `updated_at` e cria `catalog_state`. |
| `migrate_refresh_catalog_urls.py` | Só marca o catálogo como atualizado (`touch_catalog`) após corrigir o formato dos links padrão. |
| `migrate_add_auth_security.py` | Adiciona `students.auth_token_version` (invalida tokens após troca de senha). |
| `migrate_add_password_reset_tokens.py` | Cria `password_reset_tokens` (recuperação de senha). |
| `migrate_add_email_verification.py` | Adiciona `students.email_verified_at`, índices e as tabelas de confirmação de e-mail e `event_memberships`; **não** marca contas antigas como verificadas nem cria vínculos retroativos. |
| `migrate_add_access_events.py` | Cria `access_events` (auditoria de login/ações com IP anonimizado por HMAC). |
| `migrate_add_registration_profiles.py` | Cria `registration_profiles` (perfil PF/PJ e aceites) preservando contas existentes. |
| `migrate_add_integrity_states.py` | Adiciona `active`/`archived_at`/`deactivated_at`/`revoked_at` a alunos, cursos, eventos, módulos e partes para arquivar em vez de apagar. |
| `migrate_add_event_branding.py` | Adiciona `events.icon_url`, `show_in_chooser` e cria `event_footer_logos` (marca do evento; semeia as três logos de rodapé legadas nos eventos que mostravam rodapé). |
| `migrate_add_scorm_publications.py` | Cria `scorm_publications` (journal de publicação; rodar antes de habilitar upload/replace). |
| `migrate_add_scorm_content_grants.py` | Cria `scorm_content_grants` (rodar antes de ativar o gateway). |
| `migrate_c1_02.py` | Migração C1-02-001: cria as 10 tabelas do catálogo C1 e `c1_schema_migrations`, em transação única, com destino explícito (`--database`, `--confirm-target`). |
| `migrate_add_track_area.py` (**não commitado**) | Adiciona `area_id` a `tracks` e `learning_profiles` e preenche a partir de `areas.json` (`--database`, `--confirm-target`, `--areas`). |

**Dados e API.** Nenhuma rota. Sem tela. Testes: `tests/test_migration_c102.py`.

**Pontos de atenção.** A ordem importa e algumas dependem do deploy (a nota em `migrate_add_event_id.py` manda rodar antes de reiniciar a API). Uma nova versão do admin que mude o schema deve seguir a regra do projeto de criar um script `migrate_*.py` próprio.

---

## OPS-02 · Rotas administrativas sem tela no painel atual

**O que faz.** Endpoints que um admin pode chamar com token (script, curl, Swagger) mas que o frontend não usa:

| Rota | Quem | O que faz | Estado |
|---|---|---|---|
| `POST /courses` (JSON) | Só admin | Cria curso informando `scorm_path` (CAT-08) | sem tela no painel atual |
| `GET /classes/{class_id}/students` | Só admin | Lista os alunos de uma turma com dados (a aba Turmas usa `student-codes`) | sem tela no painel atual |
| `GET /sessions` (uso só pelo relatório) | Só admin | Tem tela, mas não é aba do painel (REL-02) | tela própria |
| `POST /auth/change-email` | Logado | Alterar o próprio e-mail com senha e confirmação por link | nenhuma tela encontrada no frontend |
| `GET /catalog`, `GET /catalog/last-update` | Público | Catálogo para sites externos (CAT-01) | sem tela interna |
| `GET /` | Público | Mensagem `{"message": "SCORM Monitor API running"}` | sem tela |
| `GET /catalog/filters` (**não commitada**) | Logado | Filtros do catálogo (CAT-07) | sem tela ainda |

**Objetivo aparente.** Capacidades de apoio, legadas ou preparadas para telas futuras (inferido).

**Regras e validações.** Segue os guardas de ACS-03. `GET /classes/{id}/students` não foi encontrado em uso por `AdminPage.jsx`; a tela consulta apenas `/classes/{id}/student-codes` (l.~350) e `POST /classes/{id}/students`.

**Dados e API.** Ver ACS-17 para método, caminho e autorização.

**Pontos de atenção.** Antes de descartar qualquer item, confirmar com o dono se algum script externo o usa.

---

## OPS-03 · Modo homologação (`staging_main.py`, `staging_config.py`)

**O que faz.** Ponto de entrada separado para testar sem tocar produção: iniciar por `staging_main:app` (nunca `main:app`). `LMS_STAGING_MODE=1` em `main.py` aborta com "Homologacao deve iniciar por staging_main:app, nao main:app." se a configuração não foi validada. `staging_config.validate()` falha de forma fechada, exigindo, entre outras, `LMS_STAGING_MODE=1`, `PYTHON_DOTENV_DISABLED=1`, `LMS_STAGING_ROOT`, `DATABASE_URL` apontando para o banco da pasta de homologação, `AUTH_SECRET`, `IP_HASH_SECRET`, `ADMIN_EMAILS`, `SCORM_FTP_*`, `FTP_PASSWORD` e o arquivo marcador `IACLUBE isolated staging v1`; `main.py` usa `LMS_STAGING_ORIGIN` como única origem CORS nesse modo.

**Objetivo aparente.** Impedir upload, FTP e banco de produção em testes ("não testar upload com destino de produção", `.env.example`).

**Regras e validações.** `scorm_content_app.py` também valida a homologação antes de importar o banco. Roteiro: `docs/ROTEIRO_OPERACIONAL_HOMOLOGACAO.md`, `docs/homologacao.env.example`. Testes: `tests/test_staging_c009.py`.

**Dados e API.** Sem rota. Sem tela.

**Pontos de atenção.** Não é funcionalidade de interface; manter intacto ao trocar de painel.

---

## OPS-04 · Auditoria de acessos, retenção e envio de e-mail (apoio ao admin)

**O que faz.** Infra que alimenta telas do admin e fluxos de conta, sem tela própria:
- `backend/privacy.py`: `record_access_event` grava em `access_events` tipo, sucesso, aluno, evento, rota e IP anonimizado (HMAC com `IP_HASH_SECRET`; `X-Forwarded-For` só se `TRUST_PROXY_HEADERS` verdadeiro); `prune_expired_access_events` apaga eventos mais antigos que `ACCESS_LOG_RETENTION_DAYS` (padrão 180). A leitura é a aba "Acessos e perfis" (arquivo 03).
- `backend/email_service.py`: envio opcional por Gmail API (`EMAIL_PROVIDER`, `EMAIL_SENDER`, `GMAIL_*`, `PUBLIC_APP_URL`) usado em confirmação de e-mail e recuperação de senha. O admin não dispara e-mails por tela.
- `backend/event_images.py`: validação e envio por FTP das imagens do evento (logo, ícone, logos de apoio); a interface é a aba Eventos (arquivo 03).

**Objetivo aparente.** Auditoria sem guardar IP real e e-mails transacionais sem travar o fluxo se o provedor falhar (inferido).

**Regras e validações.** Variáveis em `backend/.env.example`. Testes: `test_email_delivery_diagnostics.py`, `test_event_images.py`.

**Dados e API.** `access_events`, `students`, `password_reset_tokens`, `email_verification_tokens`.

**Pontos de atenção.** O painel de acessos só mostra dados dos últimos `ACCESS_LOG_RETENTION_DAYS` dias.

---

## Itens menores

- **Teste de rotas de trilhas:** `backend/tests/test_tracks_route.py`; **catálogo público:** `test_public_courses_catalog.py`; **ambientes:** `test_environments.py`.
- **Documentação operacional existente:** `docs/GUIA_OPERACIONAL_LMS.md`, `docs/ARQUITETURA_EXECUCAO_LOCAL.md`, `docs/PLANO_EXECUCAO_C0_C1.md`, `docs/SCORM_PUBLICACAO_RECUPERACAO.md`, `docs/SCORM_GATEWAY_PRIVADO.md`, `docs/SCORM_ISOLAMENTO.md` e `docs/evidencias/`.
- **Constantes legadas em `routes/courses.py`:** `FTP_HOST`, `FTP_USER`, `FTP_PASS` (de `FTP_PASSWORD`), `FTP_BASE_DIR`, `PUBLIC_BASE_URL`; usadas apenas por auxiliares legados. O publicador atual lê `SCORM_FTP_*`.
- **Exclusão de curso é arquivamento:** `DELETE /courses/{course_code}` devolve "Curso arquivado e histórico preservado." (ou "Curso já está arquivado. O histórico foi preservado."); `PUT` com `active: true` reativa e zera `archived_at`.
- **Código reservado:** `course_code` nunca é reaproveitado, inclusive de cursos arquivados.
- **Rótulos do relatório de professor** usam formatação própria (`formatStatus`), diferente da usada no Dashboard do aluno.
- **`FECHAMENTO_C103.md`** (citado no importador) não foi encontrado.
- **Uso de `sessions` por admin no player:** ver ACS-16 (admin pode iniciar/atualizar/encerrar sessões de outros alunos via API, sem tela).
