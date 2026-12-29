# Verificação · Bloco 23 · Fase 14

Veredito: APROVADO COM RESSALVAS
Contagem: OK 13 · FALHA 0 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 0

"E2E" abaixo é um roteiro próprio desta verificação: cópia do projeto fora do repositório, API real com SQLite temporário, Vite, Google Chrome e publicação SCORM em modo local.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: capítulos, trilhas e ferramenta salvos reaparecem ao reabrir a janela | OK | E2E: adicionar, renomear, subir e remover capítulo, ferramenta `Claude` e trilha sem curso; após salvar e recarregar a página, a janela e a edição mostram `['Cap B', 'Cap A renomeado']`, `claude` e `Trilha Vazia`. `Vincular` acrescentou a segunda trilha e o cartão da lista passou a mostrar as duas. `test_course_content.py:72` |
| 2 | Critério 2: cargo que não edita curso recebe 403 nas rotas novas (teste) | OK | `test_course_content.py:224`, `:241`, `:248` passaram; a escrita exige `admin_write` e o alcance (`routes/courses.py:632`, `:648`); a varredura `admin_writes` de `test_role_views.py` pega a rota nova. E2E: consulta com o lápis desligado e sem `Vincular` |
| 3 | Critério 3: contagem de inscritos e concluintes bate com um cenário de teste | OK | `test_course_content.py:186` passou (3 e 1). Cenário próprio no E2E, com repetição, matrícula cancelada e conta desativada: a tela mostrou `3 inscritos` e `2 concluíram`, como esperado. Regra em `routes/courses.py:514-532`, igual à de `journey.py:15` |
| 4 | Critério 4: `unittest discover` passa em `backend/` | OK | `../.venv-c001/bin/python -m unittest discover -s tests -v` → `Ran 791 tests ... OK` |
| 5 | Critério 5: testes revistos; `node --test`, lint e build passam | OK | arquivo a arquivo: 53 arquivos, 611 passam, 0 falham · `npm run lint`: 0 erros, 5 avisos · build (saída fora do repositório): ok, sem `127.0.0.1:8000` e com `api.iaclube.help` |
| 6 | Rotas `GET /courses/tools`, `GET /courses/{code}/panel` e `PUT /courses/{code}/content`, tudo ou nada; 16 testes novos | OK | `routes/courses.py:485`, `:496`, `:629`; `schemas.py:184`; 16 testes em `test_course_content.py`, inclusive o de recusa sem gravar nada |
| 7 | Ferramenta gravada também em `Course.tool`; texto antigo mantido ao salvar outra coisa | OK | `routes/courses.py:566`; E2E: opção `Manter o texto atual: Ferramenta Velha` e texto preservado após mudar a carga horária |
| 8 | Trilha marcada: o curso entra no fim; vínculo com trilha arquivada não é tocado | OK | `routes/courses.py:587`; testes de ordem, de vínculo sem posição e de trilha arquivada passaram |
| 9 | `Novo curso` exige carga horária ou capítulos só ao criar, e grava capítulos, ferramenta e trilhas depois do pacote | OK | E2E com upload real em modo local: os dois avisos do pedido apareceram; `POST /courses/upload` 200 e `PUT .../content` 200; tudo reapareceu após recarregar. Curso antigo sem capítulo salvou normalmente |
| 10 | Delegado altera trilha no curso; arquivo SCORM continua só com o mestre | OK | E2E: delegado com o lápis ligado, busca de trilha presente e sem `+ Novo curso` |
| 11 | Janela em 375 px sem sobra lateral | OK | E2E: ficha e edição sem contêiner com rolagem horizontal; documento com 375 px |
| 12 | Testes de navegador do admin passam em cópias com `channel: 'chrome'` | OK | os 10 citados saíram com código 0; `courseCode`: 13 cenários aprovados |
| 13 | Escopo, fim de linha e documentação de código | OK | arquivos alterados na fase dentro do escopo; `AdminPage.jsx` todo em CRLF (1147/1147); dock e `public/` intactos; docstrings e cabeçalhos no que foi criado |
| 14 | Testes de navegador no Edge | NÃO VERIFICÁVEL | os `*.browser.mjs` fixam `msedge` e não há Edge nesta máquina |
| 15 | Publicação do `Novo curso` por FTP real | NÃO VERIFICÁVEL | só o modo local foi exercitado; nada foi enviado a servidor |

## Falhas e lacunas
- Nenhuma falha.
- Ressalva declarada no Retorno e confirmada (`CourseFields.jsx`): com ferramentas no catálogo, não dá mais para digitar um nome livre, só escolher. O pedido manda escolher na janela; o campo livre continua com o catálogo vazio.

## Não verificado
- Edge e publicação por FTP real (itens 14 e 15).
- Aviso de falha parcial no `Novo curso` (pacote publicado, conteúdo recusado): conferido só no código (`AdminPage.jsx:482-487`).
- Publicação pede deploy da API e upload do frontend. VPS: ver Bloco X.
