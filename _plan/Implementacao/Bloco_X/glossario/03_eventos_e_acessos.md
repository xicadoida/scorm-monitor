# Eventos e Acessos (abas "Eventos" e "Acessos e perfis" do Painel admin)

Tudo isto vive em `src/pages/AdminPage.jsx` (2781 linhas). As abas estão na constante `TABS` (l.15-22, chaves `eventos` e `acessos`); o corpo da aba "Eventos" é `renderEventosTab()` (l.2260-2569) e o da aba "Acessos e perfis" é `renderAcessosTab()` (l.2571-2628); o modal "Redefinir senha" é renderizado na raiz da página (l.2637-2650). Estados e handlers ficam entre as l.153-1330 (eventos: l.238-259, 734-983; acessos: l.261-341). Componentes de apoio: `src/components/EventImageField.jsx`, `src/components/InfoHint.jsx`, `src/utils/eventImages.js` e `src/utils/switchEvent.js`. O administrador chega lá assim: entra no Dashboard, clica no botão "Painel admin" (`src/pages/Dashboard.jsx` ~l.920, chama `onOpenAdmin`), o `App.jsx` (~l.900) troca `currentPage` para `"admin"` (só renderiza se `isAdmin`) e abre `AdminPage`; no topo há as abas (botões "Alunos", "Cursos", "Turmas e matrículas", "Frequência", "Eventos", "Acessos e perfis") e, logo abaixo, um bloco de cartões-contadores clicáveis que também trocam de aba (cartão "Eventos" mostra `events.length`; cartão "Acessos" mostra `insightsSummary?.total_successful_logins ?? "—"`). Todas as chamadas à API passam por `window.fetch` patchado em `src/main.jsx`, que injeta o `Authorization: Bearer` do `localStorage.accessToken`; em 401 limpa a sessão e dispara `lms-session-expired`. No backend toda rota citada exige `Depends(require_admin)` (`backend/auth_utils.py:254`, 403 "Acesso administrativo obrigatório." quando a conta não é admin; admin = e-mail listado em `ADMIN_EMAILS`), exceto quando indicado.

---

## EVT-01 · Cabeçalho da aba e regra de convites

Referência: `AdminPage.jsx:2260-2268`.

**O que faz**
- Ao clicar em "Eventos", mostra o título `Eventos` e o texto de ajuda: "E-mails nesta lista são convites. A conta só acessa o evento depois de confirmar a posse do e-mail; participantes confirmados veem a logo, as cores e apenas os cursos daquele evento."
- Em seguida vêm, na ordem: formulário de criação (EVT-02 a EVT-07), tabela de eventos (EVT-08) e, quando um evento é escolhido para edição, o painel de configurações (EVT-09 a EVT-17).
- Os dados vêm do `loadData()` (l.275-296), chamado uma vez ao abrir a página e depois a cada ação que altera eventos. Ele faz 5 GETs em sequência: `/students`, `/courses`, `/classes`, `/events`, `/attendance/modules`.

**Objetivo aparente**: explicar ao admin que lista de e-mails é convite, não acesso (inferido do texto e dos comentários de `backend/event_utils.py:1-6`).

**Regras e validações**: nenhuma própria da seção. A regra de acesso real (convite ativo + `EventMembership` confirmada + e-mail verificado) está em `backend/event_utils.py` (`student_has_active_event_membership`, l.102).

**Dados e API**: `GET /events` (admin), `GET /students` (admin), `GET /courses`, `GET /classes`, `GET /attendance/modules`.

**Pontos de atenção**
- `loadData()` recarrega tudo (alunos, cursos, turmas, eventos, módulos) a cada alteração de evento; não há cache nem atualização otimista (exceto remover convite, EVT-15).
- Os `fetch` do `loadData` não tratam erro HTTP (fazem `.json()` direto); se a API falhar, a tela fica com listas antigas ou quebra.

---

## EVT-02 · Criar evento (formulário "Criar evento")

Referência: `AdminPage.jsx:2270-2383` (UI), `734-789` (`createEvent`); backend `routes/events.py:126-166`.

**O que faz**
1. O admin preenche, na ordem: campo "Nome do evento"; imagem "Logo completa" (EVT-03); imagem "Ícone" (EVT-03); campo "Endereço público (ex.: arctel)" (EVT-04); duas cores (EVT-05); campo `Nome no lugar de "Curso" (opcional, ex: Módulo)`; duas caixas "Mostrar barra de progresso nos cards" e "Mostrar rodapé com logos de apoio (CCOM/RNP/UnB)" (EVT-06); caixa "Mostrar na tela de escolha de ambiente" (EVT-07).
2. Clica em "Criar evento" (botão `submit`).
3. Sem nome: `alert("Dá um nome pro evento.")` e nada é enviado.
4. Se logo ou ícone tiverem link digitado, o front valida com `validateImageLink`; se inválido, mostra o erro junto ao campo (EVT-03) e não envia.
5. Envia `POST /events` com JSON (o form inteiro + `logo_url`/`icon_url` já limpos + `show_in_chooser` forçado a `false` se não houver slug utilizável).
6. Se a API devolver `success === false`, a mensagem aparece junto ao campo de imagem (quando começa com "Logo:" ou "Ícone:") ou em texto vermelho (`role="alert"`) logo acima do botão "Criar evento" (chave `form`).
7. Em caso de sucesso: limpa os erros, reseta o formulário (cores vazias, `show_progress: true`, `show_footer: false`, `show_in_chooser: false`) e chama `loadData()`. Não há mensagem de sucesso nem abertura automática da edição: o evento simplesmente aparece na tabela (EVT-08).

**Objetivo aparente**: cadastrar um novo ambiente de evento (marca branca) com identidade visual e endereço próprios.

**Regras e validações**
- Obrigatório: apenas `name` (`EventCreateRequest.name: str`, `schemas.py:89`). O backend NÃO valida nome vazio (`""` passa); a checagem `!eventForm.name` é só do front.
- Slug: normalizado no backend (EVT-04); duplicado devolve "Esse endereço do evento já está em uso."
- `show_in_chooser` ligado sem slug: "Defina o endereço (slug) do evento antes de mostrá-lo na escolha de ambiente."
- Imagens: por link apenas (envio de arquivo só depois de criar; texto do front: "O envio de arquivo libera depois de criar o evento. Por enquanto, cole um link.").
- Cores e `item_name` não têm validação no backend (strings livres; limites do modelo: `color_*` 20 caracteres, `item_name` 50, `name` 255).

**Dados e API**
- `POST /events`, corpo: `name, logo_url, icon_url, slug, color_primary, color_secondary, item_name, show_progress, show_footer, show_in_chooser`.
- Resposta de sucesso: o próprio evento serializado (`serialize_event`: `id, name, slug, logo_url, icon_url, footer_logos, show_in_chooser, color_primary, color_secondary, item_name, show_progress, show_footer, active, archived_at`) — não traz o campo `success`; por isso o front só trata `success === false`. Resposta de erro: `{success:false, message}` com HTTP 200.
- Tabela `events` (`models.py:195`): `created_at = utcnow`. Também chama `touch_catalog(db)` (atualiza `CatalogState`) na mesma transação.

**Pontos de atenção**
- Cores deixadas "em branco" no formulário (valor inicial `""`) chegam ao backend como string vazia e são gravadas como `""`; o seletor `<input type="color">` mostra `#152A47`/`#EF4923` como valor visual (fallback), mas não grava isso se o admin não mexer. O front do evento usa `event.color_primary && ...` (`App.jsx:110-115`), então vazio = cores padrão da plataforma.
- `item_name` vazio também é gravado como `""`.
- Não existe campo para marcar o evento como inativo na criação; todo evento nasce `active=True`.
- A resposta da API vem com HTTP 200 mesmo nos erros de negócio; o front não checa `response.ok` (um 401/403 vira `data.success` indefinido e o fluxo de erro no create nem dispara, pois só testa `=== false`).

---

## EVT-03 · Campos de imagem: "Logo completa" e "Ícone" (componente `EventImageField`)

Referência: `src/components/EventImageField.jsx` (177 linhas), `src/utils/eventImages.js`, `AdminPage.jsx:2280-2300` (criação) e `2454-2476` (edição).

**O que faz**
- Cada campo mostra: título (negrito) + ícone "i" (`InfoHint`) com a dica; se houver link válido e `onRemove`, uma miniatura (`ImageThumb`, máx. 120x60) com o botão "Remover"; dois botões de opção (rádio) "Enviar arquivo" e "Colar link".
- Modo "Enviar arquivo" (padrão quando há `onUploadFile`, ou seja, só na edição): texto "Aceita PNG, JPG, WEBP, SVG e ICO, até 2 MiB.", seletor de arquivo (`accept` = `image/png,image/jpeg,image/webp,image/svg+xml,image/x-icon,.ico`) e botão "Enviar arquivo" (desabilitado sem arquivo ou enquanto envia; durante o envio o rótulo é "Enviando..."). Depois do envio o seletor é limpo.
- Modo "Colar link": campo de texto (`placeholder="https://..."`); a validade é conferida a cada tecla e a mensagem de erro aparece em vermelho.
- Na criação o rádio "Enviar arquivo" fica desabilitado e o modo é sempre link, com a nota "O envio de arquivo libera depois de criar o evento. Por enquanto, cole um link."
- Miniatura que não carrega mostra "Não foi possível carregar a miniatura." (alt: "Miniatura da imagem atual").
- Textos das dicas "i" (`IMAGE_FIELD_HINTS`):
  - Logo: "Aparece no topo do site do evento, ao lado do menu. Use a versão horizontal, com o nome, de preferência com fundo transparente (PNG ou SVG). Se ficar vazio, o topo do evento fica sem logo."
  - Ícone: "Aparece dentro de um círculo na tela de escolha de ambiente. Use só o símbolo, em formato quadrado e sem texto. Se ficar vazio, mostramos a primeira letra do nome do evento."
  - Apoio: "Aparecem no rodapé do evento, depois da palavra Apoio. Envie uma de cada vez. Se o rodapé estiver ligado e não houver nenhuma logo, o rodapé não aparece."
- Erros vindos da API por campo (`createImageErrors` / `editImageErrors`, chaves `logo`, `icon`, `footer`, `form`): o front descobre o campo pelo prefixo da mensagem (`imageFieldForMessage`: "Logo:" ou "Ícone:").

**Objetivo aparente**: dar identidade visual (logo no topo, ícone no seletor de ambientes) a cada evento, com opção de arquivo ou link.

**Regras e validações**
- Link (front `validateImageLink` e back `validate_image_url`, mesma regra): obrigatório se o campo for validado ("Informe o link da imagem."), até 500 caracteres ("O link da imagem deve ter até 500 caracteres."), sem espaços/controle ("O link da imagem não pode ter espaços."), só `http`/`https` ("O link da imagem deve começar com http:// ou https://."), com host ("O link da imagem precisa de um endereço (host)."), sem usuário/senha ("O link da imagem não pode ter usuário ou senha."). O back ainda tem "O link da imagem é inválido." (porta inválida). No back as mensagens vêm prefixadas: "Logo: ..." ou "Ícone: ...".
- Link vazio: aceito e significa "sem imagem" (front: ignora; back `_clean_image_link` devolve `None`, apagando a imagem).
- Arquivo (back `event_images.py`): tipos `image/png`, `image/jpeg`, `image/webp`, `image/svg+xml`, `image/x-icon` (o tipo é o `Content-Type` enviado; extensão gravada vem do tipo); erro "Envie uma imagem PNG, JPG, WEBP, SVG ou ICO."; vazio: "O arquivo enviado está vazio."; tamanho máximo 2 MiB: "A imagem deve ter no máximo 2 MiB."

**Dados e API**: o componente não chama API; quem usa decide (`onChange`, `onRemove`, `onUploadFile`, `onSubmitLink`). Envio de arquivo: ver EVT-10; links: vão no `POST /events` / `PUT /events/{id}`.

**Pontos de atenção**
- SVG é aceito e hospedado (sem sanitização encontrada no código lido); o tipo é confiado ao `Content-Type` do cliente, o conteúdo não é inspecionado.
- Evento sem logo: o topo do evento fica sem logo; sem ícone: mostra a primeira letra do nome (conforme dicas; a renderização está fora do recorte).
- Colunas do banco têm 500 caracteres (`logo_url`, `icon_url`), igual ao limite do link.

---

## EVT-04 · Endereço público (slug)

Referência: `AdminPage.jsx:2302-2307` (criação), `2453` (edição); `src/utils/eventImages.js` (`normalizeEventSlug`); backend `events.py:50-54, 137-139, 226-232`.

**O que faz**
- Campo de texto com placeholder "Endereço público (ex.: arctel)", presente na criação e na edição. O evento passa a abrir em `/<slug>` (ex.: `lms.iaclube.help/arctel`).
- O front não mostra o slug normalizado nem a URL final; apenas usa a normalização para decidir se a caixa de escolha de ambiente está liberada (EVT-07).
- O slug não aparece na tabela de eventos (EVT-08).

**Objetivo aparente**: URL curta e única do evento para entrada direta e também chave usada na troca de ambiente do admin (EVT-12).

**Regras e validações**
- Normalização no backend: minúsculas, qualquer sequência fora de `a-z`, `0-9`, `-` vira `-`, e apara `-` das pontas; vazio ou só símbolos vira `None` (sem endereço).
- Unicidade: "Esse endereço do evento já está em uso." (também há `unique=True` em `events.slug`).
- Slug vazio não é obrigatório, mas então o evento não pode ser mostrado na escolha de ambiente nem visualizado (EVT-07, EVT-12).
- Busca pública por slug: `GET /events/slug/{slug}` (SEM `require_admin`), devolve só eventos `active`; resposta `{success:false,"message":"Evento não encontrado."}` caso contrário.

**Dados e API**: campo `slug` em `POST /events` e `PUT /events/{id}`; tabela `events.slug` (String 100, único, nulo permitido).

**Pontos de atenção**
- Armadilha provável (inferida da leitura, não executada): no `PUT`, quando o front envia `slug: ""`, o backend normaliza para `None` e a checagem de duplicidade faz `Event.slug == None` (vira `IS NULL`), que encontra qualquer OUTRO evento também sem endereço e responde "Esse endereço do evento já está em uso." Ou seja, apagar o slug (ou salvar um evento sem slug) pode falhar enquanto existir outro evento sem slug. A criação só checa duplicidade quando há slug.
- Trocar o slug de um evento já divulgado quebra os links antigos (não há redirecionamento).
- Limite do modelo: 100 caracteres (não validado antes).

---

## EVT-05 · Cores do evento (principal e destaque)

Referência: `AdminPage.jsx:2309-2333` (criação), `2477-2480` (edição); tema em `App.jsx:110-115` e `920, 944`.

**O que faz**
- Criação: dois seletores de cor nativos (`<input type="color">`): "Cor principal (fundo)" (padrão visual `#152A47`) e "Cor de destaque (botões)" (padrão visual `#EF4923`).
- Edição: os mesmos dois, rotulados "Cor principal" e "Cor secundária". Ao abrir a edição (`selectEventForEditing`, l.882) valores vazios do evento são preenchidos com `#152A47` e `#EF4923`, e ao "Salvar configurações" esses padrões passam a ser gravados.
- A tabela de eventos (EVT-08) mostra dois quadradinhos de 16 px com as cores (fallback `#152A47` / `#EF4923`).
- No site, o `App.jsx` aplica as cores como variáveis CSS `--lms-navy` (principal) e `--lms-orange` (secundária) no dashboard e no player quando o aluno/admin está dentro do ambiente do evento.

**Objetivo aparente**: tematizar o ambiente do evento com as cores da marca.

**Regras e validações**: nenhuma no backend (string livre até 20 caracteres); o seletor nativo sempre produz `#rrggbb`.

**Dados e API**: `color_primary`, `color_secondary` em `POST /events` e `PUT /events/{id}`; colunas `events.color_primary` / `color_secondary`.

**Pontos de atenção**
- Diferença sutil de rótulo entre criar ("Cor de destaque (botões)") e editar ("Cor secundária"): mesmo campo.
- Criar sem mexer nas cores grava `""` (usa o tema padrão); editar e salvar grava as cores padrão explicitamente.
- Qualquer nova versão deve manter as duas variáveis de tema, pois o front do aluno depende de `color_primary`/`color_secondary`.

---

## EVT-06 · Opções de exibição: nome no lugar de "Curso", barra de progresso e rodapé

Referência: `AdminPage.jsx:2335-2372` (somente no formulário de criação); consumo em `src/pages/Dashboard.jsx`, `src/components/home/HomeEventCard.jsx`, `HomeEvento.jsx`.

**O que faz**
- Campo de texto `Nome no lugar de "Curso" (opcional, ex: Módulo)` (`item_name`).
- Caixa "Mostrar barra de progresso nos cards" (`show_progress`, marcada por padrão).
- Caixa "Mostrar rodapé com logos de apoio (CCOM/RNP/UnB)" (`show_footer`, desmarcada por padrão).

**Objetivo aparente**: personalizar a nomenclatura dos itens do evento (ex.: "Módulo") e ligar/desligar elementos de interface do aluno.

**Regras e validações**: nenhuma no backend; `item_name` até 50 caracteres (modelo). `show_progress` nulo vira `True`, `show_footer` nulo vira `False` na criação.

**Dados e API**: campos `item_name`, `show_progress`, `show_footer` em `POST /events` e `PUT /events/{id}` (o `PUT` só altera os que vierem diferentes de `null`).

**Pontos de atenção**
- IMPORTANTE para a comparação: o formulário de EDIÇÃO (EVT-09) NÃO tem controles para `item_name`, `show_progress` nem `show_footer`. Eles só podem ser definidos na criação; depois disso o front reenvia o valor atual sem permitir mudar (o `PUT` leva `...eventEditForm`, que contém esses campos carregados de `selectEventForEditing`). Se existir outro caminho para alterá-los (não encontrado no recorte), ele não está nesta aba.
- O rótulo "(CCOM/RNP/UnB)" é fixo, mas as logos de apoio são configuráveis (EVT-11): o texto parece herança de um caso específico (inferido).
- Dica do rodapé: ligado sem nenhuma logo de apoio, o rodapé não aparece.

---

## EVT-07 · "Mostrar na tela de escolha de ambiente"

Referência: `AdminPage.jsx:2240-2258` (`renderChooserCheckbox`), usado em criação (l.2374) e edição (l.2481); `src/utils/eventImages.js`; backend `events.py:45-47, 141-143, 249-257`; lista pública `routes/catalog.py:137`.

**O que faz**
- Caixa de seleção "Mostrar na tela de escolha de ambiente" com ícone "i". Dica: "Desligada, o evento só abre pelo endereço direto (/endereço). Ligada, aparece como opção na primeira tela do site."
- Sem endereço público utilizável (slug que normaliza para vazio) a caixa fica desmarcada e desabilitada e aparece ao lado o motivo: "Defina o endereço público do evento para poder ligar esta opção."
- O envio sempre força `show_in_chooser = marcado && !motivo`.

**Objetivo aparente**: controlar se o evento é divulgado na primeira tela do site ou só acessível por quem tem o link (evita expor eventos por convite).

**Regras e validações**: o backend recusa `show_in_chooser` sem slug ("Defina o endereço (slug) do evento antes de mostrá-lo na escolha de ambiente.") e também recusa, no `PUT`, apagar o slug de um evento que continua visível na escolha. Esta checagem ocorre antes de gravar, então recusa descarta o resto do `PUT`.

**Dados e API**: campo `show_in_chooser` em `POST /events`/`PUT /events/{id}`; coluna `events.show_in_chooser` (padrão falso). A lista pública `GET /environments` (sem login) mostra o IAClube primeiro e depois eventos `active`, não arquivados, com slug e `show_in_chooser` ligado, em ordem alfabética.

**Pontos de atenção**: eventos arquivados saem da lista pública automaticamente. O front usa a mesma normalização do back (`normalizeEventSlug`), mas deve ser mantida em sincronia.

---

## EVT-08 · Tabela de eventos cadastrados

Referência: `AdminPage.jsx:2385-2441`.

**O que faz**
- Aparece apenas se `events.length > 0`. Colunas: "Nome", "Cores" (dois quadradinhos de cor) e "Ações".
- Em "Ações": botão "Editar evento" (EVT-09), a ação de visualizar (EVT-12) e o botão "Excluir" (vermelho, classe `danger-action`; EVT-13).
- Acima da tabela, o erro de visualização (`viewEventError`) aparece em vermelho (`role="alert"`).
- Sem filtros, sem ordenação (ordem da API, sem `order_by`), sem paginação, sem busca.

**Objetivo aparente**: listar e acionar os eventos existentes.

**Regras e validações**: nenhuma.

**Dados e API**: `GET /events` (admin) — devolve TODOS os eventos, inclusive os arquivados (não filtra por `active`), com `created_at` extra além dos campos de `serialize_event`.

**Pontos de atenção**
- A tabela NÃO mostra slug, status (ativo/arquivado), logo, ícone, data de criação, nem quantidade de convidados.
- Eventos arquivados continuam listados e sem marcação visual; "Editar evento" e "Excluir" neles falham no backend com "Evento não encontrado." (a exclusão nem mostra o erro, ver EVT-13). Visualizar mostra "Visualizar indisponível: evento arquivado".
- Reativar um evento arquivado: não encontrado (não há botão nem rota; `PUT` e `DELETE` exigem `active`).
- O cartão-contador "Eventos" do topo usa `events.length` (conta também os arquivados).

---

## EVT-09 · Editar evento ("Configurações de ...")

Referência: `AdminPage.jsx:2443-2484` (UI), `882-932` (`selectEventForEditing`, `saveEventChanges`); backend `events.py:200-263`.

**O que faz**
1. Clicar em "Editar evento" define `selectedEventId` e abre abaixo da tabela o painel com título `Configurações de "<nome>"` e, logo abaixo, a ação de visualizar o evento (EVT-12) baseada nos dados SALVOS.
2. Formulário com: "Nome do evento", "Endereço público (ex.: arctel)", "Logo completa" (com envio de arquivo, EVT-10), "Ícone" (idem), nota "Enviar arquivo grava na hora. Link e Remover só valem depois de Salvar configurações.", cores "Cor principal" e "Cor secundária", caixa "Mostrar na tela de escolha de ambiente" e botão "Salvar configurações".
3. Ao salvar: valida os links como na criação; envia `PUT /events/{id}` com todo o formulário; se `!data.success` mostra a mensagem junto ao campo ou em vermelho (`editImageErrors.form`) acima do botão; se OK, recarrega tudo e mostra `alert("Evento atualizado.")`.
4. O painel de edição fica aberto após salvar; escolher outro evento troca o conteúdo; não há botão "Fechar/Cancelar".
5. Abaixo do formulário continuam as seções EVT-11 (logos de apoio), EVT-14/15 (convidados), EVT-16 e EVT-17. Observação: as seções de convidados, participantes e atividades dependem só de `selectedEventId`, não de `eventEditForm`.

**Objetivo aparente**: ajustar identidade, endereço e visibilidade de um evento já criado.

**Regras e validações**
- `PUT` é parcial: só altera os campos diferentes de `null` no JSON. O front manda tudo, então na prática grava todos.
- Link de imagem inválido: erros de EVT-03; texto vazio apaga a imagem.
- Slug: EVT-04 (duplicado, ou o caso do slug vazio). Visibilidade: EVT-07.
- Evento inativo/arquivado ou inexistente: "Evento não encontrado."
- Cada `PUT` chama `touch_catalog` (marca o catálogo como alterado).

**Dados e API**: `PUT /events/{event_id}`; resposta `{success:true}` ou `{success:false,message}`; tabela `events`.

**Pontos de atenção**
- Não é possível editar aqui `item_name`, `show_progress`, `show_footer` (ver EVT-06).
- Nome sem validação de vazio no `PUT` (o campo aceita `""`).
- Campos de imagem alterados por link só gravam com "Salvar configurações"; arquivos enviados gravam na hora e já atualizam o formulário.
- `selectedEventId` é string; o formulário é reinicializado ao clicar de novo em "Editar evento" (descarta alterações não salvas).
- Excluir o evento aberto na edição limpa só `selectedEventId`; `eventEditForm` fica em estado, mas o painel some porque depende de `selectedEventId`.

---

## EVT-10 · Envio de arquivo da logo e do ícone (upload)

Referência: `AdminPage.jsx:934-951` (`uploadEventImage`); backend `events.py:66-85, 109-123, 266-313`, `event_images.py`.

**O que faz**
- Na edição, no modo "Enviar arquivo", o admin escolhe o arquivo e clica em "Enviar arquivo". O front manda `POST /events/{id}/logo` ou `POST /events/{id}/icon` (multipart, campo `file`).
- Se a API recusar, mostra a mensagem junto ao campo ("Não foi possível enviar a imagem." se vier sem texto). Se aceitar, grava a nova URL no formulário (`logo_url`/`icon_url`), limpa o erro e recarrega os dados; a miniatura passa a ser a nova imagem.

**Objetivo aparente**: hospedar a imagem sem o admin precisar de um servidor de imagens próprio.

**Regras e validações**: tipos e tamanho de EVT-03. Evento deve estar ativo e não arquivado (`_get_open_event`); senão "Evento não encontrado.". Falha de FTP vira "Não foi possível enviar a logo: <erro>" / "...o ícone: <erro>".

**Dados e API**
- `POST /events/{event_id}/logo` → `{success:true, logo_url}`; `POST /events/{event_id}/icon` → `{success:true, icon_url}`.
- Grava por FTP em `/public_html/event-logos` no host Hostinger (constantes `FTP_HOST`, `FTP_USER`, `FTP_PORT=21`, `FTP_TLS=False` em `events.py:38-44`; senha em `FTP_PASSWORD` do ambiente); URL pública `https://lms.iaclube.help/event-logos/evento-{id}-{logo|icone|apoio}-{12 hex}{ext}`.
- Atualiza `events.logo_url` / `icon_url` na hora e `touch_catalog`.

**Pontos de atenção**
- O arquivo antigo no FTP nunca é apagado (ficam órfãos).
- O FTP usa conexão sem TLS por padrão e senha vinda de variável de ambiente; sem `FTP_PASSWORD` o envio falha com mensagem de erro do FTP.
- O nome do arquivo tem 12 caracteres aleatórios (evita cache de CDN/navegador).
- Imagens ficam na pasta pública do Hostinger (mesmo domínio do front), não no backend.

---

## EVT-11 · Logos de apoio (rodapé)

Referência: `AdminPage.jsx:2485-2515` (UI), `953-983` (`addFooterLogo`, `removeFooterLogo`); backend `events.py:316-387`, `event_utils.py:17-28`, `models.py:221`.

**O que faz**
- Bloco "Logos de apoio (rodapé)" com ícone "i" (dica de apoio de EVT-03) dentro do painel de edição.
- Sem logos: "Nenhuma logo de apoio ainda." Com logos: lista com miniatura de cada uma e botão "Remover" (vermelho), sem confirmação, na ordem de exibição.
- Campo "Adicionar logo de apoio": por arquivo ("Enviar arquivo") ou por link ("Colar link" + botão "Adicionar link", habilitado só com link válido). Cada envio adiciona UMA logo ao fim da lista; se for link, o campo é limpo após sucesso.
- Erros aparecem junto ao campo (`editImageErrors.footer`): "Não foi possível adicionar a logo de apoio." / "Não foi possível remover a logo de apoio." quando a API não manda texto.

**Objetivo aparente**: montar o rodapé "Apoio" do evento com várias logos.

**Regras e validações**
- Arquivo ou link, não os dois nem nenhum: "Envie um arquivo ou informe o link da logo de apoio." / "Envie um arquivo ou informe um link, não os dois."
- Mesmas regras de imagem de EVT-03 (link prefixado "Logo de apoio: ...").
- Evento ativo e não arquivado. Remoção filtra por `event_id` e `logo_id` (não apaga logo de outro evento): "Logo de apoio não encontrada."

**Dados e API**
- `POST /events/{event_id}/footer-logos` (multipart: `file` ou `url`) → `{success:true, footer_logos:[{id,url}]}`.
- `DELETE /events/{event_id}/footer-logos/{logo_id}` → idem.
- Tabela `event_footer_logos` (`id, event_id, url(500), position, created_at`), `position = max+1`.
- A lista das logos vem em cada evento do `GET /events` (`footer_logos`, ordenado por `position, id`), e o front relê tudo com `loadData()`.

**Pontos de atenção**
- Não há reordenação nem edição de logo: só adicionar e remover.
- A exibição do rodapé depende de `show_footer` (EVT-06), que não pode ser alterado na edição.
- Arquivos hospedados não são apagados do FTP ao remover a logo (só a linha do banco).

---

## EVT-12 · Visualizar ambiente (ver o evento como o aluno)

Referência: `AdminPage.jsx:139-144` (`viewEventBlockReason`), `848-880` (`viewEnvironment`, `renderViewEventAction`), `App.jsx:391-401, 909-912`; `src/utils/switchEvent.js`; backend `routes/auth.py:512-575`.

**O que faz**
- Na tabela (EVT-08) e no topo do painel de edição (EVT-09) aparece, para cada evento:
  - Se pode visualizar: botão "Visualizar ambiente" + texto "mostra o que está salvo; alterações não salvas não aparecem". Durante a troca o botão mostra "Abrindo..." e todos os botões de visualizar ficam desabilitados.
  - Se não pode: texto "Visualizar indisponível: <motivo>", com motivos "evento arquivado", "evento inativo" ou "defina o endereço público para visualizar".
- Ao clicar: `onViewEvent(event)` faz `POST /auth/switch-event` com `{event_slug}`, troca o token e o aluno guardados em `localStorage` (`loggedStudent`, `accessToken`), muda a URL para `/<slug>` e abre o Dashboard no ambiente do evento (tema, logo, cursos do evento). O admin sai do painel administrativo (volta pelo seletor "Ambiente" / "Painel admin" do Dashboard).
- Erros curtos aparecem em vermelho acima da tabela: "Sem conexão com o servidor. O ambiente atual foi mantido.", "Apenas administradores podem trocar de ambiente.", `data.message` da API, ou "Não foi possível abrir o ambiente.".

**Objetivo aparente**: permitir que o admin confira como o evento aparece para o participante sem criar conta de teste.

**Regras e validações**
- Elegibilidade: mesma regra do seletor de ambiente (`buildEnvironmentOptions`): `active === true`, sem `archived_at`, com `slug`.
- Backend: apenas admin; slug inexistente, inativo ou arquivado devolve HTTP 404 `{"success":false,"message":"Ambiente nao encontrado ou indisponivel."}`.

**Dados e API**: `POST /auth/switch-event` (corpo `{event_slug}`; resposta `{success, access_token, token_type, student{..., event, is_admin}}`). O token anterior segue válido. Registra `AccessEvent` com `event_type="switch_event"` (sucesso ou falha) com `route="/auth/switch-event"`.

**Pontos de atenção**
- Usa o evento SALVO (lista `events`), nunca o formulário em edição.
- Nada é gravado antes da resposta OK; falha mantém o admin no painel.
- Cada visualização gera linha na trilha de auditoria (ACE-06) com ação `switch_event` e o `event_id` do ambiente.
- A sessão do admin passa a ser a do ambiente do evento até ele trocar de volta (o `student.event` do token muda).

---

## EVT-13 · Excluir (arquivar) evento

Referência: `AdminPage.jsx:791-805` (`deleteEvent`) e botão l.2429-2435; backend `events.py:390-441`.

**O que faz**
- Botão "Excluir" (vermelho) na tabela. Pede confirmação nativa: "Excluir esse evento? Os cursos vinculados a ele voltam a ser públicos, mas não são excluídos."
- Confirmado: `DELETE /events/{id}`; se o evento estava aberto na edição, `selectedEventId` é limpo (o painel de edição fecha); depois `loadData()`.
- O front NÃO lê a resposta nem mostra mensagem de sucesso ou erro.

**Objetivo aparente**: tirar o evento de uso sem apagar histórico (apesar do nome "Excluir", é arquivamento).

**Regras e validações**
- Evento inexistente ou já inativo: `{success:false,"message":"Evento não encontrado."}`.
- Se houver `ScormPublication` pendente de algum curso do evento: `{success:false,"message":"Há uma publicação SCORM pendente para este evento."}` (o front ignora esta mensagem: o evento continuará na tabela sem explicação).
- O texto da confirmação diz que cursos "voltam a ser públicos", mas o backend NÃO altera os cursos (ver abaixo): divergência de texto (inferido).

**Dados e API**
- `DELETE /events/{event_id}` → `{success:true, "message":"Evento desativado e histórico preservado."}`.
- Efeitos: `events.active=False`, `events.archived_at=agora`; revoga todas as `EventMembership` ativas do evento (`status="revoked"`, `revoked_at`); marca como usados os `EmailVerificationToken` pendentes do evento (`used_at`); chama `touch_catalog`. Não apaga convites (`EventEmail`), cursos, módulos, perfis (`RegistrationProfile`) nem `AccessEvent`.

**Pontos de atenção**
- É arquivamento (soft delete); `active=False` bloqueia login/acesso ao evento e tira o evento do seletor público de ambientes.
- Não existe reativação nem botão "Arquivar" separado de "Excluir"; não há rótulo "Ativar/Arquivar" na UI (não encontrado).
- Contas vinculadas ao evento continuam "de evento" (não migram para o catálogo padrão): ver comentário em `events.py:430-432` e `has_any_event_invitation`.
- Cursos do evento mantêm `event_id`; ficam indisponíveis para o evento arquivado, não "públicos" como o texto sugere.

---

## EVT-14 · E-mails convidados do evento (adicionar)

Referência: `AdminPage.jsx:2517-2532` (UI), `807-837` (`addEmailsToEvent`); backend `events.py:444-512`.

**O que faz**
- Título `E-mails convidados de "<nome do evento>"`. Campo de texto grande (`textarea`, placeholder "Cole os emails aqui, um por linha (ou separados por vírgula)") e botão "Adicionar convidados".
- Sem evento selecionado: `alert("Selecione um evento primeiro.")` (na prática o painel só existe com evento selecionado).
- Divide o texto por quebra de linha ou vírgula, apara e descarta vazios; lista vazia não faz nada.
- Envia `POST /events/{id}/emails` `{emails:[...]}`, limpa o campo e relê a lista `GET /events/{id}/emails`. Não mostra quantos foram adicionados nem erros.

**Objetivo aparente**: cadastrar em massa os convites de quem poderá confirmar acesso ao evento.

**Regras e validações**
- O backend põe em minúsculas e apara; ignora vazios e duplicados ativos. Não valida formato de e-mail.
- Convite revogado (`active=False`) é reativado (`active=True`, `revoked_at=None`) e entra em `added`; isso NÃO restaura a `EventMembership` revogada: a pessoa precisa confirmar o e-mail de novo.
- Evento inexistente ou inativo: `{success:false,"message":"Evento não encontrado."}` (o front ignora).

**Dados e API**: `POST /events/{event_id}/emails` → `{success:true, added:[emails]}`; tabela `event_emails` (`event_id, email, active, revoked_at, created_at`).

**Pontos de atenção**
- Convite não é acesso (regra no `event_utils.py`): o participante só entra após confirmar a posse do e-mail.
- Sem feedback de sucesso/erro na UI; erros de rede quebram o handler (sem `try/catch`).
- Não envia e-mail de convite ao adicionar (não encontrado no código lido; a confirmação é feita pelo fluxo de cadastro/verificação do participante).

---

## EVT-15 · Remover e-mail convidado e lista de convidados

Referência: `AdminPage.jsx:2534-2552` (lista), `839-846` (`removeEmailFromEvent`); `GET` em `events.py:444-459`, `DELETE` em `515-561`.

**O que faz**
- Lista (`<ul>`) dos e-mails convidados ativos; vazia mostra "Nenhum e-mail convidado nesse evento ainda."
- Cada item tem botão "remover" (vermelho, sem confirmação); a linha some imediatamente da lista (atualização otimista) e a API é chamada em segundo plano (`DELETE /events/{id}/emails/{email}`, com `encodeURIComponent`).
- A lista é carregada via efeito quando `selectedEventId` muda (`GET /events/{id}/emails`).

**Objetivo aparente**: revogar o acesso de uma pessoa ao evento.

**Regras e validações**: backend revoga: `EventMembership` confirmada do e-mail (`status="revoked"`, `revoked_at`), `EventEmail` ativo (`active=False`, `revoked_at`) e invalida `EmailVerificationToken` pendentes desse e-mail no evento (`used_at`). Evento inativo: "Evento não encontrado.". A lista só devolve `active=True`.

**Dados e API**: `GET /events/{event_id}/emails` → `[{id,email}]` (sem checar se o evento está ativo); `DELETE /events/{event_id}/emails/{email}` → `{success:true}`.

**Pontos de atenção**
- Remoção imediata sem desfazer e sem confirmação; recolocar o e-mail exige nova confirmação do participante.
- A resposta do `DELETE` não é lida: se falhar, a lista já foi atualizada na tela (inconsistência até recarregar).
- Sem busca, contagem, ordenação (ordem do banco) nem paginação na lista.
- A sessão já emitida da pessoa também é derrubada porque o acesso é conferido no servidor a cada uso (`student_has_active_event_membership`).

---

## EVT-16 · Participantes confirmados neste evento

Referência: `AdminPage.jsx:2554-2558`; cálculo em `1307-1309`; fonte `backend/routes/students.py:73-123`.

**O que faz**
- Bloco "Participantes confirmados neste evento" com a nota "Aparecem aqui somente contas que confirmaram o próprio e-mail para este evento."
- Tabela com colunas "Nome" e "E-mail"; vazia: "Nenhum participante confirmado ainda."
- Lista = alunos de `GET /students` cujo array `events` contém o evento selecionado, ordenada por nome (`localeCompare` pt-BR).

**Objetivo aparente**: ver quem já confirmou o convite e de fato tem acesso.

**Regras e validações**: o backend só inclui o evento em `events` do aluno quando há `EventMembership` confirmada, e-mail verificado, conta ativa e convite ativo (`get_confirmed_events_for_student`).

**Dados e API**: `GET /students` (admin; traz também `event_invitations`, `person_type`, `email_verified`...). Não há endpoint dedicado.

**Pontos de atenção**
- Atualiza só quando `loadData()` roda (depois de adicionar convite NÃO recarrega alunos; vale a lista anterior).
- A mesma resposta de `/students` alimenta o agrupamento na aba "Alunos" (fora do recorte), por isso `events` e `event_invitations` precisam continuar no formato.

---

## EVT-17 · Quem fez atividades substitutivas

Referência: `AdminPage.jsx:2560-2564`; efeito de carga l.379-394; backend `routes/attendance.py:585-655`.

**O que faz**
- Bloco "Quem fez atividades substitutivas" com a nota "Mostra apenas quem iniciou ou concluiu o curso vinculado a uma parte do módulo."
- Tabela com colunas "Nome", "E-mail", "Módulo", "Data", "Estado", "Presença-aula"; vazia: "Nenhuma atividade iniciada ainda." Data sem valor aparece como "—".
- Carrega automaticamente ao selecionar o evento (`GET /attendance/event-progress?event_id=<id>`), sem botão de atualizar.

**Objetivo aparente**: acompanhar a conclusão do curso (atividade) ligado a uma parte de módulo de presença e se a presença-aula já foi lançada.

**Regras e validações**
- Evento ativo, senão `{success:false,"message":"Evento não encontrado ou inativo."}` (o front trata `data.rows || []`, então some).
- Considera só alunos ativos, com e-mail verificado, com `EventMembership` confirmada e convite ativo; módulos ativos do evento ou globais (`event_id` nulo); partes com `course_code` e ativas.
- Só gera linha se existir sessão (`CourseSession`) do aluno naquele curso. `state`: "concluído" (alguma sessão com `status="passed"`) ou "em andamento". `attendance_class`: "presente" (registro `presente` ou `justificada`) ou "não lançada".

**Dados e API**: `GET /attendance/event-progress?event_id=` → `{success, rows:[{student_code,name,email,module,date,state,attendance_class}]}`; tabelas `attendance_modules`, `attendance_module_parts`, `course_sessions`, `attendance_records`, `event_memberships`.

**Pontos de atenção**
- É um recorte de Frequência dentro da aba Eventos; a comparação deve ligar com o item de Frequência.
- Sem ordenação explícita no front; ordem = alunos x partes.
- A coluna "Estado" exibe "concluído"/"em andamento" em minúsculas, "Presença-aula" exibe "presente"/"não lançada".

---

## ACE-01 · Filtros de indicadores ("Aplicar filtros")

Referência: `AdminPage.jsx:2581-2588`, estado l.261-267, `loadInsights` l.304-335; efeito l.337-341.

**O que faz**
- Ao abrir a aba "Acessos e perfis", o `useEffect` chama `loadInsights()` automaticamente (também ao voltar para a aba).
- Formulário em grade com: "Início" (data), "Fim" (data), "Evento" (select com "Todos" + todos os eventos de `events`, inclusive arquivados), "Perfil" (select: "Todos", "Pessoa física", "Pessoa jurídica", "Não informado"), "Resultado" (select: "Todos", "Sucesso", "Falha") e botão "Aplicar filtros" (mostra "Atualizando…" e fica desabilitado enquanto carrega).
- O filtro só é aplicado ao clicar no botão (ou Enter no formulário); mudar um campo não recarrega.
- Dispara 4 GETs em paralelo (`summary`, `profile-stats`, `access-log`, `ip-activity`) com os mesmos parâmetros (campos vazios omitidos) mais `limit=100`.
- Se qualquer um falhar (`!response.ok`): mensagem em vermelho e negrito "Não foi possível carregar os indicadores." (ou a do erro). Não há botão "Limpar filtros".

**Objetivo aparente**: recortar os indicadores de acesso por período, evento, tipo de pessoa e resultado.

**Regras e validações** (cada endpoint usa só parte dos filtros; atenção, o front envia todos a todos):
- `summary`: usa `start_date`, `end_date`, `event_id`, `person_type`; IGNORA `success`.
- `profile-stats`: usa somente `event_id`; IGNORA datas, `person_type` e `success`.
- `access-log`: usa todos (`success` como booleano), `limit` (mínimo 1, máximo 500; o front manda 100).
- `ip-activity`: usa só `start_date`/`end_date` (e `threshold`, padrão 10, que o front não envia); IGNORA evento, perfil, resultado e `limit`.
- Datas: `YYYY-MM-DD`; `end_date` é inclusivo (soma 1 dia e filtra `< fim+1`). Data inválida é ignorada silenciosamente.
- Filtro "Perfil": usa os `student_code` dos `RegistrationProfile` com aquele `person_type`; contas sem registro de perfil NÃO entram nem em "Não informado" quando filtradas (embora apareçam como "Não informado" no log sem filtro).

**Dados e API**
- `GET /admin/insights/summary|profile-stats|access-log|ip-activity` (todos `require_admin`, `prefix="/admin/insights"`, `backend/routes/insights.py`).
- Tabelas: `access_events`, `registration_profiles`, `students`, `events`.

**Pontos de atenção**
- Os filtros "Resultado" e "Perfil" não afetam todos os blocos (ver acima); numa reimplementação decidir se isso é intencional.
- Datas gravadas em UTC sem fuso (`datetime.utcnow`); o front exibe com `new Date(value).toLocaleString("pt-BR")`, que interpreta o texto sem fuso como horário local (inferido: horários podem aparecer deslocados em relação ao fuso do admin).
- O filtro de evento do `summary` usa `RegistrationProfile.event_id`/`AccessEvent.event_id` (relação legada sem FK).

---

## ACE-02 · Cartões-resumo (Cadastros, Logins bem-sucedidos, Pessoas que acessaram, Eventos de origem)

Referência: `AdminPage.jsx:2592-2599`; backend `insights.py:50-102`, `181-204`.

**O que faz**
- Quatro cartões azul-claro com número grande e rótulo:
  - "Cadastros": `summary.total_registrations` (perfis de cadastro no filtro).
  - "Logins bem-sucedidos": `total_successful_logins` (eventos `login` com sucesso).
  - "Pessoas que acessaram": `unique_people_accessed` (alunos distintos com login bem-sucedido).
  - "Eventos de origem": `ipActivity.length`, ou seja, número de identificadores anonimizados (hashes) distintos, não de eventos.
- Antes de carregar mostram "—" (os três primeiros).

**Objetivo aparente**: visão rápida de volume de cadastros e acesso.

**Regras e validações**: "Cadastros" filtra `RegistrationProfile.created_at` por datas, `event_id` e `person_type`. Os logins filtram `AccessEvent.created_at`, `event_id` e perfil. Só `event_type == "login"` e `success` contam.

**Dados e API**: `GET /admin/insights/summary` → `{success, summary{total_registrations, total_successful_logins, unique_people_accessed, last_accesses[]}}` e `GET /admin/insights/ip-activity`.

**Pontos de atenção**
- O rótulo "Eventos de origem" é enganoso: é a quantidade de origens (hashes) distintas.
- Se a configuração `IP_HASH_SECRET` não existir, `ip_hash` fica nulo e este cartão mostra 0 (ver ACE-09).
- O cartão-contador "Acessos" no topo da página reutiliza `insightsSummary.total_successful_logins`, que só existe depois de abrir a aba "Acessos e perfis" ao menos uma vez ("—" antes).

---

## ACE-03 · Perfis de cadastro

Referência: `AdminPage.jsx:2602-2605`; backend `insights.py:105-134`.

**O que faz**: bloco "Perfis de cadastro" com três linhas fixas e a contagem à direita: "Pessoa física", "Pessoa jurídica", "Não informado" (0 quando sem dados).

**Objetivo aparente**: medir o perfil do público (pessoa física/jurídica).

**Regras e validações**: contagem de `RegistrationProfile.person_type` (`pf`, `pj`, `not_informed`); valores desconhecidos são contados no dicionário mas o front só mostra os três.

**Dados e API**: `GET /admin/insights/profile-stats` → `{success,total,by_person_type{pf,pj,not_informed},by_event[]}`; modelo `registration_profiles` (`models.py:272`: `student_code`, `person_type`, `accepted_terms_at`, `accepted_terms_url`, `event_id`).

**Pontos de atenção**: só o filtro de Evento afeta este bloco (ACE-01). Contas antigas sem perfil não são contadas (não aparecem como "Não informado" aqui, só se houver linha de perfil).

---

## ACE-04 · Cadastros por evento

Referência: `AdminPage.jsx:2606-2609`; backend `insights.py:117-131`.

**O que faz**: bloco "Cadastros por evento": lista "nome do evento — quantidade", ordenada do maior para o menor. Sem dados: "Ainda não há dados de perfil."

**Objetivo aparente**: ver de qual evento vêm os cadastros.

**Regras e validações**: agrupa por `RegistrationProfile.event_id`; sem evento (ou evento inexistente) usa o rótulo "Plataforma padrão / legado".

**Dados e API**: `GET /admin/insights/profile-stats` (campo `by_event:[{event,count}]`). Usa também a tabela `events` para o nome (inclui arquivados).

**Pontos de atenção**: eventos com o mesmo nome somam juntos (agrupa por rótulo). A chave React usa o nome do evento.

---

## ACE-05 · Últimos acessos

Referência: `AdminPage.jsx:2612-2615`; backend `insights.py:77-98`.

**O que faz**: bloco "Últimos acessos": tabela com "Nome", "E-mail", "Data e hora" (formato `pt-BR`, "—" quando vazio). Vazio: "Nenhum login registrado para este filtro."

**Objetivo aparente**: ver quem entrou por último na plataforma.

**Regras e validações**: no máximo 10 linhas; uma linha por pessoa (último login bem-sucedido de cada `student_code`), ordenadas da mais recente para a mais antiga. O filtro "Resultado" NÃO se aplica (só considera logins com sucesso).

**Dados e API**: `GET /admin/insights/summary` → `summary.last_accesses[{student_code,name,email,at}]`.

**Pontos de atenção**
- Sem paginação nem "ver mais": o limite de 10 está fixo no backend.
- Dados pessoais (nome e e-mail) aparecem em claro; é a parte menos anonimizada da aba (LGPD, ver ACE-09).
- Eventos de login sem `student_code` ficam de fora da lista.

---

## ACE-06 · Trilha de auditoria ("Ver trilha de auditoria (N registros)")

Referência: `AdminPage.jsx:2617-2620`; backend `insights.py:137-178`.

**O que faz**
- Bloco recolhível (`<details>`) com o resumo "Ver trilha de auditoria (N registros)" (N = tamanho da lista carregada).
- Tabela: "Quando", "Ação" (valor cru de `event_type`), "Resultado" ("Sucesso"/"Falha"), "Pessoa" (nome ou "Não identificado", e-mail abaixo em fonte pequena), "Perfil" ("Pessoa física"/"Pessoa jurídica"/"Não informado"), "Evento" (nome, ou "Padrão/legado") e "Origem anonimizada" (hash HMAC em fonte monoespaçada, ou "Não configurado").
- Ordem: mais recentes primeiro. Máximo 100 registros (o front envia `limit=100`; o backend aceita de 1 a 500). Sem paginação; sem mensagem de lista vazia (tabela vazia).

**Objetivo aparente**: auditoria de segurança e suporte: quem tentou entrar, quando, de qual "origem", com que resultado.

**Regras e validações**: filtros do ACE-01 aplicam-se por inteiro (período, evento, perfil, resultado).

**Dados e API**: `GET /admin/insights/access-log` → `entries[{id,event_type,success,student_code,name,email,person_type,event,ip_hash,user_agent,route,created_at}]`. O `user_agent` e `route` vêm na API mas NÃO são exibidos na tela.

**Pontos de atenção**
- `event_type` aparece em inglês/código: valores gravados no código: `login`, `login_rate_limited`, `logout`, `registration`, `switch_event`, `password_reset_requested`, `password_reset_completed`, `email_verification_requested`, `email_verification_attempt`, `email_verification_rate_limited`, `email_change_requested` (conforme as chamadas a `record_access_event` em `routes/auth.py`). Nenhuma tradução na UI.
- A redefinição de senha feita pelo admin (ACE-08) NÃO gera registro de auditoria (`students.py:151` não chama `record_access_event`).
- Em falhas de login, `student_code` guarda o "principal" digitado (código/e-mail) e pode não corresponder a nenhum aluno; vira "Não identificado".

---

## ACE-07 · Origens com mais atividade ("Ver origens com mais atividade")

Referência: `AdminPage.jsx:2622-2625`; backend `insights.py:181-204`.

**O que faz**: bloco recolhível com tabela "Identificador anonimizado" (hash em monoespaçado), "Eventos" (quantidade de registros) e "Sinal" ("Acima do limite" ou "Normal"). Vazio: "Nenhuma origem anonimizada registrada." (linha com colspan 3). Ordenado do maior para o menor.

**Objetivo aparente**: detectar origens (IPs anonimizados) com atividade anormal, como automação ou abuso.

**Regras e validações**: `suspicious` = `count >= threshold` com `threshold` padrão 10 (parâmetro `threshold`, mínimo 1; o front não o envia, então é sempre 10). Considera só `AccessEvent` com `ip_hash` não nulo no período filtrado (datas); sem limite de linhas.

**Dados e API**: `GET /admin/insights/ip-activity` → `{success, threshold, hashes[{ip_hash,count,suspicious}]}`.

**Pontos de atenção**: sem paginação, pode ficar grande. Mede "quantidade de eventos de qualquer tipo" por hash (login, logout, registro etc., sucesso ou falha), não só falhas. Não dá para ligar um hash a uma pessoa nesta tela.

---

## ACE-08 · Redefinir senha de aluno (modal "Redefinir senha")

Referência: `AdminPage.jsx:2637-2650` (modal), `1020-1051` (`resetStudentPassword`); gatilhos "Redefinir senha" em `1325` e `1477` (aba "Alunos"); backend `routes/students.py:151-170`; schema `AdminResetPasswordRequest` (`schemas.py:44`).

**O que faz**
- O botão "Redefinir senha" (na lista de alunos, aba "Alunos") define `passwordResetTarget`. O modal fica fixo sobre qualquer aba (fundo escuro, `zIndex` 20) com o título "Redefinir senha", nome e e-mail do aluno, dois campos `password` ("Nova senha (mínimo 6 caracteres)" e "Confirmar nova senha", `required`, `minLength=6`) e botões "Cancelar" e "Salvar nova senha".
- Validações do front: `alert("A senha precisa ter pelo menos 6 caracteres.")` e `alert("A confirmação da senha não confere.")`.
- Envia `POST /students/{student_code}/reset-password` `{new_password}`. Se falhar: `alert(data.message || "Não foi possível redefinir a senha.")`. Sucesso: `alert("Senha de <nome> redefinida com sucesso.")`, fecha o modal e limpa os campos.
- "Cancelar" fecha o modal e limpa os campos (sem confirmação).

**Objetivo aparente**: suporte ao aluno que perdeu a senha, sem fluxo de e-mail.

**Regras e validações**: mínimo 6 caracteres (back faz `strip()` antes de medir, "A senha precisa ter pelo menos 6 caracteres."); aluno precisa existir e estar ativo ("Aluno não encontrado."). Sem exigência de complexidade.

**Dados e API**: `POST /students/{student_code}/reset-password` (`require_admin`) → `{success, message:"Senha redefinida com sucesso."}`. Grava `students.password_hash` (hash) e incrementa `students.auth_token_version`, o que derruba todas as sessões ativas do aluno.

**Pontos de atenção**
- Fica fora das abas "Eventos"/"Acessos e perfis" visualmente (pertence à aba "Alunos"); está aqui porque o recorte mencionou o modal e porque trata de acesso.
- Não gera registro em `access_events` e não verifica o e-mail da conta.
- Diferente do fluxo público `POST /auth/reset-password` (por token enviado por e-mail, que também marca o e-mail como verificado e registra `password_reset_completed`), o do admin não toca em `email_verified_at`.
- Cuidado com o modal: o `<form>` usa estilo próprio (não herda `inputStyle`).

---

## ACE-09 · Coleta dos eventos de acesso (`access_events`), anonimização e retenção (suporte da aba)

Referência: `backend/privacy.py` (92 linhas), `backend/models.py:287`, chamadas em `backend/routes/auth.py`. Sem tela própria; alimenta ACE-01 a ACE-07.

**O que faz** (comportamento invisível ao admin, mas essencial para os números)
- Cada tentativa de login, logout, cadastro, troca de ambiente, recuperação/verificação de e-mail e limites de taxa grava uma linha em `access_events` via `record_access_event` (`event_type`, `success`, `student_code`, `event_id`, `ip_hash`, `user_agent` (500 caracteres), `route`, `created_at`).
- O IP real nunca é gravado: guarda-se `HMAC-SHA256(IP_HASH_SECRET, ip)`; sem `IP_HASH_SECRET` com 32+ caracteres o `ip_hash` fica `null`.
- O IP vem de `X-Forwarded-For` somente se `TRUST_PROXY_HEADERS` for verdadeiro (`1/true/yes/sim`); caso contrário usa `request.client.host`.
- Retenção: `prune_expired_access_events` apaga eventos mais antigos que `ACCESS_LOG_RETENTION_DAYS` (padrão 180) e é chamada a cada login (rota `/auth/login`).
- Os mesmos registros alimentam o bloqueio por tentativas (`_failed_login_attempts` e limites por principal e por hash de IP em `auth.py`).

**Objetivo aparente**: auditoria compatível com LGPD (sem IP real) e proteção contra força bruta.

**Regras e validações**: `record_access_event` nunca interrompe o fluxo principal (captura exceções e retorna). Atenção: ele só faz `db.add`; quem chama é quem dá `commit`.

**Dados e API**: tabela `access_events` (`id, event_type, success, student_code, event_id, ip_hash, user_agent, route, created_at`, vários índices); variáveis de ambiente `IP_HASH_SECRET`, `TRUST_PROXY_HEADERS`, `ACCESS_LOG_RETENTION_DAYS`.

**Pontos de atenção**
- A tela mostra no máximo 180 dias de histórico (retenção padrão) e só depois de a limpeza rodar em logins.
- Nome e e-mail dos alunos aparecem em claro nas telas (ACE-05, ACE-06); só o IP é anonimizado.
- `user_agent` e `route` são retornados pela API mas não exibidos (campos de reserva para a nova versão).
- Mudar `IP_HASH_SECRET` muda todos os hashes futuros (os antigos deixam de coincidir).
- Sem `IP_HASH_SECRET` as colunas "Origem anonimizada" e o bloco ACE-07 ficam vazios ("Não configurado" / "Nenhuma origem anonimizada registrada.").

---

## Itens menores

- Textos de ajuda fixos (EVT-01): "E-mails nesta lista são convites..." (acima do formulário) e, em ACE-01, o subtítulo da aba: "Indicadores administrativos sem armazenar IPs reais. O identificador de origem abaixo é um hash irreversível."
- Todos os `InfoHint` ("i"): "Sobre: Logo completa", "Sobre: Ícone" (via `EventImageField`, `aria-describedby` com a dica), "Sobre: Logos de apoio" e "Sobre: Mostrar na tela de escolha de ambiente". O componente abre por passar o mouse, foco do teclado e toque/clique, fecha com Esc; o texto fica sempre no DOM.
- Mensagens `alert` da aba Eventos: "Dá um nome pro evento.", "Selecione um evento primeiro.", "Evento atualizado.". Confirmação `window.confirm`: "Excluir esse evento? Os cursos vinculados a ele voltam a ser públicos, mas não são excluídos."
- Cabeçalho da página: "GESTÃO DA PLATAFORMA" / "Painel Administrativo" / "Cadastre, organize e acompanhe alunos, cursos, eventos e presença." e botão "← Voltar ao painel" (chama `onBack`).
- Estilos de botões: `danger-action` (vermelho claro) em "Excluir" e "remover" convidado; "Remover" de imagem e de logo de apoio têm `color: #b91c1c` mas sem a classe.
- A tabela de eventos NÃO tem paginação, ordenação, busca ou coluna de slug/status; a tabela de convidados é uma lista simples.
- A chave `selectedEventId` (string) é compartilhada com a aba Frequência? Não encontrado nas linhas consultadas; ela serve às seções de convidados, participantes e atividades (EVT-14 a EVT-17).
- Ativar/inativar evento, reativar evento arquivado, reordenar logos de apoio, excluir arquivos do FTP, enviar e-mail de convite, exportar convidados/auditoria (CSV): não encontrado no código lido.
- Rota pública relacionada (fora da aba, mas depende dos dados do evento): `GET /events/slug/{slug}` (landing do evento) e `GET /environments` (seletor); ambas usam `serialize_event`/`serialize_environment_event`. Qualquer renomeação de campos da API de eventos afeta o front público.
- Segurança de rotas: `list_event_emails` (`GET /events/{id}/emails`) é admin mas não confere se o evento está ativo; `PUT`, `DELETE` e uploads exigem evento `active`.
