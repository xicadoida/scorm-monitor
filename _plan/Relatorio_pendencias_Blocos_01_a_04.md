# Relatório de pendências dos Blocos 01 a 04 (implementados)

Data: 22/12/2026. Escrito para que **outra IA (ou o dono)** leia, entenda cada problema em aberto ou semi-aberto e saiba conferir se foi resolvido. Só documentação: nada em `src/`, `backend/` ou `public/` foi alterado e nada foi publicado.

## Escopo
Blocos 01 (troca de ambiente do admin), 02 (porta de entrada e homes), 03 (cabeçalho do curso e botão Voltar) e 04 (tela de login e bolinha de ambientes). O Bloco 05 em diante não entra: ainda está em implementação ou replanejamento.

Panorama: todos os blocos foram verificados como **APROVADO COM RESSALVAS** (o Bloco 04 Fase 02 como APROVADO). Nenhum teve reprovação; as pendências são lacunas de verificação, itens não publicados e pequenos defeitos ou decisões abertas.

## Total: 64 problemas (alta 7, média 26, baixa 31)
IDs: `B01-Pnn` (Bloco 01), `B02-Pnn` (Bloco 02; P01 a P15 = Fases 01 a 04, P20 a P34 = Fases 05 a 08), `B03-Pnn`, `B04-Pnn`.

## Como identifiquei
1. Li o veredito do verificador (`_plan/Verificacao/Bloco_NN/Fase_NN.md`) e o relato do implementador (`_plan/Retorno/...`) de cada fase e as linhas do bloco em `_plan/painel.csv`.
2. Para cada ressalva, **reconferi no código atual** (leitura, `grep`, `git log`) e rodei os testes rápidos que existem (`python -m unittest` em `backend/`; `node --test tests/frontend/*.test.mjs`). Cada problema diz o que foi reconferido e o resultado.
3. Acrescentei achados por **observação direta** (marcados assim) que o verificador não citou.
4. O que não deu para conferir está dito como "não confirmado" ou "não verificável pelo repositório" (por exemplo, se o dono já publicou algo em produção). Nenhum teste de navegador (`*.browser.mjs`) foi executado por esta rodada: eles exigem Vite, Edge e `playwright-core`, que não estão disponíveis aqui.

## Como usar este relatório
- Cada problema tem **Checkpoints** em `- [ ]`. O problema só está **resolvido** quando todos os checkpoints dele estiverem marcados `- [x]`, com o resultado anotado ao lado (comando, saída, data).
- "Quem confere": **IA** = dá para rodar por comando ou leitura; **dono** = exige navegador, produção, Figma ou decisão do dono. A IA não deve marcar item do dono.
- Estados: **aberto** (nada feito), **semi-aberto** (parte feita), **depende do dono** (decisão ou conferência humana), **depende de publicação** (código pronto, falta deploy na VPS, migração ou upload manual do frontend).
- Publicação (AGENTS.md): backend = deploy na VPS + reinício da API (migração só se a fase criou uma, com backup); frontend = subir `dist/assets/` para `public_html/assets/` e depois `dist/index.html` na Hostinger, preservando SCORM e `.htaccess`. Nenhuma IA deve publicar sem autorização do dono.

## Ordem sugerida de ataque
1. **Publicação em ordem** (muitos itens "depende de publicação"): migrações e deploy do backend (Blocos 01, 02) → upload do frontend (Blocos 01 a 04). Hoje não há como saber pelo repositório o que já subiu; o primeiro passo é o dono conferir em produção.
2. Defeitos de código de severidade alta e média.
3. Conferência visual e testes de navegador (dono).
4. Itens de severidade baixa e limpeza (fim de linha, textos, `.gitignore` com marcas de conflito).

---

## Bloco 01 · Admin alterna entre ambientes de evento e visualiza cada um

O bloco permite que o administrador (e-mail em `ADMIN_EMAILS`) troque de ambiente (plataforma padrão ↔ evento) sem sair e entrar de novo. São 3 fases, todas verificadas como **APROVADO COM RESSALVAS** (nenhuma falha, só lacunas de verificação e de publicação).
- Fase 01 (backend): rota `POST /auth/switch-event` (`backend/routes/auth.py`), schema `SwitchEventRequest`, 7 testes em `backend/tests/test_admin_switch_event.py`. Commit `fda03ac` ("adiciona rota de troca de ambiente do administrador").
- Fase 02 (frontend): `src/utils/switchEvent.js`, `switchEnvironment` em `src/App.jsx`, seletor "Ambiente" em `src/pages/Dashboard.jsx`. Commit `28213c4` ("adiciona seletor de ambiente e visualizar ambiente para o administrador").
- Fase 03 (frontend): botão "Visualizar ambiente" em `src/pages/AdminPage.jsx` (lista e edição de eventos). Mesmo commit `28213c4`. Os arquivos de planejamento entraram em `a129385`.
- Arquivos do bloco foram tocados depois por `4b9aca0` ("escolha de ambiente, campos de imagem no admin e novas homes"), fora deste bloco. Reconferido em 22/12/2026: `python -m unittest tests.test_admin_switch_event` em `backend/` → 7 testes OK; `node --test tests/frontend/switchEvent.test.mjs` → 8 pass, 0 fail. Linha do bloco em `_plan/painel.csv`: status 🟡.
- Reconferido: nenhum arquivo do bloco tem alteração pendente no git (o `git status` atual mostra só trabalho de outros blocos).

### B01-P01 · Rota e frontend sem publicação em produção
**Severidade**: alta
**Estado**: depende de publicação
**Fase(s)**: 01, 02, 03
**Como foi identificado**: `_plan/Retorno/Bloco_01/Fase_01.md` ("Falta publicar na VPS e reiniciar a API (sem migração)... Nada foi publicado"); `_plan/Verificacao/Bloco_01/Fase_01.md`, `Fase_02.md` e `Fase_03.md` (seção "Não verificado → Publicação"); `_plan/painel.csv` linhas 01/todas e 01/03 ("falta deploy VPS da fase 01 e upload manual do frontend"). Reconferi agora que o código existe e está commitado (`backend/routes/auth.py:511`, `src/App.jsx:391`), mas o repositório não informa o que está no ar.
**Explicação**: sem o deploy do backend, o seletor "Ambiente" e o botão "Visualizar ambiente" chamam `/auth/switch-event` e recebem 404/erro; o admin vê só a mensagem de falha e continua no ambiente atual (a falha não corrompe a sessão). Sem o upload do frontend, a funcionalidade nem aparece. As duas pontas precisam estar publicadas juntas (backend primeiro). Não há migração de banco: `AccessEvent.event_type` é string livre e recebe o valor novo `switch_event`.
**Onde olhar**: `backend/routes/auth.py:511-575`; `src/utils/switchEvent.js`; `AGENTS.md` (fluxo: API na VPS em https://api.iaclube.help; frontend em Hostinger, enviar `dist/assets/` para `public_html/assets/` e `dist/index.html` para `public_html/index.html`, preservando SCORM e `.htaccess`).
**Como resolver**: (1) dono faz deploy do backend na VPS e reinicia o serviço da API (sem migração); (2) confere `VITE_API_URL=https://api.iaclube.help` em `.env.production`, roda `npm run build`, confirma que `dist/assets/*.js` não contém `127.0.0.1:8000`; (3) dono envia `dist/assets/` e depois `dist/index.html`. Não confirmado pelo repositório se já foi feito.
**Checkpoints**:
- [ ] (dono) Em produção, `POST https://api.iaclube.help/auth/switch-event` com token de admin e corpo `{"event_slug": null}` responde 200 com `success: true` (e 401 sem token, 403 com token de aluno). Não verificável pelo repositório.
- [ ] (dono) Em https://lms.iaclube.help, logado como admin, o dashboard mostra o seletor "Ambiente" com "Plataforma padrão" e os eventos ativos.
- [ ] (IA, antes do upload) `grep -c "127.0.0.1:8000" dist/assets/*.js` → 0 em todos os arquivos e `grep -c "api.iaclube.help" dist/assets/app-*.js` ≥ 1.

### B01-P02 · Integração nunca testada contra o backend real
**Severidade**: média
**Estado**: aberto
**Fase(s)**: 02, 03
**Como foi identificado**: `Verificacao/Bloco_01/Fase_02.md` itens 12 ("Integração com backend real e `GET /events` autenticado": NÃO VERIFICÁVEL) e `Fase_03.md` item 8 (evento `test` real do banco local não aberto). `Retorno/Fase_02.md` e `Fase_03.md` ("Nada foi testado contra o backend real: o navegador usou `fetch` fictício"). Reconferi agora: `tests/frontend/switchEvent.browser.mjs` usa servidor fictício (não rodei: exige Vite e navegador); o backend só tem teste via `TestClient`.
**Explicação**: backend (TestClient) e frontend (fetch fictício) foram validados separadamente, nunca juntos. Contrato que pode divergir sem ninguém ver: formato do `student` devolvido, `GET /events` exigir admin e o `fetch` global anexar o bearer (`src/main.jsx`), tema/logo reais do evento, cursos do evento carregados após a troca.
**Onde olhar**: `src/utils/switchEvent.js` (`requestEventSwitch`), `src/pages/Dashboard.jsx:188` (`GET /events`) e `:206` (`handleSwitchEnvironment`), `backend/routes/events.py:86` (`require_admin`).
**Como resolver**: subir API e Vite localmente (ou usar produção após B01-P01), logar como admin, trocar para um evento real e voltar, abrir "Visualizar ambiente" pelo painel; conferir cursos, tema, logo, endereço `/<slug>`.
**Checkpoints**:
- [ ] (dono ou IA com servidor local autorizado) Admin troca para um evento real: URL vira `/<slug>`, cores e logo do evento aparecem, só cursos do evento listados.
- [ ] (dono) Volta à "Plataforma padrão": URL `/`, tema padrão, cursos sem evento.
- [ ] (dono) Aluno comum logado não vê o seletor nem o botão "Visualizar ambiente".

### B01-P03 · Resposta tardia de `reloadCourses` pode misturar cursos de ambientes
**Severidade**: média
**Estado**: aberto
**Fase(s)**: 02
**Como foi identificado**: `Retorno/Fase_02.md` ("Pendências": resposta tardia de `reloadCourses` pode sobrescrever; "não tratado") e `Verificacao/Fase_02.md` ("Condição de corrida já admitida... não tratada"). Reconferi: `src/App.jsx:401-461` (`reloadCourses`) não tem cancelamento nem checagem de qual aluno/ambiente estava ativo ao chegar a resposta; `setCourses(data)` roda incondicionalmente. Observação direta: o efeito em `:461` dispara `reloadCourses` a cada `selectedStudent` novo, e a troca cria objeto novo.
**Explicação**: se o admin trocar de ambiente duas vezes rápido, ou durante o carregamento da lista, a resposta do ambiente antigo pode chegar depois e substituir a lista do novo. O admin veria cursos do ambiente errado até recarregar. Risco baixo de frequência, alto de confusão (parece vazamento entre ambientes, embora a API filtre pelo token).
**Onde olhar**: `src/App.jsx:391-401` e `:401-461`, `:461-465`.
**Como resolver**: no efeito que chama `reloadCourses`, usar flag `cancelled`/`AbortController` (padrão já usado em `:385`, `return () => { cancelled = true }`) e ignorar respostas de uma execução antiga antes de `setCourses`. Não implementado.
**Checkpoints**:
- [ ] (IA) Teste (Node ou navegador) com `fetch` fictício: duas trocas seguidas, a primeira resposta atrasada; ao final `courses` contém só os do último ambiente.
- [ ] (IA) `npm run lint` sem erros novos (hoje 0 erros, 7 avisos conhecidos).

### B01-P04 · Admin abrindo `/<slug>` com sessão em outro ambiente cai no login
**Severidade**: média
**Estado**: aberto
**Fase(s)**: 02
**Como foi identificado**: `Retorno/Fase_02.md` ("Abrir `/<slug>` com sessão de administrador em outro ambiente cai no login"), `Verificacao/Fase_02.md` ("comportamento anterior"). Reconferi no código: `src/App.jsx:218-229` só mantém a sessão se `student.event?.id === data.event.id`; caso contrário `setCurrentPage("login")`. Não há exceção para administrador, diferente do ramo `/` (`:263-268`).
**Explicação**: um admin logado na plataforma padrão que clique num link de evento (ou digite `/<slug>`) é mandado ao login, apesar de ter permissão para qualquer ambiente. Inconsistente com a nova ideia de "admin transita entre ambientes". Não quebra nada, mas é atrito e pode parecer perda de sessão.
**Onde olhar**: `src/App.jsx:218-229` (ramo com `pathSegment`), comparar com `:258-272`.
**Como resolver**: decisão do dono: (a) manter (fora do pedido do bloco) ou (b) quando `student.is_admin` e o slug existe, chamar `switchEnvironment(slug)` em vez de ir ao login, sem derrubar o link `/<slug>/CODIGO-DO-CURSO`.
**Checkpoints**:
- [ ] (dono) Decisão registrada: manter ou mudar.
- [ ] (IA, se mudar) Teste de navegador: admin com sessão padrão abre `/test` e cai no dashboard do evento, sem login; aluno continua indo ao login.

### B01-P05 · Ramo `archived_at` com `active=True` sem teste próprio
**Severidade**: baixa
**Estado**: aberto
**Fase(s)**: 01
**Como foi identificado**: `Verificacao/Fase_01.md` item 13 (NÃO VERIFICÁVEL). Reconferi: `backend/routes/auth.py:536` tem `event_row.archived_at is not None`; `backend/tests/test_admin_switch_event.py:70-73` cria o evento arquivado com `active=False`, então o ramo isolado nunca é exercitado. `get_event_by_slug` já filtra `active`.
**Explicação**: se alguém remover a checagem de `archived_at`, nenhum teste falha, e um evento arquivado ainda marcado como ativo passaria a ser selecionável.
**Onde olhar**: `backend/routes/auth.py:530-548`; `backend/tests/test_admin_switch_event.py:60-80` e `:146`.
**Como resolver**: adicionar evento com `archived_at` preenchido e `active=True` ao setup e incluir o slug na lista do teste `test_unknown_inactive_and_archived_events_are_refused_without_token`.
**Checkpoints**:
- [ ] (IA) `cd backend; python -m unittest tests.test_admin_switch_event -v` passa com o novo caso (404, sem `access_token`).
- [ ] (IA) Ao comentar temporariamente a checagem de `archived_at`, o novo teste falha (mutação manual, desfazer depois).

### B01-P06 · Logo do evento verificada só com imagem fictícia; F5 em `/<slug>` real não exercitado
**Severidade**: baixa
**Estado**: semi-aberto
**Fase(s)**: 02, 03
**Como foi identificado**: `Verificacao/Fase_02.md` itens 10 e 11 (NÃO VERIFICÁVEL). A Fase 03 depois ampliou a fixture (`Retorno/Fase_03.md`: `logo_url` com imagem `data:`), cobrindo a fiação `Dashboard.jsx` → `Navbar.jsx` na troca; ainda não com URL real de logo. O recarregamento (F5) foi feito na página da fixture, não em `/test`. Reconferi: `src/App.jsx:176-182` (hoje `:218-229`, ramo `student.event?.id === data.event.id`) é código anterior ao bloco, não exercitado por teste.
**Explicação**: provavelmente funciona, mas falta ver em ambiente real: logo com URL de verdade e F5 em `/<slug>` mantendo sessão de admin.
**Onde olhar**: `src/pages/Dashboard.jsx` (`logoUrl={event?.logo_url}`), `src/components/Navbar.jsx`, `src/App.jsx:218-229`, `tests/frontend/switchEvent.browser.mjs`.
**Como resolver**: conferir manualmente (ver P02) ou estender o teste de navegador para carregar em `/test` com fixture servindo a rota.
**Checkpoints**:
- [ ] (dono) Em evento real com logo cadastrada, a logo aparece no cabeçalho logo após a troca.
- [ ] (dono) F5 na URL `/<slug>` com sessão de admin do mesmo evento mantém o dashboard, sem login.

### B01-P07 · Botão "Visualizar ambiente" usa versão anterior do evento durante o recarregamento
**Severidade**: baixa
**Estado**: aberto
**Fase(s)**: 03
**Como foi identificado**: `Retorno/Fase_03.md` (Pendências, "janela curta; não tratado") e `Verificacao/Fase_03.md` item 9 (NÃO VERIFICÁVEL). Reconferi: `src/pages/AdminPage.jsx:2449` usa `events.find` (versão gravada); enquanto `loadData` roda após "Salvar configurações", `events` ainda é a anterior.
**Explicação**: se o admin salvar (ex.: ativar o evento ou definir o slug) e clicar logo em "Visualizar ambiente", o botão pode refletir o estado antigo por instantes (motivo de bloqueio velho, ou visualização do estado antigo). O texto da tela já avisa que mostra "o que está salvo".
**Onde olhar**: `src/pages/AdminPage.jsx:139` (`viewEventBlockReason`), `:848-875`, `:2428`, `:2449`.
**Como resolver**: desabilitar o botão enquanto `loadData`/salvamento estiver em andamento, ou aguardar `loadData` antes de reabilitar. Opcional.
**Checkpoints**:
- [ ] (IA) Teste de navegador: salvar evento com slug novo e clicar no botão só depois do recarregamento termina com sucesso; durante o recarregamento o botão está desabilitado.

### B01-P08 · Sessão salva do admin guarda cópia do evento (tema/logo podem ficar velhos)
**Severidade**: baixa
**Estado**: aberto
**Fase(s)**: 02, 03
**Como foi identificado**: observação direta. `src/utils/switchEvent.js` (`applyEventSession`) grava `loggedStudent` com o objeto `event` da resposta; `src/App.jsx:759-764` deriva o tema de `loggedStudent.event`. Não confirmado em execução: não há código que atualize esse objeto se o admin editar cores/logo do evento no painel e voltar ao dashboard sem trocar de ambiente.
**Explicação**: o botão "Visualizar ambiente" faz nova troca e por isso pega os dados gravados; mas um admin já "dentro" do evento que edita cores e volta ao dashboard (sem passar pelo botão) pode ver o tema anterior até trocar de novo ou relogar.
**Onde olhar**: `src/utils/switchEvent.js` (`applyEventSession`), `src/App.jsx:759-764`, fluxo de salvar em `src/pages/AdminPage.jsx`.
**Como resolver**: confirmar o comportamento; se se confirmar, após salvar o evento ativo, refazer `switchEnvironment(slug)` ou atualizar `loggedStudent.event`.
**Checkpoints**:
- [ ] (dono ou IA) No evento X como admin, editar a cor principal de X, salvar, voltar ao dashboard: a nova cor aparece sem trocar de ambiente. Se não aparecer, o problema está confirmado.

### B01-P09 · Ruído de fim de linha e diffs misturados entre fases
**Severidade**: baixa
**Estado**: aberto
**Fase(s)**: 01, 02
**Como foi identificado**: `Verificacao/Fase_02.md` item 13 (NÃO PEDIDO: ~17 linhas de `Dashboard.jsx` reescritas com CRLF, sem mudança de conteúdo); `Verificacao/Fase_03.md` ("o diff do git mistura as duas fases"); `Retorno/Fase_01.md` (`schemas.py` com finais de linha mistos já no repositório). Não reconferi o diff, pois as fases já estão no commit `28213c4`; o ruído ficou no histórico.
**Explicação**: sem efeito funcional; dificulta revisão e `git blame`, e arquivos com CRLF/LF mistos tendem a gerar mais ruído em edições futuras.
**Onde olhar**: `src/pages/Dashboard.jsx`, `backend/schemas.py`; `git show 28213c4 -w --stat` vs. sem `-w`.
**Como resolver**: opcional: decidir uma política de fim de linha (`.gitattributes`) em commit isolado. Não alterar junto com funcionalidade.
**Checkpoints**:
- [ ] (dono) Decisão: ignorar ou normalizar em commit próprio.

### B01-P10 · Testes de backend rodados com Python diferente do de referência; inconsistências menores nos relatos
**Severidade**: baixa
**Estado**: aberto
**Fase(s)**: 01, 02, 03
**Como foi identificado**: `Verificacao/Fase_01.md` ("Retorno cita Python 3.12 de referência; a rodada usou 3.14.10 do `.venv-c001`; 3.12 não testado"); `Verificacao/Fase_02.md` ("Retorno diz '7 testes Node' ... o arquivo tem 8"); `Verificacao/Fase_03.md` (resíduo local `dist/scorm/mat1` e `dist/scorm/teste2` vazios, `dist/` ignorado pelo git). Reconferi: `node --test tests/frontend/switchEvent.test.mjs` mostra 8 testes (confirma que o texto do Retorno está errado); os 7 testes de backend passaram com o Python do ambiente atual (versão não conferida por mim).
**Explicação**: só documentação/ambiente; não afeta o código. O Python de produção na VPS pode ser outro; a rota usa apenas recursos comuns, então o risco é baixo.
**Onde olhar**: `_plan/Retorno/Bloco_01/Fase_02.md`; `dist/scorm/` (local, ignorado).
**Como resolver**: opcional: rodar `python -m unittest tests.test_admin_switch_event` com o Python 3.12 e na versão usada na VPS; apagar `dist/` local antes do próximo build.
**Checkpoints**:
- [ ] (IA ou dono) `python --version` e `python -m unittest tests.test_admin_switch_event` em `backend/` com o Python da VPS → 7 testes OK.

### Tabela-resumo

| ID | Severidade | Estado | Título |
|----|-----------|--------|--------|
| B01-P01 | alta | depende de publicação | Rota e frontend sem publicação em produção |
| B01-P02 | média | aberto | Integração nunca testada contra o backend real |
| B01-P03 | média | aberto | Resposta tardia de `reloadCourses` pode misturar cursos |
| B01-P04 | média | aberto | Admin em `/<slug>` com sessão de outro ambiente cai no login |
| B01-P05 | baixa | aberto | Ramo `archived_at` com `active=True` sem teste |
| B01-P06 | baixa | semi-aberto | Logo real e F5 em `/<slug>` não exercitados |
| B01-P07 | baixa | aberto | Botão "Visualizar ambiente" com versão anterior durante recarga |
| B01-P08 | baixa | aberto | Cópia do evento na sessão pode deixar tema/logo velhos (não confirmado) |
| B01-P09 | baixa | aberto | Ruído de fim de linha e diffs misturados |
| B01-P10 | baixa | aberto | Python de referência e inconsistências menores nos relatos |

---

## Bloco 02 (Fases 01 a 04) · Nova porta de entrada e homes: marca do evento, imagens, campos do admin e lista de ambientes

Resumo do que foi entregue (todas as 4 fases: "APROVADO COM RESSALVAS" nos arquivos `_plan/Verificacao/Bloco_02/Fase_0N.md`; linhas `02,01` a `02,04` de `_plan/painel.csv` em 🟡):
- Fase 01 (backend): colunas `events.icon_url` e `events.show_in_chooser`, tabela `event_footer_logos`, migração `backend/migrate_add_event_branding.py`, serializador único `serialize_event` (`backend/event_utils.py`).
- Fase 02 (backend): `backend/event_images.py` (validação e FTP), rotas `POST /events/{id}/icon`, `POST|DELETE /events/{id}/footer-logos`, `PUT/POST /events` aceitando `icon_url` e `show_in_chooser`.
- Fase 03 (frontend): campos de imagem com dica "i" em `src/pages/AdminPage.jsx`, `src/components/EventImageField.jsx`, `src/components/InfoHint.jsx`, `src/utils/eventImages.js`.
- Fase 04 (backend): rota pública `GET /environments` em `backend/routes/catalog.py` + `backend/tests/test_environments.py`.
- Commits (`git log`): `d7e2438` (2026-12-21, backend das Fases 01, 02 e 04, além da 06) e `4b9aca0` (2026-12-21, frontend da Fase 03, além das 05, 07 e 08). Ambos estão no branch `maintenance`; nada no repositório prova que foram publicados.
- Reconferido agora (2026-12-22): `python -W ignore -m unittest tests.test_event_branding tests.test_event_images tests.test_environments` em `backend/` dá `Ran 37 tests ... OK`; `node --test tests/frontend/eventImages.test.mjs` dá `pass 7 / fail 0`. Suíte completa e `npm run lint`/`build` não foram rodados por mim.
- Convenção de "Checkpoints": `[IA]` = uma IA confere sozinha; `[DONO]` = só o dono consegue (produção, navegador, VPS).

### B02-P01 · Migração `migrate_add_event_branding.py` nunca rodou em PostgreSQL nem em produção
- **Severidade**: alta
- **Estado**: depende do dono
- **Fase(s)**: 01 (afeta 02, 03 e 04, que leem as colunas novas)
- **Como foi identificado**: `_plan/Verificacao/Bloco_02/Fase_01.md` itens 11 e 12 ("NÃO VERIFICÁVEL: só SQLite disponível aqui; o ramo `FALSE` (`_boolean_false_literal`) e `show_footer = :on` com `True` não foram rodados em Postgres") e "Não verificado: falta aplicar `migrate_add_event_branding.py` na VPS (após backup) e reiniciar a API, nessa ordem". Reconferi agora o código em `backend/migrate_add_event_branding.py` (linhas 24-26, 39-41, 50-68) e `backend/models.py:215,225,233-243`: o desenho continua como descrito. Quanto a ter sido aplicada em produção: não verificável pelo repositório.
- **Explicação**: as colunas novas e a tabela só existem se a migração for executada à mão. Se a API nova subir antes da migração, toda consulta a `events` (login por evento, `/courses/public`, `/events`, `/environments`) falha com erro 500, porque o modelo `Event` já lista `icon_url` e `show_in_chooser`. A migração usa SQL escrito à mão (`ALTER TABLE events ADD COLUMN ... BOOLEAN NOT NULL DEFAULT FALSE` no ramo PostgreSQL; `SELECT ... WHERE show_footer = :on` com `True`; `NOT IN (SELECT event_id ... WHERE event_id IS NOT NULL)`) que só foi testado em SQLite. O `server_default="0"` de `models.py:225` também nunca foi exercitado em PostgreSQL (só importa se `create_all` criar a tabela, o que está desligado em produção). A migração também semeia as 3 logos legadas (`/footer-ccom.png`, `/footer-nmi.png`, `/footer-unb.png`) em todo evento com `show_footer` ligado; se a tabela real tiver `show_footer` nulo em algum evento, ele fica sem logos (não confirmado, depende dos dados reais).
- **Onde olhar**: `backend/migrate_add_event_branding.py:24-26` (literal booleano), `:36-45` (ALTER TABLE), `:50-68` (seed); `backend/models.py:213-243`.
- **Como resolver**: (1) o dono faz backup do banco da VPS; (2) idealmente ensaiar numa cópia PostgreSQL (`DATABASE_URL` apontando para a cópia, `python migrate_add_event_branding.py` dentro de `backend/`, duas vezes); (3) aplicar na VPS ANTES de reiniciar a API com o código novo; (4) conferir colunas e logos semeadas; (5) só então reiniciar o serviço da API. Não assumir o nome do serviço nem reiniciar a VPS inteira (AGENTS.md).
- **Checkpoints**:
  - [ ] [DONO] Backup do banco de produção feito antes da migração (anotar a data/arquivo).
  - [ ] [DONO] `python migrate_add_event_branding.py` rodado em `backend/` na VPS sem erro; 2ª execução imprime "nenhuma (já existiam)" e "já existia". Em `psql`: `\d events` mostra `icon_url varchar(500)` e `show_in_chooser boolean not null default false`; `\d event_footer_logos` existe.
  - [ ] [DONO] `SELECT e.id, count(l.id) FROM events e LEFT JOIN event_footer_logos l ON l.event_id=e.id WHERE e.show_footer GROUP BY e.id;` mostra 3 logos por evento com rodapé ligado (ou o número esperado por você).
  - [ ] [DONO] Só depois: API reiniciada e `GET https://api.iaclube.help/events/slug/<slug-de-um-evento-real>` responde 200 com `icon_url`, `footer_logos` e `show_in_chooser`.

### B02-P02 · Backend do Bloco 02 (Fases 01, 02, 04) sem deploy comprovado na VPS; variável `FTP_PASSWORD` precisa existir lá
- **Severidade**: média
- **Estado**: depende de publicação
- **Fase(s)**: 01, 02, 04
- **Como foi identificado**: `Retorno` e `Verificacao` das três fases ("Nada publicado; falta deploy na VPS e reinício da API"; `_plan/painel.csv` linhas `02,01`, `02,02`, `02,04`). Reconferi agora no código que `backend/routes/events.py:40` lê `FTP_PASSWORD` de `os.getenv` (sem valor padrão) e que `backend/.env.example:3` o lista vazio. Se foi publicado: não verificável pelo repositório.
- **Explicação**: enquanto a API da VPS rodar o código antigo, o admin novo (Fase 03) chama rotas que não existem (`/events/{id}/icon`, `/events/{id}/footer-logos`) e `GET /environments` devolve 404, o que quebraria a tela de escolha de ambiente do Bloco 02/Fase 05 em diante. Sem `FTP_PASSWORD` no ambiente da VPS, o login FTP falha e todo envio de arquivo devolve "Não foi possível enviar ...".
- **Onde olhar**: `backend/routes/events.py:38-44,66-85`; `backend/routes/catalog.py:113-156`; `backend/.env.example`.
- **Como resolver**: o dono faz o deploy do backend na VPS (pull do código com os commits `d7e2438` e seguintes), após a migração (B02-P01), confirma `FTP_PASSWORD` no `.env` privado da VPS e reinicia o serviço da API.
- **Checkpoints**:
  - [ ] [DONO] `curl -s https://api.iaclube.help/environments` devolve JSON `{"environments":[{"kind":"platform","name":"IAClube",...}, ...]}` com 200, sem token.
  - [ ] [DONO] Com o token de admin, `curl -s -o /dev/null -w "%{http_code}" -X POST https://api.iaclube.help/events/1/icon` responde 422 (rota existe, falta arquivo), não 404.
  - [ ] [DONO] `FTP_PASSWORD` está definido no ambiente do serviço (conferir sem imprimir o valor).

### B02-P03 · Frontend das Fases 03 e 05+ sem upload manual comprovado na Hostinger
- **Severidade**: média
- **Estado**: depende de publicação
- **Fase(s)**: 03 (e as demais do bloco que compartilham o mesmo `dist/`)
- **Como foi identificado**: `_plan/Retorno/Bloco_02/Fase_03.md` ("falta upload manual de `dist/assets/` e `dist/index.html` na Hostinger"), `Verificacao/Bloco_02/Fase_03.md` item 12 e "Não verificado: alvo da API no bundle de produção não conferido (build feito só para checar compilação)". `.env.production` reconferido agora: `VITE_API_URL=https://api.iaclube.help`. O build de produção em si não foi gerado por mim.
- **Explicação**: o admin novo só aparece para o dono depois do upload manual de `dist/assets/` e `dist/index.html`. Se for feito antes do backend (B02-P02), os botões de enviar imagem e de logos de apoio dão erro 404. Um bundle apontando para `127.0.0.1:8000` quebraria o site inteiro.
- **Onde olhar**: `.env.production`; `dist/` (gerado, não versionado); AGENTS.md ("Production hosting and publication").
- **Como resolver**: depois do backend no ar, `npm run lint`, `npm run build`, conferir que o bundle não contém `127.0.0.1:8000`, subir `dist/assets/` para `public_html/assets/` e `dist/index.html` para `public_html/index.html`, preservando `public_html/scorm/` e `.htaccess`.
- **Checkpoints**:
  - [ ] [IA] Após o build, `grep -r "127.0.0.1:8000" dist/` (Grep na pasta `dist/`) não devolve nada e `grep -r "api.iaclube.help" dist/assets` devolve ao menos um arquivo.
  - [ ] [DONO] Em https://lms.iaclube.help, no painel admin, aba de eventos, aparecem os campos "Logo completa" e "Ícone" com o botão "i".
  - [ ] [DONO] `public_html/scorm/` e `.htaccess` continuam intactos depois do upload.

### B02-P04 · `PUT /events/{id}` com slug vazio acusa "endereço já em uso" quando há outro evento sem slug (agravado pelo admin atual)
- **Severidade**: média
- **Estado**: aberto
- **Fase(s)**: 02 (rota), 03 (formulário que dispara o problema)
- **Como foi identificado**: `Verificacao/Bloco_02/Fase_02.md`, "Falhas e lacunas" ("Bug anterior à fase, não corrigido: `PUT` com `slug` vazio pode colidir com outro evento sem slug") e `Retorno/Bloco_02/Fase_02.md` Pendências. Reconferi agora: `backend/routes/events.py:226-232` faz `slug = _normalize_slug(data.slug)` (devolve `None` para vazio) e `db.query(Event).filter(Event.slug == slug, Event.id != event_id)`; no SQLAlchemy `== None` vira `IS NULL`, logo casa com qualquer outro evento sem slug. Observação direta adicional: `src/pages/AdminPage.jsx:885-886` monta o formulário de edição com `slug: event.slug || ""` e `saveEventChanges` (`:900-925`) sempre envia `...eventEditForm`, ou seja, `slug: ""` para todo evento sem slug. Não rodei um teste do cenário; é leitura do código (não executado).
- **Explicação**: com 2 ou mais eventos sem slug (comum em eventos legados), salvar QUALQUER mudança (nome, cor, logo, ícone) em um deles pelo admin falha com "Esse endereço do evento já está em uso.", porque o formulário sempre reenvia o slug vazio. O dono fica sem conseguir editar eventos legados sem antes dar-lhes um slug. Também impede apagar o slug de um evento.
- **Onde olhar**: `backend/routes/events.py:226-232`; `src/pages/AdminPage.jsx:885-925`.
- **Como resolver**: no `update_event`, só checar duplicidade quando `slug` for não nulo (`if slug and db.query(...)`); acrescentar teste em `backend/tests/` (dois eventos sem slug, `PUT` no 1º com `slug: ""` deve dar `success: true`). Opcional: no frontend, não enviar `slug` quando vazio.
- **Checkpoints**:
  - [ ] [IA] Teste novo em `backend/tests/test_event_images.py` (ou arquivo novo) cria 2 eventos sem slug e faz `PUT /events/{id}` com `{"slug": ""}`; resultado esperado `{"success": true}`. `python -W ignore -m unittest tests.test_event_images` em `backend/` passa.
  - [ ] [IA] Evento com slug duplicado real continua recusado (teste existente de duplicidade segue verde).
  - [ ] [DONO] No admin, editar o nome de um evento sem slug (havendo outro sem slug) salva sem erro.

### B02-P05 · Envio real por FTP nunca testado; FTP sem TLS; mensagem de erro repassa o texto da exceção
- **Severidade**: média
- **Estado**: depende do dono
- **Fase(s)**: 02 (e 03, que usa as rotas)
- **Como foi identificado**: `Verificacao/Bloco_02/Fase_02.md` item 15 ("NÃO VERIFICÁVEL: só dublê; `ftp_upload` foi extraída do código antigo mas não foi exercitada"). Observação direta: `backend/routes/events.py:44` mantém `FTP_TLS = False` (como já era antes da fase, confirmado por `git show d7e2438^:backend/routes/events.py` linha 29), e `:122-123` faz `raise ImageValidationError(f"Não foi possível enviar {label}: {error}")`, devolvendo ao navegador o texto bruto da exceção do FTP (pode conter host/caminho). Em `backend/event_images.py:101-116` a conexão não é fechada se `login`/`storbinary` falhar (sem `try/finally`).
- **Explicação**: nenhuma imagem de evento por arquivo foi gravada de verdade ainda. Se o usuário FTP, a pasta `/public_html/event-logos` ou o `FTP_PASSWORD` estiverem errados, o admin recebe erro, mas só descobrimos em produção. Sem TLS, a senha do FTP trafega em texto puro (herdado, mas agora usado por 3 rotas). A mensagem do FTP aparece ao administrador (público restrito, risco baixo).
- **Onde olhar**: `backend/event_images.py:101-116`; `backend/routes/events.py:38-44,66-85,109-123`.
- **Como resolver**: o dono testa um envio real (ícone de um evento de teste) e confere a URL pública. Se o servidor suportar FTPS, ligar `FTP_TLS` (e validar certificado, já previsto em `ftp_upload`); considerar mensagem genérica ao cliente e registrar o detalhe em log; fechar a conexão em `finally`.
- **Checkpoints**:
  - [ ] [DONO] No admin, em um evento de teste, enviar um PNG pequeno como "Ícone": aparece a miniatura e `https://lms.iaclube.help/event-logos/evento-<id>-icone-*.png` abre no navegador.
  - [ ] [DONO] Repetir com "Logo de apoio" por arquivo e remover; a linha some da lista.
  - [ ] [IA] Se alterado: teste unitário com FTP simulado onde `storbinary` levanta erro verifica que a resposta HTTP não contém o texto bruto da exceção e que `quit/close` é chamado.

### B02-P06 · Suíte de testes teve 1 falha intermitente não identificada (teste instável)
- **Severidade**: média
- **Estado**: semi-aberto
- **Fase(s)**: 02
- **Como foi identificado**: `Retorno/Bloco_02/Fase_02.md` Pendências ("Na primeira execução da suíte completa houve `FAILED (failures=1)` (281 testes) ... saída cortada por `tail`... duas execuções seguintes passaram") e `Verificacao/Bloco_02/Fase_02.md` item 14 ("uma execução não prova ausência de teste instável"). A Fase 04 passou 285 testes em 1 execução. Reconferi agora só os 37 testes do Bloco 02 (OK); a suíte completa (~150 s) não foi repetida por mim; causa da falha original: não confirmado.
- **Explicação**: pode haver um teste dependente de ordem, porta local, relógio ou rede. Se for dos testes de imagem (FTP simulado), um deploy pode ser aprovado com falsa confiança.
- **Onde olhar**: `backend/tests/test_event_images.py`, `backend/tests/` em geral.
- **Como resolver**: rodar a suíte completa 3 a 5 vezes salvando a saída completa (`python -W ignore -m unittest discover -s tests -v > saida.txt 2>&1`), localizar `FAIL:`/`ERROR:` e corrigir a origem.
- **Checkpoints**:
  - [ ] [IA] 5 execuções seguidas de `python -W ignore -m unittest discover -s tests` em `backend/` terminam em `OK` (registrar a contagem de testes).
  - [ ] [IA] Se alguma falhar, a saída completa foi salva e o teste culpado identificado.

### B02-P07 · Eventos antigos com `logo_url` relativo não salvam até receber link `https://`
- **Severidade**: média
- **Estado**: depende do dono
- **Fase(s)**: 02, 03
- **Como foi identificado**: `Retorno/Bloco_02/Fase_02.md` Pendências (valor relativo é recusado em `PUT/POST /events`), `Verificacao/Bloco_02/Fase_02.md` "Falhas e lacunas" e `Verificacao/Bloco_02/Fase_03.md` ("evento antigo com `logo_url` relativo não salva até o admin colar um link `https://` ou remover; não conferi se existem eventos assim"). Reconferi agora o código: `backend/routes/events.py:88-98,226` (`_clean_image_link` → `validate_image_url`) e `src/pages/AdminPage.jsx:900-915` (`validateImageLink` no cliente bloqueia antes do envio). Se existem eventos assim em produção: não confirmado, o repositório não mostra dados reais.
- **Explicação**: um evento cuja `logo_url` foi gravada como `/logo.png` (ou outro caminho relativo) passa a falhar ao salvar qualquer campo no admin, com erro "Logo: ...", até o admin trocar ou remover a logo. Não quebra a exibição pública, só a edição.
- **Onde olhar**: `backend/event_images.py:34-62`; `src/utils/eventImages.js`; tabela `events.logo_url` no banco real.
- **Como resolver**: o dono consulta o banco: `SELECT id, name, logo_url FROM events WHERE logo_url IS NOT NULL AND logo_url NOT LIKE 'http%';`. Se houver linhas, corrigir os dados (UPDATE para URL absoluta ou subir a imagem) ou aceitar relativos que comecem com `/` na validação (decisão de produto).
- **Checkpoints**:
  - [ ] [DONO] A consulta SQL acima retorna 0 linhas (ou as linhas listadas foram corrigidas).
  - [ ] [DONO] Editar um evento legado no admin e salvar sem mexer na logo funciona sem erro "Logo:".

### B02-P08 · Tipo do arquivo validado só pelo `Content-Type` do cliente; SVG hospedado no domínio do LMS pode conter script
- **Severidade**: média
- **Estado**: aberto
- **Fase(s)**: 02
- **Como foi identificado**: `Verificacao/Bloco_02/Fase_02.md` "Ressalva de segurança herdada" e `Retorno/Bloco_02/Fase_02.md` Pendências. Reconferi agora: `backend/event_images.py:18-24,73-80` aceita `image/svg+xml` e decide só por `file.content_type`; `backend/routes/events.py:115` usa `file.content_type` sem olhar os bytes.
- **Explicação**: um administrador (ou conta de admin comprometida) pode enviar um SVG com `<script>`; ele fica servido em `https://lms.iaclube.help/event-logos/...` e, se alguém abrir a URL direto, o script roda na origem do LMS (risco de XSS armazenado; dentro de `<img>` o script não roda). Também um arquivo qualquer com `Content-Type: image/png` falso é gravado.
- **Onde olhar**: `backend/event_images.py:18-24,73-80`; `backend/routes/events.py:109-123`.
- **Como resolver**: conferir a assinatura (magic bytes) de PNG/JPEG/WEBP/ICO; para SVG, higienizar (remover `<script>`, `on*=`, `javascript:`) ou deixar de aceitar SVG; opcionalmente servir `event-logos/` com cabeçalho `Content-Security-Policy: sandbox` no `.htaccess` (decisão do dono; AGENTS.md pede cuidado com o `.htaccess`).
- **Checkpoints**:
  - [ ] [IA] Teste novo: enviar bytes de texto com `content_type="image/png"` é recusado; SVG com `<script>` é recusado ou higienizado. `python -W ignore -m unittest tests.test_event_images` passa.
  - [ ] [DONO] Decidir e registrar: SVG continua aceito (sim/não) e se `event-logos/` recebe cabeçalho CSP.

### B02-P09 · Criar evento com resposta de erro 422/401 limpa o formulário sem avisar
- **Severidade**: média
- **Estado**: aberto
- **Fase(s)**: 03
- **Como foi identificado**: `Verificacao/Bloco_02/Fase_03.md` item 7 ("OK, com ressalva") e "Falhas e lacunas" (resposta de erro sem `success`, `422` e `401`, limpa o formulário). Reconferi agora `src/pages/AdminPage.jsx:734-795`: só `data.success === false` é tratado (linha 768); `response.ok` não é checado, ao contrário de `saveEventChanges` (linha ~930, usa `!data.success`). Com 422 o corpo é `{detail: ...}`, `data.success` é `undefined`, o código segue e executa `setEventForm({...vazio...})` e `loadData()`.
- **Explicação**: se a sessão do admin expirou (401) ou o servidor recusar o corpo (422), o formulário é apagado como se o evento tivesse sido criado, mas nada foi criado; o dono perde o que digitou e não vê erro. Antes da fase o comportamento era igual (não piorou), mas o formulário agora tem mais campos.
- **Onde olhar**: `src/pages/AdminPage.jsx:734-795`.
- **Como resolver**: após `fetch`, tratar `!response.ok` (mostrar `data.detail` ou mensagem genérica em `setCreateImageErrors({ form: ... })` e dar `return` antes de limpar o formulário); decidir se sucesso é `data.success !== false && data.id`.
- **Checkpoints**:
  - [ ] [IA] `npm run lint` sem erros novos (a linha base eram 0 erros e 7 avisos `exhaustive-deps` segundo a Verificação da Fase 03).
  - [ ] [DONO] No admin, simular sessão expirada (ou desconectar a API) e tentar criar evento: aparece mensagem de erro e o formulário NÃO é limpo.

### B02-P10 · Arquivos de imagem ficam órfãos no servidor FTP
- **Severidade**: baixa
- **Estado**: aberto
- **Fase(s)**: 02
- **Como foi identificado**: `Verificacao/Bloco_02/Fase_02.md` ("Logo de apoio por arquivo apagada não remove o arquivo no FTP, só a linha") e `Retorno/Bloco_02/Fase_02.md`. Observação direta: em `backend/routes/events.py:262-270,288-296,339-347` o arquivo é gravado no FTP antes do commit no banco e, ao trocar logo/ícone, o arquivo anterior não é apagado; se o commit falhar, o arquivo fica sem referência.
- **Explicação**: acúmulo de arquivos `evento-*` em `public_html/event-logos/` sem uso; sem efeito para o usuário, só ocupa espaço e dificulta limpeza.
- **Onde olhar**: `backend/routes/events.py:262-347` (rotas de upload e `delete_event_footer_logo` em `:353-377`).
- **Como resolver**: aceitar e documentar (limpeza manual periódica) ou implementar remoção FTP best-effort ao apagar/substituir (apenas URLs que começam com `PUBLIC_LOGO_URL`).
- **Checkpoints**:
  - [ ] [DONO] Decisão registrada: aceitar acúmulo ou pedir limpeza automática.
  - [ ] [IA] Se implementado: teste confirma que remover logo de apoio por arquivo chama a remoção no FTP simulado, e que logo por link externo não chama.

### B02-P11 · Conferência visual e de acessibilidade do admin (balão "i", campos de imagem) nunca feita em navegador
- **Severidade**: baixa
- **Estado**: depende do dono
- **Fase(s)**: 03
- **Como foi identificado**: `Verificacao/Bloco_02/Fase_03.md` itens 10 e 11 ("NÃO VERIFICÁVEL: sem navegador"; a tentativa de SSR do verificador falhou por cópia dupla do React) e "Menor: o `Esc` só fecha o balão quando o botão 'i' tem foco". Reconferi `src/components/InfoHint.jsx:48-76`: `onKeyDown` com Escape fica no `<span>` pai, então só dispara com foco dentro dele. Não renderizei nada.
- **Explicação**: ninguém olhou a tela real: balão cortado em telas estreitas, miniatura quebrada, texto da dica incorreto no layout. Quanto ao Esc, balão aberto só por passar o mouse (sem foco) não fecha com Esc (o pedido exigia foco e Esc; atendido com foco).
- **Onde olhar**: `src/components/InfoHint.jsx`, `src/components/EventImageField.jsx`, `src/pages/AdminPage.jsx` (`renderEventosTab`).
- **Como resolver**: o dono abre o admin em navegador (após B02-P03) e percorre a lista abaixo; se o Esc sem foco incomodar, ouvir `keydown` no `document` enquanto o balão estiver aberto.
- **Checkpoints**:
  - [ ] [DONO] Criar evento: "Logo completa" e "Ícone" mostram "i" com a dica correta; envio de arquivo aparece desabilitado com aviso "depois de criar".
  - [ ] [DONO] Editar evento: envio por arquivo e por link funcionam, miniatura aparece; "i" abre com mouse, com Tab/Enter e com toque no celular; Esc fecha com o botão focado.
  - [ ] [DONO] Caixa "Mostrar na tela de escolha de ambiente" fica desabilitada, com motivo, enquanto o evento não tem slug.

### B02-P12 · Texto extra no admin que não estava no pedido, sem revisão do dono
- **Severidade**: baixa
- **Estado**: depende do dono
- **Fase(s)**: 03
- **Como foi identificado**: `Verificacao/Bloco_02/Fase_03.md` item 9 (NÃO PEDIDO): "Enviar arquivo grava na hora. Link e Remover só valem depois de Salvar configurações." e aviso de falha em `ImageThumb`. Reconferi com Grep em `src/pages/AdminPage.jsx` que o texto segue presente (não reproduzi a tela).
- **Explicação**: copy da interface criada pela IA sem aprovação; está tecnicamente correta (upload grava na hora, link só no Salvar), mas o dono pode querer outro texto.
- **Onde olhar**: `src/pages/AdminPage.jsx` (bloco de edição de evento).
- **Como resolver**: o dono aprova ou pede ajuste do texto.
- **Checkpoints**:
  - [ ] [DONO] Texto aprovado ou alterado.

### B02-P13 · `.gitignore` commitado com marcadores de conflito de merge; README e `zLimpar.md` alterados fora do escopo
- **Severidade**: baixa
- **Estado**: aberto
- **Fase(s)**: observação direta (a Verificação das Fases 01 e 03 cita `README.md`, `.gitignore` e `zLimpar.md` como "NÃO PEDIDO, origem a confirmar")
- **Como foi identificado**: `Verificacao/Bloco_02/Fase_01.md` item 13 e `Fase_03.md` "Fora do escopo". Observação direta agora: `grep -n "^<<<<<<<\|^=======\|^>>>>>>>" .gitignore` devolve as linhas 37, 73 e 77, e `git status` não mostra `.gitignore` modificado (ou seja, o conflito está commitado). `git log` mostra `README.md` tocado por `8601e6b` e um merge `aafb77a`, não pelo Bloco 02.
- **Explicação**: as 3 linhas viram padrões literais no `.gitignore` (inofensivas), mas indicam merge mal resolvido; as entradas `.claude`, `.codex` e `_doc` aparecem duas vezes. Risco: alguém editar achando que o arquivo está limpo; ou o merge ter descartado regras de ignorar bancos/segredos (aqui as regras de `.env.*`, `*.db` e `*.pem` estão presentes na parte `HEAD`).
- **Onde olhar**: `.gitignore:37-77`.
- **Como resolver**: abrir o arquivo, remover os 3 marcadores, deduplicar `.claude/.codex/_doc`, manter as regras de segredos, e commitar à parte (commit próprio, fora de qualquer fase).
- **Checkpoints**:
  - [ ] [IA] `grep -n "^<<<<<<<\|^=======\|^>>>>>>>" .gitignore` não devolve nada.
  - [ ] [IA] `git check-ignore -v backend/scorm_monitor.db .env.production` ainda mostra os dois como ignorados (cuidado: `.env.production` precisa continuar versionável se o dono o versiona; conferir antes).

### B02-P14 · Logos de apoio legadas gravadas com caminho relativo; `students.py` serializa o evento sem `footer_logos`
- **Severidade**: baixa
- **Estado**: semi-aberto
- **Fase(s)**: 01 (migração), 02 (validação); consumo na Fase 08 do bloco
- **Como foi identificado**: `Verificacao/Bloco_02/Fase_01.md` item 9 ("`students.py:97` chama `serialize_event` sem sessão e `footer_logos` sai `[]`") e item 2; observação direta em `backend/migrate_add_event_branding.py:24-26` (as logos semeadas são `/footer-*.png`, relativas), enquanto `validate_image_url` recusa relativos nas rotas novas. `src/utils/homeEvent.js:64-70` lê `footer_logos`; se ele resolve URLs relativas: não confirmado (não li a função inteira).
- **Explicação**: no banco coexistirão logos relativas (semeadas, funcionam só se o frontend as resolve contra `lms.iaclube.help`) e absolutas (novas). Se o frontend usar o valor cru em `<img src>` a partir de outro domínio (ex.: a API), as logos legadas não carregam. Em `students.py` a lista de alunos do admin traz `footer_logos: []`; sem impacto previsto.
- **Onde olhar**: `backend/migrate_add_event_branding.py:24-26`; `backend/routes/students.py:97`; `src/utils/homeEvent.js`; `src/components/Footer.jsx`.
- **Como resolver**: conferir como o `Footer` resolve `url`; se necessário, a migração pode gravar `https://lms.iaclube.help/footer-*.png` (exige confirmar o domínio) ou o frontend resolver caminhos relativos; documentar que `students.py` não traz logos.
- **Checkpoints**:
  - [ ] [DONO] Em um evento com rodapé ligado, a home mostra as 3 logos legadas (CCOM, NMI, UnB) após migração e deploy.
  - [ ] [IA] Grep em `src/components/Footer.jsx` e `src/utils/homeEvent.js` confirma como `url` relativa é tratada e o resultado é anotado.

### B02-P15 · Detalhes menores de robustez no backend de eventos
- **Severidade**: baixa
- **Estado**: aberto
- **Fase(s)**: 01, 02, 04
- **Como foi identificado**: observação direta, `backend/routes/events.py:332-347` e `backend/migrate_add_event_branding.py:56`; `Verificacao/Bloco_02/Fase_01.md` ("Aviso de depreciação `datetime.utcnow()`") e `Fase_04.md` (mesmo aviso no teste). Reconferi o código: sem unicidade em `(event_id, position)` em `backend/models.py:233-243` e `position = max+1` calculado em Python.
- **Explicação**: (a) dois envios simultâneos de logo de apoio podem receber a mesma `position` (ordem ambígua, desempate por id já existe em `load_footer_logos`); (b) `datetime.utcnow()` está deprecado no Python recente; (c) as rotas de imagem devolvem `{"success": false}` com HTTP 200 em vez de código de erro (padrão do módulo, mas dificulta tratar `!response.ok`); (d) `GET /environments` é público, sem cache nem limite de requisições (a Fase 04 decidiu assim).
- **Onde olhar**: `backend/routes/events.py:332-347`; `backend/models.py:233-243`; `backend/routes/catalog.py:137-156`.
- **Como resolver**: aceitar como está (uso por poucos admins) ou adicionar restrição única/retry; trocar por `datetime.now(timezone.utc)` quando o resto do projeto migrar.
- **Checkpoints**:
  - [ ] [DONO] Decisão registrada: aceitar ou abrir tarefa de limpeza.
  - [ ] [IA] Se corrigido: teste com duas inserções seguidas mostra posições 1 e 2 sem duplicar.

### Tabela-resumo

| ID | Severidade | Estado | Título |
|---|---|---|---|
| B02-P01 | alta | depende do dono | Migração `migrate_add_event_branding.py` nunca rodou em PostgreSQL nem em produção |
| B02-P02 | média | depende de publicação | Backend (Fases 01, 02, 04) sem deploy comprovado; `FTP_PASSWORD` na VPS |
| B02-P03 | média | depende de publicação | Frontend sem upload manual comprovado na Hostinger |
| B02-P04 | média | aberto | `PUT /events/{id}` com slug vazio colide com outro evento sem slug |
| B02-P05 | média | depende do dono | FTP real não testado; sem TLS; mensagem de erro repassa exceção |
| B02-P06 | média | semi-aberto | Falha intermitente não identificada na suíte |
| B02-P07 | média | depende do dono | Eventos com `logo_url` relativo não salvam |
| B02-P08 | média | aberto | Tipo validado só pelo `Content-Type`; SVG pode conter script |
| B02-P09 | média | aberto | Criar evento com 422/401 limpa o formulário sem avisar |
| B02-P10 | baixa | aberto | Arquivos órfãos no FTP |
| B02-P11 | baixa | depende do dono | Conferência visual e de acessibilidade do admin nunca feita |
| B02-P12 | baixa | depende do dono | Texto extra no admin não pedido |
| B02-P13 | baixa | aberto | `.gitignore` com marcadores de conflito; README/`zLimpar.md` fora do escopo |
| B02-P14 | baixa | semi-aberto | Logos legadas relativas; `students.py` sem `footer_logos` |
| B02-P15 | baixa | aberto | Detalhes menores (posição concorrente, `utcnow`, HTTP 200 em erro, rota pública sem cache) |

---

## Bloco 02 (Fases 05 a 08) · Nova porta de entrada e novas homes (Figma 1, 3 e 9)

Resumo do entregue: Fase 05 = tela de escolha de ambiente em `/` (`EnvironmentChooser`, fonte Montserrat local, `public/icon-iaclube.png`); Fase 06 = backend, `GET /progress/{aluno}/{curso}` passa a devolver `last_access_at` (ISO com `Z`) e `score` (maior nota); Fase 07 = home do IAClube (Últimos acessos e Outros cursos, `theme.js` com cores do Figma); Fase 08 = home de evento (chip de status, nota x/100, topo sem barra, rodapé "Apoio" por evento). Todas as quatro verificadas como APROVADO COM RESSALVAS (0 falhas de critério). Commit do frontend das Fases 05, 07 e 08 (e da 03): `4b9aca0 feat: adiciona escolha de ambiente, campos de imagem no admin e novas homes`. O backend da Fase 06 está no commit `d7e2438 feat: adiciona marca do evento, imagens, lista de ambientes e nota no progresso` (inclui as Fases 01, 02, 04 e 06; confirmado só pelo título, não abri o diff). Reconferido agora: `python -m unittest tests.test_progress_fields` (7 OK) em `backend/` e `node --test` dos arquivos `environmentChooser`, `homeCourses` e `homeEvent` (31 testes, 31 passam). Nenhum arquivo foi alterado.

Observação de contexto: a Fase 07 exigia menu sem "Trilhas"; hoje `IACLUBE_TABS` em `src/utils/homeCourses.js` tem 4 abas (inclui Trilhas), por causa do Bloco 05. Isso é mudança posterior de outro bloco, não defeito destas fases.

Convenção dos checkpoints: "IA" = pode conferir sozinha; "dono" = só o dono confere (navegador, produção).

---

### B02-P20 · Backend da Fase 06 pode não estar no ar (nota e último acesso zerados na home)

**Severidade:** alta
**Estado:** depende de publicação (não verificável pelo repositório)
**Fase(s):** 06 (afeta 07 e 08)
**Como foi identificado:** `_plan/Verificacao/Bloco_02/Fase_06.md` itens 12 e 13 ("NÃO VERIFICÁVEL ... falta deploy na VPS e reinício da API"); linha 02/06 de `_plan/painel.csv`. Reconferi o código: `backend/routes/sessions.py:265-301` devolve `last_access_at` e `score`. Se a API de produção ainda for a antiga, esses campos não existem. Não consigo saber pelo repositório se o dono já publicou.
**Explicação:** o frontend das Fases 07 e 08 lê `progress.last_access_at` (ordem de "Últimos acessos") e `progress.score` (nota do cartão de evento). Com a API antiga, `formatScore` (`src/utils/homeEvent.js:56-60`) trata `undefined` como 0 e mostra "0/100" mesmo para quem tirou nota, e "Últimos acessos" cai na ordem alfabética (todos "nunca acessados"). Não quebra a tela, mas mostra informação errada. Não há migração (AGENTS.md: deploy VPS e reinício da API; não assumir nome do serviço nem reiniciar a VPS inteira).
**Onde olhar:** `backend/routes/sessions.py:225-301`; `backend/tests/test_progress_fields.py`; `src/utils/homeEvent.js:56-60`; `src/utils/homeCourses.js` (`sortByLastAccess`).
**Como resolver:** (1) dono faz o deploy do backend na VPS e reinicia o serviço da API; (2) conferir em produção a resposta de uma rota de progresso de aluno com sessão; (3) conferir a home de evento e a do IAClube.
**Checkpoints:**
- [ ] (IA) `cd backend; python -m unittest tests.test_progress_fields` termina em `OK` (7 testes).
- [ ] (dono) Em produção, `GET https://api.iaclube.help/progress/<student_code>/<course_code>` de um aluno com sessão traz as chaves `last_access_at` (termina em `Z`) e `score`.
- [ ] (dono) Para aluno sem sessão no curso, a mesma rota devolve `"last_access_at": null` e `"score": null`.
- [ ] (dono) Na home de evento, um curso com nota mostra a nota real (não "0/100").

---

### B02-P21 · Upload manual do frontend, inclusive `icon-iaclube.png`

**Severidade:** média
**Estado:** depende de publicação (não verificável pelo repositório)
**Fase(s):** 05, 07, 08
**Como foi identificado:** `_plan/Verificacao/Bloco_02/Fase_05.md` item 16 e "Falhas e lacunas" (sem o PNG o círculo cai na letra `I`); `_plan/Retorno/Bloco_02/Fase_05.md` "Envio manual"; Verificação das Fases 07 e 08 (itens 17 e 14). Reconferi agora: `public/icon-iaclube.png` existe no repositório e há `dist/icon-iaclube.png` local, mas isso não prova nada sobre `public_html/`.
**Explicação:** pelo AGENTS.md, o frontend é hospedado na Hostinger e o dono sobe à mão `dist/assets/` e `dist/index.html`. O ícone do IAClube é arquivo na raiz do build, que não está em `assets/`; se só `assets/` e `index.html` subirem, a bolinha do IAClube na tela de escolha mostra a letra "I" (o `onError` esconde a falha). Preservar SCORM e `.htaccess`. Antes de gerar o build, conferir `VITE_API_URL=https://api.iaclube.help` em `.env.production` (hoje a linha existe; valor não exibido aqui) e que o bundle não contém `127.0.0.1:8000`.
**Onde olhar:** `public/icon-iaclube.png`; `src/pages/EnvironmentChooser.jsx` (`onError` cai na letra); `.env.production`; AGENTS.md seção "Production hosting".
**Como resolver:** gerar `npm run build`; subir `dist/assets/` para `public_html/assets/`, `dist/index.html` para `public_html/index.html` e `dist/icon-iaclube.png` para `public_html/icon-iaclube.png`; não apagar `scorm/` nem `.htaccess`.
**Checkpoints:**
- [ ] (IA) `grep -rl "127.0.0.1:8000" dist/assets dist/index.html` não retorna nada e `grep -rl "api.iaclube.help" dist/assets` retorna ao menos um arquivo.
- [ ] (dono) Abrir `https://lms.iaclube.help/icon-iaclube.png` mostra a imagem (a cabeça amarela do IAClube).
- [ ] (dono) Em aba anônima em `https://lms.iaclube.help/`, o círculo do IAClube mostra a imagem, não a letra "I".

---

### B02-P22 · Tela de escolha depende da API `GET /environments` e da migração da Fase 01 no ar

**Severidade:** média
**Estado:** depende de publicação (não verificável pelo repositório)
**Fase(s):** 05 (dependência das Fases 01 e 04)
**Como foi identificado:** `_plan/Verificacao/Bloco_02/Fase_05.md` item 15 ("depende do deploy da Fase 04 e da migração da Fase 01"); `_plan/painel.csv` linhas 02/01 (migração só testada em SQLite, falta aplicar após backup) e 02/04. Reconferi: `backend/routes/catalog.py:138-155` filtra por `Event.show_in_chooser` (coluna da Fase 01).
**Explicação:** a tela só aparece se `fetchEnvironments` (`src/utils/environmentChooser.js:83`) trouxer ao menos um evento. Sem deploy ou com a coluna `show_in_chooser` inexistente no banco de produção, a rota falha (500) ou devolve só o IAClube e o app cai direto no login, por design (nunca lança). Resultado: a Fase 05 inteira fica invisível sem erro. Pior: se o código novo subir antes da migração, `/environments` e os demais endpoints que leem `Event` podem falhar.
**Onde olhar:** `backend/routes/catalog.py:138-160`; `backend/migrate_*.py` da Fase 01 (nome exato não confirmado; veja `_plan/Retorno/Bloco_02/Fase_01.md`); `src/App.jsx:243-265`.
**Como resolver:** ordem sugerida: backup do banco, rodar a migração da Fase 01 explicitamente, deploy do backend, reinício da API, só então subir o frontend.
**Checkpoints:**
- [ ] (dono) `GET https://api.iaclube.help/environments` responde 200 com `environments` contendo o IAClube e os eventos marcados para aparecer na escolha.
- [ ] (dono) Ao menos um evento tem `show_in_chooser` ligado e slug no admin.
- [ ] (dono) Em `https://lms.iaclube.help/` sem sessão, aparece "Bem vindo(a)" com um botão por ambiente.

---

### B02-P23 · Horas de "Outros cursos" sempre 0h (agora há como corrigir)

**Severidade:** média
**Estado:** aberto
**Fase(s):** 07
**Como foi identificado:** `_plan/Verificacao/Bloco_02/Fase_07.md` "Falhas e lacunas" (1º item) e `_plan/Retorno/Bloco_02/Fase_07.md` ("`/courses/public` não traz duração"). Reconferi agora: `src/components/home/HomeIAClube.jsx:118` ainda chama `formatHours(null)`, ou seja, sempre "0h". Fato novo, não citado pelo verificador: `backend/routes/courses.py:329` (rota pública, doc em `:268-275`) hoje devolve `duration_hours` (Bloco 05 Fase 02), e `src/utils/catalogCards.js:20-26` já tem uma função que converte `duration_hours` inteiro em "Nh" (nome não conferido).
**Explicação:** o pedido da Fase 07 mandava mostrar "título, horas" no cartão; a duração não vinha da API, então ficou "0h", informação falsa. Agora o dado existe, mas `HomeIAClube.jsx` não o usa. Curso sem `duration_hours` (nulo) precisa de decisão: omitir a hora em vez de "0h" (a Fase 04 do Bloco 05 também deixou "duração 0 some como tag, confirmar").
**Onde olhar:** `src/components/home/HomeIAClube.jsx:118`; `src/utils/catalogCards.js:15-27`; `src/utils/homeCourses.js:37-45`; `src/components/home/HomeCourseCard.jsx` (prop `hours`).
**Como resolver:** em "Outros cursos", passar a duração de `course.duration_hours` (via a função de `catalogCards.js`, ou criar uma em `homeCourses.js`); quando nulo/0, não renderizar horas (ajustar `HomeCourseCard` para `hours` opcional); acrescentar teste puro em `tests/frontend/homeCourses.test.mjs`.
**Checkpoints:**
- [ ] (IA) `grep -n "formatHours(null)" src/components/home/HomeIAClube.jsx` não retorna nada.
- [ ] (IA) `node --test tests/frontend/homeCourses.test.mjs` passa com um teste novo para curso com `duration_hours` 3 ("3h") e outro sem duração (sem horas).
- [ ] (dono) Na home do IAClube, um curso de "Outros cursos" com duração cadastrada mostra as horas certas.

---

### B02-P24 · "Horas" do cartão são o tempo da última sessão, não o total

**Severidade:** média
**Estado:** aberto (decisão do dono se for intencional)
**Fase(s):** 06, 07, 08
**Como foi identificado:** observação direta. `backend/routes/sessions.py:299` define `"total_session_time": latest_session.session_time`, ou seja, só a última sessão, apesar do nome. O frontend (`HomeIAClube.jsx:94`, `HomeEvento.jsx:72`, `Dashboard.jsx:482`) mostra isso como horas do curso via `formatHours`. Não confirmado: se o comportamento já existia antes das fases (provável, o Retorno da Fase 07 diz "a hora é o tempo de sessão, como já era") nem se o pedido da Fase 06 tratava disso (a Fase 06 só pedia `last_access_at` e `score`; busca por `session_time` em `_plan/Implementacao/Bloco_02/Fase_06.md` não achou nada).
**Explicação:** quem estudou 5 h em várias sessões e abriu o curso 10 min na última vê "0h" no cartão. Além disso `formatHours` trunca para hora inteira ("0h" para 59 min).
**Onde olhar:** `backend/routes/sessions.py:262-301` (tempo vem de `latest_session`); `src/utils/homeCourses.js:37-45`; os três usos acima.
**Como resolver:** decidir com o dono o significado de "horas" no cartão (carga horária do curso vs tempo estudado). Se for tempo estudado, somar `session_time` de todas as sessões no backend (novo campo, para não mudar o significado de `total_session_time`) e cobrir com teste em `test_progress_fields.py`. Se for carga horária, usar `duration_hours` (ver B02-P23).
**Checkpoints:**
- [ ] (dono) Decisão registrada: horas = carga horária ou tempo estudado.
- [ ] (IA) Teste de backend com 2 sessões de tempos diferentes confirma o valor escolhido (`python -m unittest tests.test_progress_fields`).
- [ ] (dono) Cartão de um curso com várias sessões mostra o valor esperado.

---

### B02-P25 · Estado vazio e esqueleto podem piscar na primeira carga

**Severidade:** média
**Estado:** aberto
**Fase(s):** 07, 08
**Como foi identificado:** `_plan/Verificacao/Bloco_02/Fase_07.md` "Falhas e lacunas" (2º item) e Fase 08 (último item); `_plan/Retorno/Bloco_02/Fase_07.md` (admite). Reconferi no código: `src/pages/Dashboard.jsx:325-326` define `homeLoading = progressLoadedFor !== safeCourses || ...` e `:129-151` grava `progressLoadedFor` ao terminar `loadProgress`. Não executei em navegador; a conclusão é por leitura.
**Explicação:** `courses` (prop vinda de `App.jsx`) começa como lista vazia e depois recebe as inscrições. Quando o primeiro efeito roda com `[]`, termina na hora e marca `progressLoadedFor` como a lista vazia, que é igual a `safeCourses` naquele instante: `homeLoading` fica falso e aparece "Você ainda não acessou nenhum curso/módulo" até a lista real chegar, quando volta o esqueleto. Efeito visual de piscar para todo aluno inscrito, em toda abertura da home.
**Onde olhar:** `src/pages/Dashboard.jsx:77, 129-151, 325-326`; `src/App.jsx` (origem de `courses`, estado inicial vazio); `src/components/home/HomeIAClube.jsx` e `HomeEvento.jsx` (estados vazios).
**Como resolver:** expor de `App.jsx` um sinal "inscrições carregadas" (ou `null` em vez de `[]` até chegar) e incluí-lo em `homeLoading`/`eventHomeLoading`; alternativa: só marcar `progressLoadedFor` quando `safeCourses` já veio da API. Cobrir a regra de decisão em função pura testável.
**Checkpoints:**
- [ ] (IA) Teste de frontend novo mostra que, com inscrições ainda não carregadas, a regra devolve "carregando" e não "vazio" (`node --test tests/frontend/<arquivo>.test.mjs`).
- [ ] (dono) Em rede lenta (DevTools, throttling), ao abrir a home de aluno com inscrições, nunca aparece a frase "Você ainda não acessou ..." antes dos cartões.
- [ ] (dono) Aluno sem nenhuma inscrição ainda vê o estado vazio com o botão "Ver cursos disponíveis" / "Ver todos os {itens}".

---

### B02-P26 · Carga de progresso sem cancelamento, sem checar erro HTTP e em série

**Severidade:** média
**Estado:** aberto
**Fase(s):** 07, 08 (código de `Dashboard.jsx`)
**Como foi identificado:** corrida citada em `_plan/Verificacao/Bloco_02/Fase_07.md` ("Corrida menor"), repetida na Fase 08. Itens extras por observação direta em `src/pages/Dashboard.jsx:129-151`: (a) `const data = await response.json()` sem olhar `response.ok` (linha 140); uma resposta 403/404 vira "progresso" com forma errada (`{detail: ...}`); (b) os cursos são buscados um a um dentro de `for ... await`, então a home demora proporcional ao número de inscrições; (c) um erro de rede em qualquer curso interrompe o laço, descarta o restante e ainda marca a lista como carregada.
**Explicação:** se `courses` mudar durante um `loadProgress` em andamento (ex.: depois de "Inscrever"), a resposta antiga pode sobrescrever a nova (`setProgressData(results)` sem cancelar). Um erro de rede num curso deixa os seguintes sem progresso, e o cartão mostra "Não iniciado/0/100" para cursos que têm progresso.
**Onde olhar:** `src/pages/Dashboard.jsx:129-151`.
**Como resolver:** usar flag `cancelled` no cleanup do `useEffect`; ignorar resposta `!response.ok`; tratar cada curso em `try/catch` separado (ou `Promise.allSettled`) para uma falha não derrubar as demais; só então `setProgressData`.
**Checkpoints:**
- [ ] (IA) `grep -n "cancelled\|ignore" src/pages/Dashboard.jsx` mostra o controle de cancelamento no efeito de progresso.
- [ ] (IA) `npm run lint` sem erros novos (hoje 7 avisos `exhaustive-deps` preexistentes em `App.jsx` e `AdminPage.jsx`).
- [ ] (dono) Inscrever-se em um curso na home do IAClube e voltar: o novo curso aparece em "Últimos acessos" sem sobrescrever os demais.

---

### B02-P27 · `theme.js` com paleta global alterada para as cores do Figma

**Severidade:** média
**Estado:** semi-aberto (decisão do dono)
**Fase(s):** 07
**Como foi identificado:** `_plan/Verificacao/Bloco_02/Fase_07.md` item 18 (NÃO PEDIDO) e item 14; `_plan/Retorno/Bloco_02/Fase_07.md` pendência 2. Reconferi com `git show 4b9aca0 -- src/styles/theme.js`: navy `#152A47` virou `#0F3B6F`, orange `#EF4923` virou `#E63616`, orangeHover `#D63F1A` virou `#C42D10`, yellow `#F2B134` virou `#F6C149`. Só `HomeEvento.jsx`, `HomeIAClube.jsx` e o próprio `theme.js` importam `colors` hoje (`grep -rl "colors" src`), mas as variáveis padrão (`var(--lms-navy, ...)`) são usadas em outras telas.
**Explicação:** o pedido autorizava mexer em `theme.js`, mas a troca vale para todo o app sem cor de evento (login, cadastro, curso, navbar), não só para as novas homes. Em contrapartida, telas com `#152A47` escrito direto (ver B02-P29) ficam no tom antigo, e o `PlayerHeader.css` e `Home.css` usam `#0f3b6f`/`#f6c149` como fallback. As cores novas nunca foram comparadas com o Figma (Verificação item 14: "não consultei o Figma").
**Onde olhar:** `src/styles/theme.js:1-8`; `src/components/PlayerHeader.css:41,136,167`; `src/components/home/Home.css:34`; Figma `42:1542` (home do IAClube).
**Como resolver:** o dono confirma que a paleta nova deve valer globalmente. Se sim, conferir os valores contra o Figma 42:1542 e alinhar os fallbacks fixos (B02-P29). Se não, restringir as cores novas às homes (variáveis CSS locais) e restaurar `theme.js`.
**Checkpoints:**
- [ ] (dono) Decisão registrada: paleta nova global ou só nas homes.
- [ ] (dono) Comparação visual do navy `#0F3B6F`, laranja `#E63616` e amarelo `#F6C149` com o Figma 42:1542.
- [ ] (dono) Login, cadastro e curso conferidos em navegador com a paleta final.

---

### B02-P28 · Conferência visual contra o Figma nunca feita (telas 1, 3 e 9)

**Severidade:** média
**Estado:** depende do dono
**Fase(s):** 05, 07, 08
**Como foi identificado:** Verificação Fase 05 itens 14 e 15; Fase 07 itens 14, 15 e 16; Fase 08 itens 12, 13 e 14 (todos "NÃO VERIFICÁVEL"); `_plan/Retorno/Bloco_02/Fase_05.md` ("texto em ~20 px/24 px por estimativa visual, `get_design_context` não foi usado") e `Fase_08.md` ("chip, tamanhos e logo de 48 px escolhidos sem abrir o Figma"). Não conferi agora: não há navegador nem acesso ao Figma nesta tarefa; só confirmei que os testes puros passam.
**Explicação:** hover/foco/toque, fonte Montserrat, quebra com mais de 4 círculos, esqueleto pulsando, responsividade, rodapé empurrado em tela baixa e fidelidade (Figma 1, 42:1542 e 1101:1751) nunca foram vistos rodando. Também não testado: admin em ambiente de evento com aba "inicio" aberta trocando de ambiente (Verificação Fase 07, última lacuna).
**Onde olhar:** `src/pages/EnvironmentChooser.jsx` e `.css`; `src/components/home/*`; `src/components/Footer.jsx`; `src/components/Navbar.jsx`. Evento de teste: `test` (id 1, cores `#ffa200` e `#00e1ff`, segundo o Retorno da Fase 08, só no banco local).
**Como resolver:** dono abre as três telas em navegador (desktop e celular), compara com o Figma e registra ajustes em nova fase se houver.
**Checkpoints:**
- [ ] (dono) Tela de escolha: hover e foco por Tab crescem 6%, fonte Montserrat carrega, 5 ou mais ambientes quebram em linhas centralizadas.
- [ ] (dono) Home do IAClube: esqueleto pulsa ao carregar, links "Ver todos os meus cursos" e "Voltar ao início" funcionam, admin vê os botões de relatório e painel.
- [ ] (dono) Home de evento: chip, nota, botão "Acessar" na cor secundária, topo sem barra e rodapé "Apoio" conferidos; trocar de ambiente com admin sem quebrar.

---

### B02-P29 · Cores azuis fixas `#152A47` fora do tema (inconsistência após `theme.js`)

**Severidade:** baixa
**Estado:** aberto
**Fase(s):** 07 (efeito colateral)
**Como foi identificado:** `_plan/Retorno/Bloco_02/Fase_07.md` pendência 2 ("telas com `#152A47` escrito direto continuam no tom antigo"). Reconferi com grep: `src/components/Footer.jsx:5` (fallback `#152A47` do rodapé), `src/components/EnvironmentSwitcher.css` (várias linhas), `src/pages/AdminPage.jsx` (dezenas de ocorrências, p. ex. linhas 216, 517, 890, 2653-2676).
**Explicação:** o azul antigo e o novo (`#0F3B6F`) convivem. O admin usa `#152A47` por escolha (cor padrão de `color_primary` do evento, `AdminPage.jsx:216`), o que não deve mudar sem decisão. O caso do `Footer.jsx` e do seletor de ambiente é só visual.
**Onde olhar:** `src/components/Footer.jsx:5`; `src/components/EnvironmentSwitcher.css`; `src/pages/AdminPage.jsx` (defaults de `color_primary`).
**Como resolver:** depois de B02-P27, trocar os fallbacks fixos de componentes de aluno por `colors.navy`/variável; deixar o admin como está, salvo decisão do dono. Atenção: `color_primary` padrão `#152A47` é dado gravado em eventos, não alterar sem migração.
**Checkpoints:**
- [ ] (IA) `grep -rn "152A47\|152a47" src --include=*.jsx --include=*.css --include=*.js` lista só ocorrências do admin ou justificadas.
- [ ] (dono) Rodapé e seletor de ambiente têm o mesmo azul da navbar.

---

### B02-P30 · Nota do cartão de evento aceita 1 casa decimal e assume escala 0 a 100

**Severidade:** baixa
**Estado:** depende do dono
**Fase(s):** 08
**Como foi identificado:** `_plan/Verificacao/Bloco_02/Fase_08.md` "Falhas e lacunas" (3º item); reconferido em `src/utils/homeEvent.js:56-60`: `Number(value.toFixed(1))` gera "85.5/100" (ponto, não vírgula) e nota nula vira "0/100". Observação direta: o backend devolve `score_raw` bruto (`sessions.py:279-280`); se um curso SCORM gravar nota em outra escala (ex.: 0 a 1), o cartão mostrará "0.8/100".
**Explicação:** o pedido só diz "x/100". Ponto decimal destoa do pt-BR (vírgula). "0/100" para quem nunca teve nota é decisão do pedido, mas pode confundir com nota zerada de verdade.
**Onde olhar:** `src/utils/homeEvent.js:56-60`; `tests/frontend/homeEvent.test.mjs`.
**Como resolver:** o dono decide: inteiro arredondado ou 1 casa com vírgula; e se "sem nota" deve mostrar "—". Ajustar `formatScore` e o teste.
**Checkpoints:**
- [ ] (dono) Formato final da nota definido.
- [ ] (IA) `node --test tests/frontend/homeEvent.test.mjs` passa com casos para 85.5, 0, nulo e 100.

---

### B02-P31 · Horas continuam no cartão de evento com `show_progress` falso

**Severidade:** baixa
**Estado:** depende do dono
**Fase(s):** 08
**Como foi identificado:** `_plan/Retorno/Bloco_02/Fase_08.md` pendência 2 e `_plan/Verificacao/Bloco_02/Fase_08.md` (2º item de falhas). Reconferi: `src/components/home/HomeEvento.jsx:72` passa `hours={formatHours(progress?.total_session_time)}` sempre, enquanto chip e nota dependem de `showProgress`.
**Explicação:** o pedido só mandava esconder chip e nota; o cartão de "Meus {itens}" (Dashboard) já esconde as horas quando `show_progress` é falso, então as duas telas do mesmo evento ficam diferentes. Como as horas são tempo estudado (B02-P24), podem revelar progresso que o evento quis ocultar.
**Onde olhar:** `src/components/home/HomeEvento.jsx:70-76`; `src/pages/Dashboard.jsx:482` (renderização condicional nos cartões de Meus cursos).
**Como resolver:** perguntar ao dono; se for esconder, passar `hours={showProgress ? ... : null}` e permitir `hours` nulo em `HomeEventCard`.
**Checkpoints:**
- [ ] (dono) Decisão: horas visíveis ou ocultas com `show_progress` falso.
- [ ] (dono) Em evento com `show_progress` falso, home e "Meus {itens}" têm o mesmo comportamento.

---

### B02-P32 · Divergências menores no Retorno da Fase 05 (20 testes vs 19; linhas `peer` no lock)

**Severidade:** baixa
**Estado:** aberto (só registro)
**Fase(s):** 05
**Como foi identificado:** `_plan/Verificacao/Bloco_02/Fase_05.md` "Falhas e lacunas". Reconferi: `grep -c "^test(" tests/frontend/environmentChooser.test.mjs` retorna 19 (o Retorno diz 20). O verificador também registrou que `npm install` removeu 9 linhas `"peer": true` de `package-lock.json` (declarado no Retorno, sem mudança de versões; não reconferi o diff do lock).
**Explicação:** sem efeito funcional; é só imprecisão do relato e ruído no lock que pode reaparecer em outros ambientes (`npm ci` não deveria falhar por isso).
**Onde olhar:** `_plan/Retorno/Bloco_02/Fase_05.md`; `package-lock.json`.
**Como resolver:** corrigir o número no Retorno (19) ou deixar anotado; opcionalmente conferir `git diff 4b9aca0^ 4b9aca0 -- package-lock.json` por mudança de versão.
**Checkpoints:**
- [ ] (IA) `node --test tests/frontend/environmentChooser.test.mjs` mostra `tests 19` e `pass 19`.
- [ ] (IA) `npm ci` conclui sem erro com o lock atual.

---

### B02-P33 · Logo do evento clara/branca fica invisível no topo sem barra

**Severidade:** baixa
**Estado:** depende do dono
**Fase(s):** 08
**Como foi identificado:** `_plan/Verificacao/Bloco_02/Fase_08.md` "Falhas e lacunas" (4º item); reconferido em `src/components/Navbar.jsx` (variante `bare`, logo sobre fundo claro da página, sem barra) e `src/styles/theme.js` (`navbarBareLogo`).
**Explicação:** antes, a logo ficava dentro da barra escura; agora está sobre `pageBackground` claro. Evento com logo branca some. É dado do evento, não bug de código.
**Onde olhar:** `src/components/Navbar.jsx` (ramo `bare`); `src/pages/AdminPage.jsx` (dica do campo de logo).
**Como resolver:** decidir entre avisar no admin (dica do campo "logo": usar versão escura) ou dar fundo à logo.
**Checkpoints:**
- [ ] (dono) Cada evento ativo com `logo_url` tem a logo visível na home.
- [ ] (dono) Decisão sobre aviso no admin registrada.

---

### B02-P34 · `max()` da última sessão compara `None` se `updated_at` e `started_at` forem nulos

**Severidade:** baixa
**Estado:** aberto
**Fase(s):** 06
**Como foi identificado:** `_plan/Verificacao/Bloco_02/Fase_06.md` "Falhas e lacunas" (comportamento anterior à fase). Reconferi: `backend/routes/sessions.py:269-272` usa `key=lambda session: session.updated_at or session.started_at`; as colunas têm default (`models.py:31-32`, segundo a Verificação), então só ocorre com dado legado ou importado sem as duas datas.
**Explicação:** se houver sessão com as duas datas nulas junto de outras, `max` lança `TypeError` e a rota de progresso devolve 500, derrubando a home (agora o frontend chama a rota para cada curso). Não confirmado se existem linhas assim em produção (sem acesso ao banco).
**Onde olhar:** `backend/routes/sessions.py:269-276`; `backend/models.py:31-32`.
**Como resolver:** na `key`, usar um valor mínimo quando ambas forem nulas (ex.: `datetime.min`) e acrescentar teste em `test_progress_fields.py`. Opcional: o dono consulta a tabela de sessões por linhas com as duas colunas nulas.
**Checkpoints:**
- [ ] (IA) Teste novo com uma sessão sem datas passa (`python -m unittest tests.test_progress_fields`).
- [ ] (dono, opcional) `SELECT count(*) FROM <tabela de sessões> WHERE updated_at IS NULL AND started_at IS NULL;` retorna 0 em produção (nome exato da tabela não confirmado: ver `backend/models.py`).

---

### Tabela-resumo

| ID | Severidade | Estado | Título |
|---|---|---|---|
| B02-P20 | alta | depende de publicação | Backend da Fase 06 pode não estar no ar (nota e último acesso zerados) |
| B02-P21 | média | depende de publicação | Upload manual do frontend, inclusive `icon-iaclube.png` |
| B02-P22 | média | depende de publicação | Tela de escolha depende de `GET /environments` e da migração da Fase 01 |
| B02-P23 | média | aberto | Horas de "Outros cursos" sempre 0h (agora há `duration_hours` na API) |
| B02-P24 | média | aberto | "Horas" do cartão são o tempo da última sessão |
| B02-P25 | média | aberto | Estado vazio/esqueleto pisca na primeira carga |
| B02-P26 | média | aberto | Carga de progresso sem cancelamento, sem checar erro HTTP e em série |
| B02-P27 | média | semi-aberto | `theme.js` com paleta global alterada |
| B02-P28 | média | depende do dono | Conferência visual contra o Figma nunca feita |
| B02-P29 | baixa | aberto | Azul `#152A47` fixo fora do tema |
| B02-P30 | baixa | depende do dono | Nota com 1 casa decimal e escala assumida 0 a 100 |
| B02-P31 | baixa | depende do dono | Horas visíveis com `show_progress` falso |
| B02-P32 | baixa | aberto | Retorno diz 20 testes (são 19) e linhas `peer` no lock |
| B02-P33 | baixa | depende do dono | Logo clara invisível no topo sem barra |
| B02-P34 | baixa | aberto | `max()` com datas nulas na última sessão |

---

## Bloco 03 · Cabeçalho recolhível no curso e botão Voltar do navegador

Entregue em três fases (todas "APROVADO COM RESSALVAS" em `_plan/Verificacao/Bloco_03/`): Fase 01, componente `PlayerHeader` (alça, menu, Esc, clique fora, foco); Fase 02, ligação ao player em `src/App.jsx`, remoção do botão cinza "Voltar para cursos", dica de primeira vez e `initialTab` no Dashboard; Fase 03, histórico do navegador (`src/utils/appHistory.js`, `pushState`/`popstate` em `App.jsx`).
Commit único: `2ac0a6e feat: adiciona cabecalho recolhivel no curso e botao Voltar da plataforma` (já no histórico; 18 arquivos). O painel (`_plan/painel.csv` linhas 13 a 16) marca o bloco e as 3 fases como 🟡.
Reconferido agora (2026-12-22): `node --test tests/frontend/playerNav.test.mjs tests/frontend/appHistory.test.mjs` → 17 passam, 0 falham. Nenhum teste `*.browser.mjs` foi executado: `node_modules/playwright-core` não existe neste repositório (confirmado com `ls`), e os testes de navegador exigem servidores de fixture; marcado "não executado".
Nenhum arquivo do Bloco 03 está modificado na árvore de trabalho (o `git status` mostra só alterações de outros blocos).

### B03-P01 · Publicação do frontend não feita (upload manual)

**Severidade**: alta
**Estado**: depende de publicação
**Fase(s)**: 01, 02, 03 (efeito visível só a partir da 02)
**Como foi identificado**: seção "Não verificado" das três `_plan/Verificacao/Bloco_03/Fase_0N.md` ("falta o upload manual de `dist/assets/` e `dist/index.html` para o Hostinger") e coluna Observação das linhas 14 a 16 de `_plan/painel.csv`. `AGENTS.md` confirma que commit/push não publica. Estado em produção: **não verificável pelo repositório**.
**Explicação**: o cabeçalho, a remoção do botão cinza e o Voltar do navegador são só frontend. Enquanto o dono não subir o build, em https://lms.iaclube.help continua o comportamento antigo (botão cinza, Voltar sai do site). Não há deploy de VPS nem migração neste bloco.
**Onde olhar**: `.env.production` (`VITE_API_URL`), `dist/` (gerado, não versionado), `AGENTS.md` seção "Production hosting and publication".
**Como resolver**: (1) rodar `npm run build`; (2) conferir que `VITE_API_URL=https://api.iaclube.help` e que `dist/assets/*.js` não contém `127.0.0.1:8000`; (3) o dono envia `dist/assets/` para `public_html/assets/` e depois `dist/index.html` para `public_html/index.html`, preservando `public/scorm/` e `.htaccess`; (4) conferir em produção (P02 a P08).
**Checkpoints**:
- [ ] IA: `npm run build` termina sem erro e `grep -l "127.0.0.1:8000" dist/assets/*.js` não retorna nada; `grep -l "lms_player_hint_seen" dist/assets/*.js` retorna o bundle `app-*.js`.
- [ ] Dono: confirma que subiu `dist/assets/` e depois `dist/index.html`.
- [ ] Dono: em https://lms.iaclube.help, ao abrir um curso aparece a alça no topo e não existe o botão cinza "Voltar para cursos".

### B03-P02 · Cabeçalho sobre o iframe SCORM nos três modos não visto rodando

**Severidade**: alta
**Estado**: aberto
**Fase(s)**: 02 (e 01)
**Como foi identificado**: `Verificacao/Bloco_03/Fase_02.md` linha 9 da tabela ("cabeçalho aberto acima do iframe/camada de erro nos três modos" → NÃO VERIFICÁVEL) e "Falhas e lacunas" ("Nenhum teste automatizado cobre ... o empilhamento sobre o iframe"). Reconferido agora no código: `src/components/PlayerHeader.css:4-12` (`position: fixed; z-index: 2000`, camada escura `z-index: 1999`) e `src/App.jsx:944-1000` (iframe em `div` com `flex:1`, sem `z-index`). Pela leitura o empilhamento deve funcionar. O verificador da Fase 01 provou, no Edge, que o cabeçalho não empurra o iframe (retângulo igual), mas com iframe falso, não com SCORM real em modo legado, isolado e gateway.
**Explicação**: iframes de origem diferente (gateway) e `sandbox` (isolado) podem se comportar de forma distinta em foco e eventos de ponteiro. Falta evidência de que alça, itens, Esc e clique na camada escura funcionam com o curso carregado nos três modos, e de que o Esc funciona quando o foco está dentro do iframe (o ouvinte de teclado é do `document` pai; teclas dentro do iframe não chegam a ele. Isto é observação direta, não confirmada em navegador).
**Onde olhar**: `src/components/PlayerHeader.css:4-26`; `src/components/PlayerHeader.jsx` (efeito de Esc, `trapTab`); `src/App.jsx:944-980`.
**Como resolver**: instalar/usar `playwright-core` e executar `tests/frontend/scormIsolation.browser.mjs` e `scormGateway.browser.mjs` (ver P03); para o modo legado, testar manualmente com um curso local. Em cada modo, abrir o menu com o curso carregado, clicar na camada escura, usar Esc com foco no menu e com foco dentro do iframe, e anotar o resultado. Se o Esc com foco no iframe não fechar, decidir com o dono se é aceitável (a camada escura e a alça continuam fechando).
**Checkpoints**:
- [ ] Dono ou IA com navegador: nos modos legado, isolado e gateway, com o curso carregado, a alça abre o menu por cima do iframe e a camada escura cobre o iframe.
- [ ] Dono ou IA: clique na camada escura fecha o menu com o curso carregado, nos três modos.
- [ ] Dono: anotar se Esc com foco dentro do iframe fecha o menu (resultado registrado em `_plan/Verificacao/` ou `Retorno`).

### B03-P03 · Testes de navegador SCORM ajustados mas nunca executados

**Severidade**: alta
**Estado**: aberto
**Fase(s)**: 02
**Como foi identificado**: `Verificacao/Bloco_03/Fase_02.md` linha 10 (`scormIsolation.browser.mjs` e `scormGateway.browser.mjs` → NÃO VERIFICÁVEL) e `Fase_03.md` "Não verificado". Reconferido agora: `tests/frontend/scormIsolation.browser.mjs:8-12` define `backToCourses` (clica "Abrir menu da plataforma" e depois "Início"); `node_modules/playwright-core` não existe, então não executei. Não confirmado se passam.
**Explicação**: o botão cinza usado por esses testes foi removido; os testes foram reescritos para o cabeçalho. Se estiverem errados, a regressão SCORM quebra sem aviso. Os testes assumem que "Início" existe e que o nome acessível da alça é "Abrir menu da plataforma". Reabrir o curso (`reopened.resume`) e "desmontar o player revoga mensagens" dependem desse caminho.
**Onde olhar**: `tests/frontend/scormIsolation.browser.mjs:8-12,71,125`; `tests/frontend/scormGateway.browser.mjs` (mesma função); `tools/run_regressions.py:30,227-236`.
**Como resolver**: preparar o ambiente (Edge, `playwright-core`, Python de teste) e rodar `python tools/run_regressions.py` ou cada script com `node tests/frontend/<arquivo>.browser.mjs <caminho do playwright-core> <lms_origin> <content_origin>` (como em `run_regressions.py:229`). Corrigir só se falharem.
**Checkpoints**:
- [ ] IA: `scormIsolation.browser.mjs` imprime 12 linhas `PASS:` e sai com código 0.
- [ ] IA: `scormGateway.browser.mjs` imprime 10 linhas `PASS:` e sai com código 0.

### B03-P04 · Regressão completa não executada e `appHistory.browser.mjs` fora dela

**Severidade**: média
**Estado**: aberto
**Fase(s)**: 03
**Como foi identificado**: `Verificacao/Bloco_03/Fase_03.md` linha 6d e "Falhas e lacunas". Reconferido agora: `tools/run_regressions.py:30` define `BROWSER_CASES` com `loginPage`, `courseCode`, `adminAccess`, `scormIsolation`, `scormGateway` e nenhum `appHistory`; `grep appHistory tools package.json` não retornou nada. O teste `appHistory.browser.mjs` existe em `tests/frontend/` (commitado em `2ac0a6e`) mas não é chamado.
**Explicação**: a regressão automática nunca exercitará o Voltar do navegador, então uma mudança futura pode quebrá-lo sem aviso. Além disso, o verificador usou `playwright-core` emprestado de outro projeto (`xrpg-assistant`); neste repositório ele não está disponível.
**Onde olhar**: `tools/run_regressions.py:30-31,227-236` (`BROWSER_TOTAL` soma as contagens); `tests/frontend/appHistory.browser.mjs` (6 `PASS:`).
**Como resolver**: (1) incluir `("appHistory.browser.mjs", 6)` em `BROWSER_CASES` (o teste usa Vite, fixture e `playwright-core`; conferir se aceita os argumentos `playwright lms_origin content_origin` da linha 229); (2) rodar `python tools/run_regressions.py` completo uma vez e registrar o resultado.
**Checkpoints**:
- [ ] IA: `grep appHistory tools/run_regressions.py` mostra a entrada com contagem 6.
- [ ] IA: `python tools/run_regressions.py` termina sem falhas, incluindo `browser-appHistory`.

### B03-P05 · `courseCode.browser` falha em "Inscrever" (causa com evidências conflitantes)

**Severidade**: média
**Estado**: aberto
**Fase(s)**: 03
**Como foi identificado**: `Verificacao/Bloco_03/Fase_03.md` linha 5c ("timeout em `Inscrever` (`:68`) ... não pude provar que é anterior à fase") contra `Retorno/Bloco_03/Fase_03.md` "Pendências" ("Falha igual com o recurso de histórico desligado (`INTERNAL_PAGES = []`), portanto é anterior a esta fase (provável efeito das novas homes)"). Não reexecutei (sem `playwright-core` aqui). Portanto: causa não confirmada; as duas fontes divergem em nível de certeza.
**Explicação**: sem esse teste, o fluxo `?curso=` (inscrição por código) não tem prova de ponta a ponta depois do Bloco 03. A hipótese do Retorno (falha igual com o histórico desligado) a tornaria independente do bloco, mas o verificador não repetiu esse experimento. `courseCode.browser.mjs` pertence a `BROWSER_CASES` (10 `PASS:` esperados), então a regressão completa também ficará vermelha.
**Onde olhar**: `tests/frontend/courseCode.browser.mjs:68`; `src/App.jsx` (leitura de `?curso=`, `replaceState` por volta das linhas 871-889); `src/pages/Dashboard.jsx` (botão "Inscrever", novas homes).
**Como resolver**: rodar o teste no commit anterior ao `2ac0a6e` (`git stash` não; use `git worktree` ou `git checkout` em cópia separada) e no atual, comparando. Se também falha antes, abrir como problema próprio (provável seletor desatualizado após as homes); se só falha depois, investigar `App.jsx` ou `Dashboard.jsx`.
**Checkpoints**:
- [ ] IA: registrar o resultado de `courseCode.browser.mjs` no commit `2ac0a6e^` e em `2ac0a6e`/HEAD (falha ou 10 `PASS:` em cada).
- [ ] IA: `courseCode.browser.mjs` passa 10 `PASS:` (corrigindo teste ou código, conforme a causa).

### B03-P06 · Saída do curso pelo cabeçalho e logout sem teste de navegador

**Severidade**: média
**Estado**: semi-aberto
**Fase(s)**: 02, 03
**Como foi identificado**: `Verificacao/Bloco_03/Fase_03.md` linha 3c e "Falhas e lacunas" (o teste de navegador do curso só usa `goBack()`). Reconferido agora em `src/App.jsx:776-792`: ao sair do player (por item do menu ou por logout, que faz `setCurrentPage("login")`) a ação `leave` chama `window.history.back()`. Essa chamada é assíncrona e, no logout, o `back()` ocorre com a página já em "login" (observação direta: não há teste desse caso; a função pura trata `leave` para qualquer página não interna, inclusive "login").
**Explicação**: a lógica pura está testada (`appHistory.test.mjs`), e o caso do botão do painel passou em navegador, mas o caminho cabeçalho → dashboard (aba certa) e cabeçalho → sair (login) não foi exercitado. Há também a condição de corrida descrita em `Retorno/Fase_03.md` (abrir outra tela interna antes de o `back()` terminar). Não observada, não confirmada.
**Onde olhar**: `src/App.jsx:770-808`; `src/utils/appHistory.js:30-34`; `tests/frontend/appHistory.browser.mjs`.
**Como resolver**: acrescentar cenários ao `appHistory.browser.mjs` (ou teste novo) com curso aberto: (a) escolher "Meus Cursos" no cabeçalho e verificar dashboard na aba certa e `history.length`/entrada do topo coerentes; (b) sair pelo cabeçalho e verificar tela de login e que Voltar não reabre o curso.
**Checkpoints**:
- [ ] IA: novo cenário "item do cabeçalho leva à aba escolhida e o Voltar seguinte sai da plataforma como no dashboard" passa em `node tests/frontend/appHistory.browser.mjs <playwright-core> <url>`.
- [ ] IA: novo cenário "sair pelo cabeçalho vai ao login e o Voltar não reabre o curso" passa.

### B03-P07 · `prefers-reduced-motion` e dica de primeira vez só lidos no código

**Severidade**: baixa
**Estado**: aberto
**Fase(s)**: 01, 02
**Como foi identificado**: `Verificacao/Bloco_03/Fase_01.md` itens 5a e "Não verificado" ("não foi emulado no navegador"); `Fase_02.md` item 8 (pulsação ~3 s, etiqueta "Menu da plataforma", parada com reduced motion → NÃO VERIFICÁVEL). Reconferido agora: `src/components/PlayerHeader.css:199-216` zera `transition` do contêiner, da barra e da pílula, a animação da dica e a da camada escura. Leitura coerente; execução não feita.
**Explicação**: sem emulação, não se sabe se a etiqueta aparece parada nem se a transição some de fato. A duração da dica (3 voltas de 1 s no CSS, `PLAYER_HINT_DURATION_MS` no JS) precisa ficar sincronizada manualmente (observação direta: dois números em dois arquivos).
**Onde olhar**: `src/components/PlayerHeader.css:150-207`; `src/components/PlayerHeader.jsx` (`PLAYER_HINT_DURATION_MS`, efeito da dica); `src/utils/playerNav.js:26-52`.
**Como resolver**: no navegador, abrir um curso com `localStorage` limpo e observar a dica; repetir com `page.emulateMedia({ reducedMotion: 'reduce' })`; conferir que a segunda abertura não mostra a dica.
**Checkpoints**:
- [ ] IA ou dono: com `lms_player_hint_seen` removido, a etiqueta "Menu da plataforma" aparece e some em cerca de 3 s; na segunda abertura não aparece.
- [ ] IA: com `reducedMotion: 'reduce'`, `getComputedStyle` da alça mostra `transition-duration` zerada e `animation-name: none` na pílula com dica.

### B03-P08 · Dica de primeira vez é consumida mesmo sem o curso ter carregado

**Severidade**: baixa
**Estado**: aberto
**Fase(s)**: 02
**Como foi identificado**: observação direta (o verificador não citou). `src/components/PlayerHeader.jsx:66-77`: o efeito grava `lms_player_hint_seen` assim que o componente monta; `src/App.jsx:946` monta `PlayerHeader` também nos estados de carregando, erro e bloqueado (pedido da Fase 02). Não executado em navegador; conclusão por leitura.
**Explicação**: se a primeira abertura cair em erro/bloqueio/carregamento longo, a dica de 3 s passa e é marcada como vista, e a pessoa nunca a verá em um curso normal. Outro efeito: um recarregamento nos 3 s também perde a dica (o comentário do código o declara como intencional). É decisão de produto; não é falha de critério.
**Onde olhar**: `src/components/PlayerHeader.jsx:66-77`; `src/App.jsx:944-952`.
**Como resolver**: decidir com o dono se aceita. Se não, marcar como vista só quando o curso estiver visível (por exemplo, passar uma propriedade que ative a dica apenas com o `iframe` renderizado).
**Checkpoints**:
- [ ] Dono: decisão registrada (aceitar o comportamento atual ou pedir ajuste).
- [ ] IA (se houver ajuste): abrir o player em estado de erro não grava `lms_player_hint_seen`; abrir curso carregado grava.

### B03-P09 · Conferência visual contra o Figma `1539:318` e telas estreitas

**Severidade**: baixa
**Estado**: depende do dono
**Fase(s)**: 01
**Como foi identificado**: `Verificacao/Bloco_03/Fase_01.md` itens 7 e 8 (NÃO VERIFICÁVEL) e `Retorno/Bloco_03/Fase_01.md` "Pendências" (medidas adaptadas por escala; logo e ícone de sair não são os SVGs do Figma; rótulo "Cursos" no lugar de "Todos Cursos"). Reconferido agora: `PlayerHeader.css:119-134` mantém alça 64x44 e pílula 56x22; regras `@media (max-width: 640px)` existem (`:151-177`). Aparência não conferida.
**Explicação**: só o dono decide se o visual está aceitável (raio, alturas, cores do evento via `--lms-navy`, layout em coluna abaixo de 640 px, transição de 200 ms).
**Onde olhar**: `src/components/PlayerHeader.css`; nó Figma `1539:318` (`_plan/figma_links.md`).
**Como resolver**: o dono abre o curso em desktop e em janela estreita, compara com o Figma e anota ajustes.
**Checkpoints**:
- [ ] Dono: aprova o visual em desktop (ou lista ajustes).
- [ ] Dono: aprova o visual abaixo de 640 px, com e sem logo de evento (ou lista ajustes).

### B03-P10 · SCORM real e produção não testados com o Voltar do navegador

**Severidade**: média
**Estado**: aberto
**Fase(s)**: 03 (e 02, gravação de progresso)
**Como foi identificado**: `Verificacao/Bloco_03/Fase_03.md` linha 8 e "Não verificado" ("Voltar com curso SCORM real e em produção"); `Fase_02.md` item 9 e "Não verificado" (gravação de progresso ao abrir curso após a mudança). `Retorno/Fase_03.md` "Comportamento conhecido (SCORM)": navegações dentro do iframe entram no histórico, então o primeiro Voltar pode andar dentro do curso antes de voltar à plataforma. Nenhum SCORM real foi aberto nesta reconferência.
**Explicação**: o efeito de `popstate` em `App.jsx:795-808` compara `event.state` com a página; um pacote SCORM que use `history.pushState` no próprio documento (mesma origem em modo legado) ou navegação do iframe pode gerar `popstate` ou entradas inesperadas. Risco não confirmado. A gravação de progresso (`finishBackendSession`, `updateBackendSession`) não foi alterada no diff (confirmado pelo verificador), mas não foi vista rodando.
**Onde olhar**: `src/App.jsx:770-808`; `src/utils/appHistory.js:48-52`; pacotes em `public/scorm/`.
**Como resolver**: com um pacote SCORM real (legado e isolado), abrir o curso, navegar entre telas internas do pacote, apertar Voltar várias vezes e observar se chega ao dashboard sem sair do site nem reabrir o curso; confirmar que o progresso é gravado (API local ou chamadas de sessão).
**Checkpoints**:
- [ ] Dono ou IA com navegador: em curso SCORM real, Voltar repetido termina no dashboard e não sai do site com o curso ainda aberto.
- [ ] Dono: o progresso do curso aparece gravado depois de abrir e fechar pelo cabeçalho.

### B03-P11 · Extrações em `App.jsx` fora do trecho do player (`logout`, `buildEventThemeVars`, `dashboardTab`)

**Severidade**: baixa
**Estado**: semi-aberto
**Fase(s)**: 02
**Como foi identificado**: `Verificacao/Bloco_03/Fase_02.md` linha 11 (NÃO PEDIDO) e linha do painel 15. Reconferido agora: `src/App.jsx:95-117` define `logout` e `buildEventThemeVars` no corpo do componente; `:22-29` cria `dashboardTab`/`lastPage` com ajuste de estado durante a renderização.
**Explicação**: comportamento declarado idêntico ao anterior e usado por dashboard e cabeçalho. Resta a ressalva de escopo: a mudança está fora do "trecho do player" pedido, então uma futura edição de login/logout precisa lembrar que o cabeçalho depende dela. Observação direta: `logout` chama `setCurrentPage("login")` mesmo se a chamada de rede falhar (intencional, comentário no código); o botão Sair do cabeçalho passa a depender do efeito `leave` (ver P06).
**Onde olhar**: `src/App.jsx:22-29,95-117,920-952`.
**Como resolver**: nada obrigatório; o dono pode aceitar a extração. Cobertura: P06 (logout em navegador).
**Checkpoints**:
- [ ] Dono: aceita as extrações como parte do bloco.
- [ ] IA: no dashboard e no cabeçalho do curso, "Sair" limpa `loggedStudent` e `accessToken` do `localStorage` e mostra o login (verificado em navegador junto com P06).

### Tabela-resumo

| ID | Severidade | Estado | Título |
|---|---|---|---|
| B03-P01 | alta | depende de publicação | Publicação do frontend não feita (upload manual) |
| B03-P02 | alta | aberto | Cabeçalho sobre o iframe SCORM nos três modos não visto rodando |
| B03-P03 | alta | aberto | Testes de navegador SCORM ajustados mas nunca executados |
| B03-P04 | média | aberto | Regressão completa não executada e `appHistory.browser.mjs` fora dela |
| B03-P05 | média | aberto | `courseCode.browser` falha em "Inscrever" (causa com evidências conflitantes) |
| B03-P06 | média | semi-aberto | Saída do curso pelo cabeçalho e logout sem teste de navegador |
| B03-P10 | média | aberto | SCORM real e produção não testados com o Voltar do navegador |
| B03-P07 | baixa | aberto | `prefers-reduced-motion` e dica de primeira vez só lidos no código |
| B03-P08 | baixa | aberto | Dica de primeira vez é consumida mesmo sem o curso ter carregado |
| B03-P09 | baixa | depende do dono | Conferência visual contra o Figma e telas estreitas |
| B03-P11 | baixa | semi-aberto | Extrações em `App.jsx` fora do trecho do player |

---

## Bloco 04 · Tela de login: legibilidade em qualquer cor e bolinha de ambientes

Resumo: o Bloco 04 refez o login no estilo E3 (faixa colorida e corpo branco), criou as regras de cor `src/utils/loginTheme.js` (Fase 02), transformou "Esqueci a senha", "Reenviar confirmação", "Nova senha" e "Confirmar e-mail" em telas próprias dentro do cartão (Fases 03 e 04) e adicionou a bolinha de ambientes (`EnvironmentSwitcher`, `environmentSwitcher.js`) no lugar do link "Trocar de ambiente" (Fase 05). A Fase 01 é só a decisão do dono (`_plan/Implementacao/Bloco_04/decisao.md`).
Vereditos: Fase 02 APROVADO; Fases 03, 04 e 05 APROVADO COM RESSALVAS (nenhuma FALHA contra critério de aceite).
Commits (`git log`): `ba11a5e` (planejamento do bloco) e `fe40d35` "feat: refaz o login no estilo E3 e adiciona a bolinha de ambientes" (todas as Fases 02 a 05, 22 arquivos).
Reconferido agora (2026-12-22): `git diff fe40d35 HEAD --stat` em `LoginPage.jsx`, `LoginPage.css`, `EnvironmentSwitcher.*`, `loginTheme.js`, `environmentSwitcher.js` e `App.jsx` está vazio, e `git status` não lista nenhum desses arquivos. O commit `7087d15` (Bloco 05) mexeu em `Dashboard.jsx`, catálogo e outros, mas não no login nem na bolinha. Portanto o login e a bolinha seguem íntegros. `node --test tests/frontend/loginTheme.test.mjs tests/frontend/loginPage.test.mjs tests/frontend/environmentSwitcher.test.mjs` → 32 passaram, 0 falharam. Não executei `loginPage.browser.mjs` (exige subir o Vite, proibido aqui): "não executado".
A ressalva "Fases 02 a 05 não commitadas" dos Retornos e Verificações já foi resolvida pelo commit `fe40d35`.

### B04-P01 · Bloco inteiro ainda não está publicado (upload manual do frontend)

- **Severidade:** alta
- **Estado:** depende de publicação
- **Fase(s):** 03, 04, 05 (e 02, que é consumida por elas)
- **Como foi identificado:** todos os `_plan/Verificacao/Bloco_04/Fase_03.md`, `Fase_04.md` e `Fase_05.md` (seção "Não verificado": "Falta publicar: upload manual do frontend") e `_plan/painel.csv` linhas 17 a 20 ("falta upload manual do frontend"). Regra em `AGENTS.md` (seção "Production hosting and publication"): commit/push não publicam. Reconferido agora: o repositório não tem como mostrar o estado de `https://lms.iaclube.help`; **não verificável pelo repositório**.
- **Explicação:** o login novo só existe para os usuários depois que `dist/assets/` e `dist/index.html` são enviados à Hostinger. Sem isso, produção continua com o login antigo e sem a bolinha. A bolinha depende também de `GET /environments` (Bloco 02, Fase 04) estar no ar na API da VPS e do arquivo `icon-iaclube.png` estar publicado (Retorno Fase 05). O upload deve levar em conta que o Bloco 05 também está em andamento no mesmo `src/` (um build leva tudo junto).
- **Onde olhar:** `.env.production` (`VITE_API_URL=https://api.iaclube.help`); `dist/` após `npm run build`; `public/icon-iaclube.png`; `src/utils/environmentChooser.js` (`fetchEnvironments`).
- **Como resolver:** (1) rodar `npm run build`; (2) conferir que `grep -rl "127.0.0.1:8000" dist` não devolve nada; (3) o dono envia `dist/assets/` para `public_html/assets/` e `dist/index.html` para `public_html/index.html`, preservando `scorm/` e `.htaccess`; (4) confirmar que `icon-iaclube.png` está em `public_html`; (5) confirmar que `GET https://api.iaclube.help/environments` responde (depende do deploy da VPS do Bloco 02).
- **Checkpoints:**
  - [ ] IA: `npm run build` conclui e `grep -rl "127.0.0.1:8000" dist` não encontra nada (exit 1).
  - [ ] Dono: upload feito de `dist/assets/` e `dist/index.html` (e `icon-iaclube.png` presente).
  - [ ] Dono: abrir `https://lms.iaclube.help/` em aba anônima mostra o login com faixa colorida e corpo branco.
  - [ ] Dono: `https://api.iaclube.help/environments` responde 200 e, com 2 ou mais ambientes, a bolinha aparece no canto superior direito do login.

### B04-P02 · Conferência visual contra o protótipo e o Figma nunca foi feita

- **Severidade:** média
- **Estado:** depende do dono
- **Fase(s):** 03, 04, 05
- **Como foi identificado:** `Verificacao/Bloco_04/Fase_03.md` item 18 (NÃO VERIFICÁVEL), `Fase_04.md` item 16, `Fase_05.md` item 10, e as linhas 18 a 20 de `painel.csv`. Os verificadores só viram capturas da fixture (fonte serifada porque `tests/frontend/fixtures/login.html` não carrega `src/styles/lmsFont.css`). Reconferido agora: nenhum arquivo do bloco mudou desde `fe40d35`; a pendência continua (não verificável por IA sem a tela real).
- **Explicação:** medidas de CSS foram conferidas por estilo computado, mas ninguém comparou o desenho final (link de duas linhas, espaçamentos, cascata da bolinha, cores reais de evento, fonte) com `_plan/Implementacao/Bloco_04/modelos/login.html` e com os nós Figma `1:3` e `1101:1875`.
- **Onde olhar:** `_plan/Implementacao/Bloco_04/modelos/login.html`; `src/pages/LoginPage.jsx`, `src/pages/LoginPage.css`; `src/components/EnvironmentSwitcher.css`.
- **Como resolver:** o dono abre o login real (local ou produção, após P01) ao lado do protótipo e anota diferenças; cada diferença vira ajuste planejado num bloco novo.
- **Checkpoints:**
  - [ ] Dono: login sem evento, com evento de cor clara, de cor escura e sem logo comparados com o protótipo; sem diferença ou diferenças anotadas.
  - [ ] Dono: telas Esqueci a senha, Reenviar confirmação, Nova senha e Confirmar e-mail comparadas com o protótipo.
  - [ ] Dono: bolinha (fechada, lista em cascata, rótulos) comparada com o protótipo.

### B04-P03 · Tremor do erro e `prefers-reduced-motion` do login só lidos no CSS

- **Severidade:** baixa
- **Estado:** semi-aberto
- **Fase(s):** 03
- **Como foi identificado:** `Verificacao/Bloco_04/Fase_03.md` itens 9 e 18 ("O tremor e o `prefers-reduced-motion` só foram lidos no CSS, não vistos rodando"). Reconferido agora: `src/pages/LoginPage.css:154` (`animation: login-shake 0.45s`), `:234` (`@keyframes login-shake`), `:241-243` (`@media (prefers-reduced-motion: reduce)` com `animation: none`); teste de texto em `loginPage.test.mjs`. O estilo computado `login-shake`/`0.45s` foi medido no navegador pelo verificador; falta só ver o movimento e a desativação. Não executei navegador aqui.
- **Explicação:** a regra existe e o CSS está correto por leitura, mas nenhum teste automatizado emula `prefers-reduced-motion: reduce` na tela de login (a bolinha tem esse cenário, o painel de erro não).
- **Onde olhar:** `src/pages/LoginPage.css:150-156,234-245`; `tests/frontend/loginPage.browser.mjs` (cenário "falha de credencial").
- **Como resolver:** (1) manual: provocar erro de login e ver o tremor; ativar "reduzir movimento" no sistema e repetir; ou (2) acrescentar ao `loginPage.browser.mjs` um cenário com `page.emulateMedia({ reducedMotion: 'reduce' })` que confira `animation-name: none` no `.login-error`.
- **Checkpoints:**
  - [ ] Dono: com senha errada o painel vermelho tremeu uma vez (0,45 s).
  - [ ] Dono ou IA: com "reduzir movimento" ligado o painel aparece sem tremer (ou `getComputedStyle(...).animationName === 'none'` no teste).

### B04-P04 · Envio de Nova senha e de Confirmar e-mail nunca exercitado em navegador

- **Severidade:** média
- **Estado:** semi-aberto
- **Fase(s):** 03, 04
- **Como foi identificado:** `Verificacao/Bloco_04/Fase_04.md` itens 7 e 17 (NÃO VERIFICÁVEL: "A fixture não cobre `/auth/reset-password` nem `/auth/verify-email`"), `Fase_03.md` item 19, `painel.csv` linha 19. Reconferido agora: `loginPage.test.mjs` só renderiza no servidor o estado inicial (sem senha); o estado "API pede senha" (`requires_new_password`, `LoginPage.jsx:205-215`) não tem teste. O código dos handlers é igual ao do `HEAD` anterior (verificador), então o risco é de regressão visual/comportamental, não de contrato de API.
- **Explicação:** são os dois fluxos em que o usuário clica em link de e-mail (`?reset=` e `?verify=`); se quebrarem, a pessoa fica sem conseguir definir senha ou confirmar conta. Esses fluxos têm contrato com o backend de auth que a fixture não simula.
- **Onde olhar:** `src/pages/LoginPage.jsx:143-147` (reset), `:194-215` (verify), `:342-366` (telas); `tests/frontend/fixtures/login.jsx` (rotas simuladas); `tests/frontend/loginPage.browser.mjs`.
- **Como resolver:** (1) estender a fixture para responder `/auth/reset-password` e `/auth/verify-email` (inclusive uma resposta com `requires_new_password: true`); (2) acrescentar cenários ao `loginPage.browser.mjs` que abram `?reset=token` e `?verify=token`, preencham e confirmem corpo da requisição e a mensagem de sucesso; (3) ou o dono testa com links reais em ambiente com API.
- **Checkpoints:**
  - [ ] IA: cenário de navegador "Nova senha" envia `POST /auth/reset-password` com token e senha e mostra sucesso (`node tests/frontend/loginPage.browser.mjs <playwright-core> http://localhost:5173`, todos aprovados).
  - [ ] IA: cenário "Confirmar e-mail" cobre os dois casos (conta confirmada direto; API pede senha, aparece o campo "Definir senha e confirmar").
  - [ ] Dono (alternativa): link real de redefinição e de confirmação funcionam em produção.

### B04-P05 · Texto "Escolha uma nova senha para entrar." foi criado pelo implementador

- **Severidade:** baixa
- **Estado:** depende do dono
- **Fase(s):** 04
- **Como foi identificado:** `Verificacao/Bloco_04/Fase_04.md` item 18 (NÃO PEDIDO) e `Retorno/Bloco_04/Fase_04.md` linha 35. Reconferido agora: `src/pages/LoginPage.jsx:23` (`reset: { title: "Crie uma nova senha", text: "Escolha uma nova senha para entrar.", submit: "Salvar senha" }`) segue igual.
- **Explicação:** o plano definia só título, campo e botões para esta tela; o texto de apoio foi inventado para cumprir "título, texto e botões" do checklist. Texto de interface não aprovado pelo dono.
- **Onde olhar:** `src/pages/LoginPage.jsx:23` (constante `SCREENS.reset.text`); `tests/frontend/loginPage.test.mjs` (testa a tela Nova senha, pode conter o texto).
- **Como resolver:** o dono aprova ou dá outro texto; se mudar, editar só `SCREENS.reset.text` e ajustar o teste que o cita.
- **Checkpoints:**
  - [ ] Dono: texto aprovado ou novo texto definido.
  - [ ] IA: `grep -n "Escolha uma nova senha" src/pages/LoginPage.jsx tests/frontend/loginPage.test.mjs` mostra o texto aprovado e `node --test tests/frontend/loginPage.test.mjs` passa.

### B04-P06 · Aviso e texto de apoio duplicados na confirmação de e-mail com senha

- **Severidade:** baixa
- **Estado:** aberto
- **Fase(s):** 04
- **Como foi identificado:** `Verificacao/Bloco_04/Fase_04.md` "Falhas e lacunas" e `Retorno/Bloco_04/Fase_04.md` linha 36. Reconferido agora: `LoginPage.jsx:10` (`VERIFY_PASSWORD_TEXT`), `:268` (usa como texto de apoio quando `verificationNeedsPassword`), `:211-212` (`setNotice(data.message || "Defina uma senha para concluir a confirmação.")`) e `:281` (aviso `role="status"`). Quando a API não manda `message` diferente, a mesma frase aparece duas vezes. Não reproduzido em navegador (depende de P04), conclusão por leitura.
- **Explicação:** comportamento herdado do código antigo, mas agora visível porque o texto de apoio foi acrescentado na tela própria. Além disso, a frase está escrita duas vezes no arquivo (constante e literal).
- **Onde olhar:** `src/pages/LoginPage.jsx:10,211-212,268,281`.
- **Como resolver:** escolher uma das duas: não definir `notice` quando `data.message` for igual a `VERIFY_PASSWORD_TEXT` (ou quando a API não mandar mensagem), mantendo só o texto de apoio; ou usar `VERIFY_PASSWORD_TEXT` no lugar do literal e esconder o aviso nesse estado. Confirmar com o dono qual prefere.
- **Checkpoints:**
  - [ ] IA: teste (SSR ou navegador) do estado "API pede senha" confirma que a frase aparece uma vez só.
  - [ ] IA: `grep -c "Defina uma senha para concluir a confirmação" src/pages/LoginPage.jsx` devolve 1.

### B04-P07 · Falha de rede (kind "other") também destaca os campos em vermelho

- **Severidade:** baixa
- **Estado:** depende do dono
- **Fase(s):** 03
- **Como foi identificado:** `Verificacao/Bloco_04/Fase_03.md` item 21 (NÃO PEDIDO) e `Retorno/Bloco_04/Fase_03.md` ("Pendências", terceiro item); `painel.csv` linha 18 ("campos destacados também em erro de rede (confirmar)"). Reconferido agora: `src/pages/LoginPage.jsx:51` documenta `kind` `'credentials' | 'verification' | 'other'`; os campos recebem `aria-invalid` e a borda de erro em qualquer `kind` preenchido (`:233-234`, `:297`, `:310` conforme a Verificação). Procedência mantida; não rodei navegador.
- **Explicação:** quando o servidor está fora do ar, os campos de e-mail e senha ficam vermelhos como se estivessem errados, o que pode induzir a pessoa a trocar uma credencial correta. A leitura literal de "quando o login falha" foi a escolhida pelo implementador, não confirmada pelo dono.
- **Onde olhar:** `src/pages/LoginPage.jsx:51,233-234,297,310`; `src/pages/LoginPage.css` (classe de campo com erro).
- **Como resolver:** o dono decide. Se preferir só painel, restringir o destaque e `aria-invalid` a `kind === 'credentials'`; e acrescentar um cenário de navegador com falha de rede que confira que os campos ficam sem borda vermelha.
- **Checkpoints:**
  - [ ] Dono: decisão registrada (manter ou restringir).
  - [ ] IA (se restringir): teste mostra que, com `kind: 'other'`, os campos não têm a borda `rgb(155, 28, 28)`, e `npm run lint` e os testes de login passam.

### B04-P08 · Fluxo da bolinha no `App` real só conferido por leitura

- **Severidade:** média
- **Estado:** semi-aberto
- **Fase(s):** 05
- **Como foi identificado:** `Verificacao/Bloco_04/Fase_05.md` item 6 (NÃO VERIFICÁVEL: "Sem API nem teste de navegador contra o `App` completo; a fixture repete a lógica") e "Falhas e lacunas"; `painel.csv` linha 20. Reconferido agora, por leitura: `src/App.jsx:310-316` (efeito que busca `fetchEnvironments` uma única vez por carregamento quando `currentPage === "login"`, guardado por `environmentsRequestedRef`), `:845` e `:868` (`setLandingEvent(null)`), `:871` (`replaceState({}, "", "/")`), `:855` (`key={landingEvent?.slug || "iaclube"}`). A lógica é coerente com o plano, mas é a fixture (`tests/frontend/fixtures/login.jsx`) que a testa, não o `App.jsx`.
- **Explicação:** se `App.jsx` e a fixture divergirem, os 6 cenários de navegador continuam passando sem proteger o comportamento real. Também: a lista é buscada só uma vez por carregamento; se falhar, a bolinha não aparece até recarregar. Aceito pelo plano, mas é um ponto de falha silenciosa (falha é engolida sem tentativa nova). Recarregar a página depois de escolher o IAClube a partir de um evento cai na tela de escolha (aceito no plano, Retorno Fase 05).
- **Onde olhar:** `src/App.jsx:289-296,307-316,845-872`; `tests/frontend/fixtures/login.jsx`.
- **Como resolver:** o dono testa no ambiente real (login de evento, clicar na bolinha, escolher IAClube: tela de login do IAClube, endereço `/`, campos limpos; escolher outro evento: vai a `/<slug>`); opcionalmente criar teste que monte o `App` com `fetch` simulado.
- **Checkpoints:**
  - [ ] Dono: em `https://lms.iaclube.help/<slug-do-evento>`, a bolinha aparece e a lista mostra os outros ambientes.
  - [ ] Dono: escolher IAClube mostra o login IAClube sem recarregar, com endereço `/` e e-mail e senha em branco.
  - [ ] Dono: com `GET /environments` fora do ar, o login abre normalmente, sem bolinha e sem erro na tela.
  - [ ] IA (opcional): teste que renderize `App` com `fetch` simulado cobre os três casos acima.

### B04-P09 · `key` por ambiente em `LoginPage` e exports extras não estavam no pedido

- **Severidade:** baixa
- **Estado:** depende do dono
- **Fase(s):** 05
- **Como foi identificado:** `Verificacao/Bloco_04/Fase_05.md` item 11 (NÃO PEDIDO) e `painel.csv` linha 20. Reconferido agora: `src/App.jsx:855` (`key={landingEvent?.slug || "iaclube"}`); `src/utils/environmentSwitcher.js` exporta, além do pedido, `shouldRotate`, `environmentColor` e `environmentKey`. O verificador os considera úteis e declarados.
- **Explicação:** a `key` força o `LoginPage` a remontar ao trocar de ambiente, o que zera e-mail, senha e avisos. É efeito desejável, mas amplia o escopo do pedido e também descarta qualquer estado local da tela (por exemplo, uma tela secundária aberta) ao trocar. Precisa de ciência do dono.
- **Onde olhar:** `src/App.jsx:855`; `src/utils/environmentSwitcher.js`.
- **Como resolver:** o dono aceita o comportamento (basta registrar) ou pede outra solução (limpar o estado por callback em vez de remontar).
- **Checkpoints:**
  - [ ] Dono: comportamento aceito ou alternativa pedida.

### B04-P10 · Ruído de fim de linha (CRLF/LF) no login

- **Severidade:** baixa
- **Estado:** semi-aberto
- **Fase(s):** 03 (e 05, que manteve)
- **Como foi identificado:** `Verificacao/Bloco_04/Fase_03.md` item 20 ("715 linhas mexidas contra 163 ignorando fim de linha"); `Retorno/Bloco_04/Fase_05.md` linha 39. Reconferido agora com `git ls-files --eol`: `src/pages/LoginPage.jsx` índice `i/crlf`, árvore `w/crlf`; `src/pages/LoginPage.css` índice `i/lf`, árvore `w/crlf`; `src/App.jsx` `i/lf`, `w/crlf`; `tests/frontend/loginPage.browser.mjs` `i/lf`, `w/crlf`; `EnvironmentSwitcher.*` `i/lf`, `w/lf`. Ou seja, o commit `fe40d35` gravou `LoginPage.jsx` com CRLF (diferente do que havia antes, misto) e os demais com LF; a árvore de trabalho no Windows mostra CRLF (autocrlf). Não há `.gitattributes` com regra de texto (`attr/` vazio).
- **Explicação:** o diff de `LoginPage.jsx` no `fe40d35` ficou inflado (a revisão fica difícil) e o arquivo é o único do bloco com CRLF no repositório; edições futuras de qualquer máquina podem gerar diffs enormes de fim de linha. Não altera comportamento.
- **Onde olhar:** `git ls-files --eol src/pages/LoginPage.jsx src/pages/LoginPage.css src/App.jsx`; ausência de `.gitattributes`.
- **Como resolver:** decidir a política (ex.: `.gitattributes` com `* text=auto eol=lf`) e, se desejado, normalizar `LoginPage.jsx` para LF num commit isolado só de fim de linha, sem outras mudanças. Não misturar com o trabalho do Bloco 05.
- **Checkpoints:**
  - [ ] IA: `git ls-files --eol src/pages/LoginPage.jsx` mostra `i/lf` (se normalizado) ou o dono registra que mantém CRLF.
  - [ ] IA: `git diff --stat --ignore-cr-at-eol` e `git diff --stat` do commit de normalização coincidem (só fim de linha mudou).

### B04-P11 · Teste de Node oscilou uma vez sob execução paralela

- **Severidade:** baixa
- **Estado:** semi-aberto
- **Fase(s):** 05
- **Como foi identificado:** `Retorno/Bloco_04/Fase_05.md` linha 35 (1 falha entre 124 não identificada; 4 execuções seguintes sem falha; aviso "Port 24678 is already in use"); `Verificacao/Bloco_04/Fase_05.md` item 12 (não reproduzido, 123/123). `painel.csv` linha 17 do Bloco 05 também cita "testes de frontend oscilam sob carga paralela". Reconferido agora: executei apenas 3 arquivos de teste do bloco (32/32), não a suíte inteira em paralelo; não reproduzi nem descartei.
- **Explicação:** os testes que usam Vite `ssrLoadModule` sobem servidores em paralelo e disputam a porta 24678 (HMR). Falha intermitente pode derrubar um commit ou ser confundida com regressão.
- **Onde olhar:** `tests/frontend/loginPage.test.mjs`, `tests/frontend/environmentSwitcher.test.mjs` (criação do servidor Vite); executar `node --test tests/frontend/*.test.mjs` várias vezes.
- **Como resolver:** desligar HMR/WS nos servidores de teste (`server: { hmr: false, middlewareMode: true }`) ou rodar com `--test-concurrency=1`; repetir a suíte 5 vezes.
- **Checkpoints:**
  - [ ] IA: `node --test tests/frontend/*.test.mjs` executado 5 vezes seguidas sem nenhuma falha.
  - [ ] IA: a saída não traz mais "Port 24678 is already in use".

### B04-P12 · Decisões do dono ainda abertas em `decisao.md` e `Fase_01.md` desatualizada

- **Severidade:** baixa
- **Estado:** depende do dono
- **Fase(s):** 01
- **Como foi identificado:** observação direta em `_plan/Implementacao/Bloco_04/decisao.md` (leitura agora): "Ordem dos elementos: ⏳ a confirmar" (vale a ordem original sem pedido de mudança); "Aviso no admin ao salvar cor (sim/não): ⏳ não decidido"; "Querem mais 3 variantes?: ⏳ não decidido"; e a observação de que "`Fase_01.md` ainda diz pop-up: ⏳ confirmar qual vale" (a implementação adotou telas próprias, conforme `Fase_01.md` linha 38 e `decisao.md`). O verificador não citou. Não é falha de código.
- **Explicação:** a implementação seguiu a ordem original e telas próprias; falta o dono fechar por escrito e, principalmente, decidir se o painel de administração avisa sobre contraste ao salvar a cor do evento (hoje não existe aviso: uma cor ruim só é tratada em tempo de exibição por `loginTheme.js`, que escolhe tinta legível, mas a cor de fundo nunca é alterada).
- **Onde olhar:** `_plan/Implementacao/Bloco_04/decisao.md`; `_plan/Implementacao/Bloco_04/Fase_01.md:17-38`; campo de cor do evento no admin (fora do escopo do bloco).
- **Como resolver:** o dono preenche os três itens; se decidir "sim" para o aviso no admin, planejar como fase de um bloco futuro (não está no Bloco 04).
- **Checkpoints:**
  - [ ] Dono: `decisao.md` sem nenhum "⏳" restante.
  - [ ] IA: `grep -n "⏳" _plan/Implementacao/Bloco_04/decisao.md` não devolve linhas; `Fase_01.md` deixa de mencionar pop-up como decisão vigente.

### B04-P13 · Alteração fora do pedido em `tests/frontend/fixtures/login.jsx` e `login.html`

- **Severidade:** baixa
- **Estado:** semi-aberto
- **Fase(s):** 03, 05
- **Como foi identificado:** `Verificacao/Bloco_04/Fase_04.md` "Falhas e lacunas" (fixture `login.jsx` modificada sem estar no Retorno da Fase 04) e `git show --stat fe40d35` (observação direta: `tests/frontend/fixtures/login.html` +1/-1 e `login.jsx` +24/-… no commit). A conferência indicou que a alteração é da Fase 03 (modo `invalid`) e da Fase 05; ficou descrito nos Retornos 03 e 05. O estado atual é íntegro e commitado; o risco é só de rastreabilidade.
- **Explicação:** a fixture é espelho da lógica de `App.jsx` (ver P08); qualquer mudança futura no `App` real deve ser replicada aqui à mão, e a fixture não carrega `lmsFont.css` (fonte serifada, citada nos Retornos 03, 04 e 05).
- **Onde olhar:** `tests/frontend/fixtures/login.jsx`, `tests/frontend/fixtures/login.html`.
- **Como resolver:** importar `src/styles/lmsFont.css` na fixture para que capturas de tela usem a fonte real (como a Fase 03 sugeriu como pendência), e registrar no cabeçalho da fixture que ela duplica a escolha de ambiente de `App.jsx`.
- **Checkpoints:**
  - [ ] IA: a captura do navegador (`LMS_BROWSER_SCREENSHOT`) mostra a fonte do LMS, não serifada.
  - [ ] IA: cabeçalho da fixture cita a duplicação com `App.jsx` e `node tests/frontend/loginPage.browser.mjs ...` segue aprovado.

### Tabela-resumo

| ID | Severidade | Estado | Título |
|---|---|---|---|
| B04-P01 | alta | depende de publicação | Bloco inteiro ainda não está publicado (upload manual do frontend) |
| B04-P02 | média | depende do dono | Conferência visual contra o protótipo e o Figma nunca foi feita |
| B04-P04 | média | semi-aberto | Envio de Nova senha e de Confirmar e-mail nunca exercitado em navegador |
| B04-P08 | média | semi-aberto | Fluxo da bolinha no `App` real só conferido por leitura |
| B04-P03 | baixa | semi-aberto | Tremor do erro e `prefers-reduced-motion` só lidos no CSS |
| B04-P05 | baixa | depende do dono | Texto "Escolha uma nova senha para entrar." criado pelo implementador |
| B04-P06 | baixa | aberto | Aviso e texto de apoio duplicados na confirmação de e-mail com senha |
| B04-P07 | baixa | depende do dono | Falha de rede também destaca os campos em vermelho |
| B04-P09 | baixa | depende do dono | `key` por ambiente e exports extras não pedidos |
| B04-P10 | baixa | semi-aberto | Ruído de fim de linha (CRLF/LF) no login |
| B04-P11 | baixa | semi-aberto | Teste de Node oscilou uma vez sob execução paralela |
| B04-P12 | baixa | depende do dono | Decisões do dono ainda abertas em `decisao.md` e `Fase_01.md` desatualizada |
| B04-P13 | baixa | semi-aberto | Fixture de teste com alteração fora do relato e fonte serifada |
