# Verificação · Bloco 27 · Fase 04

Veredito: APROVADO COM RESSALVAS
Contagem: OK 19 · FALHA 0 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 0

Os 5 critérios passam e as 12 correções foram confirmadas. Ressalvas: não há Edge nesta máquina e não dá para comprovar que as linhas das ondas 1 a 3 ficaram byte a byte iguais.

Linux; Google Chrome. Os testes de navegador e as reversões rodaram numa cópia do projeto fora do repositório (só o canal `msedge` trocado por `chrome`), com Vite próprio na porta 5399, já encerrado. `git status`, `local-dev.db` e `dist/index.html` iguais antes e depois das execuções.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: uma linha para cada ressalva dos blocos da onda, com `Situação` | OK | cruzei Retorno e Verificacao do Bloco 23 (fases 00 a 09) com o CSV: cada ressalva e pendência tem linha, as repetidas juntas; a Fase 00 não tem ressalva; 80 linhas, todas com `Situação` válida |
| 2 | Critério 2: `corrigida` e `já resolvida` com arquivo, teste ou comando | OK | 30 linhas, nenhuma sem `Evidência`; as 12 `corrigida` conferidas nos itens 7 a 14; as 18 `já resolvida` conferidas no código, no veredito citado (`Verificacao/Bloco_23/Fase_06.md:12`) ou no registro de commits |
| 3 | Critério 3: `precisa de você` com recomendação em uma frase | OK | 23 linhas, lidas por script: nenhuma vazia, nenhuma com mais de uma frase |
| 4 | Critério 4: testes do backend e do frontend, lint e build | OK | backend `Ran 983 tests ... OK`; `node --test tests/frontend/*.test.mjs` 737/737; `npm run lint` 0 erros, 4 avisos; `vite build` fora do repositório ok, com `api.iaclube.help` e sem `127.0.0.1:8000` |
| 5 | Critério 5: nada fora do escopo; nenhuma correção sem ressalva | OK | 26 arquivos alterados depois do veredito da onda 3 (pela data de modificação) em `src/`, `backend/` e `tests/`, mais o CSV e o Retorno; cada mudança casa com uma ressalva; nada em `public/scorm/`, migrações, `.env*` ou `.htaccess` |
| 6 | CSV: 80 linhas, 12/18/23/24/3, 7 colunas | OK | `csv.reader` deu as mesmas contagens; BOM presente; 313 linhas no total = 233 das ondas 1 a 3 + 80 |
| 7 | Evento sem endereço não colide com outro sem endereço | OK | `backend/routes/events.py:333-338`; `EventAddressTests` falha sem a correção |
| 8 | Data da aula nula apaga, ausente mantém, com presença responde 409 | OK | `backend/routes/attendance.py:418-427`; `LessonDateTests` (2 testes) falha sem a correção; `LessonWindow` envia a data gravada quando não muda (`AttendanceForms.jsx:105,127`) |
| 9 | Carga horária nula apaga; CRLF mantido | OK | `backend/routes/courses.py:1084-1086`; `CourseHoursTests` falha sem a correção; 1186 de 1186 linhas com CR |
| 10 | `Esc` fecha só o balão, o menu ou a lista | OK | `InfoHint.jsx`, `CourseComments.jsx`, `AdminPick.jsx`; `adminEventos`, `follow` e `adminAlunos` `.browser.mjs` falham sem cada correção |
| 11 | Foco volta a `Adicionar em lote` nas três janelas | OK | `NewStudentWindow.jsx`, `NewCourseWindow.jsx`, `TrackFormWindow.jsx` (`autoFocus={leftPaste}`); `adminAlunos`, `courseCode` e `adminTrilhas` falham sem cada correção |
| 12 | Selo de arquivado a quem não edita; curso arquivado sem `Sem trilha` | OK | `EventWindow.jsx:147-155`, `CursosTab.jsx:111-114`; o teste de componente e `courseCode.browser.mjs` falham sem a correção |
| 13 | Cartão da turma conta todos os alunos que a API devolve | OK | `TurmasTab.jsx` `countLabel`; a API já limita pelo alcance (`classes.py:25-35`); `adminTurmas.browser.mjs` (`role=mixed`) falha sem a correção |
| 14 | Resultado de trilha da busca aponta para Trilhas; `AdminPage.jsx` em CRLF | OK | `src/utils/adminHome.js` `searchPanel`, `AdminPage.jsx` `onChoose`; `adminHome.test.mjs` falha sem a correção; 871 de 871 linhas com CR |
| 15 | Navegador: 46 arquivos, 44 passam; `scormGateway` e `scormIsolation` pedem argumentos | OK | 44 passam na cópia com Chrome (`rise360Progress` com `public/scorm` ligado à cópia); os outros dois não foram executados com argumentos |
| 16 | `npm audit` acusa 2 moderadas; o filtro do pop-up do aluno não trata `Esc` | OK | `npm audit`: `minimatch` e `semver`; sem `Escape` em `CourseDetailComments.jsx` (só leitura do código) |
| 17 | `já resolvida` de 375 px (Frequência e Acessos, Bloco 23 Fase 01) | OK | o teste citado só compara com a borda direita da área, não com o elemento pai; medi à parte em 375 px, nas duas abas (tela inicial de cada uma, mestre): nenhum elemento passa do pai |
| 18 | Sem migração nem dependência nova; handoff diz backend e frontend | OK | `git diff` sem `migrate_*`, `package*.json` ou `requirements*`; Retorno cita VPS (ver Bloco X) e upload de `dist/` |
| 19 | Motivo comentado nos trechos alterados | OK | comentários nos trechos de `events.py`, `attendance.py`, `courses.py`, `InfoHint.jsx`, `CourseComments.jsx`, `AdminPick.jsx`, nas três janelas, `CursosTab.jsx` e `TurmasTab.jsx`; a condição do selo em `EventWindow.jsx` se explica sozinha |
| 20 | Telas no Edge | NÃO VERIFICÁVEL | não há Edge nesta máquina |
| 21 | Linhas das ondas 1 a 3 byte a byte iguais | NÃO VERIFICÁVEL | o CSV não está no git e não há cópia anterior; só as contagens batem (item 6) |

## Falhas e lacunas
- Nenhuma falha.

## Não verificado
- Edge, aparelho real e API de produção.
- Igualdade byte a byte das linhas anteriores do `ressalvas.csv`.
