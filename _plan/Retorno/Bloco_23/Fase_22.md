# Retorno · Bloco 23 · Fase 22

Status: implementada

## O que foi feito

Não há gaveta nem painel lateral no modo admin. A varredura achou só sobras pequenas, todas removidas.

### Removido

| Arquivo | O que era | Como foi provado sem uso |
|---|---|---|
| `src/components/admin/AdminStat.jsx` | prop `onClick` e o ramo que fazia o número virar botão | nenhuma chamada passa `onClick` (leitura do JSX com `@babel/parser`; os usos estão em `InicioTab`, `AlunosTab`, `EventWindow` e `CourseWindow`); o desenho V4 não tem número clicável |
| `src/components/admin/admin.css` | regra `.adm button.adm-stat` | só servia ao ramo acima; não casou com nenhum elemento nos 14 testes de navegador |
| `src/components/admin/admin.css` e `AdminBadge.jsx` | tons `risk` e `solid` do selo (3 regras CSS e a descrição dos tons) | `rg 'adm-badge--(risk\|solid)' src tests` vazio; nenhum `tone` recebe `risk` nem `solid`; as regras não casaram nos testes de navegador; no desenho, a bolinha vermelha só aparece na tela Pareadores |
| `src/utils/adminHome.js` | `export` de `STALE_DAYS` e de `countNeverAccessed` (as duas continuam, usadas dentro do arquivo) | grafo de `import` de `src/` sem nenhum importador; `rg` em `tests/` e `backend/tests/` sem uso |
| `tests/frontend/adminShell.test.mjs` | asserção do `AdminStat` com `onClick` | cobria só o ramo removido |

Depois de remover: lint 0 erros, build ok, 644 testes de frontend e os 14 testes de navegador do painel passam (Início, ficha de aluno, ficha de evento e janela do curso entre eles).

### Mantido (por dúvida ou fora do escopo), para o dono decidir

| Arquivo | Por quê |
|---|---|
| `src/components/AttendanceTable.jsx`, prop `styles` | **sobra do painel antigo**: só o `AdminPage.jsx` antigo a passava; hoje nem `RolePage` nem `FrequenciaTab` passam. O componente é compartilhado e está fora de "Pode mexer" |
| `src/components/CourseCard.jsx`, `ProgressCard.jsx`, `Sidebar.jsx`, `home/HomeCourseCard.jsx`, `src/pages/CoursePlayer.jsx`, `src/scorm.js` | ninguém importa, mas não são do painel (telas do aluno ou código anterior ao bloco) |
| `src/utils/homeCourses.js`, `buildOtherEventModules` | só o teste usa; é da tela do aluno |
| `src/utils/accessSupport.js`, `confirmedStudentEvents` | o `export` não tem importador, mas é anterior ao bloco e o módulo também serve ao login |
| `RuleEmailForm`, `rosterFromView`, `rosterFromReport`, `countStaleSessions`, `coursesWithoutTrack`, `isoDate`, `groupByMonth`, `readBatch` | exportados só para teste; usados pelo próprio arquivo |
| `admin.css`, `.adm-funnel*` e `.adm-pick-none` | não casaram nos testes de navegador (faltam dados nas fixtures), mas o JSX os usa (`CourseFields.jsx`, `AdminPick.jsx`) |
| `admin.css`, `.admin-table-wrap` e `.admin-collapse`; estilos inline do `AdminPage.jsx` | usados pela aba `Acessos e perfis` e pela seção `Cargos`, que não se mexe |
| `EventFormWindow.jsx`, campo `Ícone` | função que o painel já tinha; não é o bloco `Ícone e Header da plataforma do evento` do v2 |
| `translateX` em `AdminDock.css`, `EnvironmentSwitcher.css`, `LoginPage.css`, `EnvironmentChooser.css` | centralização e animação em telas do aluno e na dock, nenhum é painel lateral |
| `output/`, `tmp/`, `areas.json`, `trails.json`, `courses_merge.json`, `NEXT.md`, `zLimpar.md` na raiz | arquivos rastreados que não vieram das fases do painel (nenhum commit do bloco fora de `_plan/`, `src/`, `tests/`, `backend/` e `.claude/` os adiciona) |
| `docs/RISE360_PROGRESSO.md` (ainda não rastreado) | criado durante o bloco, mas é documentação técnica citada por `backend/chapter_retention.py`, não rascunho |

Backend: nada a listar de rota abandonada. Toda rota que o `AdminPage.jsx` de antes do bloco chamava continua sendo chamada pelo front atual.

## Documentação de código (se `etapas.documentar_codigo`)

- JSDoc de `AdminStat.jsx` e `AdminBadge.jsx` ajustado ao que sobrou · exceções: nenhuma (nenhuma função nova)

## Bateria de testes

Navegador: Google Chrome, em cópias dos `*.browser.mjs` com `channel: 'chrome'` (não há Edge), com Vite próprio na porta 5199, encerrado no fim (5173 e 8000 não estavam no ar). Os testes usam fixtures com API fictícia.

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | Sem painel lateral | passou, com ressalva na busca | `rg -i 'gaveta\|drawer\|translateX\|slide' src tests` → só `translateX` em 4 CSS de telas do aluno e da dock (ver "Mantido"), nada de `gaveta`, `drawer` ou `slide`; script que abre ficha de aluno, ficha de evento e janela do curso em 1280 e 375 px → as três centralizadas (margens iguais), nenhum elemento fixo de altura cheia encostado só na direita |
| 2 | Sem vestígios do v2 | passou | `rg -i 'Pareador\|Parear\|Restaurar evento\|simulado\|Permiss(õ\|o)es admin' src` → nada |
| 3 | Duas tabelas com prova | passou | tabelas acima |
| 4 | Backend, aba `Acessos e perfis`, dock e `public/scorm/` intactos | passou, mas não pelo `git diff --stat` | o `git diff --stat` inclui o backend das fases anteriores, ainda sem commit; comparação de `sha256` de todos os arquivos antes e depois → desta fase só `AdminBadge.jsx`, `AdminStat.jsx`, `admin.css`, `adminHome.js`, `adminShell.test.mjs` (mais este Retorno). `AdminPage.jsx` não mudou |
| 5 | Testes, lint, build e backend | passou | `node --test tests/frontend/*.test.mjs` → 644 ok, 0 falhas; `npm run lint` → 0 erros, 5 avisos (os mesmos de antes); `npm run build` (saída fora do repositório) → ok, sem `127.0.0.1:8000`; `python -m unittest discover -s tests -v` em `backend/` → 873 OK |

## Pendências / dúvidas

- Decidir se a prop `styles` do `AttendanceTable.jsx` sai (fora do escopo desta fase).
- Testes de navegador não rodados no Edge.
- Durante a execução, `NEXT.md`, `_plan/painel.csv`, `_plan/fila.csv` e um relatório de pendências em `_plan/` mudaram por fora desta fase; não foram tocados aqui.
