# Turmas e Frequência (abas "Turmas e matrículas" e "Frequência" do Painel admin)

Código: `src/pages/AdminPage.jsx`. As abas são declaradas em `TABS` (linhas 15-22, chaves `turmas` e `frequencia`); a aba "Turmas e matrículas" é desenhada por `renderTurmasTab` (linhas 1765-1921) e a aba "Frequência" por `renderFrequenciaTab` (linhas 1923-2236, incluindo os dois modais de edição). Estados e handlers ficam entre as linhas 153-300 e 656-732 (turmas) e 985-1294 (frequência); o roteamento das abas está em 2719-2724. O backend está em `backend/routes/classes.py` e `backend/routes/attendance.py`. O administrador chega lá assim: faz login com um e-mail listado em `ADMIN_EMAILS` (`backend/auth_utils.py:122-125, 206`), abre o Dashboard, clica no botão verde "Painel admin" (`src/pages/Dashboard.jsx:907-921`, visível só com `isAdmin`; `App.jsx:902` renderiza `AdminPage`) e, no Painel Administrativo, clica na aba "Turmas e matrículas" ou "Frequência" (menu de abas, `AdminPage.jsx:2682-2693`) ou no cartão de contagem correspondente ("Turmas" com `classes.length`, "Módulos de presença" com `attendanceModules.length`; `AdminPage.jsx:2695-2717`), que funciona como atalho para a mesma aba.

Contexto comum às duas abas:
- Todas as chamadas usam o `fetch` global, que recebe o cabeçalho `Authorization: Bearer <token>` automaticamente (`src/main.jsx:8-12`, `src/utils/authenticatedFetch.js:35`); uma resposta 401 derruba a sessão local. Os componentes não montam cabeçalho de autenticação.
- Todas as rotas citadas abaixo usam `Depends(require_admin)` (`backend/auth_utils.py:254-257`), que devolve HTTP 403 com "Acesso administrativo obrigatório." quando a conta não é admin. Exceção: `GET /attendance/students/{student_code}` usa `require_self_or_admin` (e não é chamada por estas abas).
- Carga inicial: `loadData()` (linhas 275-296, disparada em `useEffect` na montagem, linha 298) busca em sequência `GET /students`, `GET /courses`, `GET /classes`, `GET /events` e `GET /attendance/modules` e preenche `students`, `courses`, `classes`, `events`, `attendanceModules`. Quase toda ação das duas abas termina chamando `loadData()` para recarregar tudo. Não há indicador de "carregando" nem tratamento de erro nessa carga.
- Estilo: cada seção é um cartão branco (`containerStyle`, linha 2730); campos usam `inputStyle` (linha 2738). Os formulários usam alertas nativos do navegador (`alert`/`window.confirm`), não mensagens na tela.

---

## TUR-01 · Criar turma

Referência: `AdminPage.jsx:656-669` (handler `createClass`), `1768-1788` (tela); `backend/routes/classes.py:12-30`.

**O que faz**
1. O admin vê o cartão com título "Criar turma", um campo de texto com placeholder "Nome da turma" e o botão "Criar turma".
2. Ao enviar, o front faz `POST /classes` com `{ name }`, limpa o campo (`setClassForm({ name: "" })`) e recarrega todos os dados (`loadData()`).
3. A turma nova passa a aparecer nos dois seletores "Selecione uma turma" das seções TUR-02 e TUR-03 e no cartão de contagem "Turmas" do topo.
4. Não há mensagem de sucesso, nem de erro, nem estado de carregando: o único sinal é o campo esvaziar e a turma surgir nas listas.

**Objetivo aparente**
Cadastrar um agrupamento nomeado de alunos (turma/coorte) que depois recebe alunos em lote e é matriculado de uma vez em um curso (inferido pelo fluxo TUR-02 → TUR-03).

**Regras e validações**
- Front: nenhuma. O campo não é `required`, não há `trim` e não há checagem de vazio; a resposta HTTP não é lida.
- Backend (`ClassCreateRequest`, `schemas.py:65-66`): `name: str` obrigatório, sem tamanho mínimo e sem `strip`. Uma string vazia é aceita.
- `ClassGroup.name` é `unique=True` (`models.py:377-382`, `String(255)`). Não há consulta prévia de duplicidade na rota: criar uma segunda turma com nome igual tende a gerar erro de integridade (HTTP 500) no `db.commit()`. O front ignora a resposta, então o admin vê o campo esvaziar sem ter criado nada. Isso é dedução do código, não foi testado.

**Dados e API**
- `POST /classes`, corpo `{ "name": string }`, resposta `{ success: true, id, name }`. Grava `created_at = datetime.utcnow()`.
- `GET /classes` (usado em `loadData`): devolve `[{ id, name, created_at }]` sem ordenação explícita (ordem do banco); o front não reordena os seletores.
- Tabela `class_groups` (`ClassGroup`: `id`, `name` único, `created_at`).

**Pontos de atenção**
- Não existe, nesta aba nem no backend, rota para renomear, excluir ou arquivar turma (não encontrado). Uma turma criada por engano permanece para sempre.
- As rotas `GET /classes/{id}/students` (classes.py:110-129) existem mas não são usadas pela interface atual (ver "Itens menores").
- A lista de turmas aparece só dentro de `<select>`: não há tabela, contagem de alunos por turma ou data de criação visível na tela.

---

## TUR-02 · Adicionar alunos à turma

Referência: `AdminPage.jsx:671-691` (`addStudentsToClass`), `342-359` (efeito que carrega os membros), `1297-1306` (ordenação), `1790-1876` (tela); `backend/routes/classes.py:53-107, 130-142`.

**O que faz**
1. Cartão "Adicionar alunos à turma" com um `<select>` cuja primeira opção é "Selecione uma turma", seguido de uma grade de caixas de seleção com todos os alunos cadastrados e o botão "Adicionar selecionados".
2. Ao escolher uma turma, o efeito da linha 342 chama `GET /classes/{id}/student-codes` e guarda os códigos em `classStudents`. Ao voltar para "Selecione uma turma", a lista é zerada sem chamada.
3. A grade (`gridTemplateColumns: repeat(auto-fit, minmax(220px, 1fr))`, altura máxima 380 px com rolagem) mostra um cartão por aluno com nome em negrito, e-mail em cinza menor e a caixa de seleção.
4. Ordenação (`studentsForClassSelection`): primeiro os que já estão na turma, depois os demais; dentro de cada grupo, por nome com `localeCompare(..., "pt-BR")`. Sem turma selecionada, ninguém está "na turma" e a ordem é só alfabética.
5. Aluno já na turma: cartão com opacidade 0,58, borda `#d9e3ef`, caixa desabilitada e o texto verde "✓ Já está na turma".
6. O admin marca os alunos desejados (estado `selectedStudentCodes`) e clica "Adicionar selecionados".
7. Sem turma escolhida, aparece `alert("Selecione uma turma.")` e nada é enviado.
8. Com turma escolhida, faz `POST /classes/{id}/students` com `{ student_codes: [...] }`, mostra `alert("Alunos adicionados à turma!")` e esvazia `selectedStudentCodes`.

**Objetivo aparente**
Montar a composição de uma turma em lote, evitando matricular aluno a aluno; a marcação de quem já está na turma evita duplicar trabalho (inferido).

**Regras e validações**
- Front: só exige turma selecionada. Não exige nenhum aluno marcado: com a seleção vazia, o `POST` é enviado com lista vazia e o alerta de sucesso aparece mesmo assim.
- Backend (`AddStudentsToClassRequest`, `schemas.py:69-70`: `student_codes: list[str]`):
  - turma inexistente: `{ success: false, message: "Turma não encontrada." }` (HTTP 200);
  - remove códigos repetidos mantendo a ordem (`dict.fromkeys`);
  - se qualquer código não existir ou o aluno estiver desativado (`Student.active` falso): recusa o pedido inteiro com `{ success: false, message: "Um ou mais alunos não existem ou estão desativados." }`; nenhum aluno do lote é adicionado;
  - alunos já na turma são ignorados em silêncio (não contam em `added`); resposta `{ success: true, added: N }`.
- A associação não verifica evento, curso nem e-mail confirmado.

**Dados e API**
- `GET /classes/{class_id}/student-codes` → lista de strings (códigos dos alunos da turma). Sem validação de existência da turma (turma inexistente devolve lista vazia).
- `POST /classes/{class_id}/students`, corpo `{ student_codes: string[] }`, resposta `{ success, added }` ou `{ success: false, message }`.
- Tabela `class_students` (`ClassStudent`: `id`, `class_id`, `student_code`; sem chave única nem chave estrangeira, `models.py:385-390`). A unicidade do par é garantida só pelo código da rota.
- A lista de alunos vem de `GET /students` (carregada no `loadData`).

**Pontos de atenção**
- O front ignora a resposta do `POST`: se o backend recusar (aluno desativado, turma inexistente), o admin ainda vê "Alunos adicionados à turma!" e a seleção é limpa. A grade mostra todos os alunos, inclusive os desativados (`active: false`), sem qualquer marca visual nesta tela.
- Depois de adicionar, `classStudents` não é recarregado (o efeito depende só de `selectedClassId`): os recém-adicionados não ganham o "✓ Já está na turma" nem sobem para o topo até o admin trocar de turma e voltar.
- `selectedStudentCodes` não é zerado ao trocar de turma. Um aluno marcado e depois visto como "já na turma" fica com a caixa desabilitada mas continua na lista enviada (o backend o ignora).
- Não há remoção de aluno da turma, busca/filtro na grade nem "selecionar todos" (não encontrado).
- Alunos excluídos pelo painel não têm suas linhas removidas de `class_students` (o código de exclusão em `students.py` não toca em `ClassStudent`; não encontrado qualquer limpeza). Na matrícula em lote (TUR-03) esses códigos órfãos são contados como "Já existentes" (ver TUR-03).

---

## TUR-03 · Matricular turma em curso

Referência: `AdminPage.jsx:711-732` (`enrollClassInCourse`), `157-158` (estados), `1877-1918` (tela); `backend/routes/classes.py:144-215`.

**O que faz**
1. Cartão "Matricular turma em curso" com dois `<select>`: "Selecione uma turma" (as turmas) e "Selecione um curso" (todos os cursos, rotulados só pelo título) e o botão "Matricular turma".
2. Ao enviar, faz `POST /classes/{class_id}/enroll` com `{ course_code }` e exibe `alert` com o resultado no formato exato: `Matrículas criadas: {added}` e, na linha seguinte, `Já existentes: {skipped}`.
3. Os dois seletores continuam com a escolha após o envio (não são zerados).

**Objetivo aparente**
Dar acesso a um curso a todos os alunos de uma turma de uma só vez (matrícula em lote), contornando a matrícula individual da aba Alunos ("Matricular aluno", fora deste recorte).

**Regras e validações**
- Front: nenhuma validação. Com turma ou curso vazio, a URL fica `/classes//enroll` (ou corpo com `course_code: ""`), a API devolve erro e o alerta mostra `Matrículas criadas: undefined / Já existentes: undefined`.
- Backend (a rota recebe `data: dict`, sem schema Pydantic):
  - turma inexistente ou curso inexistente/inativo (`Course.active` falso, ou seja, arquivado): `{ success: false, message: "Turma ou curso não encontrado ou inativo." }`;
  - curso vinculado a evento inativo: `{ success: false, message: "O evento do curso está inativo." }`;
  - para cada aluno da turma: se o aluno estiver desativado, conta como `skipped`; se já houver matrícula ativa para o par (aluno, curso), conta como `skipped`; se existir matrícula inativa, é reativada (`active = True`) e conta como `added` (o `assigned_at` antigo é mantido); se não existir, cria `Enrollment(active=True, assigned_at=utcnow)` e conta como `added`;
  - resposta `{ success: true, added, skipped }`.
- Não é verificado se os alunos da turma pertencem ao evento do curso.

**Dados e API**
- `POST /classes/{class_id}/enroll`, corpo `{ course_code: string }`, resposta `{ success, added, skipped }` ou `{ success: false, message }`.
- Tabelas lidas: `class_groups`, `class_students`, `courses`, `events`, `students`; escrita em `enrollments` (`Enrollment`: `student_code`, `course_code`, `active`, `assigned_at`; sem restrição de unicidade no banco, `models.py:367-374`).

**Pontos de atenção**
- Mensagens de falha do backend não são lidas: `success: false` chega ao alerta como "undefined" (inclui curso arquivado, evento inativo, turma inexistente).
- O seletor de cursos lista TODOS os cursos de `GET /courses`, inclusive arquivados/inativos e cursos de qualquer evento, sem nome do evento e sem ordenação própria; escolher um inativo cai no caso "undefined" acima.
- O resultado é uma "foto" da turma no momento do clique: alunos adicionados depois à turma não são matriculados automaticamente, e remover aluno da turma não existe.
- O contador "Já existentes" mistura três situações: matrícula já ativa, aluno desativado e código órfão (aluno excluído que ainda consta em `class_students`).
- Matrícula inativa reativada conta como "criada"; o texto não distingue criação de reativação.
- Matricular uma turma não cria vínculo com evento nem presença; o acesso ao curso segue as regras de evento do aluno em outro lugar (fora deste recorte).
- Matrícula individual existe separada (`createEnrollment`, linhas 693-710, aba Alunos, `POST /enrollments`) e deve ser comparada na seção da aba Alunos, não aqui.

---

## FRQ-01 · Cabeçalho da aba e modelo de dados de frequência (módulo > parte/aula)

Referência: `AdminPage.jsx:1926-1931`; modelos `backend/models.py:392-425`.

**O que faz**
Mostra o cartão "Chamada e frequência" com o texto de ajuda "Crie os módulos e as partes que aparecerão na carteira de frequência dos alunos." Não tem campos nem botões. Dá o contexto para as seções seguintes.

**Objetivo aparente**
Explicar que a aba monta a estrutura (módulos e partes) exibida ao aluno na sua "carteira de frequência" (a rota do aluno é `GET /attendance/students/{student_code}`, `attendance.py:401-512`).

**Regras e validações**
Hierarquia do modelo:
- Módulo (`AttendanceModule`, `attendance_modules`): `name` (`String(50)`), `event_id` (nulo = "Disponível para todos"/público), `position`, `active`, `archived_at`, `created_at`.
- Parte/aula (`AttendanceModulePart`, `attendance_module_parts`): `module_id`, `course_code` (opcional), `label`, `date` (apenas data, sem hora), `position`, `active`, `archived_at`.
- Registro de presença (`AttendanceRecord`, `attendance_records`): `student_code`, `part_id`, `status` (`presente`, `falta`, `justificada`, `a_realizar`), `updated_at`.
- Não há chaves estrangeiras declaradas nem unicidade de (aluno, parte) no banco; a rota procura o registro existente antes de gravar.

**Dados e API**
Ver FRQ-02 a FRQ-09.

**Pontos de atenção**
- "Arquivado" (soft delete com `active=False` e `archived_at`) é um estado de primeira classe: módulos e partes com histórico não são apagados (ver FRQ-06 e FRQ-07). A listagem do admin esconde arquivados (`include_archived` padrão `false`), mas o relatório (FRQ-09) os inclui.
- Não há janela de tempo de aula (hora de início/fim, tolerância, fechamento de chamada). A única noção de tempo é a data da parte (`date`) e o período do relatório.

---

## FRQ-02 · Criar módulo de presença

Referência: `AdminPage.jsx:985-1001` (`createAttendanceModule`), `1933-1944` (tela); `backend/routes/attendance.py:96-117`.

**O que faz**
1. Subseção "Novo módulo" com: campo de texto (placeholder "Ex.: Módulo 1"), `<select>` com a opção "Disponível para todos" e uma opção "Evento: {nome}" para cada evento, campo numérico (`min="0"`, placeholder "Ordem (opcional)") e botão "Criar módulo".
2. Ao enviar, `POST /attendance/modules` com `{ name (trim), event_id (número ou null), position (número, 0 se vazio) }`.
3. O formulário é limpo (`name: "", event_id: "", position: ""`) e `loadData()` recarrega. O módulo aparece em "Módulos dos cursos" (FRQ-05), no bloco do evento escolhido ou em "Público".
4. Nome vazio (após `trim`): retorna sem fazer nada e sem mensagem. Não há mensagem de sucesso.

**Objetivo aparente**
Definir os agrupamentos (ex.: "Módulo 1") que compõem a carteira de frequência, públicos ou exclusivos de um evento.

**Regras e validações**
- Front: nome obrigatório (silencioso). Ordem opcional: texto não numérico ou 0 vira 0.
- Backend (`AttendanceModuleCreateRequest`, `schemas.py:118-121`): `name` obrigatório; `event_id` opcional (`0` também significa público); `position` padrão 0.
- `event_id` informado deve existir e estar ativo: senão devolve `{ success: false, message: "Evento não encontrado ou inativo." }` (HTTP 200). O front ignora a resposta e limpa o formulário assim mesmo, sem avisar.
- O comprimento máximo de 50 caracteres do nome vem só do tipo da coluna (`String(50)`); não há validação em rota nem no front (comportamento dependente do banco; não verificado).
- Não há checagem de nome duplicado.

**Dados e API**
- `POST /attendance/modules` → `{ id, name, event_id }` (sem campo `success` quando dá certo).
- `GET /attendance/modules` (carga em `loadData`): lista de módulos ativos com suas partes ativas, ordenados por `position` (ver FRQ-05).
- Tabela `attendance_modules`; lê `events` para validar.

**Pontos de atenção**
- Os eventos do seletor vêm de `GET /events` completos (inclusive inativos/arquivados); escolher um inativo é recusado pelo backend em silêncio.
- A ordem (`position`) define a ordem de exibição na carteira do aluno e na listagem; empates não têm critério secundário.
- O módulo nasce sem partes: sem partes ele não gera nenhuma linha de presença.

---

## FRQ-03 · Criar parte / aula

Referência: `AdminPage.jsx:1053-1073` (`createAttendancePart`), `24-92` (`CourseCombobox`), `1946-1975` (tela); `backend/routes/attendance.py:252-290`.

**O que faz**
1. Subseção "Nova parte / aula", em duas colunas:
   - Coluna 1: `<select>` "Selecione o módulo" (todos os módulos ativos, mostrando só o nome); campo "Nome da parte (ex.: Parte 1)"; campo de data (`type="date"`); campo numérico "Ordem (opcional)" (`min="0"`).
   - Coluna 2: rótulo "Curso vinculado" com a caixa de busca `CourseCombobox` (placeholder "Curso vinculado (opcional)") e o texto de ajuda "Opcional. Busque por título do curso ou pelo evento."
2. Combobox de curso: ao focar abre a lista com a primeira linha "Nenhum curso vinculado"; digitar filtra por texto contido em "título + nome do evento" (sem acento/maiúscula não tratados além de `toLowerCase`); sem resultado mostra "Nenhum curso encontrado."; cada item mostra o título e, se o curso tiver evento, o nome do evento em cinza; a lista é ordenada por título (pt-BR); o item atual fica realçado. Com um curso escolhido e a lista fechada aparece o botão "✕" (title "Remover curso vinculado") para desvincular. A lista fecha 150 ms após perder o foco.
3. Botão "Adicionar parte". Sem módulo: `alert("Selecione o módulo da parte.")`.
4. Envia `POST /attendance/modules/{module_id}/parts` com `{ course_code (ou null), label (trim, ou null), date (ou null), position (número, 0 se vazio) }`.
5. Depois limpa curso, nome, data e ordem, mas mantém o módulo selecionado (para cadastrar várias partes seguidas), e recarrega com `loadData()`. Sem mensagem de sucesso.

**Objetivo aparente**
Registrar cada aula/encontro de um módulo, com data, e opcionalmente ligá-la a um curso SCORM, de modo que concluir o curso conte como presença (atividade substitutiva; ver FRQ-08).

**Regras e validações**
- Front: só o módulo é obrigatório. Nome, data, ordem e curso são opcionais.
- Backend (`AttendanceModulePartCreateRequest`, `schemas.py:130-134`):
  - módulo inexistente, arquivado, ou cujo evento esteja inativo: `{ success: false, message: "Módulo não encontrado." }`;
  - curso informado precisa existir, estar ativo e ter o mesmo `event_id` do módulo (módulo público só aceita curso público; módulo de evento só aceita curso daquele evento): senão `{ success: false, message: "Curso não encontrado, inativo ou de outro ambiente." }`;
  - `date` é interpretada com `date.fromisoformat`; texto inválido vira `null` sem erro;
  - `label` vazio vira `null`.
- O combobox do front lista TODOS os cursos (inclusive arquivados e de outros ambientes), então escolhas inválidas são recusadas pelo backend e o front não avisa (a resposta não é lida; o formulário é limpo como se tivesse dado certo).

**Dados e API**
- `POST /attendance/modules/{module_id}/parts` → `{ success: true, id }` ou `{ success: false, message }`.
- Tabela `attendance_module_parts` (campos acima); lê `courses` e `attendance_modules`.

**Pontos de atenção**
- Rótulo exibido: quando `label` é nulo o backend devolve o título do curso vinculado como rótulo; se também não houver curso, devolve "Parte" (`_serialize_part`, `attendance.py:44-54`). Portanto uma parte sem nome nem curso aparece literalmente como "Parte".
- Parte sem data: não entra em nenhuma janela do relatório por período (ver FRQ-09) e aparece sempre nele.
- O vínculo com curso é a base da presença automática: uma vez que há presença lançada ou sessão do curso, o vínculo e a data ficam travados (ver FRQ-06).
- Pode haver várias partes ligadas ao mesmo curso; não há bloqueio.

---

## FRQ-04 · Registrar presença manualmente

Referência: `AdminPage.jsx:1155-1222` (`setManualAttendance`, `setEventAttendance`), `396-412` (alunos do evento), `1294-1295` (`attendanceParts`), `1977-2012` (tela); `backend/routes/attendance.py:515-582`.

**O que faz**
Cartão "Registrar presença manualmente" com dois formulários lado a lado (cada um um subcartão):

Formulário "Por e-mails":
1. Área de texto "Cole os e-mails aqui, um por linha ou separados por vírgula".
2. `<select>` "Selecione a parte / aula" com todas as partes ativas, no formato `{Módulo} — {rótulo ou "Parte"} (data)`; a data aparece como `AAAA-MM-DD` quando existe.
3. `<select>` de status: "Presente" (`presente`), "Falta" (`falta`), "Falta justificada" (`justificada`), "A realizar" (`a_realizar`).
4. Botão "Registrar e-mails".
5. Ao enviar: sem e-mails ou sem parte, `alert("Informe pelo menos um e-mail e a parte da chamada.")`. Os e-mails são separados por quebra de linha ou vírgula, aparados e passados para minúsculas. Cada um é procurado na lista local `students` (comparação em minúsculas); duplicados do mesmo aluno são reduzidos a um. Nenhum encontrado: `alert("Não encontramos alunos cadastrados para os e-mails informados.")`. Para os encontrados, dispara em paralelo um `PUT /attendance/students/{student_code}/parts/{part_id}` com `{ status }`.
6. Se alguma resposta HTTP não for `ok`: `alert("Algumas presenças não puderam ser registradas.")` (o formulário não é limpo). Caso contrário: limpa só a caixa de e-mails (mantém parte e status) e mostra `Presença registrada para {N} aluno(s).` seguido, quando houver, de ` E-mails não encontrados: a@x, b@y.`

Formulário "Por alunos do evento":
1. `<select>` "Selecione o evento" (todos os eventos). Trocar o evento zera parte, status (volta a "Presente") e seleção de alunos.
2. `<select>` "Selecione a parte / aula": mostra só partes de módulos públicos ou do evento escolhido.
3. `<select>` de status (as mesmas quatro opções).
4. Com o evento escolhido, aparece uma caixa rolável (altura máxima 180 px) com uma caixa de seleção por aluno no formato `{nome} ({e-mail})`; os alunos são os que têm o evento na lista `student.events` (confirmados naquele evento, vinda de `GET /students`). Sem nenhum: "Nenhum aluno cadastrado para os e-mails deste evento."
5. Botão "Registrar selecionados". Sem parte ou sem aluno: `alert("Selecione a parte e pelo menos um aluno do evento.")`. Depois dispara um `PUT` por aluno e, se todos forem `ok`, `alert("Presença registrada para {N} aluno(s).")`; se algum falhar, `alert("Algumas presenças não puderam ser registradas.")`. A seleção não é limpa após o sucesso.

**Objetivo aparente**
Lançar a chamada feita pela equipe (presente, falta, falta justificada) em lote, ou voltar um lançamento para "A realizar", sem depender de o aluno fazer o curso.

**Regras e validações**
Backend `PUT /attendance/students/{student_code}/parts/{part_id}` (`AttendanceRecordUpdateRequest`: `status: str`):
- status fora de `presente | falta | justificada | a_realizar`: `{ success: false, message: "Status inválido." }`;
- aluno inexistente ou desativado, parte inativa/inexistente, módulo inativo/inexistente, ou evento do módulo inativo: `{ success: false, message: "Aluno, módulo ou parte não encontrado ou inativo." }`;
- módulo de evento exige vínculo confirmado do aluno com aquele evento (`student_has_active_event_membership`: aluno ativo, e-mail verificado, membership confirmada e não revogada, e-mail ainda convidado): senão `{ success: false, message: "Aluno não possui vínculo confirmado com este evento." }`;
- grava ou atualiza o registro único (aluno, parte), com `updated_at = utcnow`.

**Dados e API**
- `PUT /attendance/students/{student_code}/parts/{part_id}`, corpo `{ status }`, resposta `{ success: true }` ou `{ success: false, message }`. Uma chamada por aluno; não existe rota em lote.
- Tabela `attendance_records`; lê `students`, `attendance_module_parts`, `attendance_modules`, `events` e `event_memberships`.

**Pontos de atenção**
- Falha silenciosa nas duas formas: o backend devolve HTTP 200 com `success: false` para todas as recusas acima; o front só confere `response.ok`, então "Aluno não possui vínculo confirmado com este evento." e "Status inválido." não são detectados e o admin vê "Presença registrada..." mesmo sem gravação. Só erros HTTP reais (401/403/5xx) disparam "Algumas presenças não puderam ser registradas.".
- Na forma "Por e-mails" a lista de partes NÃO é filtrada por evento (todas as partes ativas), e a busca do e-mail é feita só no navegador, sobre a lista `students` já carregada (alunos novos criados em outra sessão não aparecem até recarregar). Lançar uma parte de módulo de evento para um aluno sem vínculo confirmado falha em silêncio (ponto acima).
- A presença manual tem prioridade sobre a automática (FRQ-08): "presente", "justificada" e "falta" manuais prevalecem sobre a conclusão do curso vinculado. "A realizar" manual libera para o cálculo automático.
- "A realizar" não apaga o registro: grava `status = a_realizar`.
- Não há campo de observação, horário de chegada nem justificativa em texto; a "data" da presença é a data da parte.
- Não existe desfazer em lote, nem consulta do status atual por aluno nesta aba (para ver o resultado, usar o relatório, FRQ-09).

---

## FRQ-05 · Módulos dos cursos (listagem agrupada por evento)

Referência: `AdminPage.jsx:2014-2059`; `backend/routes/attendance.py:120-162`.

**O que faz**
1. Cartão "Módulos dos cursos" com um bloco recolhível (`<details class="admin-collapse">`, fechado por padrão) para "Público" (primeiro) e depois um para cada evento, em ordem alfabética (`localeCompare` pt-BR, sem distinguir acentos/maiúsculas). O resumo mostra `{nome} ({N} módulos)`.
2. Bloco vazio: "Nenhum módulo cadastrado ainda para este evento." (a mesma frase vale para "Público").
3. Dentro, um item por módulo, na ordem de `position` do backend, com: nome em negrito, `{N} partes` em cinza, botão "Editar módulo" (abre FRQ-06) e botão vermelho "Excluir módulo" (FRQ-07).
4. Abaixo do nome, as partes aparecem como "etiquetas" com borda: rótulo em negrito, ` · {data AAAA-MM-DD}` quando houver, botão "Editar" (abre FRQ-06b) e botão vermelho "×" (exclui/arquiva a parte, FRQ-07b).

**Objetivo aparente**
Visão de consulta e manutenção da estrutura de módulos/partes, separada por ambiente (público vs. cada evento).

**Regras e validações**
- O backend só devolve módulos e partes ativos (`active = true`) porque o front não envia `include_archived`; ordena módulos por `position` e partes por `position` dentro de cada módulo.
- Módulos cujo `event_id` não bate com nenhum evento carregado (evento removido da lista) não aparecem em nenhum bloco.

**Dados e API**
- `GET /attendance/modules?event_id=&include_archived=` (o front chama sem parâmetros) → `[{ id, name, event_id, position, active, archived_at, parts: [{ id, module_id, course_code, label, date, position, active, archived_at }] }]`. Também usa `GET /courses` para o fallback do rótulo.

**Pontos de atenção**
- A listagem não mostra o curso vinculado de cada parte, nem o evento do módulo dentro do item (o evento é o bloco), nem o número de presenças lançadas.
- Não há tela para ver ou restaurar módulos/partes arquivados, mesmo que o backend aceite `include_archived=true` (não encontrado na interface).
- A data é mostrada crua (`AAAA-MM-DD`), diferente do relatório, que formata em pt-BR.
- A ordem exibida depende exclusivamente de `position`; o admin não tem controles de arrastar/subir/descer.

---

## FRQ-06 · Editar módulo e editar parte (modais)

Referência: `AdminPage.jsx:1075-1108` (módulo), `1116-1147` (parte), `200-203` (estados), `2076-2142` (modal do módulo), `2144-2233` (modal da parte); `backend/routes/attendance.py:165-211, 293-351`.

**O que faz**
Modal do módulo (botão "Editar módulo"): sobreposição escura que fecha ao clicar fora, título com o nome do módulo e "✕". Campos: nome ("Nome do módulo"), seletor de ambiente ("Disponível para todos" ou "Evento: {nome}") e ordem ("Ordem (opcional)", `min="0"`). Botões "Salvar alterações" e, em rodapé separado, "Excluir módulo". Salvar com nome vazio mostra `alert("Informe o nome do módulo.")`. Salvar envia `PUT /attendance/modules/{id}` com `{ name (trim), event_id (número ou 0 para público), position }`, recarrega e fecha o modal.

Modal da parte (botão "Editar" da etiqueta): título com o rótulo ("Parte" se vazio) e "✕". Campos: combobox de curso (igual ao FRQ-03), "Nome da parte (ex.: Parte 1)", data (`type="date"`) e "Ordem (opcional)". Botão "Salvar alterações". Rodapé: "Trocar SCORM" (aparece só se há curso vinculado no formulário; ver abaixo) e "Excluir parte". Salvar envia `PUT /attendance/parts/{id}` com `{ course_code, label (trim, ou null), date (ou null), position }`, recarrega e fecha o modal.

"Trocar SCORM" (apenas dentro do modal da parte): seletor de arquivo `.zip` (`accept=".zip,application/zip"`); ao escolher, abre `window.confirm` com o texto `Trocar o arquivo SCORM de "{título do curso}"? Matrículas, conclusões e presenças serão mantidas.`, e se confirmado faz `POST /courses/{course_code}/replace-file` (multipart `file`), mostrando `alert(data.message)` ou, em falha, `alert(data.message || "Não foi possível trocar o arquivo SCORM.")`. Esse atalho pertence à gestão de cursos (aba Cursos), mas está duplicado aqui para o curso vinculado à parte.

**Objetivo aparente**
Corrigir nome, ordem, ambiente, data e curso vinculado depois da criação, e permitir atualizar o pacote SCORM direto do ponto onde se vê a aula (inferido).

**Regras e validações**
Backend, módulo (`AttendanceModuleUpdateRequest`, todos opcionais):
- módulo inexistente ou arquivado: `{ success: false, message: "Módulo não encontrado." }`;
- `event_id` informado (inclusive `0` = público): evento precisa existir e estar ativo, senão `{ success: false, message: "Evento não encontrado ou inativo." }`. Se o ambiente mudou e o módulo tem qualquer parte com `course_code` ou qualquer presença lançada em suas partes, devolve HTTP 409 com `detail: "Módulo possui partes vinculadas ou presenças; não altere seu evento."`;
- `position` e `name` são trocados sem outras checagens.

Backend, parte (`AttendanceModulePartUpdateRequest`, todos opcionais; `null` significa "não alterar"):
- parte inexistente ou arquivada: `{ success: false, message: "Parte não encontrada." }`; módulo inativo ou evento inativo: `{ success: false, message: "Módulo não encontrado ou inativo." }`;
- trocar o curso (`course_code` diferente do atual): o novo curso precisa estar ativo e no mesmo `event_id` do módulo (`"Curso não encontrado, inativo ou de outro ambiente."`); e a parte não pode ter presença registrada nem sessões do curso atual (`CourseSession`) — senão HTTP 409 `"Parte possui presença ou sessões vinculadas; não altere seu curso."`;
- trocar a data: se a data nova difere da atual e a parte tem histórico, HTTP 409 `"Parte possui presença ou sessões vinculadas; não altere sua data."`;
- `label` e `position` são trocados livremente.

**Dados e API**
- `PUT /attendance/modules/{module_id}` → `{ success: true }` | `{ success: false, message }` | HTTP 409.
- `PUT /attendance/parts/{part_id}` → idem.
- `POST /courses/{course_code}/replace-file` (fora do recorte; ver aba Cursos).
- Tabelas: `attendance_modules`, `attendance_module_parts`, `attendance_records`, `course_sessions`.

**Pontos de atenção**
- Erros são silenciosos: o front não lê a resposta dos dois `PUT`; em recusa (409 ou `success: false`) o modal fecha e o admin não recebe aviso.
- Armadilha de "curso vazio": o modal envia `course_code: ""` (e não `null`) quando a parte não tem curso. Como `"" != None`, o backend entra na checagem de histórico: numa parte SEM curso mas COM presenças já lançadas, até editar só o nome devolve 409 `"Parte possui presença ou sessões vinculadas; não altere seu curso."`, e nada é salvo (inclusive o nome e a ordem). Ao desvincular um curso o backend grava `""` em vez de `null`. Uma reimplementação deve normalizar vazio para "sem alteração".
- Não é possível limpar a data nem o nome de uma parte pelo modal: o front envia `null`, que o backend interpreta como "não alterar" (a data antiga persiste).
- Depois de haver presença/sessão, curso e data da parte ficam travados; só nome (rótulo) e ordem continuam editáveis.
- O botão "Trocar SCORM" usa o curso que está selecionado no formulário (mesmo antes de salvar), não o curso gravado.
- Clicar na sobreposição fecha o modal sem confirmar e perde alterações.
- Trocar o ambiente de um módulo sem partes vinculadas é permitido; com partes ligadas a curso ou com presença, não.

---

## FRQ-07 · Excluir módulo e excluir parte (exclusão ou arquivamento)

Referência: `AdminPage.jsx:1110-1114` (módulo), `1149-1153` (parte); botões em `2038-2042, 2127-2138, 2219-2228`; `backend/routes/attendance.py:214-249, 354-380`.

**O que faz**
- "Excluir módulo" (na listagem e no modal): `window.confirm` com o texto `Excluir "{nome do módulo}" e todas as suas partes?`; se confirmado, `DELETE /attendance/modules/{id}`, recarrega e (no modal) fecha o modal. Não mostra o resultado.
- Excluir parte ("×" na etiqueta ou "Excluir parte" no modal): `window.confirm` com `Excluir a parte "{rótulo}"?`; se confirmado, `DELETE /attendance/parts/{id}` e recarrega (no modal também fecha). Não mostra o resultado.

**Objetivo aparente**
Remover estrutura de chamada sem perder histórico de presença: o que tem dados é arquivado (some da tela, continua nos relatórios), o que está vazio é apagado de vez.

**Regras e validações**
- Módulo: inexistente → `{ success: false, message: "Módulo não encontrado." }`. Sem nenhuma parte (ativa ou arquivada) → exclusão física, `outcome: "excluído"`. Com qualquer parte → o módulo e todas as suas partes são arquivados (`active = false`, `archived_at = utcnow`), `outcome: "arquivado"`; isso vale mesmo que as partes não tenham presença (a regra considera só a existência de partes, não de histórico).
- Parte: inexistente → `{ success: false, message: "Parte não encontrada." }`. Se tem registro de presença (`AttendanceRecord`) ou, quando vinculada a curso, qualquer `CourseSession` daquele curso → arquivada, `outcome: "arquivada"`; senão exclusão física, `outcome: "excluída"`.
- Os dois usam transação com `rollback` em caso de erro.

**Dados e API**
- `DELETE /attendance/modules/{module_id}` → `{ success: true, outcome: "excluído" | "arquivado" }`.
- `DELETE /attendance/parts/{part_id}` → `{ success: true, outcome: "excluída" | "arquivada" }`.
- Tabelas: `attendance_modules`, `attendance_module_parts`, `attendance_records`, `course_sessions`.

**Pontos de atenção**
- O texto de confirmação diz "Excluir", mas o efeito pode ser arquivar; o front não lê `outcome` e não avisa qual dos dois aconteceu.
- A checagem de histórico de parte usa as sessões do curso inteiro (qualquer aluno), não só de aquela parte: um curso com qualquer sessão faz toda parte ligada a ele ser arquivada em vez de apagada.
- Partes e módulos arquivados deixam de aparecer na listagem do admin e na carteira do aluno, mas continuam no relatório (FRQ-09), com `active: false`/`module_active: false` na resposta (o front não exibe essa marca).
- Não existe restauração pela interface.

---

## FRQ-08 · Cálculo da presença (manual vs. automática) e estatísticas

Referência: `backend/routes/attendance.py:383-398, 461-512, 662-808`; efeitos visíveis em `AdminPage.jsx:1272-1285, 2072`.

**O que faz**
Não é uma tela, mas uma regra transversal que define o que o admin vê no relatório (FRQ-09) e o que o aluno vê na carteira. Para cada par (aluno, parte):
1. Se existe registro manual com status `presente`, `justificada` ou `falta`, esse status vale.
2. Senão, se a parte tem `course_code` e o aluno tem alguma `CourseSession` daquele curso com `status = "passed"`, o status é `atividade_substitutiva` (presença automática); o registro manual no banco não é alterado.
3. Senão vale o status manual (`a_realizar` por padrão, inclusive quando não há registro).

Estatísticas (`_compute_stats`):
- presenças = `presente` + `justificada` + `atividade_substitutiva`; faltas = `falta`; a realizar = `a_realizar`;
- `frequencia = round(presenças / (presenças + faltas + a realizar) × 100)`; `null` quando não há nenhuma parte (o front mostra "—").

**Objetivo aparente**
Permitir que a presença seja dada tanto pela equipe quanto pela aprovação no curso ligado à aula (atividade substitutiva para quem faltou ou assiste depois), e medir frequência de forma única.

**Regras e validações**
- Falta justificada conta como presença no percentual.
- Aula "a realizar" entra no divisor (exemplo do código: 1 presença e 1 "a realizar" = 50%).
- A aprovação no curso não depende de data: qualquer sessão `passed`, antes ou depois da data da aula, vale.
- Presença manual prevalece sobre a automática mesmo que o curso tenha sido aprovado (ex.: "falta" manual com curso aprovado continua "falta").

**Dados e API**
Tabelas `attendance_records` e `course_sessions` (`status`, `course_id`, `student_id`, `completed_at`, `updated_at`). Rotas consumidoras: `GET /attendance/reports` (FRQ-09) e `GET /attendance/students/{code}` (aluno/admin; não chamada por estas abas).

**Pontos de atenção**
- O lançamento automático não grava `AttendanceRecord`: a presença substitutiva é calculada na leitura; se a sessão aprovada for removida, a presença some.
- Há duas visões levemente diferentes: na carteira do aluno e nas estatísticas, o status final usa a regra acima; no relatório, `presence_entries` lista as origens de forma independente, podendo conter uma entrada "manual" e uma "atividade_substitutiva" para a mesma parte (ver FRQ-09).
- A rota de acompanhamento `GET /attendance/event-progress` (usada na aba Eventos, fora deste recorte) tem outra classificação própria ("concluído"/"em andamento" e `attendance_class` "presente" | "não lançada").

---

## FRQ-09 · Relatório de presença e exportação CSV

Referência: `AdminPage.jsx:191-198` (estado), `1224-1285` (período, geração, exportação, origem), `2061-2074` (tela); `backend/routes/attendance.py:662-808`.

**O que faz**
1. Cartão "Relatório de presença" com formulário de filtros: "Evento" (`<select>` com "Todos os alunos" e todos os eventos), "Período" ("Semanal" padrão, "Mensal", "Personalizado") e, conforme o período, ou "Data de referência" (data de hoje por padrão) ou "De" e "Até". Botão "Gerar relatório".
2. Cálculo do intervalo no front (`getReportRange`):
   - Semanal: segunda a domingo da semana da data de referência (usa `getDay() || 7`);
   - Mensal: do dia 1 ao último dia do mês da data de referência;
   - Personalizado: usa "De"/"Até" como estão (podem ficar vazios = sem limite).
3. Envia `GET /attendance/reports?start_date=&end_date=[&event_id=]`. Se `data.success` for falso, `alert(data.message || "Não foi possível gerar o relatório.")`; caso contrário guarda o resultado. Não há estado "carregando", nem mensagem de lista vazia.
4. Com resultado, aparece o botão "Exportar CSV" e uma tabela com colunas: "Aluno", "E-mail", "Frequência" (percentual com "%" ou "—"), "Presenças", "Data e origem da presença", "A realizar". A coluna de origem lista, uma por linha, `{data} — {módulo} — {parte ou "Parte"} — {origem}` com origem "Manual" ou "Atividade substitutiva"; "—" quando nenhuma. A data é a da aula formatada em pt-BR (`dd/mm/aaaa`), ou "—" se a parte não tem data.
5. "Exportar CSV" baixa `relatorio-frequencia.csv` com o cabeçalho `"Aluno","E-mail","Módulo","Parte","Data da aula","Origem da presença"`, todas as células entre aspas (aspas internas dobradas) e quebras `\r\n`. Gera uma linha por entrada de presença (aluno × parte × origem).

**Objetivo aparente**
Dar ao professor/coordenação a consolidação da frequência por período e evento, e uma planilha para arquivar ou conferir (inferido).

**Regras e validações**
Backend (`GET /attendance/reports`; params opcionais `event_id`, `start_date`, `end_date`, formato ISO; data inválida é tratada como ausente):
- Alunos: com `event_id`, todos os alunos com membership confirmada (`confirmed_at` preenchido), inclusive quem foi depois revogado ou desativado (decisão documentada em `_report_students_for_event`); sem `event_id`, TODOS os alunos (`db.query(Student).all()`), inclusive desativados e administradores.
- Módulos: com `event_id`, os públicos mais os do evento; sem, todos (de todos os eventos). Inclui módulos e partes arquivados.
- Partes: filtra pelo intervalo sobre `part.date`; partes SEM data entram sempre (não são cortadas pelo período).
- Para cada aluno e cada parte monta: `status` final (regra FRQ-08), `source` (`manual` para presente/justificada, `atividade_substitutiva`, ou nulo), `received_at` e `presence_entries` (lista independente: uma entrada `manual` se presente/justificada manual e outra `atividade_substitutiva` se há sessão aprovada).
- `stats` por aluno (`_compute_stats`) e `sources` com contagens manual/substitutiva.
- Resposta: `{ success, period: { start_date, end_date }, parts: [...], students: [{ student_code, name, email, active, stats: { frequencia, presencas, faltas, a_realizar }, sources, attendance: [{ module, part_id, label, date, active, module_active, status, source, received_at, presence_entries }] }] }`.

**Dados e API**
- `GET /attendance/reports` (somente admin).
- Tabelas lidas: `students`, `event_memberships`, `attendance_modules`, `attendance_module_parts`, `attendance_records`, `course_sessions`.

**Pontos de atenção**
- A coluna "Presenças" da tabela é `stats.presencas`, que inclui justificadas e atividade substitutiva; "Frequência" usa o divisor com "A realizar". As faltas existem em `stats.faltas`, mas a tabela não tem coluna de faltas (só aparecem indiretamente na %).
- Alunos com zero presença aparecem na tabela com "—" na origem; o CSV os omite (só gera linhas com `presence_entries`). Faltas e "a realizar" nunca vão ao CSV.
- Uma parte com presença manual E curso aprovado gera DUAS linhas no CSV (e duas linhas na coluna de origem) para o mesmo aluno e parte.
- O rótulo "Parte" é usado no CSV quando `label` é nulo (nesse endpoint `label` vem cru, sem o fallback do título do curso usado na listagem).
- O CSV é UTF-8 sem BOM (`text/csv;charset=utf-8;`), o que costuma quebrar acentos no Excel; a construção é toda no navegador, a partir do que já está na tela.
- Cálculo de datas no front usa `toISOString()` sobre datas locais: em fusos com deslocamento positivo em relação a UTC o intervalo pode andar um dia (em fusos negativos como o do Brasil não).
- Não há ordenação no front (ordem do banco), paginação nem totais gerais; o relatório sem evento pode ser grande.
- O relatório mostra a frequência acumulada das partes dentro do período, não a frequência do aluno por módulo.

---

## Itens menores

- Dicas `InfoHint`: nenhuma é usada nas duas abas (o componente é importado na linha 13, mas as ocorrências estão na aba Eventos, linhas 2254 e 2490).
- Ícones/caracteres: "✓ Já está na turma" (TUR-02), "✕" de fechar modais e remover curso vinculado (title "Remover curso vinculado"), "×" para excluir parte (sem title/tooltip), "—" como valor vazio no relatório.
- Cartões de contagem do topo (`AdminPage.jsx:2695-2717`): "Turmas" mostra `classes.length`; "Módulos de presença" mostra `attendanceModules.length` (só módulos ativos). Clicar leva à aba correspondente (TUR/FRQ).
- Aba "Frequência" não tem campo de busca nem filtros nas listagens; só o relatório tem filtros.
- Rotas de turma sem uso nestas abas: `GET /classes/{class_id}/students` (devolve `[{ id, class_id, student_code }]`, `classes.py:110-129`); não há chamada a ela na interface.
- Rotas de frequência sem uso nestas abas: `GET /attendance/students/{student_code}` (carteira do aluno, `require_self_or_admin`, com regra de que o aluno da plataforma padrão recebe 403 "Frequência disponível somente para participantes de eventos."; o admin pode consultar qualquer aluno, usando o evento ativo da sessão ou o único evento confirmado) e `GET /attendance/event-progress?event_id=` (usada na aba Eventos: `AdminPage.jsx:379-394`, retorna linhas de aluno × parte vinculada a curso com `state` "concluído"/"em andamento" e `attendance_class`).
- Mensagens do backend com acento ausente aparecem em dois textos de segurança de `auth_utils.py` ("Sessao invalida ou expirada."), não relacionadas a estas rotas.
- Pasta `docs/` e scripts `backend/migrate_*.py` (ex.: `migrate_add_integrity_states.py`) criaram as colunas `active`/`archived_at` de módulos e partes (não verificado linha a linha).
- Matrícula individual de aluno em curso (`Matricular aluno`, `createEnrollment`, `POST /enrollments`) e todas as ações sobre alunos e cursos estão nas abas Alunos e Cursos, fora deste arquivo.
- Não encontrado nestas abas: edição/exclusão de turma, remoção de aluno de turma, busca/seleção em massa de alunos, edição de status por aluno diretamente na tabela do relatório, reordenação por arrastar, visualização de arquivados, indicadores de carregamento e mensagens de erro persistentes.
