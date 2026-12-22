# Alunos e Cursos (abas "Alunos" e "Cursos" do Painel admin)

As duas abas ficam em `src/pages/AdminPage.jsx`: a constante `TABS` está nas linhas 15-22 (as duas primeiras entradas são `alunos` e `cursos`; a aba `alunos` é a ativa ao abrir, linha 154). A aba Alunos é desenhada por `renderAlunosTab` (linhas 1328-1495) e a aba Cursos por `renderCursosTab` (linhas 1497-1763). Os estados ficam nas linhas 153-236, os handlers nas linhas 275-710 e 1003-1051, e os componentes auxiliares `CourseCombobox` (24-92) e `SuggestInput` (94-132) no topo do arquivo. O modal "Redefinir senha" é montado no `return` principal (linhas 2637-2650), fora das abas. O admin chega lá assim: faz login com um e-mail listado em `ADMIN_EMAILS` (variável de ambiente do backend, `backend/auth_utils.py:122-125`), o login devolve `is_admin`, o Dashboard mostra o botão "Painel admin" (`src/pages/Dashboard.jsx:907-921`, só para admin) e `App.jsx:902` renderiza `AdminPage` quando `currentPage === "admin" && isAdmin`. Dentro do painel há duas navegações equivalentes para a mesma aba: os botões em forma de pílula (`nav`, linhas 2682-2693) e os cartões de estatística (linhas 2695-2717). O botão "← Voltar ao painel" (linha 2679) volta ao Dashboard.

Autorização, em todos os itens abaixo: o front não envia cabeçalho por chamada; `src/main.jsx:8-12` substitui `window.fetch` por `createAuthenticatedFetch` (`src/utils/authenticatedFetch.js`), que injeta `Authorization: Bearer <token>` em toda requisição para a API e chama `onUnauthorized()` em qualquer 401. No backend, quase todas as rotas citadas usam `Depends(require_admin)` (`auth_utils.py:254-257`, 403 "Acesso administrativo obrigatório."). Duas rotas usam `require_self_or_admin` (`auth_utils.py:260-263`): `PUT /students/{student_code}` e `POST /students/{student_code}/delete-account`. `is_admin` é calculado a cada requisição: `is_admin_email(student.email)` (e-mail do aluno está em `ADMIN_EMAILS`); não existe coluna de admin no banco.

---

## ALU-01 · Cadastrar aluno

**Referência:** `AdminPage.jsx:1331-1375` (formulário), `414-432` (`createStudent`); backend `routes/students.py:30-70`.

**O que faz:** Cartão "Cadastrar aluno" com três campos de texto e um botão. Campos (placeholders exatos): "Código", "Nome", "Email". Botão "Criar aluno". Ao enviar, o front faz `POST /students` com `{student_code, name, email}`, esvazia os três campos e recarrega todas as listas (`loadData`). Não há `required`, nem validação de formato de e-mail, nem mensagem de sucesso/erro: o formulário sempre limpa, mesmo quando o backend recusa.

**Objetivo aparente:** Pré-cadastrar manualmente uma pessoa (com código próprio escolhido pelo admin) para que ela possa ser matriculada, entrar em turma ou em lista de presença. (Inferido: é o caminho "convite manual", complementar ao autocadastro do aluno.)

**Regras e validações:**
- Front: nenhuma. Os campos podem ir vazios.
- Backend recusa (HTTP 200 com `{"success": false, "message": "Já existe um registro com este código ou e-mail."}`) se já existir `student_code` igual OU e-mail igual comparando `lower(trim(email))`. A comparação inclui contas desativadas (o código permanece reservado).
- O e-mail é gravado normalizado (`strip().lower()`, `normalize_email`).
- Não valida formato do e-mail, nem tamanho de código/nome (colunas: `student_code` String(100), `name` String(255), `email` String(255)).

**Dados e API:** `POST /students` (admin). Corpo `StudentCreateRequest {student_code, name, email}`. Cria linha em `students` (`created_at = utcnow`, `active` padrão True, `email_verified_at` NULL, `password_hash` NULL, `auth_token_version` 0) e uma linha em `registration_profiles` (`person_type = "not_informed"`). Resposta de sucesso: `{id, student_code, name, email, active}`.

**Pontos de atenção:**
- O front ignora a resposta: um duplicado falha em silêncio e o formulário é limpo (o admin não sabe que não criou). Uma reimplementação deveria exibir `message`.
- A conta nasce SEM senha e SEM e-mail verificado. Em `get_current_user` (`auth_utils.py:207-220`) uma conta com `email_verified_at` NULL não tem sessão válida (exceto e-mails de `ADMIN_EMAILS`). Portanto o aluno criado aqui não consegue operar até confirmar o e-mail/definir senha por outro fluxo (recuperação/verificação em `routes/auth*`, fora do recorte; "não verificado" qual fluxo exato o admin espera usar). A senha pode ser definida pelo admin em ALU-06.
- Nenhum e-mail de verificação ou convite é disparado por esta rota (não encontrado no código da rota).
- O vínculo com evento NÃO é criado aqui; vem de convites por e-mail na aba Eventos (`EventEmail`) e da confirmação do aluno (`EventMembership`).
- `student_code` é livre (não é gerado). Mesmo código não pode ser reaproveitado depois de "excluir" (ALU-07).

---

## ALU-02 · Matricular aluno

**Referência:** `AdminPage.jsx:1377-1433` (formulário), `693-710` (`createEnrollment`); backend `routes/enrollments.py:17-80`.

**O que faz:** Cartão "Matricular aluno" com dois `select` e o botão "Matricular". Primeiro select: opção vazia "Selecione aluno" e uma opção por aluno (rótulo = apenas `student.name`, valor = `student_code`), na ordem em que a API devolveu, sem ordenar e sem mostrar e-mail (homônimos ficam indistinguíveis). Segundo select: "Selecione curso" e uma opção por curso (rótulo = `title`, valor = `course_code`), na ordem da API, incluindo cursos arquivados/inativos. Ao enviar, faz `POST /enrollments` com `{student_code, course_code}`, limpa os dois selects e SEMPRE mostra `alert("Matrícula realizada!")`, independentemente da resposta.

**Objetivo aparente:** Dar a um aluno acesso direto a um curso específico (matrícula individual), independente de turma. (Para matrícula em lote por turma ver a aba "Turmas e matrículas", fora deste recorte.)

**Regras e validações:**
- Front: nenhuma (nem exige as duas seleções; enviar vazio deixa o backend recusar).
- Backend recusa com `{"success": false, "message": "Aluno ou curso não encontrado ou inativo."}` se: aluno inexistente ou `active = False`; curso inexistente ou `active = False` (arquivado); ou o curso pertence a um evento (`event_id`) que não existe ou está inativo.
- Se já existe matrícula (mesmo par aluno/curso), em vez de duplicar ela é reativada (`active = True`) e devolvida.
- Não verifica se o aluno pertence ao evento do curso, nem se o e-mail do aluno está verificado (a regra de escopo `student_can_access_course` só é aplicada na auto-matrícula do aluno, não aqui).

**Dados e API:** `POST /enrollments` (admin), corpo `EnrollmentCreateRequest {student_code, course_code}`. Tabela `enrollments` (`student_code`, `course_code`, `active`, `assigned_at = utcnow`). Resposta `{id, student_code, course_code, active}`.

**Pontos de atenção:**
- O alerta "Matrícula realizada!" aparece mesmo quando o backend recusou (`success: false`); o front não lê a resposta.
- O admin pode matricular qualquer aluno em curso de qualquer evento (o escopo do evento só é filtrado na visão do aluno, `get_student_courses`).
- Reativação: rematricular um par já existente (inclusive desativado por "exclusão" do aluno em ALU-07, mas o aluno desativado é recusado antes) apenas liga `active`.
- As listas dos selects vêm de `students` e `courses` carregados em `loadData`; não são recarregadas após matricular.
- Matrícula usa chaves lógicas (`student_code`, `course_code`), sem FK no banco.

---

## ALU-03 · Alunos cadastrados: agrupamento por plataforma padrão e por evento

**Referência:** `AdminPage.jsx:1435-1492`, `1307-1311`, `1443-1449`; helpers em `src/utils/accessSupport.js:11-22`; backend `routes/students.py:73-123`.

**O que faz:** Cartão "Alunos cadastrados" com o texto de ajuda: "Contagem por conta cadastrada, incluindo convites ainda sem acesso confirmado. Uma pessoa pode aparecer em mais de um evento; o total geral conta cada conta uma vez." Abaixo, blocos recolhíveis (`<details className="admin-collapse">`):
1. "Plataforma padrão (N)", ABERTO por padrão, com os alunos que não têm nenhuma associação a evento (nem confirmada nem convite).
2. Um bloco por evento (`events.map`), FECHADO por padrão, com o resumo "{nome do evento} ({X} cadastrados; {Y} com acesso confirmado)". X = alunos com associação (confirmada ou convite ativo) àquele evento; Y = os com vínculo confirmado (`hasConfirmedEvent`).
3. "Visão geral de todos os alunos (N)", FECHADO por padrão, com tabela completa (ver ALU-04), ou "Nenhum aluno cadastrado." se vazio.
Cada bloco usa a tabela de ALU-04; lista vazia mostra "Nenhum aluno nesta lista.".

**Objetivo aparente:** Separar visualmente as pessoas do ambiente padrão das de cada evento (ambientes isolados) e mostrar quem já confirmou acesso versus quem só foi convidado, mantendo uma lista geral. (Inferido.)

**Regras e validações:**
- "Associação" a evento = união de `student.events` (vínculos confirmados, `EventMembership` status "confirmed" não revogado, só para conta ativa e com e-mail verificado) com `student.event_invitations` (linhas `EventEmail` ativas cujo e-mail coincide, mesmo de eventos arquivados), deduplicadas por id do evento (`studentEventAssociations`).
- Um aluno pode aparecer em vários blocos de evento; o "total geral" (visão geral) conta cada conta uma vez.
- Não há busca, filtro, ordenação nem paginação de alunos. A ordem é a do banco (`db.query(Student).all()` sem `order_by`).

**Dados e API:** `GET /students` (admin), chamado em `loadData` (linha 276) junto com cursos, turmas, eventos e módulos de presença. Retorna por aluno: `id, student_code, name, email, active, email_verified, deactivated_at, person_type, accepted_terms_at, event (único ou null), events[], event_invitations[]`. Lê `students`, `registration_profiles`, `event_emails`, `events`, `event_memberships`. Nenhuma paginação (carrega tudo).

**Pontos de atenção:**
- `GET /students` devolve TAMBÉM contas desativadas (sem filtro `active`). O front não filtra: um aluno "excluído" (ALU-07) continua aparecendo nas listas e nos selects (ALU-02). Os campos `active`, `deactivated_at`, `email_verified`, `accepted_terms_at` são devolvidos mas NÃO são exibidos em nenhum lugar destas abas. Uma reimplementação que filtre ou mostre esses campos muda o comportamento.
- Aluno com convite a evento arquivado ainda entra no grupo do evento (o comentário do backend diz que isso preserva a origem administrativa).
- Aluno que só tem convite pendente aparece no bloco do evento, mas não ganha membership nem acesso a cursos.
- `event` (singular) só vem preenchido quando há exatamente um evento confirmado (compatibilidade).
- Os eventos iterados são todos os de `GET /events` (se eventos arquivados/inativos vêm ou não na lista: não verificado, depende de `routes/events.py`, fora do recorte).

---

## ALU-04 · Tabela de alunos e coluna "Tipo"

**Referência:** `AdminPage.jsx:1323-1326` (`renderStudentTable`), `1454-1490` (tabela da visão geral, duplicada à mão).

**O que faz:** Tabela com colunas "Código", "Nome", "E-mail" (na visão geral o cabeçalho é "Email"), "Tipo" e "Ações". "Tipo" mostra "Pessoa física" (`person_type === "pf"`), "Pessoa jurídica" (`"pj"`) ou "Não informado" (qualquer outro valor, inclusive `not_informed`). A coluna "Ações" tem três botões por linha: "Editar nome" (ALU-05), "Redefinir senha" (ALU-06) e "Excluir" (ALU-07, classe `danger-action`, vermelho claro).

**Objetivo aparente:** Listagem operacional para localizar a pessoa e agir sobre ela; o tipo (PF/PJ) é um dado do cadastro de inscrição que o admin só consulta aqui.

**Regras e validações:** Somente leitura; `person_type` vem de `registration_profiles` (valores `pf | pj | not_informed`; padrão "not_informed" se não houver perfil).

**Dados e API:** dados já carregados por `GET /students` (ver ALU-03).

**Pontos de atenção:**
- As tabelas dos blocos usam `.admin-table-wrap` (rolagem horizontal; `table` tem `min-width: 620px`); a tabela da visão geral NÃO está dentro desse wrapper (pode estourar em telas estreitas) e o botão "Excluir" dela tem `color: #b91c1c` inline adicional.
- Não há ações para editar e-mail, código ou tipo de pessoa, nem para reativar conta, nem para ver matrículas do aluno nestas abas.
- A mesma pessoa aparece com os mesmos botões em cada bloco em que está listada.

---

## ALU-05 · Editar nome do aluno

**Referência:** `AdminPage.jsx:1003-1018` (`editStudentName`); backend `routes/students.py:126-148`.

**O que faz:** Botão "Editar nome" abre `window.prompt("Nome do aluno:", <nome atual>)`. Se o admin cancelar (`null`) ou deixar vazio/só espaços, nada acontece (sem mensagem). Caso contrário faz `PUT /students/{student_code}` com `{name: <nome aparado>}`; se `success` for falso mostra `alert(data.message || "Não foi possível alterar o nome.")`; se der certo recarrega as listas.

**Objetivo aparente:** Corrigir grafia/nome exibido em relatórios e certificados sem recriar a conta. (Inferido.)

**Regras e validações:** Backend: o aluno precisa existir e estar ativo ("Aluno não encontrado."); nome vazio após `strip` é recusado ("O nome não pode ficar vazio."). Só o campo `name` é aceito (`StudentUpdateRequest {name?}`); e-mail e código não são editáveis.

**Dados e API:** `PUT /students/{student_code}` (autorização `require_self_or_admin`: o próprio aluno também pode chamar). Tabela `students.name`.

**Pontos de atenção:** usa `prompt` nativo do navegador (sem modal). A rota é compartilhada com a edição pelo próprio aluno. Contas desativadas não podem ser renomeadas.

---

## ALU-06 · Redefinir senha do aluno (modal)

**Referência:** `AdminPage.jsx:1020-1051` (`resetStudentPassword`), `2637-2650` (modal), estados 160-162; backend `routes/students.py:151-172`.

**O que faz:** O botão "Redefinir senha" da linha define `passwordResetTarget` e abre um modal sobre toda a tela (fundo escuro, sem fechar ao clicar fora) com título "Redefinir senha", o nome e o e-mail do aluno, dois campos de senha (placeholders "Nova senha (mínimo 6 caracteres)" e "Confirmar nova senha", ambos `required` e `minLength=6`) e os botões "Cancelar" e "Salvar nova senha". Validações no front, com `alert`: "A senha precisa ter pelo menos 6 caracteres." e "A confirmação da senha não confere.". Sucesso: `alert("Senha de <nome> redefinida com sucesso.")`, fecha o modal e limpa os dois campos. Erro do backend: `alert(data.message || "Não foi possível redefinir a senha.")` (modal permanece aberto). "Cancelar" fecha e limpa os campos.

**Objetivo aparente:** Permitir ao admin atribuir uma nova senha a quem esqueceu ou ainda não tem senha (conta criada em ALU-01), sem depender do e-mail de recuperação. (Inferido.)

**Regras e validações:** mínimo 6 caracteres (front sobre o valor bruto; backend sobre o valor após `strip()`, mensagem "A senha precisa ter pelo menos 6 caracteres."); aluno precisa existir e estar ativo ("Aluno não encontrado."). Nenhuma regra de complexidade, sem máximo.

**Dados e API:** `POST /students/{student_code}/reset-password` (admin), corpo `AdminResetPasswordRequest {new_password}`. Grava `students.password_hash` (via `hash_password`) e incrementa `auth_token_version`.

**Pontos de atenção:**
- Incrementar `auth_token_version` invalida todas as sessões/tokens ativos do aluno (logout forçado em todos os dispositivos).
- A senha digitada é gravada com `strip()` no backend: espaços nas pontas são descartados, mas o front não aparou.
- Não altera `email_verified_at`; portanto redefinir a senha de uma conta não verificada não a libera para entrar (ver `get_current_user`). Se o login tem fluxo próprio de verificação: não verificado.
- A senha trafega em claro no corpo HTTPS; não há e-mail avisando o aluno (não encontrado).
- O modal existe no `return` global: poderia ser aberto de qualquer aba, mas só os botões de ALU-04 o acionam.

---

## ALU-07 · Excluir aluno (desativação com histórico preservado)

**Referência:** `AdminPage.jsx:585-604` (`deleteStudent`); backend `routes/students.py:175-236` (`_deactivate_student`, `delete_student`).

**O que faz:** Botão "Excluir" pede `window.confirm('Tem certeza que quer excluir o aluno "<nome>"? Isso remove o acesso dele a todos os cursos e não pode ser desfeito.')`. Se confirmar, `DELETE /students/{student_code}`; se `success` falso: `alert(data.message || "Não foi possível excluir o aluno.")`; senão recarrega listas. Não há mensagem de sucesso.

**Objetivo aparente:** Revogar o acesso de uma pessoa (ex.: pedido de remoção, cadastro indevido) sem perder o histórico acadêmico.

**Regras e validações:** o aluno precisa existir e estar ativo, senão "Aluno não encontrado." (clicar de novo num aluno já desativado dá esse erro).

**Dados e API:** `DELETE /students/{student_code}` (admin). Efeitos (`_deactivate_student`, uma transação): `students.active = False`, `deactivated_at = utcnow`, `auth_token_version += 1` (derruba sessões); revoga todos os `EventMembership` não revogados (`status = "revoked"`, `revoked_at`); marca como usados os `EmailVerificationToken` e `PasswordResetToken` pendentes (`used_at`); desativa TODAS as `Enrollment` ativas do aluno. Resposta: `{success: true, message: "Conta desativada e histórico preservado."}`.

**Pontos de atenção:**
- É EXCLUSÃO LÓGICA, apesar do texto "não pode ser desfeito" e do nome do botão. Não apaga linhas; o `student_code` e o e-mail continuam reservados (cadastrar de novo com os mesmos dá "Já existe um registro...").
- Como `GET /students` não filtra inativos, a linha continua na tabela após "Excluir" (ALU-03); não existe botão de reativar nas abas.
- Não remove o aluno de turmas (`ClassStudent`), de presenças nem de sessões SCORM (comportamento da rota: só os itens listados acima).
- Existe também `POST /students/{student_code}/delete-account` (auto-exclusão pelo aluno, exige senha atual) que usa o mesmo `_deactivate_student`; não faz parte do painel, mas partilha a regra.

---

## ALU-08 · Carga inicial dos dados e contador "Alunos"

**Referência:** `AdminPage.jsx:275-302` (`loadData`), `2695-2717` (cartões), `414-432` e demais chamadas a `loadData()`.

**O que faz:** Ao montar `AdminPage`, `loadData()` busca em sequência `GET /students`, `/courses`, `/classes`, `/events` e `/attendance/modules` e preenche `students`, `courses`, `classes`, `events` e `attendanceModules`. Esse é o único carregamento das duas abas; depois de cada criação/edição/exclusão o handler chama `loadData()` de novo (sem indicador de carregamento). O cartão "Alunos" (cabeçalho do painel) mostra `students.length`; o cartão "Cursos" mostra `courses.length`. Clicar num cartão troca de aba.

**Objetivo aparente:** Mostrar de relance o volume de cadastros e dar atalho de navegação. (Inferido.)

**Regras e validações:** sem tratamento de erro (sem `try/catch`): se uma chamada falhar ou não devolver JSON, o `loadData` lança e o estado fica antigo. Um 401 dispara o logout global (`authenticatedFetch`).

**Dados e API:** cinco GETs listados; os dois que pertencem a este recorte são `GET /students` e `GET /courses`.

**Pontos de atenção:** o contador "Alunos" inclui contas desativadas (ALU-03) e o de "Cursos" inclui arquivados (CUR-03). Não há atualização automática periódica; só ao entrar no painel e após ações. Trocar de aba não recarrega os dados.

---

## CUR-01 · Cadastrar curso (formulário com upload do pacote SCORM)

**Referência:** `AdminPage.jsx:1500-1610` (formulário), `455-525` (`createCourse`), estado `courseForm` 211-220; backend `routes/courses.py:78-121`, `scorm_package.py:22-120`, `scorm_publication.py:217-302`.

**O que faz:** Cartão "Cadastrar curso" com, nesta ordem: "Título"; "Código" (ver CUR-02); botão "Gerar novo código"; `select` de escopo com a opção "Curso público (visível pra todo mundo)" e uma "Evento: <nome>" por evento; "Cor principal do curso" (`input type="color"`, padrão `#152A47`); "Nota mínima para aprovação (0 a 100)" (número, padrão 80); "Ferramenta de IA" (CUR-08); "Carga horária (em horas)" (número inteiro, `min=1`, placeholder "Ex.: 4"); seletor de arquivo (`accept=".zip"`); botão "Criar curso". Ao enviar, valida o código (CUR-02), monta `FormData` (`title`, `course_code`, `file`, `event_id` só se escolhido, `color_primary` se houver, `passing_score` = valor ou 80, `tool` só se preenchido e aparado, `duration_hours` só se não vazio) e faz `POST /courses/upload`. Sucesso: `alert("Curso cadastrado com sucesso!")`, limpa o formulário (cor volta a `#152A47`, nota a 80) e recarrega as listas. Falhas: `alert` com `data.detail || data.message || "Não foi possível publicar o curso."`; se o servidor estiver inacessível: `alert("Não foi possível conectar ao servidor para publicar o curso.")`. Em falha o formulário é preservado. Não há barra de progresso nem desabilitação do botão durante o envio.

**Objetivo aparente:** Publicar no LMS um novo curso a partir de um pacote SCORM (zip), definindo quem o vê (público ou de um evento), sua cor, nota de corte e metadados do catálogo.

**Regras e validações:**
- Front: código segue `^[A-Za-z0-9][A-Za-z0-9_-]{0,99}$`, senão `alert("Informe um código sem espaços, com até 100 letras, números, _ ou -. Você pode usar Gerar novo código.")`; código já existente na lista local (inclusive arquivado) recusado com `alert("Esse código já está reservado por um curso, inclusive se estiver arquivado. O título pode se repetir; use Gerar novo código.")`. O título NÃO é validado no front (sem `required`), nem a presença do arquivo, nem a faixa da nota/carga (apenas atributos `min`/`max` do input).
- Backend (`/courses/upload`): `catalog_status` válido (`active|coming_soon|completed`, o front não envia; padrão "active"); evento informado deve existir e estar ativo ("Evento não encontrado ou inativo."); código revalidado pela mesma regex ("Código do curso inválido: use letras, números, _ ou -."); pacote validado por `prepare_package`: limites configuráveis por env (`SCORM_MAX_UPLOAD_BYTES` 100 MB, `SCORM_MAX_EXTRACTED_BYTES` 500 MB, `SCORM_MAX_FILE_BYTES` 100 MB, `SCORM_MAX_ENTRIES` 10000, `SCORM_MAX_EXPANSION_RATIO` 200), "ZIP deve conter exatamente um imsmanifest.xml.", manifesto validado (limite 2 MB, `scorm_manifest`); `publish_course` recusa código já cadastrado ("Código de curso já cadastrado.") e pasta FTP já existente ("Pasta FTP já existe para um novo curso; não será sobrescrita.").
- `passing_score or 80` no backend: nota 0 vira 80.
- Erros de pacote/publicação voltam com HTTP 200 e `{success:false, message}`; publicação em andamento vira HTTP 409 e erro de banco/recuperação HTTP 503 (`detail`).

**Dados e API:** `POST /courses/upload` (admin), multipart: `title, course_code, file, event_id, color_primary, passing_score, tool, duration_hours` (a rota também aceita `catalog_url, thumbnail_url, short_description, catalog_status`, que o painel NÃO envia). Fluxo no backend: extrai o zip em diretório temporário, valida, publica por FTP (host `147.93.37.72`, base `/public_html/scorm`, senha em `FTP_PASSWORD`) com staging + renomeação + journal (`ScormPublication`, chave = código), depois grava `Course` e atualiza o catálogo (`touch_catalog`) na mesma transação. `scorm_path = {SCORM_PUBLIC_BASE_URL ou https://lms.iaclube.help/scorm}/{código}/{launcher do manifesto}`. Tabelas: `courses` (`title, course_code UNIQUE, scorm_path, active=True, event_id, color_primary, passing_score, tool, duration_hours, catalog_*, created_at`), `scorm_publications`. Resposta: `{id, title, course_code, scorm_path, event_id, color_primary, passing_score, catalog_status, recovery_pending, message: "Course uploaded successfully"}`.

**Pontos de atenção:**
- `event_id` vazio = curso PÚBLICO (`event_id` NULL, catálogo padrão); preenchido = só aparece para alunos desse evento.
- Se nenhum arquivo for escolhido, `formData.append("file", null)` envia a string "null"; o backend deve responder 422 com `detail` em lista e o `alert` mostraria algo ilegível (inferido, não testado).
- O front e o backend validam o código duplicadamente; a unicidade final é do backend/FTP.
- Existe também `POST /courses` (JSON, `CourseCreateRequest` com `scorm_path` obrigatório) que cria curso sem upload; o painel não usa.
- O título pode se repetir; o código nunca (nem de arquivado).
- A cor só pode ser escolhida na criação (CUR-04 não edita a cor).
- `catalog_url`, `thumbnail_url`, `short_description`, `catalog_status` existem no modelo/API mas não têm campo no painel destas abas (provavelmente editados em outra tela; não encontrado neste recorte).

---

## CUR-02 · Código do curso: sugestão automática e "Gerar novo código"

**Referência:** `AdminPage.jsx:434-453` (`suggestCourseCode`), `1504-1540`, estado `courseCodeSuggestion` (221).

**O que faz:** Ao digitar o "Título", se o campo "Código" estiver vazio ou ainda igual à última sugestão, o código é preenchido sozinho com um "slug" do título: remove acentos (NFD), minúsculas, troca qualquer sequência fora de `a-z0-9` por `-`, apara hífens, máximo 100 caracteres. Se o slug já existir entre os cursos carregados (inclusive arquivados) acrescenta `-2`, `-3`... (respeitando os 100 caracteres). Se o admin editar o código à mão, a sugestão deixa de sobrescrevê-lo. O botão "Gerar novo código" (desabilitado enquanto o título estiver vazio) recalcula a sugestão a partir do título atual e sobrescreve o campo. Texto de ajuda abaixo do campo: "O título pode se repetir. Cada curso precisa de um código diferente, inclusive dos arquivados."

**Objetivo aparente:** Evitar que o admin invente códigos e colida com um já usado, já que o código é a chave estável do curso (pasta SCORM, matrículas, sessões, presenças).

**Regras e validações:** formato `[A-Za-z0-9][A-Za-z0-9_-]{0,99}`; unicidade checada apenas contra a lista local (o backend decide de verdade).

**Dados e API:** nenhum endpoint (cálculo local sobre `courses` de `GET /courses`).

**Pontos de atenção:** o código vira nome de pasta no FTP e parte da URL pública do SCORM; nunca é editável depois (o modal CUR-04 mostra o código mas não o altera). A unicidade considera arquivados porque o código é uma chave lógica sem FK. Título só com símbolos gera slug vazio (campo "Código" fica vazio).

---

## CUR-03 · Cursos cadastrados: cartões, busca e "Mostrar arquivados"

**Referência:** `AdminPage.jsx:1612-1654`, `1312-1321` (`filteredCourses`), `1287-1292` (`eventNameFor`), CSS `.admin-course-card` 2671-2672; backend `routes/courses.py:229-257`.

**O que faz:** Cartão "Cursos cadastrados" com campo de busca (placeholder "Pesquisar por título, código, evento ou ferramenta", 280 px) e a caixa "Mostrar arquivados" (desmarcada por padrão). Os cursos aparecem como grade de cartões clicáveis (`repeat(auto-fill, minmax(240px, 1fr))`), cada um com: título em negrito, bolinha verde (ativo, tooltip "Ativo") ou cinza (tooltip "Arquivado"), selo com o nome do evento ou "Público", a palavra "Arquivado" quando inativo e o código do curso em cinza pequeno. Clicar abre o modal de CUR-04. Estados vazios: "Nenhum curso cadastrado." (sem cursos) e "Nenhum curso encontrado nesta visualização. Use Mostrar arquivados para consultar o histórico." (filtros sem resultado).

**Objetivo aparente:** Catálogo administrativo para achar, abrir e gerir cursos, com os arquivados escondidos por padrão mas consultáveis.

**Regras e validações:**
- Filtro de arquivados: com a caixa desmarcada, só `course.active` verdadeiro.
- Busca: texto aparado e em minúsculas, "contém" em qualquer um de `title`, `course_code`, `tool` e nome do evento (ou "público" quando sem evento: o nome vem de `eventNameFor`, que devolve "Público").
- Ordenação fixa: por título, `localeCompare("pt-BR")` (sem opção de trocar). Quando `event_id` aponta para evento não encontrado em `events`, o selo mostra "Público".

**Dados e API:** `GET /courses` (admin) devolve todos os cursos (ativos e arquivados) com `id, title, course_code, scorm_path, active, archived_at, event_id, color_primary, passing_score, tool, duration_hours, catalog_url, thumbnail_url, short_description, catalog_status, created_at`. Tabela `courses`. Filtro e ordenação são feitos só no front. (Nota: `GET /courses/public` é a lista do aluno, outra rota.)

**Pontos de atenção:** o cartão não mostra cor, nota, carga horária, ferramenta, URL do SCORM nem número de matriculados (só aparecem ao abrir o modal, e alguns nem lá: a cor e o `scorm_path` não aparecem). O contador "Cursos" do topo conta todos, inclusive arquivados. Não há paginação. "Ativo/Arquivado" é uma única flag (`active`); `archived_at` é gravado mas não exibido.

---

## CUR-04 · Detalhe e edição do curso (modal)

**Referência:** `AdminPage.jsx:1656-1760` (modal), `606-620` (abrir/fechar), `629-654` (`saveCourseEdits`), `552-569` (`requestCourseChange`); backend `routes/courses.py:332-423`.

**O que faz:** Clicar no cartão abre um modal (fundo escuro; clicar fora ou no "✕" fecha). Cabeçalho: título do curso, selo do evento/"Público", "● Ativo" (verde) ou "● Arquivado" (cinza) e o código. Formulário com: "Título", `select` de escopo ("Público" + um item por evento), "Nota mínima para aprovação (0 a 100)", "Ferramenta de IA" (CUR-08), "Carga horária (em horas)" e botão "Salvar alterações". Rodapé do modal, separado por linha: "Trocar SCORM" (CUR-05), "Desativar"/"Ativar" (CUR-06) e "Arquivar"/"Já arquivado" (CUR-07). Salvar envia `PUT /courses/{code}` com `{title, event_id (número, ou 0 para público), passing_score, tool (aparado), duration_hours (número ou null)}`; sucesso fecha o modal e recarrega as listas (sem mensagem de sucesso).

**Objetivo aparente:** Ajustar o cadastro de um curso já publicado (nome, escopo, nota de corte, metadados do catálogo) sem republicar o pacote.

**Regras e validações:**
- Front: nota precisa ser número entre 0 e 100 (`alert("Informe uma nota entre 0 e 100.")`); carga horária, se preenchida, inteiro >= 1 (`alert("Informe uma quantidade inteira de horas maior que zero.")`). Título não é validado (pode ir vazio).
- Backend recusa: curso com publicação SCORM pendente (HTTP 409 "Curso possui publicação pendente."); curso inexistente ou arquivado quando a requisição não reativa ("Curso não encontrado."); evento inexistente/inativo ("Evento não encontrado ou inativo."); mudança de evento quando já existem matrículas, sessões ou partes de presença vinculadas (HTTP 409 "Curso possui matrículas, sessões ou partes vinculadas; não altere seu evento."); nota fora de 0-100 ("A nota mínima deve ficar entre 0 e 100."); carga horária negativa ("A carga horária não pode ser negativa.").
- Mensagens de erro chegam por `alert(data.detail || data.message || "Não foi possível alterar o curso.")`; falha de rede: `alert("Não foi possível conectar ao servidor para alterar o curso.")`.

**Dados e API:** `PUT /courses/{course_code}` (admin), corpo `CourseUpdateRequest` (todos opcionais: `title, active, event_id, color_primary, passing_score, tool, duration_hours, catalog_url, thumbnail_url, short_description, catalog_status`; o painel só envia os cinco citados). Atualiza `courses` (`updated_at`) e chama `touch_catalog` (invalida/versiona o catálogo público).

**Pontos de atenção:**
- Em `PUT`, campo `null` significa "não alterar". Logo, apagar a "Carga horária" no modal (envia `duration_hours: null`) NÃO limpa o valor no banco; só dá para trocar por outro número. Já a ferramenta vazia (`""`) é gravada como string vazia.
- Cursos arquivados podem ser abertos no modal, mas "Salvar alterações" neles falha com "Curso não encontrado." (o backend só aceita editar curso arquivado se a requisição for de reativação). É preciso Ativar antes (CUR-06).
- `event_id: 0` é o código para "voltar a ser público"; o front envia 0 quando o select está em "Público".
- Mover de escopo é bloqueado depois que há histórico; quem quiser mover precisa de outro curso.
- A cor principal (`color_primary`) existe na API mas não é editável aqui (só na criação, CUR-01).
- O modal busca o curso por `course_code` em `courses`; se a lista recarregar e ele sumir, o modal não renderiza.

---

## CUR-05 · Trocar o arquivo SCORM de um curso

**Referência:** `AdminPage.jsx:527-550` (`replaceCourseFile`), `1727-1739` (botão), CSS `.admin-file-action` 2657-2658; backend `routes/courses.py:124-155`.

**O que faz:** No modal, o "botão" "Trocar SCORM" é na verdade um `label` com `input type="file"` oculto (`accept=".zip,application/zip"`). Ao escolher um arquivo aparece `window.confirm('Trocar o arquivo SCORM de "<título>"? Matrículas, conclusões e presenças serão mantidas.')`. Confirmando, envia `POST /courses/{code}/replace-file` com o arquivo. Se `data.success` for falso: `alert(data.message || "Não foi possível trocar o arquivo SCORM.")`. Sucesso: `alert(data.message)` ("Arquivo SCORM substituído. Progresso, conclusões e presenças foram preservados."). O input é zerado (`e.target.value = ""`) para permitir reenviar o mesmo arquivo.

**Objetivo aparente:** Atualizar o conteúdo do curso (nova versão do pacote) mantendo o código, as matrículas, o progresso e as presenças.

**Regras e validações:** curso precisa existir e estar ativo ("Curso não encontrado ou arquivado."); mesmo pipeline de validação de pacote de CUR-01 (limites, manifesto único); recusa de publicação concorrente (HTTP 409); falha de recuperação HTTP 503 ("Substituição pendente de reconciliação. Consulte o journal SCORM.").

**Dados e API:** `POST /courses/{course_code}/replace-file` (admin), multipart `file`. Publica via `publish_course(root, code)` sem metadados: faz staging na FTP, move a pasta atual para backup, instala a nova e só então atualiza `courses.scorm_path`/`updated_at`/catálogo. Resposta `{success, recovery_pending, message}`.

**Pontos de atenção:**
- Os erros HTTP 409/503 chegam com `detail` e sem `success`; o front mostra a mensagem genérica "Não foi possível trocar o arquivo SCORM." (não lê `detail`); se a resposta não for JSON, `response.json()` lança erro sem tratamento.
- Não recarrega as listas depois (o `scorm_path` pode mudar se o launcher do manifesto mudar, e o front não atualiza).
- Sem indicador de carregamento durante o upload (pode demorar: FTP).
- `recovery_pending: true` significa que a versão nova já valeu mas a limpeza do backup falhou; o front não avisa.
- Exige curso ativo; arquivado precisa ser reativado antes.

---

## CUR-06 · Ativar / Desativar curso

**Referência:** `AdminPage.jsx:622-627` (`toggleCourseActive`), `1741-1743`; backend `routes/courses.py:347-356,372-374`.

**O que faz:** Botão do modal com rótulo "Desativar" (curso ativo) ou "Ativar" (arquivado). Envia `PUT /courses/{code}` com `{active: !course.active}`, sem confirmação. Sucesso: recarrega as listas e fecha o modal, sem mensagem. Erro: `alert` via `requestCourseChange`.

**Objetivo aparente:** Tirar o curso do catálogo dos alunos temporariamente ou trazê-lo de volta (reativar um arquivado).

**Regras e validações:** reativar exige que o evento do curso (se houver) exista e esteja ativo ("Evento não encontrado ou inativo."); recusa se há publicação SCORM pendente (409).

**Dados e API:** `PUT /courses/{course_code}`; define `courses.active` e `archived_at` (NULL ao ativar, `utcnow` ao desativar); chama `touch_catalog`.

**Pontos de atenção:** "Desativar" produz exatamente o mesmo estado que "Arquivar" (CUR-07: `active=False`, `archived_at` preenchido), mas sem confirmação e sem a mensagem de histórico. Não há estado intermediário "inativo mas não arquivado". Matrículas existentes não são alteradas ao desativar; elas somem da visão do aluno porque `get_student_courses` e o catálogo filtram `Course.active`.

---

## CUR-07 · Arquivar curso

**Referência:** `AdminPage.jsx:571-583` (`deleteCourse`), `1745-1755`; backend `routes/courses.py:426-466`.

**O que faz:** Botão vermelho (`danger-action`) com rótulo "Arquivar", ou "Já arquivado" e desabilitado quando o curso já está inativo. Pede `window.confirm('Arquivar o curso "<título>"? Ele sairá do catálogo dos alunos. Matrículas e histórico serão preservados.')`. Confirmando, `DELETE /courses/{code}`; sucesso: `alert(data.message || "Curso arquivado e histórico preservado.")`, recarrega e fecha o modal.

**Objetivo aparente:** "Excluir" sem perder histórico: tirar o curso de circulação preservando matrículas, sessões e presenças, que usam o `course_code` como chave lógica.

**Regras e validações:** recusa se há publicação pendente (409); "Curso não encontrado." se não existe; se já arquivado, o backend responde sucesso com `already_archived: true` e "Curso já está arquivado. O histórico foi preservado.".

**Dados e API:** `DELETE /courses/{course_code}` (admin). Efeito: `courses.active = False`, `archived_at = utcnow`, `touch_catalog`. NÃO remove arquivos da FTP, nem matrículas, sessões ou partes de presença (o auxiliar `remove_dir_ftp` existe no módulo, mas a rota atual não o chama).

**Pontos de atenção:** exclusão sempre lógica; o código continua reservado para sempre (CUR-02). Os arquivos SCORM continuam no servidor. Para reverter use "Ativar" (CUR-06).

---

## CUR-08 · Campo "Ferramenta de IA" com sugestões (SuggestInput)

**Referência:** `AdminPage.jsx:94-132` (`SuggestInput`), usos em 1580-1586 e 1709-1715.

**O que faz:** Campo de texto livre "Ferramenta de IA" (placeholder "Ex.: ChatGPT, Canva, Gemini") com lista suspensa de sugestões ao focar. As opções são os valores distintos de `tool` dos cursos já cadastrados (`courses.map(c => c.tool)`), sem vazios, ordenados A-Z em pt-BR (sem distinguir maiúsculas/acentos). Enquanto o admin digita, filtra por "contém" (sem diferenciar caixa) e esconde a opção idêntica ao texto digitado. Clicar numa sugestão preenche o campo e fecha a lista; ao sair do campo a lista fecha com atraso de 150 ms (para permitir o clique). O campo ocupa no máximo 50% da largura (mín. 220 px). Aparece no formulário de CUR-01 e no modal de CUR-04.

**Objetivo aparente:** Padronizar a grafia da ferramenta entre cursos, sem manter uma tabela fixa de ferramentas (reaproveita o que já foi digitado), já que o catálogo público exibe a ferramenta como etiqueta.

**Regras e validações:** texto livre, aparado antes do envio; vazio no cadastro = não envia (`tool` NULL); vazio na edição = envia `""`. Backend: coluna `courses.tool` String(255), sem validação.

**Dados e API:** campo `tool` em `POST /courses/upload` e `PUT /courses/{code}`; sugestões 100% locais. O catálogo público usa `Course.tool` como fallback quando o curso não tem ferramentas vinculadas nas entidades do catálogo "C1" (`routes/courses.py:306-309`).

**Pontos de atenção:** a lista de sugestões é derivada dos dados, portanto cresce com erros de digitação já cadastrados. Há também entidades de catálogo (ferramentas/áreas/perfis, `load_course_catalog_labels`) que não são editadas nestas abas.

---

## Itens menores

- Todas as mensagens são `alert`/`confirm`/`prompt` nativos do navegador; não há toasts nem estado de "carregando" em nenhum fluxo de Alunos/Cursos.
- Nenhum `InfoHint` é usado nas abas Alunos e Cursos (o componente é importado na linha 13 e só aparece em Eventos, linhas ~2254 e ~2490).
- `CourseCombobox` (linhas 24-92; busca por título + nome do evento, opção "Nenhum curso vinculado", botão "✕" com tooltip "Remover curso vinculado") NÃO é usado em Alunos nem em Cursos; é usado nas abas Turmas e Frequência (linhas 1962 e 2163). Está listado aqui só porque faz parte do bloco de componentes auxiliares.
- Os cartões de estatística do topo ("Alunos" e "Cursos") e as pílulas da navegação levam à mesma aba; o cartão ativo fica escuro.
- Estilos usados: `.admin-collapse` (blocos recolhíveis, linhas 2669-2670), `.admin-event-badge` (selo do evento, 2673), `.admin-course-card` (cartão do curso, 2671-2672), `button.danger-action` (vermelho claro, 2656), `.admin-file-action` (botão de arquivo, 2657).
- O título do cabeçalho é "Painel Administrativo", com o subtítulo "Cadastre, organize e acompanhe alunos, cursos, eventos e presença." e o rótulo "GESTÃO DA PLATAFORMA".
- A bolinha de status do cartão de curso tem tooltip (`title`) "Ativo"/"Arquivado".
- O botão "Gerar novo código" fica desabilitado enquanto o título estiver vazio (aparado).
- A seleção do select de escopo no cadastro mostra "Evento: <nome>"; no modal mostra só "<nome>" e "Público".
- Cores padrão do curso: `#152A47` (azul escuro, a mesma do tema do painel); é o único valor enviado se o admin não mexer.
- Na criação, `passing_score` e `duration_hours` do formulário vêm como string; `duration_hours` vazio não é enviado.
- Rotas do recorte no backend: `POST/GET /students`, `PUT/DELETE /students/{code}`, `POST /students/{code}/reset-password`, `POST /enrollments`, `POST /courses/upload`, `POST /courses/{code}/replace-file`, `GET /courses`, `PUT/DELETE /courses/{code}`. Existem mas o painel (nestas abas) não usa: `POST /courses`, `GET /courses/public`, `POST /students/{code}/enroll/{course}` (auto-matrícula, `require_self_or_admin`), `GET /students/{code}/courses`, `POST /students/{code}/delete-account`.
- Modelos tocados: `Student`, `RegistrationProfile`, `Enrollment`, `EventMembership`, `EmailVerificationToken`, `PasswordResetToken`, `EventEmail`, `Event` (alunos); `Course`, `ScormPublication`, e leitura de `Enrollment`, `CourseSession`, `AttendanceModulePart` para a trava de mudança de evento (cursos).
- Admin é definido por e-mail em `ADMIN_EMAILS` (separado por vírgulas, sem diferenciar caixa); um admin com `email_verified_at` NULL ainda consegue operar (exceção explícita em `get_current_user`).
