# Verificação · Bloco 03 · Fase 03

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

## Falhas e lacunas
- Nenhuma falha em critério de aceite.
- Lacuna de cobertura: saída do curso pelo cabeçalho (e logout) sem teste de navegador; coberta só pela função pura e por analogia com o painel.
- `appHistory.browser.mjs` não está em `tools/run_regressions.py`; depende de `playwright-core` externo ao repo.
- `courseCode.browser.mjs` quebrado (Inscrever); causa não confirmada como anterior à fase.

## Não verificado
- Voltar com curso SCORM real e em produção; saída do curso pelo cabeçalho em navegador.
- Regressão completa (`run_regressions.py`), `scormIsolation.browser.mjs` e `scormGateway.browser.mjs`.
- Publicação: só frontend. Falta o upload manual de `dist/assets/` e `dist/index.html` para o Hostinger. Sem deploy VPS nem migração.
