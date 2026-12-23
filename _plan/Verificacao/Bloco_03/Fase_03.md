# Verificação · Bloco 03 · Fase 03

Veredito: APROVADO COM RESSALVAS (re-verificação de 23/12/2026)
Contagem (critérios da fase): OK 8 · FALHA 0 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 1
Banco de testes: banco local em dia; bancada de navegador defasada (4 falsos negativos, seção própria). O veredito anterior está preservado em "Histórico".

## Re-verificação de 23/12/2026 (pedido do dono: o banco de teste está obsoleto ou dando falso negativo?)

Sobre o código atual, com as mudanças não commitadas do Bloco 08. Sem o histórico de quem implementou. Servidores do dono (5173 e 8000) não usados nem parados; usei Vite próprio (5198/5199, cache fora do repo, encerrado), `playwright-core` emprestado de `xrpg-assistant` e Python 3.14.10 de `.venv-c001`. Nenhum arquivo do projeto alterado além deste e do painel.

| # | Item (critério) | Marca | Evidência |
|---|---|---|---|
| 1 | Curso cria entrada no mesmo endereço; Voltar leva ao dashboard sem recarregar | OK | `node tests/frontend/appHistory.browser.mjs` → 6 `PASS:`; `appHistory.test.mjs` 10/10. Com o histórico desligado só em memória (`INTERNAL_PAGES = []`), o teste de navegador falha (`[2, null]` em vez de `[3, 'report']`): não passa em falso |
| 2 | Idem painel e relatório; dashboard, login e cadastro sem entrada | OK | mesmos testes |
| 3 | Sair do curso pelo cabeçalho e apertar Voltar: não reabre nem fica sem efeito | OK | Script próprio (fixture `course-detail`): curso aberto da home ou da trilha → cabeçalho "Início"/"Cursos" → `history.state=null` → Voltar sai do site. Antes era NÃO VERIFICÁVEL em navegador |
| 4 | Avançar para entrada antiga não abre a tela nem trava | OK | `appHistory.browser.mjs`; script próprio: trilha → curso → Voltar → Avançar permanece na trilha, e os dois Voltar seguintes vão à lista e saem do site |
| 5 | `replaceState` existentes e `/<slug>` intactos | OK | Script próprio: `?curso=C1` (matriculado) e `?curso=C2` (inscreve) abrem o curso, URL limpa, Voltar leva ao dashboard sem novo POST; `switchEvent.browser.mjs` e `loginPage.browser.mjs` (16/16) passam. O `?curso=` antes era NÃO VERIFICÁVEL |
| 6a | `npm run lint` | OK | 0 erros, 7 avisos `exhaustive-deps` |
| 6b | `npm run build` | OK | `vite build` com saída fora do repo: ok, sem `127.0.0.1:8000` no bundle |
| 6c | `node --test tests/frontend/*.test.mjs` | OK | 220 testes, 220 passam |
| 6d | `tools/run_regressions.py` | NÃO VERIFICÁVEL | Como está no repo não roda nesta máquina: exige Python 3.12 (`:267`), só há 3.14, e não há `playwright-core` no repo. Forçado (só a trava de versão contornada): backend 350/350, runner 4/4, Node 220/220, navegador REPROVA por defasagem da bancada (abaixo), não do produto |
| 7 | Voltar com pacote SCORM real e em produção | NÃO VERIFICÁVEL | Exige pacote real; o banco local não tem curso com conteúdo existente |
| 8 | "Sair" do cabeçalho do curso aberto a partir de uma trilha | NÃO PEDIDO | Surgiu com o Bloco 08 (ver "Achado") |

### Banco de testes: o que está defasado (falsos negativos)

| Teste | Acusa | Causa real | Prova |
|---|---|---|---|
| `courseCode.browser.mjs:68` | timeout em "Inscrever" (0 de 10) | seletor anterior às novas homes (`4b9aca0`, Bloco 02): o botão não está mais no pai direto do título. Fecha o "causa não confirmada" do veredito anterior | cópia com o seletor ajustado: 10/10, mesmas asserções |
| `scormIsolation.browser.mjs:31,72,154,163,175` | timeout em "Acessar" (0 de 12) | mesma causa: a home não lista o cartão nessa estrutura; é preciso entrar em "Ver todos os meus cursos" | cópia com esse clique: 12/12 |
| `scormGateway.browser.mjs:44` | timeout em "Acessar" (0 de 10) | mesma causa | cópia com esse clique: 10/10 |
| `tools/run_regressions.py:30` | `loginPage` "failed" | espera 6 `PASS:`, o teste hoje imprime 16 (todos passam) | saída do próprio teste, exit 0 |

- Fora da regressão: `appHistory.browser.mjs`, `switchEvent.browser.mjs` e `courseDetail.browser.mjs` não estão em `BROWSER_CASES`. Rodados à parte: todos passam.
- As cópias ajustadas ficaram só no scratchpad da sessão; o repo não foi corrigido.

### Banco local `.venv-c001/local-dev.db` (lido em cópia; hash do original igual antes e depois)

- Em dia: 32 tabelas, colunas, chaves, índices e checks iguais a `models.py`; `integrity_check` ok, 0 violações de FK; `load_catalog_json_local.py` em prévia → 0 criar, 0 atualizar, 0 remover contra os JSONs.
- Atenção em teste manual: os únicos cursos com `scorm_path` são os 20 `demo-*` (`demo/NNN/index.html`), e não existe `public/scorm/demo/`. Abrir um deles não carrega conteúdo, o que pode parecer defeito sem ser.
- Sem `c1_schema_migrations`, então `c1_importer.py` recusa esse banco (já registrado no Bloco 08 Fase 02).
- Não confirmado se a API do dono na porta 8000 usa este arquivo (não consultei o processo).

### Achado (fora dos critérios da fase, não corrigido)

- Trilha → "Ir para o curso" → **Sair** pelo cabeçalho do curso deixa `history.state={"lms":"track","track":"T1"}` na tela de login; um novo login na mesma aba (mesmo de outra conta) abre direto nessa trilha. Reproduzido em navegador com API fictícia. A saída pela navbar limpa a entrada (`src/pages/Dashboard.jsx:1000`); `logout()` de `src/App.jsx:95`, usado pelo cabeçalho do curso (`:953`), não. Origem: Bloco 08 Fase 04 (cujo veredito só registrou o caso de sessão expirada). Não expõe dado do aluno.
- Menor: depois de F5 dentro de um curso, o primeiro Voltar não muda a tela (recarregar não preserva a tela, como o pedido aceita).

## Histórico: veredito anterior (mantido como foi gravado)

Veredito: APROVADO COM RESSALVAS
Contagem: OK 12 · FALHA 0 · NÃO VERIFICÁVEL 4 · NÃO PEDIDO 0

(Verificador rodou isolado, sem o histórico do implementador. Navegador: Edge + `playwright-core` emprestado de `xrpg-assistant` (este repo não o tem), com Vite local em porta própria, iniciado e encerrado por mim.)

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1a | Critério 1: abrir curso cria entrada no mesmo endereço; popstate leva ao dashboard sem recarregar (função pura) | OK | `src/utils/appHistory.js:30-34,48-52`; `node --test tests/frontend/*.test.mjs` → 91 pass, 0 fail (10 testes novos em `appHistory.test.mjs`) |
| 1b | Critério 1 em navegador | OK | `node tests/frontend/appHistory.browser.mjs <pw> http://localhost:5198` → 6 `PASS:`, incluindo "curso cria entrada e o Voltar do navegador leva ao dashboard" (confere `history.length+1`, `history.state.lms`, mesmo `pathname`, marca `window.sameDocument` mantida) |
| 2 | Critério 2: mesmo para painel admin e relatório; dashboard/login/cadastro sem entrada | OK | Browser: `PASS: relatório ...` e `PASS: painel admin ...`; unitário `abrir curso, painel ou relatório cria uma entrada; dashboard, login e cadastro não`; `INTERNAL_PAGES = ["player","admin","report"]` (`appHistory.js:5`) |
| 3a | Critério 3: sair da tela pela interface deixa histórico coerente (função pura) | OK | `decideHistoryOnPage` devolve `leave` (`appHistory.js:30-34`); teste `sequência completa: abrir, sair pelo app e apertar Voltar ...` passa |
| 3b | Critério 3 em navegador (saída pelo botão do painel) | OK | Browser: `PASS: sair pelo botão do painel deixa o histórico sem entrada sobrando no topo` e `PASS: no dashboard o Voltar sai da plataforma como antes` |
| 3c | Saída pelo menu do cabeçalho do curso (e logout) em navegador | NÃO VERIFICÁVEL | O teste de navegador do curso só usa `goBack()`; a saída pelo cabeçalho não é exercitada. Pela leitura é o mesmo efeito de `currentPage` (`App.jsx`, efeito com `[currentPage]`), igual ao caso do painel que passou |
| 4 | Critério 4: avançar para entrada antiga não abre a tela nem trava | OK | `decidePopstate` → `discard-forward` (`appHistory.js:48-52`) + teste unitário; browser `PASS: avançar para entrada antiga não abre a tela nem trava a navegação` (depois do avanço o relatório ainda abre e volta) |
| 5a | Critério 5: `replaceState` existentes intactos e endereço `/<slug>` não muda | OK | `git diff src/App.jsx` só adiciona 1 `replaceState` e 1 `pushState`; os três `replaceState` antigos (slug, `?curso=` com `url.pathname+search`, tokens) sem diff; `pushState({lms}, "")` sem URL (mesmo endereço) |
| 5b | Critério 5: regressões de navegador relacionadas | OK | `switchEvent.browser.mjs` → PASS; `loginPage.browser.mjs` → 6 cenários aprovados; `adminAccess.browser.mjs` → PASS |
| 5c | `?curso=` rodando de ponta a ponta | NÃO VERIFICÁVEL | `courseCode.browser.mjs` falha: timeout em `Inscrever` (`:68`). Reproduzi a falha. Ocorre logo após um `goto` novo (`open('enroll')`), numa tela de dashboard, sem tela interna aberta antes, então não parece ligada ao histórico; mas não pude provar que é anterior à fase sem editar o código |
| 6a | Critério 6: `npm run lint` | OK | 0 erros, 7 avisos `exhaustive-deps` (já existentes) |
| 6b | Critério 6: `npm run build` | OK | "built in 1.02s"; `.env.production` com `VITE_API_URL=https://api.iaclube.help`; `127.0.0.1:8000` ausente de `dist/assets/*.js` |
| 6c | Critério 6: `node --test tests/frontend/*.test.mjs` | OK | 91 testes, 91 passam |
| 6d | Critério 6: `tools/run_regressions.py` completo | NÃO VERIFICÁVEL | Não executado (exige Python de teste, gateway e servidores de fixture; `appHistory.browser.mjs` nem está em `BROWSER_CASES`, `git diff tools/` vazio) |
| 7 | Escopo: não mexeu em `backend/`, `src/scorm/`, `public/scorm/`, `src/pages/` | OK | `git diff --stat -- backend src/scorm public/scorm` vazio; `src/pages/Dashboard.jsx` aparece no diff só pelo `initialTab` da Fase 02 (não é desta fase) |
| 8 | Comportamento conhecido SCORM (iframe entra no histórico) e condição de corrida rara do `back()` assíncrono | NÃO VERIFICÁVEL | Registrados no Retorno; exigem pacote SCORM real e temporização; não testados aqui |

### Falhas e lacunas (veredito anterior)
- Nenhuma falha em critério de aceite.
- Lacuna de cobertura: saída do curso pelo cabeçalho (e logout) sem teste de navegador; coberta só pela função pura e por analogia com o painel.
- `appHistory.browser.mjs` não está em `tools/run_regressions.py`; depende de `playwright-core` externo ao repo.
- `courseCode.browser.mjs` quebrado (Inscrever); causa não confirmada como anterior à fase.

## Falhas e lacunas
- Nenhuma falha em critério de aceite do produto.
- Bancada defasada: `courseCode`, `scormIsolation`, `scormGateway` e a contagem de `loginPage` em `run_regressions.py`. Enquanto não forem atualizados, a regressão completa reprova mesmo com o produto certo, e esconde falhas reais nesses 32 cenários.
- "Sair" pelo cabeçalho do curso mantém a entrada da trilha no histórico (Bloco 08).

## Não verificado
- Voltar com pacote SCORM real, Safari/iOS e produção.
- `run_regressions.py` com Python 3.12 (não instalado aqui) e com `--quality`.
- Publicação: só frontend. Falta o upload manual de `dist/assets/` e `dist/index.html` para o Hostinger. Sem deploy VPS nem migração para esta fase.
