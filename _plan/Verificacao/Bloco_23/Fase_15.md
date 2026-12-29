# Verificação · Bloco 23 · Fase 15

Veredito: APROVADO COM RESSALVAS
Contagem: OK 14 · FALHA 0 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 0

"Sonda" abaixo é um roteiro próprio desta verificação, fora do repositório, com SQLite temporário ou API fictícia.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: curso e trilha por JSON ficam `pending` e não aparecem para aluno (teste) | OK | `test_catalog_batch.py:87` passou. Sonda com curso de evento e da plataforma: os dois alunos não os veem em listas, fichas, jornada nem matrículas, e a autoinscrição é recusada |
| 2 | Critério 2: `slug` ou `code` existente falha só aquele item (teste) | OK | `test_catalog_batch.py:176` e `:193` passaram. No navegador, `courseCode` e `adminTrilhas`: no lote de 2 o repetido é recusado, o outro é enviado e o existente não muda (ver ressalva b) |
| 3 | Critério 3: `Copiar modelo` é aceito pelo próprio leitor (teste) | OK | `batchJson.test.mjs:102` e `:113` passaram. Os testes de navegador colam o modelo exibido e enviam, nas duas janelas |
| 4 | Critério 4: `unittest discover` passa em `backend/` | OK | `../.venv-c001/bin/python -m unittest discover -s tests -v` → `Ran 800 tests`, `OK` |
| 5 | Critério 5: testes revistos; `node --test`, lint e build passam | OK | `node --test tests/frontend/*.test.mjs` → 620/620; `npm run lint` → 0 erros, 5 avisos; build (saída fora do repositório) ok, sem `127.0.0.1:8000` |
| 6 | `POST /courses/pending` só para o mestre, com a conversão do importador, sem `scorm_path`; trilha usa `POST /tracks` | OK | `routes/courses.py:305`, `routes/tracks.py:731`; `test_catalog_batch.py:209` (403 para os demais cargos) |
| 7 | Mesmas chaves de `courses_merge.json` e `trails.json` | OK | Sonda com os arquivos reais: 133 cursos e 54 trilhas lidos sem erro (ver ressalvas c e d) |
| 8 | `Adicionar em lote` nas duas janelas; um item preenche, vários viram páginas; erro diz item e chave | OK | `NewCourseWindow.jsx`, `TrackFormWindow.jsx`, `batchJson.js:217` e `:288`; `courseCode.browser.mjs` e `adminTrilhas.browser.mjs` passaram |
| 9 | Curso pendente recebe o SCORM depois e continua `pending` | OK | `test_pending_course_receives_the_scorm_file_later` passou (FTP simulado) |
| 10 | Corpos montados pelo frontend com os dois modelos são aceitos pela API | OK | Sonda: `POST /courses/pending` → 200 `pending`; `POST /tracks` → 200 `pending` |
| 11 | Janela com item de JSON sem sobra lateral em 1280, 500 e 375 px | OK | Sonda no Chrome, janela de curso: sobra 0 na página e no cartão, sem erro no console |
| 12 | Testes de navegador do admin passam no Chrome | OK | Cópias com `channel: 'chrome'` sobre o 5173 já no ar: os 10 roteiros saíram com código 0 |
| 13 | Documentação de código do que foi tocado | OK | Cabeçalhos e docstrings presentes nas funções, componentes e schemas novos; sem TODO |
| 14 | CRLF preservado e escopo respeitado | OK | `courses.py` 956/956 e `AdminPage.jsx` 1159/1159 linhas em CRLF; `public/` e a dock do aluno sem mudança |
| 15 | Testes de navegador no Edge, como estão no repositório | NÃO VERIFICÁVEL | Não há Edge nesta máquina |
| 16 | Envio do SCORM de um curso pendente ao FTP real | NÃO VERIFICÁVEL | O FTP padrão é o de produção; só o simulado foi exercitado |

## Falhas e lacunas
Nenhuma falha em critério de aceite. Ressalvas:

- a) Na janela `Novo curso`, escolher o .zip, abrir `Adicionar em lote` e voltar (`Esc` ou `Cancelar`) deixa o campo de arquivo vazio (no Chrome, `files.length` 0), mas `form.file` continua guardado e seria enviado sem aparecer na tela (`NewCourseWindow.jsx:112` e `:126`).
- b) Curso que já existe com o código igual ao `lms_slug` do arquivo, sem `source_key`, não é reconhecido: o item cria um segundo curso pendente. Reproduzido na sonda (`curso_ClaudeChatESS` e `claude-chat-essentials`). O importador casa também por `lms_slug` (`import_catalog_json.py:269`); em `courses_merge.json`, 69 dos 132 `lms_slug` diferem do `slug`.
- c) 28 dos 133 itens de `courses_merge.json` não têm capítulos: a janela recusa o envio até alguém digitar um (`courseRules.js:21`), embora a API os aceite.
- d) Item copiado dos arquivos reais mostra cerca de 10 avisos de chave ignorada, que em 375 px ocupam a primeira tela da janela.
- e) O painel não publica curso: o criado por JSON continua `pending` mesmo depois de receber o arquivo, e o cartão não mostra esse estado (também dito no Retorno).

## Não verificado
- Edge: não instalado (os `*.browser.mjs` usam `channel: 'msedge'` fixo).
- FTP real: não acionado, para não tocar em produção.
