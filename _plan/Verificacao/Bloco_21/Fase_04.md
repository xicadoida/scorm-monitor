# Verificação · Bloco 21 · Fase 04

Veredito: APROVADO
Contagem: OK 12 · FALHA 0 · NÃO VERIFICÁVEL 0 · NÃO PEDIDO 0

"E2E" abaixo é um roteiro próprio desta verificação: Google Chrome, build do frontend em pasta temporária, API real (`main:app`) com login real, SQLite temporário e publicação em modo local (sem FTP).

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: `Baixar SCORM` para o mestre em cada lugar com `Trocar SCORM`, e para nenhum outro cargo | OK | Os dois lugares do código: `CourseWindow.jsx:100-105` (usado em `:208` e `:278`) e `AttendanceForms.jsx:183-185`. E2E: mestre com 1 `Trocar` e 1 `Baixar` no curso, em `Editar curso` e na aula; delegado, administrador de evento e misto com 0 e 0 nos três; consulta com 0 e 0 no curso, sem edição de curso nem de aula |
| 2 | Critério 2: salva `{course_code}.zip`; desabilitado com `Baixando…` | OK | E2E: `C1.zip` com `imsmanifest.xml` e `midia/a.txt`, sem o marcador de publicação, pelos três botões; com a resposta retida, botão desabilitado, também em edição, ao reabrir a janela e na aula do mesmo curso; clique forçado não gerou segundo pedido; reabilitado ao terminar; outro curso continua livre |
| 3 | Critério 3: 404, 409, 503 e falha de rede mostram mensagem e reabilitam | OK | E2E com respostas reais da API (404, 409, 503 no log do Uvicorn) e rede abortada no curso e na aula: um aviso com o `detail` ou "Não foi possível conectar ao servidor.", nenhum arquivo, botão reabilitado |
| 4 | Critério 4: lint, testes do frontend e build | OK | `npm run lint`: 0 erros, 5 avisos; `node --test tests/frontend/*.test.mjs`: 652 de 652; `vite build` (saída fora do repo): ok, com `https://api.iaclube.help` e sem `127.0.0.1:8000` |
| 5 | Chamada autenticada no padrão do arquivo, código com `encodeURIComponent` | OK | `courseDownload.js:28`; `AdminPage.jsx:553-561` usa o `fetch` global, que `main.jsx` autentica; E2E: pedidos com `Authorization: Bearer` |
| 6 | Download em andamento vale mesmo se a janela fechar e reabrir | OK | `AdminPage.jsx:276` e `:563`; E2E do item 2 |
| 7 | CRLF de `AdminPage.jsx` preservado | OK | 1195 de 1195 linhas com CR; o diff tem só as linhas da fase |
| 8 | Testes novos: `courseDownload.test.mjs`, casos de Cursos e Frequência, contagem em `adminRoles.browser.mjs` | OK | Arquivos conferidos no diff; passam dentro dos 652; `adminRoles.browser.mjs:69` e `:95` |
| 9 | `adminRoles.browser.mjs` 14 PASS e `adminFrequencia.browser.mjs` 9 PASS | OK | Cópias fora do repo com `channel: 'chrome'`: 14 e 9; os outros 8 `admin*.browser.mjs` também saíram com código 0 |
| 10 | `test_course_package.py`: 15 OK | OK | `python -m unittest discover -s tests -p 'test_course_package.py'`: 15 testes, OK |
| 11 | Documentação de código | OK | Docstrings em `saveBlob`, `downloadCoursePackage` e `DownloadFileButton`; cabeçalho em `courseDownload.js`; JSDoc de `CourseWindow`, `LessonWindow` e `CursosTab` atualizado |
| 12 | Arquivos mexidos fora da lista "Pode mexer" (`CourseFields`, `CourseWindow`, `AttendanceForms`, `CursosTab`) | OK | Cobertos pela premissa "o botão vai onde o `Trocar SCORM` estiver"; mesma tela do painel; o relatório declara. A fase não mexeu em `backend/` (o diff de lá é a rota da Fase 03) |

## Falhas e lacunas
- Nenhuma falha em critério de aceite.
- Menor, só por leitura do código (não executado): sair do painel durante um download desmonta `AdminPage` (`App.jsx:966`); ao voltar, o botão aparece habilitado e aceita um segundo pedido.
- Menor: o comentário em `src/utils/roles.js:22` diz que `courseFiles` é "cadastrar curso e trocar o arquivo SCORM"; agora também controla o download.

## Não verificado
- Download com o pacote no FTP de produção: o E2E usou o modo local.
- Navegadores além do Chrome (Edge, Firefox, Safari).
- Pacote grande: o `.zip` passa inteiro pela memória do navegador, como o relatório avisa.
- O "644 de 644 antes da fase" do relatório.
