# Acesso e estrutura do modo administrador (ACS)

**Onde está no código.** Backend: `backend/auth_utils.py` (identidade admin, token, guardas `require_admin` e `require_self_or_admin`), `backend/routes/auth.py` (login, troca de ambiente, logout), `backend/routes/events.py` (`GET /events`). Frontend: `src/main.jsx` (fetch autenticado global), `src/utils/authenticatedFetch.js`, `src/App.jsx` (sessão, roteamento interno, histórico, `switchEnvironment`), `src/pages/Dashboard.jsx` (barra de admin), `src/utils/switchEvent.js` (troca de ambiente), `src/utils/appHistory.js` (histórico), `src/utils/environmentSwitcher.js` e `src/utils/environmentChooser.js` + `src/components/EnvironmentSwitcher.jsx` (escolha pública de ambiente, não é o seletor do admin) e o cabeçalho/abas de `src/pages/AdminPage.jsx`. O conteúdo de cada aba do painel está nos outros arquivos do glossário (o modal "Redefinir senha" está detalhado no arquivo 01). Números de linha são aproximados.

Convenções deste arquivo: "admin" é quem passa em `is_admin_email`; "aluno logado" é qualquer pessoa com token válido; as demais siglas de prefixo deste glossário são REL (relatório), CAT (catálogo/trilhas), SCO (SCORM/publicação) e OPS (manutenção), no arquivo 04.

---

## ACS-01 · Como alguém vira administrador (`ADMIN_EMAILS`)

**O que faz.** Não existe cadastro, convite, papel ou tabela de administradores. Ser admin é uma propriedade calculada a cada requisição: o e-mail da conta (`students.email`) precisa constar na variável de ambiente `ADMIN_EMAILS` (lista separada por vírgula, sem diferenciar maiúsculas). Referência: `backend/auth_utils.py:122` (`is_admin_email`).

**Objetivo aparente.** Provisionar o administrador pelo operador do servidor (quem edita o `.env` da VPS), sem depender de interface e sem expor um caminho de promoção para usuários comuns (inferido).

**Regras e validações.**
- `is_admin_email(email)` lê `os.getenv("ADMIN_EMAILS", "")`, faz `split(",")`, `strip().lower()` em cada item, ignora itens vazios e testa `email.lower() in admins`. A variável é relida a cada chamada (alterar o `.env` exige reiniciar o serviço da API para o processo enxergar o novo valor).
- `backend/.env.example:19-20` documenta: "Lista de administradores separada por vírgula." com `ADMIN_EMAILS=` vazio. Em homologação, `backend/staging_config.py:89` exige a variável (`required("ADMIN_EMAILS")`).
- A conta precisa existir como `Student` (com `password_hash`) e estar `active`. Não foi encontrado script ou rota que crie o primeiro admin: `POST /students` exige um admin já logado, e o cadastro público bloqueia e-mails admin novos (ver abaixo). Provisionamento inicial da linha em `students`: **não encontrado** (provavelmente inserção manual no banco ou via migração/manual do operador).
- O cadastro público não pode criar um e-mail admin: em `backend/routes/auth.py:673`, `if not existing and is_admin_email(email): eligible = False` ("Reservas administrativas continuam proibidas para criacao publica").
- Uma conta não pode trocar o próprio e-mail para um endereço admin: `routes/auth.py:1160` (`change_email`) e `routes/auth.py:921` (`verify_email`, finalização de `email_change`) recusam `is_admin_email(target_email)` com mensagem genérica.

**Dados e API.** Variável `ADMIN_EMAILS`; tabela `students` (`email`, `active`, `password_hash`, `auth_token_version`, `email_verified_at`). O campo `is_admin` volta nas respostas de `POST /auth/login` e `POST /auth/switch-event` dentro de `student` (`routes/auth.py:501` e `:573`). Nenhum endpoint lista ou edita administradores.

**Pontos de atenção.**
- Perder o e-mail da lista (ou o admin trocar o próprio e-mail por `POST /auth/change-email` para um endereço que não esteja na lista) faz a conta deixar de ser admin imediatamente, mesmo com o token antigo, porque `is_admin` é recalculado em `get_current_user`.
- Não há papel intermediário (professor, monitor): quem acessa o "Relatório do professor" é admin pleno.
- Uma versão nova do admin que introduza papéis ou convites precisa decidir o que acontece com este mecanismo baseado em variável de ambiente.

---

## ACS-02 · Token de sessão assinado e validação a cada requisição

**O que faz.** O login devolve um token próprio (não é JWT padrão) no formato `base64url(payload).base64url(assinatura HMAC-SHA256)`. O frontend o guarda em `localStorage` (`accessToken`) e o envia como `Authorization: Bearer <token>`. A cada requisição protegida, `get_current_user` (`backend/auth_utils.py:164`) valida o token e **reconsulta o banco**.

**Objetivo aparente.** Sessão sem estado no servidor, mas revogável imediatamente (troca de senha, logout, desativação) e com escopo de ambiente (evento) assinado (inferido).

**Regras e validações.**
- Payload: `sub` (student_code), `ver` (`students.auth_token_version`), `exp` (agora + TTL) e, opcionalmente, `evt` (id do evento ativo; inteiro positivo, booleano é recusado) — `create_access_token`, `auth_utils.py:126`.
- TTL: `AUTH_TOKEN_TTL_SECONDS` (padrão 8 horas = 28800 s; limites aceitos 60 a 86400; valor inválido gera 503 "Autenticacao indisponivel: AUTH_TOKEN_TTL_SECONDS invalido no servidor.").
- Segredo: `AUTH_SECRET` com no mínimo 32 caracteres; ausente gera 503 "Autenticação indisponível: AUTH_SECRET não configurado no servidor.". Rotacionar o segredo invalida todas as sessões.
- Erros: sem cabeçalho ou sem prefixo `Bearer ` -> 401 "Autenticação obrigatória."; assinatura/formato/validade ruins -> 401 "Sessão inválida ou expirada." com `WWW-Authenticate: Bearer`.
- Revalidação no banco a cada chamada: conta precisa existir, `active`, `auth_token_version` igual ao do token e (exceto admin) `email_verified_at` preenchido. Para não admin com token de evento, a associação (`student_has_active_event_membership`) precisa continuar ativa; para não admin com token sem evento, a conta não pode ter vínculo de evento (`has_event_scope`). **O admin dispensa ambas as checagens** ("Administradores ja autorizados podem auditar os dois contextos").
- `CurrentUser` carrega `student_code`, `email`, `is_admin`, `active_event_id` (do `evt`) e `expires_at`.

**Dados e API.** Tabela `students` (`auth_token_version`, `active`, `email_verified_at`). Todos os endpoints marcados "logado" no quadro de autorização (ACS-17). Limitação de tentativas de login: `AUTH_LOGIN_MAX_ATTEMPTS` (padrão 5) e `AUTH_LOGIN_WINDOW_SECONDS` (padrão 900), em `auth_utils.py:100`.

**Pontos de atenção.**
- Para o admin, o `evt` do token **não é validado contra a tabela `events`** em `get_current_user`; quem valida a existência do evento é a emissão do token (`/auth/switch-event` e `/auth/login`). Evento arquivado depois da emissão não derruba o token do admin.
- Mudança de senha, logout e desativação incrementam `auth_token_version` e derrubam **todas** as sessões da conta, em qualquer dispositivo.
- O token do ambiente anterior continua válido após `switch-event` (ver ACS-06); só a versão incrementada o revoga.

---

## ACS-03 · Guardas de rota: `require_admin` e `require_self_or_admin`

**O que faz.** Duas dependências FastAPI aplicadas na fronteira das rotas (`backend/auth_utils.py:253` e `:259`).
- `require_admin`: exige `current_user.is_admin`; senão 403 `"Acesso administrativo obrigatório."`.
- `require_self_or_admin(student_code, ...)`: aceita admin ou o próprio dono do `student_code` do caminho; senão 403 `"Você não tem acesso a estes dados."`.

**Objetivo aparente.** Autorização sempre no servidor; o frontend só esconde botões (inferido).

**Regras e validações.**
- Ambas se apoiam em `get_current_user` (ACS-02), logo herdam 401 para sessão inválida.
- Há rotas que **não usam** esses guardas mas aplicam regra equivalente dentro do corpo: `POST /sessions/start`, `POST /sessions/{id}/update`, `POST /sessions/{id}/finish`, `GET /progress/{student_id}/{course_id}` (admin passa; aluno só o próprio e só em curso matriculado), `GET /courses/public` (admin passa; aluno só com o próprio e-mail) e `POST /auth/change-password` (nem o admin altera senha de outra pessoa: 403 "Voce nao pode alterar a senha de outra pessoa.").
- Rotas que cobrem fluxo de aluno e também aceitam admin: `PUT /students/{code}` (apenas edita `name`), `POST /students/{code}/delete-account` (exige a senha da própria conta), `POST /students/{code}/enroll/{course}`, `GET /students/{code}/courses`, `GET /attendance/students/{code}`.

**Dados e API.** Ver quadro completo em ACS-17.

**Pontos de atenção.** O frontend usa `loggedStudent.is_admin` (vindo do login e guardado em `localStorage`) só para mostrar a barra e liberar as telas `admin`/`report`; adulterar isso no navegador não dá acesso a dados, pois as rotas respondem 403. Uma reimplementação não deve confiar no valor guardado no navegador para nada além de exibir ou ocultar interface.

---

## ACS-04 · O que muda para o admin no login

**O que faz.** `POST /auth/login` (`backend/routes/auth.py:383`) trata o admin de forma diferente em três pontos, e devolve `student.is_admin = is_admin_email(student.email)`.

**Objetivo aparente.** Permitir que a conta administrativa (que pode ter um e-mail sem caixa postal real) opere sem passar pela confirmação de e-mail e entre em qualquer ambiente (inferido a partir dos comentários do código: "A conta administrativa é provisionada pelo operador em ADMIN_EMAILS e pode não ter uma caixa postal real").

**Regras e validações.**
- E-mail não verificado: para não admin, `email_verified_at is None` resulta em `{"success": False, "message": "Confirme seu e-mail antes de entrar. Use a opcao de reenviar confirmacao se necessario.", "requires_email_verification": True}`. O admin é dispensado dessa exigência (`routes/auth.py:448`), tanto no login quanto em `get_current_user` e no gateway SCORM (`scorm_content.py:139`).
- Escopo de ambiente: ver ACS-05.
- Continua sujeito a: senha (`verify_password`), conta `active`, limite de tentativas (`login_rate_limited`), registro de auditoria (`record_access_event`, tipos `login`, `login_rate_limited`), token assinado e expiração.
- Credencial inválida, conta inativa ou inexistente devolvem a mesma resposta genérica (`_invalid_credentials_response`), sem revelar a existência da conta.
- Esqueci a senha (`POST /auth/forgot-password`): o admin é tratado como membro de qualquer ambiente (`routes/auth.py:1002`), então o link funciona em qualquer `event_slug`.

**Dados e API.** `POST /auth/login` (público) com `email`, `password`, `event_slug`; resposta `success`, `access_token`, `token_type`, `student {id, student_code, name, email, event, is_admin}`. Tabela `access_events` registra tentativa e resultado.

**Pontos de atenção.** O admin não precisa de e-mail verificado, mas **precisa** ter senha definida; não existe fluxo de definição da primeira senha do admin documentado no código (ver ACS-01).

---

## ACS-05 · Escopo de ambiente no login do admin (`_can_use_event_context`)

**O que faz.** Define em qual ambiente (plataforma padrão IAClube ou um evento) a pessoa pode entrar (`backend/routes/auth.py:367`).

**Objetivo aparente.** Garantir isolamento de eventos para alunos, mas deixar o admin auditar qualquer ambiente (inferido).

**Regras e validações.**
- Com `event_slug` informado: o evento precisa existir e estar ativo (`_event_for_request`); admin entra sempre; aluno só com membership confirmada.
- Sem `event_slug`: admin entra na plataforma padrão (token sem `evt`); aluno só se não tiver vínculo de evento (`has_event_scope`).
- Falha: `{"success": False, "message": "Esta conta nao tem acesso a este ambiente."}` e registro de login com falha.
- No frontend, `src/App.jsx:262-266` abre uma exceção para admin: quem tem `student.event` salvo e **não** é admin é deslogado ao abrir a raiz; o admin mantém a sessão e o endereço passa a acompanhar o ambiente (`replaceState` para `/<slug>`).
- Ao abrir `/<slug>` com sessão salva, o App só vai direto ao dashboard se `student.event?.id === data.event.id` (`src/App.jsx:228`); caso contrário mostra o login daquele ambiente (o admin que está em outro ambiente precisa usar o seletor "Ambiente" ou fazer login de novo).

**Dados e API.** `POST /auth/login` (campo `event_slug`); `GET /events/slug/{slug}` (público) usado pelo App para descobrir o evento do endereço.

**Pontos de atenção.** O botão "Voltar" do navegador e o `pushState` da troca de ambiente interagem com o histórico (ACS-11).

---

## ACS-06 · Troca de ambiente no backend (`POST /auth/switch-event`)

**O que faz.** Emite um novo token do administrador no ambiente escolhido, sem novo login (`backend/routes/auth.py:511`, `require_admin`). `event_slug` nulo ou vazio volta ao ambiente padrão (token sem `evt`).

**Objetivo aparente.** Permitir que o admin "entre" como visualizador em qualquer evento ou na plataforma padrão para conferir o que o aluno vê (inferido; o painel chama o recurso de "Visualizar ambiente").

**Regras e validações.**
- Evento inexistente, inativo ou com `archived_at` preenchido: HTTP 404 com `{"success": False, "message": "Ambiente nao encontrado ou indisponivel."}` e **nenhum token novo**.
- Conta do token inexistente: 401 "Sessao invalida ou expirada.".
- Registra `record_access_event(..., "switch_event", success=True|False, route="/auth/switch-event")` (aparece na aba Acessos, ver arquivo da aba).
- Resposta com o mesmo formato do login (`success`, `access_token`, `token_type`, `student{... event, is_admin}`).
- O token anterior **continua válido**; a revogação segue por `auth_token_version`.

**Dados e API.** `POST /auth/switch-event` corpo `{event_slug: string | null}` (schema `SwitchEventRequest`). Tabelas `events`, `access_events`, `students`.

**Pontos de atenção.** Quem implementar um novo admin precisa de um equivalente: a troca de ambiente é emissão de token novo, não filtro de tela. Há teste dedicado em `backend/tests/test_admin_switch_event.py`.

---

## ACS-07 · Seletor "Ambiente" na barra de admin do Dashboard

**O que faz.** Um `<select aria-label="Ambiente">` com rótulo visível "Ambiente" na barra de admin do `src/pages/Dashboard.jsx` (linhas ~874-890). Opções: "Plataforma padrão" (valor vazio) e um item por evento ativo, não arquivado e com slug, em ordem de chegada de `GET /events`. O valor selecionado é o `event.slug` atual (ou vazio).

**Objetivo aparente.** Trocar o ambiente de visualização do admin sem sair da sessão (inferido).

**Regras e validações.**
- A lista vem de `GET /events` (`Dashboard.jsx:186-198`, só quando `isAdmin`); falha de rede resulta em lista vazia e o seletor ainda mostra a plataforma padrão e o ambiente atual.
- `buildEnvironmentOptions` (`src/utils/switchEvent.js:10`): primeira opção sempre `{value:'', label:'Plataforma padrão'}`; filtra `event.active === true`, sem `archived_at` e com `slug`; rótulo `event.name || event.slug`.
- O ambiente atual é acrescentado manualmente se não estiver na lista (`Dashboard.jsx:200-203`).
- `handleSwitchEnvironment` ignora a escolha igual ao ambiente atual, desabilita o `<select>` durante a troca (`switchingEnvironment`) e mostra em `role="alert"` a mensagem de erro (`switchError`), com fallback "Não foi possível trocar de ambiente.".

**Dados e API.** `GET /events` (só admin, devolve todos os eventos com `created_at`) e `POST /auth/switch-event` (ACS-06).

**Pontos de atenção.** O rótulo "Plataforma padrão" está em `DEFAULT_ENVIRONMENT_LABEL`. Eventos sem `slug` nunca aparecem no seletor (a troca é por slug), mas aparecem no painel com o aviso de ACS-10.

---

## ACS-08 · Troca de ambiente no frontend (`requestEventSwitch`, `applyEventSession`, `switchEnvironment`)

**O que faz.** Lógica pura em `src/utils/switchEvent.js` mais o orquestrador `switchEnvironment` em `src/App.jsx:388`.

**Objetivo aparente.** Garantir que uma troca falha nunca deixe o armazenamento pela metade (comentário do código) e que o admin nunca veja, nem por um instante, cursos do ambiente anterior (inferido).

**Regras e validações.**
- `requestEventSwitch({fetchFn, apiUrl, eventSlug})`: `POST /auth/switch-event` com `{event_slug: eventSlug || null}`. Mensagens de erro: rede -> "Sem conexão com o servidor. O ambiente atual foi mantido."; HTTP 403 -> "Apenas administradores podem trocar de ambiente."; resposta sem `success`/`access_token`/`student` -> `data.message` ou "Não foi possível trocar de ambiente. O ambiente atual foi mantido.".
- `applyEventSession`: só após sucesso grava `localStorage.loggedStudent` e `accessToken` e executa `history.pushState({}, '', pathForEvent(slug))`; `pathForEvent` devolve `/<slug codificado>` ou `/`.
- `switchEnvironment` (App): chama as duas funções, depois `setCourses([])`, `setLandingEvent(session.student.event || null)`, `setLoggedStudent`, `setSelectedStudent`.

**Dados e API.** `POST /auth/switch-event`; `localStorage` chaves `loggedStudent` e `accessToken`.

**Pontos de atenção.** Em `src/App.jsx` a troca é a única função que altera o endereço com `pushState` enquanto o app está logado; isso obriga o tratamento "forget" no histórico (ACS-11).

---

## ACS-09 · Barra de admin do Dashboard (botões "Ver relatório do professor" e "Painel admin")

**O que faz.** No `src/pages/Dashboard.jsx` (~874-927), quando `isAdmin`, aparece uma faixa acima do conteúdo com: seletor "Ambiente" (ACS-07), botão **"Ver relatório do professor"** (fundo `#111827`, chama `onOpenReport`) e botão **"Painel admin"** (fundo `#059669`, chama `onOpenAdmin`), seguida de um parágrafo `role="alert"` com `switchError` quando existir.

**Objetivo aparente.** Único ponto de entrada visual para as telas de administração; o admin usa o mesmo dashboard do aluno (inferido).

**Regras e validações.**
- Visível somente se `isAdmin` (= `Boolean(loggedStudent?.is_admin)`, `App.jsx:71`).
- `onOpenAdmin` -> `setCurrentPage("admin")`; `onOpenReport` -> `setCurrentPage("report")`. O App só renderiza `AdminPage`/`ReportPage` se `isAdmin` também for verdadeiro (`App.jsx:811` e `:902`), caso contrário cai para as demais telas.
- A faixa aparece em todos os ambientes (IAClube e eventos) e em qualquer aba do dashboard.

**Dados e API.** Nenhuma chamada própria além de `GET /events` (ACS-07).

**Pontos de atenção.** O botão "Ver relatório do professor" abre a tela REL (arquivo 04), que **não faz parte** das seis abas do `AdminPage`. Uma versão nova do admin precisa dar destino a ela.

---

## ACS-10 · "Visualizar ambiente" a partir do painel (`onViewEvent`, `viewEventBlockReason`)

**O que faz.** Na aba Eventos do `AdminPage`, cada evento tem uma ação que entra no ambiente daquele evento e abre o dashboard. Código: `AdminPage.jsx:139` (`viewEventBlockReason`), `:846-880` (`viewEnvironment`, `renderViewEventAction`), prop `onViewEvent` implementada em `src/App.jsx:905-912`.

**Objetivo aparente.** Permitir conferir como o evento aparece para o aluno logo depois de configurá-lo (inferido).

**Regras e validações.**
- Habilitado apenas se `buildEnvironmentOptions([event]).length > 1`, isto é, mesma regra do seletor (evento ativo, sem `archived_at`, com `slug`).
- Se bloqueado, mostra em vez do botão: `Visualizar indisponível: <motivo>` com motivos `"evento arquivado"`, `"evento inativo"` ou `"defina o endereço público para visualizar"`.
- Se liberado: botão **"Visualizar ambiente"** (texto "Abrindo..." enquanto troca; todos os botões ficam desabilitados enquanto `viewingEventId !== null`) e o texto auxiliar "mostra o que está salvo; alterações não salvas não aparecem" (usa o evento gravado na lista `events`, nunca o formulário em edição).
- `onViewEvent` do App chama `switchEnvironment(event.slug)` e só depois `setCurrentPage("dashboard")`. Se a troca falhar, o admin continua no painel e vê `viewEventError` (fallback "Não foi possível abrir o ambiente.").

**Dados e API.** `POST /auth/switch-event` (ACS-06); lista `events` de `GET /events`.

**Pontos de atenção.** Depois de "Visualizar ambiente" o admin fica **no ambiente do evento** (token com `evt`); chamadas posteriores do painel (por exemplo `GET /courses/public`) passam a refletir esse escopo até ele voltar à "Plataforma padrão" pelo seletor.

---

## ACS-11 · Roteamento interno e histórico para `admin` e `report`

**O que faz.** O app não usa rotas de URL para as telas internas. `currentPage` (estado em `App.jsx`) assume `"admin"` e `"report"` (além de `"player"`, `"dashboard"`, `"login"` etc.). `src/utils/appHistory.js` dá a cada tela interna (`INTERNAL_PAGES = ["player", "admin", "report"]`) uma entrada de histórico no mesmo endereço para o botão Voltar do navegador voltar ao dashboard em vez de sair do site.

**Objetivo aparente.** Voltar do navegador coerente com a navegação interna (inferido).

**Regras e validações.**
- `decideHistoryOnPage`: tela interna sem entrada -> `"push"`; tela interna já com entrada -> `"replace"`; saída da tela interna -> `"leave"` (`history.back()`), ou `"forget"` se o endereço mudou enquanto a tela estava aberta (caso da troca de ambiente, que faz `pushState`), ou `"none"`.
- `decidePopstate`: se está em tela interna e o navegador voltou -> `"go-dashboard"` (sem recarregar); se o navegador avançou para uma entrada interna não aberta -> `"discard-forward"` (`history.back()`); senão `"none"`.
- Implementação em `src/App.jsx:~772-806` (efeitos sobre `currentPage` e `popstate`), com `historyEntryRef` e `historyEntryUrlRef`.
- Botões de voltar: `AdminPage` `onBack={() => setCurrentPage("dashboard")}`; `ReportPage` `onBack` idem. `AdminPage`/`ReportPage` não têm URL própria (recarregar a página volta ao dashboard, pois `currentPage` não é persistido).

**Dados e API.** Nenhum.

**Pontos de atenção.** Não existe deep link para uma aba do painel (ex.: `/admin/alunos`); a aba ativa também não é persistida (`useState("alunos")` a cada abertura). Uma reimplementação com URLs próprias deve manter o comportamento de não reabrir tela interna quando o navegador avança (ver `discard-forward`).

---

## ACS-12 · Sessão local, logout e expiração (efeito para o admin)

**O que faz.** `src/main.jsx` substitui `window.fetch` por `createAuthenticatedFetch` (`src/utils/authenticatedFetch.js`), que anexa `Authorization: Bearer <accessToken>` automaticamente em toda requisição **para a origem e caminho base de `VITE_API_URL`** (comparação por `URL`, não por `startsWith`) e, se a API responder 401, limpa `loggedStudent` e `accessToken` e dispara o evento `lms-session-expired`. O App escuta o evento e volta ao login zerando cursos e seleção (`App.jsx:~333-342`). Logout (`App.jsx:~93-107`): `POST /auth/logout` (revoga todos os tokens da conta por `auth_token_version`), depois limpa o armazenamento local mesmo se a rede falhar.

**Objetivo aparente.** Páginas como `AdminPage` e `ReportPage` chamam `fetch` sem cabeçalho próprio e dependem desse invólucro global (inferido e verificável no código: nenhuma delas monta `Authorization`).

**Regras e validações.** Sem token, o `fetch` segue sem cabeçalho (rotas públicas). O 401 só invalida a sessão local se a requisição realmente levou o token e foi para a API.

**Dados e API.** `POST /auth/logout` (logado). Chaves de `localStorage`: `loggedStudent`, `accessToken`.

**Pontos de atenção.** O logout do admin derruba **todas** as sessões dele (outros navegadores incluídos). Toda tela nova de admin que use `fetch` herda a autenticação; um novo cliente HTTP precisaria reproduzir esse comportamento (anexo do Bearer, tratamento do 401, restrição à origem da API).

---

## ACS-13 · Cabeçalho e navegação do `AdminPage`

**O que faz.** Estrutura comum às seis abas, em `src/pages/AdminPage.jsx` (retorno do componente, ~2630-2730).
- Cabeçalho em gradiente: sobretítulo **"GESTÃO DA PLATAFORMA"**, título **"Painel Administrativo"**, subtítulo **"Cadastre, organize e acompanhe alunos, cursos, eventos e presença."** e botão **"← Voltar ao painel"** (`onBack`).
- Barra de abas (`TABS`, linha 15), na ordem: `alunos` "Alunos", `cursos` "Cursos", `turmas` "Turmas e matrículas", `frequencia` "Frequência", `eventos` "Eventos", `acessos` "Acessos e perfis". Estado `activeTab` inicia em `"alunos"`.
- Cartões de resumo clicáveis (também navegam para a aba): Alunos (`students.length`), Cursos (`courses.length`), Turmas (`classes.length`), "Módulos de presença" (`attendanceModules.length`), Eventos (`events.length`), Acessos (`insightsSummary?.total_successful_logins ?? "—"`).
- Renderização condicional: `renderAlunosTab`, `renderCursosTab`, `renderTurmasTab`, `renderFrequenciaTab`, `renderEventosTab`, `renderAcessosTab`.

**Objetivo aparente.** Casca única de navegação do painel; os números dos cartões são o resumo rápido (inferido).

**Regras e validações.**
- Carga inicial `loadData` (`AdminPage.jsx:275-296`): `GET /students`, `/courses`, `/classes`, `/events`, `/attendance/modules` em sequência, sem tratar erro (se uma falhar, o `response.json()` pode lançar e a tela fica sem dados). Os cartões "Cursos" contam **todos** os cursos devolvidos, inclusive arquivados, e "Alunos" inclui o que `GET /students` devolver.
- Insights (aba Acessos) carregam à parte via `GET /admin/insights/*` (linhas ~315-318).
- Estilos próprios inline e `<style>` com classes `admin-page`, `admin-tab`, `admin-stat-card`, `danger-action`, etc. (o visual do painel não usa `src/styles/theme.js`).

**Dados e API.** Ver quadro em ACS-17.

**Pontos de atenção.** O cartão "Acessos" mostra "—" até os insights carregarem. As abas não têm contagem de pendências nem busca global.

---

## ACS-14 · Modal "Redefinir senha" (ponto de entrada)

**O que faz.** Modal global do `AdminPage` (`AdminPage.jsx:~2635-2655`), aberto por `passwordResetTarget` quando o botão **"Redefinir senha"** de um aluno é clicado (linhas ~1325 e ~1477, aba Alunos). Título "Redefinir senha", mostra nome e e-mail, dois campos de senha ("Nova senha (mínimo 6 caracteres)" e "Confirmar nova senha"), botões "Cancelar" e "Salvar nova senha".

**Objetivo aparente.** Redefinição administrativa de senha de um aluno.

**Regras e validações / Dados e API.** Chama `POST /students/{student_code}/reset-password` (só admin; senha mínima 6, incrementa `auth_token_version`, o que derruba as sessões do aluno). Detalhes completos no arquivo 01 do glossário (aba Alunos).

**Pontos de atenção.** O modal fica fora das abas (renderizado antes do cabeçalho), então qualquer aba que o abra precisa do mesmo estado compartilhado.

---

## ACS-15 · Escolha pública de ambiente e bolinha de ambientes (não pertencem ao admin)

**O que faz.** Estes módulos têm "ambiente" no nome mas servem **todos** os visitantes, não só o admin: `src/utils/environmentChooser.js` (tela de escolha na raiz; normaliza `GET /environments`; `canOfferChooser`, `shouldShowChooser`, `fetchEnvironments` com timeout de 8000 ms que nunca lança), `src/utils/environmentSwitcher.js` (regras da "bolinha" do login: `otherEnvironments`, `nextRotationIndex`, `shouldRotate`, `ROTATION_INTERVAL_MS = 3000`) e `src/components/EnvironmentSwitcher.jsx` (a bolinha, renderizada em `LoginPage.jsx:~301` quando há outros ambientes).

**Objetivo aparente.** Navegação entre ambientes antes do login. Não é o seletor do admin (esse é o `<select>` do Dashboard, ACS-07).

**Regras e validações.** `GET /environments` (público) devolve IAClube primeiro e depois eventos ativos, não arquivados, com slug e `show_in_chooser` ligado, ordenados por nome (`routes/catalog.py:137`). O campo `show_in_chooser` é configurado na aba Eventos (arquivo da aba Eventos).

**Dados e API.** `GET /environments`, `GET /events/slug/{slug}` (ambos públicos).

**Pontos de atenção.** Registrado aqui para evitar confundir os dois mecanismos ao comparar com uma versão nova do admin. O toggle `show_in_chooser` só controla esta escolha pública; o seletor do admin ignora esse campo.

---

## ACS-16 · Comportamentos especiais do admin em rotas de aluno

**O que faz.** Pontos em que o backend trata o admin diferente nas rotas usadas pelo player e pelo dashboard.
- `POST /sessions/start` (`routes/sessions.py:58`): admin pode iniciar sessão para qualquer `student_id`, desde que aluno e curso estejam ativos ("Student or course not found or inactive"); aluno só para si e com matrícula ativa.
- `POST /sessions/{id}/update` e `POST /sessions/{id}/finish`: admin pode alterar/encerrar qualquer sessão; aluno só a própria, com acesso ativo.
- `GET /progress/{student_id}/{course_id}` (`:222`): admin lê o progresso de qualquer pessoa em qualquer curso (retorna `last_status`, `access_count`, `score`, `last_access_at`...).
- `GET /courses/public` (`routes/courses.py:260`): admin pode passar qualquer `email`; o escopo vem do `active_event_id` do token (evento escolhido ou plataforma padrão).
- `GET /students/{code}/courses`: admin vê todas as matrículas ativas da pessoa sem filtro de evento.
- `GET /attendance/students/{code}`: admin é isento da regra "Frequência disponível somente para participantes de eventos." e, sem evento ativo, usa o único evento confirmado do aluno quando houver exatamente um.
- `POST /scorm/launches` (gateway SCORM): o admin só abre **as próprias** sessões ("Administrar outro aluno não concede acesso aos seus arquivos privados.").
- Gateway: `authorize_grant` (`scorm_content.py:~123`) dispensa o admin da verificação de e-mail e de membership e usa `_has_active_session_entities` (aluno e curso ativos) em vez de `_has_active_course_access`.

**Objetivo aparente.** Auditoria e suporte (abrir curso como aluno de teste, conferir progresso) sem exigir matrícula (inferido).

**Regras e validações.** Ver itens acima; mensagens exatas: 403 "Você não pode iniciar uma sessão para outra pessoa.", "Você não pode alterar esta sessão.", "Você não pode encerrar esta sessão.", "Você não tem acesso ao progresso de outra pessoa.", "Você não tem acesso aos cursos de outra pessoa.", "Você não tem acesso a este curso.".

**Dados e API.** Tabelas `course_sessions`, `enrollments`, `scorm_content_grants`.

**Pontos de atenção.** Sessão iniciada pelo admin para outro aluno **conta como acesso daquele aluno** (`access_count`, progresso e relatório), o que pode poluir métricas. Não existe tela para isso: o botão da interface só abre cursos do próprio admin (sem tela no painel atual para "agir como aluno").

---

## ACS-17 · Quadro de autorização de todos os endpoints

**O que faz.** Lista as rotas HTTP do backend (71 commitadas, 70 em `backend/routes/*.py` mais `GET /` em `backend/main.py:66`, mais 1 em desenvolvimento) com quem pode chamar e qual tela admin as consome.

Legenda de "Quem pode": **Público** = sem token; **Logado** = qualquer token válido (`get_current_user`); **Próprio ou admin** = `require_self_or_admin`; **Só admin** = `require_admin`. "Tela" = onde o frontend chama; "AdminPage:NNN" é a linha aproximada da chamada; aba entre parênteses.

| # | Método | Caminho | Quem pode | Arquivo:linha | Tela / aba que usa |
|---|--------|---------|-----------|---------------|--------------------|
| 1 | GET | `/` | Público | `main.py:66` | Nenhuma (verificação de saúde da API) |
| 2 | POST | `/auth/login` | Público (limite de tentativas) | `routes/auth.py:383` | `LoginPage.jsx:82` |
| 3 | POST | `/auth/switch-event` | Só admin | `routes/auth.py:511` | Dashboard, seletor "Ambiente"; AdminPage "Visualizar ambiente" (via App) |
| 4 | POST | `/auth/logout` | Logado | `routes/auth.py:583` | `App.jsx:97` (Sair) |
| 5 | POST | `/auth/register` | Público | `routes/auth.py:764` | `RegisterPage.jsx:47` |
| 6 | POST | `/auth/resend-email-verification` | Público | `routes/auth.py:796` | `LoginPage.jsx:171` |
| 7 | POST | `/auth/verify-email` | Público | `routes/auth.py:841` | `LoginPage.jsx:201` |
| 8 | POST | `/auth/forgot-password` | Público | `routes/auth.py:987` | `LoginPage.jsx:123` |
| 9 | POST | `/auth/reset-password` | Público | `routes/auth.py:1065` | `LoginPage.jsx:147` |
| 10 | POST | `/auth/change-password` | Logado, só a própria conta (admin também) | `routes/auth.py:1112` | `Dashboard.jsx:363` |
| 11 | POST | `/auth/change-email` | Logado, só a própria conta | `routes/auth.py:1146` | Nenhuma tela encontrada no frontend (sem tela no painel atual) |
| 12 | GET | `/catalog` | Público (CORS `*`) | `routes/catalog.py:73` | Sem tela interna (consumo externo) |
| 13 | GET | `/catalog/last-update` | Público (CORS `*`) | `routes/catalog.py:99` | Sem tela interna (consumo externo) |
| 14 | GET | `/environments` | Público | `routes/catalog.py:137` | App/LoginPage (escolha de ambiente, ACS-15) |
| 15 | GET | `/tracks` | Logado | `routes/tracks.py:29` | `Dashboard.jsx:248` (Todas as trilhas) |
| 16 | GET | `/students` | Só admin | `routes/students.py:73` | AdminPage:276 (Alunos; também carga inicial) |
| 17 | POST | `/students` | Só admin | `routes/students.py:30` | AdminPage:417 (Alunos) |
| 18 | PUT | `/students/{student_code}` | Próprio ou admin (só `name`) | `routes/students.py:126` | AdminPage:1007 (Alunos, "Editar nome") |
| 19 | POST | `/students/{student_code}/reset-password` | Só admin | `routes/students.py:151` | AdminPage:1034 (Alunos, modal) |
| 20 | DELETE | `/students/{student_code}` | Só admin (desativa) | `routes/students.py:215` | AdminPage:592 (Alunos, "Excluir") |
| 21 | POST | `/students/{student_code}/delete-account` | Próprio ou admin (exige senha da conta) | `routes/students.py:239` | `Dashboard.jsx:410` (aluno apaga a própria conta) |
| 22 | GET | `/courses` | Só admin | `routes/courses.py:229` | AdminPage:279 (Cursos; carga inicial) |
| 23 | POST | `/courses` | Só admin (JSON, sem arquivo) | `routes/courses.py:158` | Nenhuma tela (sem tela no painel atual) |
| 24 | POST | `/courses/upload` | Só admin (multipart) | `routes/courses.py:78` | AdminPage:492 (Cursos, novo curso) |
| 25 | POST | `/courses/{course_code}/replace-file` | Só admin (multipart) | `routes/courses.py:124` | AdminPage:539 (Cursos, substituir arquivo) |
| 26 | PUT | `/courses/{course_code}` | Só admin | `routes/courses.py:332` | AdminPage:554 (Cursos, editar/arquivar/reativar) |
| 27 | DELETE | `/courses/{course_code}` | Só admin (arquiva) | `routes/courses.py:426` | AdminPage:554 (Cursos) |
| 28 | GET | `/courses/public` | Logado (admin qualquer e-mail; aluno só o seu) | `routes/courses.py:260` | `Dashboard.jsx:227` ("Todos os cursos"/home) |
| 29 | POST | `/enrollments` | Só admin | `routes/enrollments.py:36` | AdminPage:696 (Turmas e matrículas) |
| 30 | POST | `/students/{student_code}/enroll/{course_code}` | Próprio ou admin | `routes/enrollments.py:83` | `Dashboard.jsx:332`, `App.jsx:430` (auto-inscrição) |
| 31 | GET | `/students/{student_code}/courses` | Próprio ou admin | `routes/enrollments.py:130` | `App.jsx:405` (`reloadCourses`), `App.jsx:436` |
| 32 | POST | `/classes` | Só admin | `routes/classes.py:12` | AdminPage:659 (Turmas) |
| 33 | GET | `/classes` | Só admin | `routes/classes.py:33` | AdminPage:282 (Turmas; carga inicial) |
| 34 | POST | `/classes/{class_id}/students` | Só admin | `routes/classes.py:53` | AdminPage:679 (Turmas, adicionar alunos) |
| 35 | GET | `/classes/{class_id}/students` | Só admin | `routes/classes.py:110` | Nenhuma tela encontrada (sem tela no painel atual) |
| 36 | GET | `/classes/{class_id}/student-codes` | Só admin | `routes/classes.py:130` | AdminPage:350 (Turmas) |
| 37 | POST | `/classes/{class_id}/enroll` | Só admin | `routes/classes.py:144` | AdminPage:715 (Turmas e matrículas) |
| 38 | POST | `/events` | Só admin | `routes/events.py:126` | AdminPage:754 (Eventos) |
| 39 | GET | `/events` | Só admin | `routes/events.py:169` | AdminPage:285 (Eventos); `Dashboard.jsx:188` (seletor Ambiente) |
| 40 | GET | `/events/slug/{slug}` | Público (só evento ativo) | `routes/events.py:183` | `App.jsx:214` (landing do evento) |
| 41 | PUT | `/events/{event_id}` | Só admin | `routes/events.py:200` | AdminPage:913 (Eventos) |
| 42 | POST | `/events/{event_id}/logo` | Só admin (multipart) | `routes/events.py:266` | AdminPage:939 (Eventos, `kind=logo`) |
| 43 | POST | `/events/{event_id}/icon` | Só admin (multipart) | `routes/events.py:291` | AdminPage:939 (Eventos, `kind=icon`) |
| 44 | POST | `/events/{event_id}/footer-logos` | Só admin (arquivo ou `url`) | `routes/events.py:316` | AdminPage:958 (Eventos) |
| 45 | DELETE | `/events/{event_id}/footer-logos/{logo_id}` | Só admin | `routes/events.py:361` | AdminPage:973 (Eventos) |
| 46 | DELETE | `/events/{event_id}` | Só admin (arquiva) | `routes/events.py:390` | AdminPage:798 (Eventos) |
| 47 | GET | `/events/{event_id}/emails` | Só admin | `routes/events.py:444` | AdminPage:369 e :833 (Eventos) |
| 48 | POST | `/events/{event_id}/emails` | Só admin | `routes/events.py:462` | AdminPage:822 (Eventos) |
| 49 | DELETE | `/events/{event_id}/emails/{email}` | Só admin | `routes/events.py:515` | AdminPage:841 (Eventos) |
| 50 | POST | `/attendance/modules` | Só admin | `routes/attendance.py:96` | AdminPage:989 (Frequência) |
| 51 | GET | `/attendance/modules` | Só admin | `routes/attendance.py:120` | AdminPage:288 (Frequência; carga inicial) |
| 52 | PUT | `/attendance/modules/{module_id}` | Só admin | `routes/attendance.py:165` | AdminPage:1096 (Frequência) |
| 53 | DELETE | `/attendance/modules/{module_id}` | Só admin | `routes/attendance.py:214` | AdminPage:1112 (Frequência) |
| 54 | POST | `/attendance/modules/{module_id}/parts` | Só admin | `routes/attendance.py:252` | AdminPage:1060 (Frequência) |
| 55 | PUT | `/attendance/parts/{part_id}` | Só admin | `routes/attendance.py:293` | AdminPage:1134 (Frequência) |
| 56 | DELETE | `/attendance/parts/{part_id}` | Só admin | `routes/attendance.py:354` | AdminPage:1151 (Frequência) |
| 57 | GET | `/attendance/students/{student_code}` | Próprio ou admin | `routes/attendance.py:401` | `Dashboard.jsx:167` (aluno); AdminPage não usa |
| 58 | PUT | `/attendance/students/{student_code}/parts/{part_id}` | Só admin | `routes/attendance.py:515` | AdminPage:1183 e :1209 (Frequência, marcar status) |
| 59 | GET | `/attendance/event-progress` | Só admin | `routes/attendance.py:585` | AdminPage:387 (Frequência) |
| 60 | GET | `/attendance/reports` | Só admin | `routes/attendance.py:662` | AdminPage:1249 (Frequência, relatório) |
| 61 | GET | `/admin/insights/summary` | Só admin | `routes/insights.py:50` | AdminPage:315 (Acessos e perfis) |
| 62 | GET | `/admin/insights/profile-stats` | Só admin | `routes/insights.py:105` | AdminPage:316 (Acessos e perfis) |
| 63 | GET | `/admin/insights/access-log` | Só admin | `routes/insights.py:137` | AdminPage:317 (Acessos e perfis) |
| 64 | GET | `/admin/insights/ip-activity` | Só admin | `routes/insights.py:181` | AdminPage:318 (Acessos e perfis) |
| 65 | POST | `/sessions/start` | Logado (admin: qualquer aluno/curso ativos) | `routes/sessions.py:58` | `App.jsx:174` (player) |
| 66 | POST | `/sessions/{session_id}/update` | Logado (admin: qualquer sessão) | `routes/sessions.py:98` | `App.jsx:194` (player) |
| 67 | GET | `/sessions` | Só admin | `routes/sessions.py:191` | `ReportPage.jsx:11` (Relatório do professor, REL) |
| 68 | GET | `/progress/{student_id}/{course_id}` | Logado (admin: qualquer pessoa) | `routes/sessions.py:222` | `App.jsx:130`, `Dashboard.jsx:137` |
| 69 | POST | `/sessions/{session_id}/finish` | Logado (admin: qualquer sessão) | `routes/sessions.py:307` | `App.jsx:121` e `:350` (beacon ao sair) |
| 70 | POST | `/scorm/launches` | Logado (somente as próprias sessões; Origin deve ser o LMS) | `routes/scorm_access.py:20` | `App.jsx:705` (player isolado) |
| 71 | POST | `/scorm/launches/{grant_id}/revoke` | Logado (só concessão própria) | `routes/scorm_access.py:60` | `App.jsx:700` |
| 72 | GET | `/catalog/filters` | Logado (**ainda não commitada**: existe só na árvore de trabalho) | `routes/catalog.py:162` | Nenhuma tela ainda (opções de filtro Área/Perfil do catálogo do aluno) |

Observação de contagem: no último commit são 71 rotas HTTP, sendo 70 em `backend/routes/*.py` (as "70 rotas" do pedido) mais o `GET /` de `main.py`. A linha 72 (`GET /catalog/filters`) é trabalho em andamento não commitado, lido da árvore de trabalho; as linhas 1 a 71 também valem para ela. Os `OPTIONS` de `/catalog` e `/catalog/last-update` (função `catalog_options`) respondem 204 com CORS aberto e não entram na contagem; `GET /tracks` é a única rota de trilhas.

**Objetivo aparente.** Servir de checklist de paridade: toda rota "Só admin" precisa ter equivalente na versão nova do painel ou uma decisão explícita de descontinuar.

**Regras e validações.** Rotas "Só admin" sem tela: `POST /courses` (#23) e `GET /classes/{class_id}/students` (#35). Rotas sem tela de nenhum tipo no frontend: `POST /auth/change-email` (#11), `GET /catalog` e `/catalog/last-update` (#12, #13, consumo externo) e `GET /` (#1).

**Dados e API.** A tabela acima.

**Pontos de atenção.**
- Respostas de falha de negócio costumam vir com HTTP 200 e `{"success": false, "message": "..."}` (ex.: criação de aluno duplicado, curso não encontrado); só autenticação/autorização e conflitos de publicação usam 401/403/409/503. Um novo cliente deve tratar os dois padrões.
- `GET /students` e `GET /courses` devolvem tudo (inclusive inativos/arquivados) independentemente do `active_event_id` do token do admin; o filtro por ambiente do painel, se existir, é do frontend.
- `POST /classes/{class_id}/enroll` recebe `data: dict` sem schema (`routes/classes.py:144`).
- CORS permite `https://lms.iaclube.help`, `https://iaclube.help`, `https://www.iaclube.help` e `http://localhost:5173` (ou a origem de homologação em modo staging); `Retry-After` é exposto.

---

## Itens menores

- **Teste de regressão da troca de ambiente:** `backend/tests/test_admin_switch_event.py` (e `test_authorization_c007.py`, `test_environments.py` para o escopo).
- **Entrada de homologação:** `backend/staging_main.py` e `staging_config.py` exigem `ADMIN_EMAILS`; nunca iniciar `main:app` em homologação (`LMS_STAGING_MODE=1` aborta).
- **Variáveis relacionadas a acesso:** `AUTH_SECRET`, `AUTH_TOKEN_TTL_SECONDS`, `AUTH_LOGIN_MAX_ATTEMPTS`, `AUTH_LOGIN_WINDOW_SECONDS`, `ADMIN_EMAILS`, `IP_HASH_SECRET`, `TRUST_PROXY_HEADERS`, `ACCESS_LOG_RETENTION_DAYS` (`.env.example`).
- **Auditoria de login/troca:** `record_access_event` grava em `access_events` os tipos `login`, `login_rate_limited`, `switch_event`, `logout` (rota registrada), entre outros; a leitura fica na aba Acessos e perfis.
- **Dados guardados no navegador:** `localStorage.loggedStudent` (inclui `is_admin`, `event`) e `localStorage.accessToken`.
- **Mensagem de 403 do frontend na troca:** "Apenas administradores podem trocar de ambiente.".
- **Hospedagem de produção:** API em `https://api.iaclube.help` e frontend em `https://lms.iaclube.help` (ver `AGENTS.md`); `VITE_API_URL` define o destino do bearer.
