# Verificação · Bloco 12 · Fase 02

Veredito: APROVADO COM RESSALVAS
Contagem: OK 16 · FALHA 0 · NÃO VERIFICÁVEL 1 · NÃO PEDIDO 1

Verificação isolada (28/12/2026), sobre a árvore de trabalho ainda sem commit (Fases 01 e 02 juntas no `git diff`). Navegador: Vite próprio em `http://127.0.0.1:5196` (encerrado ao fim) e `playwright-core` do runtime local (`P`), com Edge. Ressalvas pequenas: medidas da carteira aumentadas por causa dos 15 px (fora do pedido, declarado) e carteira com muitos módulos não medida.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: faixa com Frequência, Presenças e A realizar; acordeão com Frequência (aberta), Alterar senha e Excluir conta; duas colunas sumiram | OK | `src/pages/Dashboard.jsx:1390-1407` (`AccountProfileStrip` com `stats`, `AccountSection id="account-attendance" defaultOpen`); `git diff src/pages/Dashboard.jsx`: saíram a grade `repeat(auto-fit, minmax(300px, 1fr))`, os cartões `accountCard` e o cabeçalho "CARTEIRA DE FREQUÊNCIA"; `node tests/frontend/accountEvent.browser.mjs P http://127.0.0.1:5196` → `PASS: 1: faixa com 87% / 7 / 1 e acordeão Frequência (aberta), Alterar senha, Excluir conta, em uma coluna`; captura em 1280 px conferida a olho |
| 2 | Critério 2: carteira só com legenda e módulos, mesmas partes, cores e percentuais de antes | OK | `src/components/account/AccountAttendance.jsx:6-34` comparado ao bloco removido no `git diff` (mesmos símbolos, cores, fundos, legenda, formato de data e corte de 75%); `carteira_mantem_as_partes_as_cores_e_os_percentuais_de_antes` passou; navegador → `PASS: 2: carteira só com a legenda e os módulos; partes, cores e percentuais iguais aos da resposta` |
| 3 | Critério 2: sem repetir nome, e-mail nem os três números | OK | `AccountAttendance.jsx:49-87` (só legenda e módulos); `carteira_mostra_so_a_legenda_e_os_modulos_sem_nome_email_nem_os_tres_numeros` passou; `accountEvent.browser.mjs:90-93` passou |
| 4 | Critério 2: sem dado ou com erro mostra "—" e a mensagem atual | OK | `AccountAttendance.jsx:46-47` (mesmos textos de antes: `attendanceError` e "Carregando frequência..."); `Dashboard.jsx:1390`; navegador → `PASS: 2: carregando mostra "—" e "Carregando frequência..."; depois, o dado` e `PASS: 2: com erro, "—" na faixa e no cabeçalho, e a mensagem da API na carteira` |
| 5 | Critério 3: cabeçalho "N% de frequência" ou "—" | OK | `src/utils/accountSummary.js:58-61`; `resumo_de_frequencia_com_dado_mostra_o_percentual` e `resumo_de_frequencia_sem_dado_ou_nulo_e_um_travessao` passaram; navegador → `PASS: 3: cabeçalho "87% de frequência"; sem a seção Área e perfis` e `PASS: 3: sem percentual, "—" no cabeçalho e na Frequência da faixa` |
| 6 | Critério 3: Área e perfis não aparece em evento | OK | `Dashboard.jsx:1387-1432` (`renderContaEvento` sem a seção); `conta_de_evento_nao_tem_a_secao_area_e_perfis` passou; `accountEvent.browser.mjs:100-102` (nem a seção nem pedido a `/preferences`) |
| 7 | Critério 4: cores vêm do evento | OK | `account.css:13, 122, 267-273, 292` (`var(--lms-navy)`); navegador com evento de cor `#5B2A86` → nome, números, cabeçalho, módulo, botão e foco em `rgb(91, 42, 134)` nas duas larguras; `css_da_conta_usa_a_cor_do_ambiente_e_nao_o_azul_fixo` passou |
| 8 | Critério 4: texto de pelo menos 15 px | OK | navegador (medido no DOM, com as três seções abertas) → `texto >= 15px` em 1280 e 500; `css_da_secao_nao_tem_texto_abaixo_de_15px` passou sobre `account.css` |
| 9 | Critério 4: sem rolagem horizontal em 1280 e 500 px | OK | navegador → `PASS: 4: em 1280px ... sem rolagem horizontal` e `PASS: 4: em 500px ...`; capturas das duas larguras conferidas a olho (em 500 os números descem para baixo do perfil, partes dentro do cartão) |
| 10 | Critério 5: lint | OK | `npm run lint` → `0 errors, 6 warnings` (os antigos de `App.jsx` e `AdminPage.jsx`), saída 0 |
| 11 | Critério 5: testes da Conta em `tests/frontend/` | OK | `node --test tests/frontend/accountEvent.test.mjs tests/frontend/accountSummary.test.mjs tests/frontend/accountPreferences.test.mjs` → `tests 32 · pass 32 · fail 0` |
| 12 | Critério 5: build | OK | `npm run build` → `✓ built in 1.04s`, saída 0; `127.0.0.1:8000` em 0 arquivos de `dist/assets/*.js`, `api.iaclube.help` em 1 |
| 13 | Retorno: acordeão por clique, Enter e Espaço; trocar senha chega à API a partir do evento | OK | navegador → `clique, Enter e Espaço abrem e fecham` e `PASS: 1: POST /auth/change-password a partir do acordeão do evento` (corpo conferido em `accountEvent.browser.mjs:204-207`) |
| 14 | Retorno: testes defasados acertados e regressão dos vizinhos | OK | `accountPreferences.test.mjs` sem `conta_de_evento_continua_com_os_cartoes_antigos...`; `accountAccordion.browser.mjs` sem o bloco 5; `accountAccordion.browser.mjs` → 7 `PASS`, `accountPreferences.browser.mjs` → 7 `PASS`, `homeEvento.browser.mjs` → saída 0 (`87% Frequência` mantido); suíte `node --test tests/frontend/*.test.mjs` → `tests 504 · pass 503 · fail 1`, a falha sendo `EBUSY`/`EPERM` no cache do Vite em arquivo diferente a cada rodada (`trackDetail`, `restrictedCards`), cada um passando sozinho (23/23 e 13/13) |
| 15 | Escopo: nada em `backend/`, `public/`, `AttendanceTable.jsx`, `src/styles/`; Conta do IAClube igual à da Fase 01 | OK | `git diff --stat -- backend public src/components/AttendanceTable.jsx src/styles` vazio; `renderContaIAClube` idêntica à conferida na Fase 01; `AccountProfileStrip.jsx:14-23` sem `stats` gera o mesmo HTML; `Dashboard.jsx` segue com CRLF (`file`) |
| 16 | Documentação de código: cabeçalho e JSDoc no que foi tocado | OK | `AccountAttendance.jsx:1-2, 5, 20, 23, 30, 36-44`; `AccountProfileStrip.jsx:1-13`; `accountSummary.js:34-42, 53-57`; `account.css:1-5, 59, 210, 301, 310`; `Dashboard.jsx` (comentários de `renderContaEvento` e `renderConta`); sem TODO, stub nem código comentado |
| 17 | Caixa de cada parte de 94 para 124 px e coluna do percentual de 48 para 56 px | NÃO PEDIDO | `account.css:193, 213`; consequência do texto em 15 px, declarada no Retorno; partes, cores e percentuais não mudam |
| 18 | Carteira de evento real, com muitos módulos ou módulo com muitas partes | NÃO VERIFICÁVEL | só há a resposta simulada (3 módulos, 2 partes cada); `flex-wrap` em `account.css:204-208` lido, não medido em caso grande (o Retorno também declara) |

## Falhas e lacunas
- Nenhuma falha.
- A premissa cita `accountCard` e `sectionTitle` de `src/styles/`; a fase usa as classes de `account.css` (cartões brancos), como a Fase 01 já aprovada. `accountCard` ficou sem uso em `src/styles/theme.js:215` (fora do escopo desta fase; limpeza futura).
- Nome e e-mail da faixa vêm de `selectedStudent`; o cabeçalho antigo preferia `attendance.student`. Declarado no Retorno; só difere se a API devolver nome diferente do da sessão.
- Contraste baixo do cinza `#9AA8BA` ("Não aferida") e do verde `#63bf7f` sobre fundo claro em 15 px: cores mantidas por exigência do critério 2; fica para o design.
- Avatar amarelo `#f6c149` é fixo (igual ao IAClube e à prévia), não segue a cor do evento; os demais elementos seguem.

## Não verificado
- Larguras intermediárias (1024, 768 px): o pedido só exige 1280 e 500.
- Excluir conta a partir do acordeão do evento: mesmo componente e função do IAClube (coberto em `accountAccordion.browser.mjs`); em evento só conferida a abertura da seção.
- Aceite visual do dono para a versão evento do C6 (premissa 🤖 do plano): aparência provisória até ele ver.
- Regressão completa de navegador (`tools/run_regressions.py`): rodaram só `accountEvent`, `accountAccordion`, `accountPreferences` e `homeEvento`.
