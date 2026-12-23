# Verificação · Bloco 07 · Fase 00

Veredito: APROVADO COM RESSALVAS
Contagem: OK 20 · FALHA 3 · NÃO VERIFICÁVEL 3 · NÃO PEDIDO 0

Os 5 critérios de aceite passam. As 3 FALHAS são erros pontuais de número no relatório, fora dos critérios, e não mudam as conclusões nem a seção 3.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: três seções, achados com arquivo e linha | OK | Retorno, seções 1 a 3. As linhas 1.24 e 1.26 citam só o arquivo |
| 2 | Critério 2: inventário completo, com elementos fixos e campos de `GET /events` | OK | `events.py:169-180`, `event_utils.py:41-57`; `grep position fixed/sticky/zIndex src` bate com 1.17 a 1.21 (nenhum `sticky`); `Dashboard.jsx:1053` (rodapé fora do contêiner) |
| 3 | Critério 3: larguras em 4 resoluções e onde o limite some | OK | `main.jsx:1-4` não importa `index.css`; `Dashboard.jsx:923-931`, `App.jsx:920`; 2560 - 16 - 64 = 2480, como na captura `localhost_5173_ (1).png`; admin 1224 = 1280 - 16 - 40 (`AdminPage.jsx:2634`) |
| 4 | Critério 4: seção 3 por fase, fases novas, riscos, perguntas com recomendação | OK | Retorno, seção 3 (Fases 02, 03 e 04, 3 fases novas, 4 riscos, P1 a P3) |
| 5 | Critério 5: sem alteração em `src/`, `public/`, `backend/`, bancos, `Fase_NN.md` | OK | `git status --porcelain -uall`: só `_plan/painel.csv` e o Retorno (bancos ignorados pelo git não aparecem nele) |
| 6 | Bloco admin, erro e lógica da troca (1.1 a 1.4) | OK | `Dashboard.jsx:948-1001`, `212-229`; `App.jsx:391-399`, `929` |
| 7 | `switchEvent`, `environmentSwitcher`, `loginTheme` servem; plataforma usa `#152A47` (1.5, 1.7) | OK | `switchEvent.js:13,37,74`; `environmentSwitcher.js:45-47`; `loginTheme.js:5` |
| 8 | Linhas de `environmentIconSrc` = 97-100 (1.6) | FALHA | A função está em `environmentChooser.js:101-104` |
| 9 | Admin, variáveis de tema, tokens e CSS base (1.10 a 1.13, 1.35) | OK | `App.jsx:71`, `110-116`; `auth.py:501,573`; `theme.js:2-3`; nenhum import de `index.css`/`App.css` |
| 10 | Testes que o bloco toca (1.22 a 1.26) | OK | `switchEvent.browser.mjs:25-103`, `appHistory.browser.mjs:22-83`, `dashboardTrilhas.test.mjs:66` |
| 11 | Linha de base: 167 de 167 testes | OK | `node --test tests/frontend/*.test.mjs`: pass 167, fail 0 |
| 12 | A1: botão, capa e filtro selecionado invisíveis sem as variáveis | OK | Refeito no Edge sem janela: `.catalog-button` e `.catalog-dd.on .catalog-dd-trigger` com fundo `rgba(0,0,0,0)` e letra branca; `.catalog-cover` sem imagem. A captura do dono mostra cartões sem botão |
| 13 | A1: `catalog.css` usa as variáveis sem reserva "em 31 linhas" | FALHA | São 25 linhas (26 ocorrências), da 22 à 459. As 31 linhas incluem `var(--lms-font)` |
| 14 | A1: nenhum padrão em `src/` nem no `dist/` local; home, cabeçalho e conta usam reserva | OK | `grep` em `src` e `dist/assets`: só `App.jsx:113-114` define; todo uso sem reserva está em `catalog.css` |
| 15 | A2: `index.css` nunca importado desde `5fa4590` | OK | `git show 5fa4590:src/main.jsx`; `git log -S"index.css"` sem resultado |
| 16 | Cartões da aba Conta limitados a 420 px (tabela de larguras) | FALHA | `theme.js:323-331`: `maxWidth: 420` com `padding: 24` e sem `box-sizing` global; a largura externa chega a 468 px |
| 17 | Protótipo limita o conteúdo a 1376 px; cabeçalho 109,45 px e abas 20,15 px | OK | `modo-admin.html:30,296,300`; captura do protótipo em 2560: conteúdo de x=592 a x=1968 |
| 18 | Itens 2.2 a 2.11 (margem, logo, abas, grade, fundo, Conta) | OK | `modo-admin.html:23,73-75`; `theme.js:106-128`; `homeCourses.js`, `homeEvent.js`; `catalog.css:38-55`; `Dashboard.jsx:923-926` |
| 19 | Contagem de `fontSize` abaixo de 15 px | OK | Script próprio sobre `src/`: mesmos arquivos, quantidades, linhas e valores |
| 20 | Medidas do dock B8 | OK | `modo-admin.html:238-287` |
| 21 | Impacto nas fases apoiado nas fases atuais | OK | `Fase_02.md:13,16`, `Fase_03.md:16,39`, `Fase_04.md:11-13` |
| 22 | Paginação, rodapé e menu colidem com o dock | OK | `Dashboard.jsx:1053`; `catalog.css:339-344` (z 30) |
| 23 | Passo do dono (larguras do `<nav>` e do `#root`, zoom, ambiente) | NÃO VERIFICÁVEL | Depende da tela do dono; está marcado como pendente |
| 24 | Situação de A1 no site publicado | NÃO VERIFICÁVEL | `lms.iaclube.help` não acessado; o relatório diz o mesmo |
| 25 | Falha intermitente de `environmentSwitcher.test.mjs` | NÃO VERIFICÁVEL | Não se repetiu na única rodada desta verificação |

## Falhas e lacunas
- Item 8: linhas de `environmentIconSrc` erradas. Também há deslocamento de uma linha em 1.5 (`13-21` e `37-63`) e em 2.9 (`theme.js:7`).
- Item 13: "31 linhas" deveria ser 25.
- Item 16: os cartões da Conta medem até 468 px, não 420.

## Não verificado
- Medição na tela ultra-wide: depende do dono.
- Site publicado: não acessado.
- `*.browser.mjs`: não há `playwright-core` em `node_modules`.
