# Verificação · Bloco 23 · Fase 22

Veredito: APROVADO COM RESSALVAS
Contagem: OK 11 · FALHA 0 · NÃO VERIFICÁVEL 1 · NÃO PEDIDO 0

Resumo: os 5 critérios passaram; não há painel lateral e as remoções não deixaram chamada órfã. Ressalvas: sem teste no Edge (só Chrome, com fixtures) e o `git diff --stat` do critério 4 mistura o backend de fases anteriores sem commit.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: sem componente, estilo ou teste de painel lateral; nada abre de lado | OK | `grep -rniE 'gaveta\|drawer\|translateX\|slide' src tests`: só `translateX` em `EnvironmentSwitcher.css`, `AdminDock.css`, `LoginPage.css` e `EnvironmentChooser.css` (animação e centralização fora do painel). Script próprio no Chrome, 1280 e 375 px: ficha de aluno, ficha de evento e janela do curso com margens iguais dos dois lados, nenhum elemento alto encostado em um lado só, sem erro de página |
| 2 | Critério 2: sem vestígios do v2 | OK | `grep -rniE 'pareador\|parear\|restaurar evento\|simulado\|permiss(õ\|o)es admin' src` vazio. Os achados vizinhos são outra coisa: "Restaurar o padrão" (`RuleEmail.jsx:194`) e "Ligar a regra" (`RuleLayer.jsx:35`) |
| 3 | Critério 3: duas tabelas, com prova por remoção | OK | Retorno traz "Removido" e "Mantido"; provas reconferidas nos itens 6 a 8 |
| 4 | Critério 4: backend, `Acessos e perfis`, dock e `public/scorm/` intactos | OK | Depois das 20:00 só mudaram `AdminBadge.jsx`, `AdminStat.jsx`, `admin.css`, `adminHome.js` e `adminShell.test.mjs` em código; `public/` e dock sem diff contra `HEAD`; `AdminPage.jsx` não mudou. O `git diff --stat` mostra 18 arquivos de `backend/`, acumulados de fases anteriores |
| 5 | Critério 5: testes, lint, build e backend | OK | `node --test tests/frontend/*.test.mjs`: 644 passam, 0 falham; `npm run lint`: 0 erros, 5 avisos (`App.jsx`, `AdminPage.jsx`); build em pasta fora do repositório ok, com `api.iaclube.help` e sem `127.0.0.1:8000`; `unittest discover` em `backend/`: `Ran 873 tests` / `OK` |
| 6 | Removido: `onClick` do `AdminStat` e a regra `button.adm-stat` | OK | Os 11 usos de `<AdminStat` passam só `value` e `label`; no `painel_admin_v2.html` nenhum `.kpi` tem `onclick`; `adm-stat` segue com as três regras em `admin.css:370-395` |
| 7 | Removido: tons `risk` e `solid` do selo | OK | Todos os `tone` de `src/` são `ok`, `warn` ou `neutral` (inclusive `trackRules.js:9-11` e `AlunosTab.jsx:19-21`); nenhuma regra `--risk`/`--solid` sobrou; no desenho, `.pill.risk` só é usado na tabela de Pareadores (linha 1167) |
| 8 | Removido: `export` de `STALE_DAYS` e `countNeverAccessed` | OK | Só aparecem dentro de `src/utils/adminHome.js`; nada em `tests/` nem `backend/tests/` |
| 9 | Mantido e "backend: nada a listar" | OK | Varredura própria: `styles` do `AttendanceTable` nunca é passada; `CourseCard`, `ProgressCard`, `Sidebar`, `HomeCourseCard`, `CoursePlayer` e `scorm.js` sem importador; no escopo do painel não há outra sobra (exports sem uso externo são os listados; classes `adm-` sem texto literal são montadas em tempo de execução). As rotas do `AdminPage.jsx` de `aafe121` continuam chamadas |
| 10 | Documentação de código | OK | JSDoc de `AdminStat.jsx` e `AdminBadge.jsx` descreve só o que sobrou |
| 11 | Testes de navegador do painel | OK | 14 `*.browser.mjs` em cópias com `channel: 'chrome'`, todos saem com 0 (Vite próprio na porta 5197, encerrado) |
| 12 | Funcionamento no Edge | NÃO VERIFICÁVEL | Sem Edge nesta máquina |

## Falhas e lacunas

Nenhuma.

## Não verificado

- Edge: os testes de navegador rodaram só no Chrome, com API fictícia das fixtures.
- A comparação de `sha256` citada no Retorno não foi refeita (não há o retrato anterior à fase); o item 4 usa a data de modificação dos arquivos.
- Decisão do dono pendente, declarada no Retorno: remover ou não a prop `styles` do `AttendanceTable.jsx`.
