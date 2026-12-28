# Verificação · Bloco 12 · Fase 01

Veredito: APROVADO COM RESSALVAS
Contagem: OK 17 · FALHA 0 · NÃO VERIFICÁVEL 0 · NÃO PEDIDO 1

Verificação isolada (28/12/2026), sobre a árvore de trabalho ainda sem commit. Navegador: Vite próprio em `http://127.0.0.1:5197` (encerrado ao fim) e `playwright-core` do runtime local (`P`), com Edge. Ressalva única, pequena: `aria-label` nos campos de senha, fora do pedido e declarado no Retorno.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: faixa de perfil (iniciais, nome, e-mail) e três cartões em ordem, só o primeiro aberto | OK | `src/pages/Dashboard.jsx:1348-1387` (faixa + três `AccountSection`, só a primeira com `defaultOpen`); `node tests/frontend/accountAccordion.browser.mjs P http://127.0.0.1:5197` → `PASS: 1: faixa (iniciais, nome, e-mail) e três cartões brancos em ordem, só "Área e perfil preferidos" aberto`; captura em 1280 px conferida a olho |
| 2 | Critério 2: resumos "Não definido", "<área> · sem perfil", "<área> · 1 perfil"; nada enquanto carrega ou com a leitura falhando; senha sem resumo; "Ação permanente" | OK | `src/utils/accountSummary.js:26-32`; `Dashboard.jsx:1356` (`preferenceLoadError ? null : preferences`); navegador → `PASS: 2: resumos ...` e `PASS: 2: com a primeira leitura falhando o cabeçalho fica sem resumo`; "enquanto carrega" pelo teste estático `cabecalhos_sem_resumo_inventado_antes_de_ler_a_preferencia` (passou) |
| 3 | Critério 3: salvar, limpar, trocar senha e excluir enviam as mesmas chamadas (corpos conferidos) | OK | `git diff src/pages/Dashboard.jsx`: nenhum trecho de `savePreference`, `handleChangePassword` ou `handleDeleteAccount`; `accountAccordion.browser.mjs:77-80, 97, 182-185, 207-210` conferem os corpos → `PASS: 3: POST /auth/change-password ...` e `PASS: 3: POST /students/S1/delete-account ...`; `accountPreferences.browser.mjs` (roteiro do Bloco 17) → 7 `PASS`, saída 0 |
| 4 | Critério 4: clique, Enter e Espaço com `aria-expanded` correto; texto >= 15 px; sem rolagem horizontal em 1280 e 500 px | OK | `src/components/account/AccountAccordion.jsx:37-42` (`<button>`, `aria-expanded`, `aria-controls`); navegador → `PASS: 4: em 1280px ...` e `PASS: 4: em 500px ...` (medido com as três seções abertas); `css_da_secao_nao_tem_texto_abaixo_de_15px` passou |
| 5 | Critério 5: lint | OK | `npm run lint` → `0 errors, 6 warnings` (os de `App.jsx` e `AdminPage.jsx`), saída 0 |
| 6 | Critério 5: testes da Conta em `tests/frontend/` | OK | `node --test tests/frontend/accountSummary.test.mjs tests/frontend/accountPreferences.test.mjs` → `pass 19 fail 0`; suíte inteira `node --test tests/frontend/*.test.mjs` → `pass 490 fail 0` |
| 7 | Critério 5: build | OK | `npm run build` → `✓ built`, saída 0; `127.0.0.1:8000` em 0 arquivos de `dist/assets/*.js`, `api.iaclube.help` em 1 |
| 8 | Critério 5: a Conta de evento não mudou | OK | `git diff`: do ramo de evento saiu só `{isIAClubeHome && renderPreferences()}`, morto ali porque `isIAClubeHome = !event` (`Dashboard.jsx:150, 1391`); `conta_de_evento_continua_com_os_cartoes_antigos_e_sem_a_faixa_nova` passou; navegador → `PASS: 5: conta de evento sem faixa nem acordeão ...`; `homeEvento.browser.mjs` saída 0 |
| 9 | Retorno: arquivos novos existem (`accountSummary.js`, `AccountProfileStrip.jsx`, `AccountAccordion.jsx`, `AccountForms.jsx`, `account.css`, dois testes novos) | OK | `git status --short` lista todos como novos; lidos por inteiro, sem stub nem TODO |
| 10 | Retorno: foco de 3 px em `--lms-navy` e asserção do roteiro antigo atualizada | OK | `account.css:198-203`, `AccountPreferences.css:42-45`; `accountPreferences.browser.mjs:154` (`solid 3px rgb(15, 59, 111)`); `foco_dos_cartoes_brancos_usa_a_cor_do_ambiente` passou |
| 11 | Premissa: cartões brancos, largura até 860 px, campos com borda visível | OK | `account.css:6-13, 65-69, 162-172`; asserções em `accountAccordion.browser.mjs:55, 60, 154-158` passaram |
| 12 | Premissa: `theme.js` e objetos compartilhados não alterados | OK | `git diff --stat -- src/styles` vazio |
| 13 | Premissa: título "Conta" sai no IAClube; cabeçalho mantém "Área e perfil preferidos" | OK | `conta_do_iaclube_tem_a_faixa_de_perfil_e_nao_tem_o_titulo_conta` passou; `Dashboard.jsx:1354` |
| 14 | Premissa: aberto/fechado volta ao padrão ao trocar de aba | OK | `AccountAccordion.jsx:27` (`useState(defaultOpen)`); `accountAccordion.browser.mjs:163-168` passou |
| 15 | Escopo: nada em `backend/`, `public/`, abas Cursos e Trilhas | OK | `git status --short`: de código, só `src/pages/Dashboard.jsx`, `src/pages/AccountPreferences.css`, `src/components/account/`, `src/utils/accountSummary.js` e `tests/frontend/`; `catalogPreference.browser.mjs` saída 0 |
| 16 | Documentação de código: cabeçalho e JSDoc nos componentes e funções novos | OK | `accountSummary.js:1-25`, `AccountProfileStrip.jsx:1-10`, `AccountAccordion.jsx:1-25`, `AccountForms.jsx:1-13, 38-47`, `account.css:1-4`; sem código comentado nem comentário de histórico |
| 17 | Retorno: fixture `home-iaclube.jsx` responde troca de senha e exclusão e guarda os corpos | OK | `git diff tests/frontend/fixtures/home-iaclube.jsx` (`window.accountBodies`); usado nos passos 3 do roteiro |
| 18 | `aria-label` igual ao `placeholder` nos quatro campos de senha dos formulários novos | NÃO PEDIDO | `AccountForms.jsx:20, 59`; declarado no Retorno; melhora a leitura de tela e não muda comportamento |

## Falhas e lacunas
- Nenhuma falha.
- Miúdo, sem efeito: linha em branco dobrada em `Dashboard.jsx:1392-1393`.
- O Retorno diz `pass 19` "antes do ajuste do foco"; 19 é a contagem atual, já com o teste do foco (10 + 9). Não muda o resultado.
- A falha de `adminDock.component.test.mjs` citada no Retorno não se repetiu: a suíte inteira passou (490/0).

## Não verificado
- Corte com reticências do resumo com nome de área longo no navegador: as fixtures só têm nomes curtos; conferido só o CSS (`account.css:108-118`) e a função pura.
- Comparação por imagem da Conta de evento com a de antes: conferida por `git diff` e por estrutura, não pixel a pixel.
- Regressão completa de navegador (`tools/run_regressions.py`): rodaram só `accountAccordion`, `accountPreferences`, `homeEvento` e `catalogPreference`.
- Cores sem variável no tema escritas em `account.css` (`#526579`, `#d9dee7`, `#b42318`, `#c62828`, `#177a3e`): decisão visual provisória, a confirmar com o design.
