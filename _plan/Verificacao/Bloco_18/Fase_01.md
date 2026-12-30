# Verificação · Bloco 18 · Fase 01

Veredito: APROVADO COM RESSALVAS
Contagem: OK 12 · FALHA 0 · NÃO VERIFICÁVEL 1 · NÃO PEDIDO 0

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: amostras `quiz_aprovado` e `todas_sem_quiz` com `suspend_data`, `lesson_status` e nota | OK | `amostras.json:87` e `:96`; lidas com `chapter_retention._unpack`: `p=100` nas duas, `passed`, `score_raw` vazio. Quiz com `c:1, p:100, s:100, ps:80, qd:true` |
| 2 | Critério 2: documento responde as duas perguntas com os valores capturados | OK | `docs/RISE360_PROGRESSO.md:47` em diante; valores iguais aos da execução própria (itens 3, 5 e 6) |
| 3 | Critério 3: roteiro roda de novo e chega aos mesmos `p` e `lesson_status` | OK | `BROWSER_CHANNEL=chrome NODE_PATH=<pasta do playwright-core> node tests/frontend/rise360Progress.browser.mjs` → saída 0, `PASS: quiz_aprovado igual à amostra`, `PASS: todas_sem_quiz igual à amostra`. A comparação usa `assert.deepEqual` (`rise360Progress.browser.mjs:225`). Ver item 13 |
| 4 | Critério 4: backend passa e o diff não altera `src/`, rotas nem `public/scorm/` | OK | `python -m unittest discover -s tests` → `Ran 916 tests ... OK`; `git status --porcelain -- src backend public tests docs` lista só `amostras.json`, o documento e o roteiro novo |
| 5 | Valores intermediários: 83 com `incomplete` no `curso_006`; 14, 29, 43, 57, 71, 86, 100 no `curso_005`, `passed` só no último | OK | O roteiro não os imprime; cópia instrumentada (scratchpad) → `curso_006`: 17, 33, 50, 67, 83 `incomplete`, 100 `passed`; `curso_005`: 14 a 86 `incomplete`, 100 `passed` |
| 6 | Quiz aprovado entra em `p` e o pacote envia `passed`; curso sem quiz envia `passed` ao concluir | OK | Mesma execução: sequência de `cmi.core.lesson_status` gravada em cada pacote é `incomplete`, `passed` |
| 7 | A nota não chega ao LMS; o `passed` sai do percentual do curso | OK | Nenhuma chamada `LMSSetValue('cmi.core.score.raw')` nos dois pacotes; `scormcontent/index.html:113-116` (`quizId = null`, `completionPercentage = 100`, `passed-incomplete`) e `:472` (`totalProgress >= completionPercentage`) nos dois |
| 8 | Só duas amostras acrescentadas, antigas intactas, sem dado pessoal | OK | 12 primeiras iguais às do `HEAD`; textos presentes em `quiz_aprovado` são respostas das atividades digitadas pelo roteiro e ids do curso; `student_id` fictício `0` |
| 9 | Roteiro sem rede, sem banco e sem API; `RISE_PACKAGE` só imprime; `NODE_PATH` vale | OK | Cópia instrumentada: nenhum pedido abortado por outra origem; `RISE_PACKAGE=curso_005` → saída 0, `p=100`, `passed`; `git status` igual antes e depois das execuções |
| 10 | Documentação de código | OK | Cabeçalho em `rise360Progress.browser.mjs:1-6` e comentários de porquê; o arquivo não exporta nada |
| 11 | `npm run lint` sem erros, 4 avisos em `src/` | OK | `✖ 4 problems (0 errors, 4 warnings)` |
| 12 | Documento: as duas frases antigas sobre o quiz sem `c` foram ajustadas | OK | `git diff docs/RISE360_PROGRESSO.md`; nenhuma outra afirmação igual em `docs/`; `backend/chapter_retention.py:56` reconhece o quiz por `qd`/`ps` antes de olhar `c` |
| 13 | Comando do critério 3 exatamente como escrito, sem preparar o ambiente | NÃO VERIFICÁVEL | Para com `Error: Cannot find module 'playwright-core'`: o pacote não está no projeto nem nesta máquina em `node_modules`. O relatório avisa; `loginPage.browser.mjs:9` também depende do caminho |

## Falhas e lacunas
- Nenhuma falha em critério de aceite.
- `docs/RISE360_PROGRESSO.md:9` diz que as amostras "só têm marcas de andamento e o identificador do pacote (`cpv`)". Com `quiz_aprovado` isso deixou de ser exato: o `suspend_data` dele também guarda respostas das atividades (texto digitado e ids de alternativas). Não é dado pessoal. O relatório não menciona.
- `backend/chapter_retention.py:10` ainda diz que o Rise não marca o quiz como concluído; a amostra nova mostra `c:1` quando aprovado. Fora do escopo desta fase e já apontado no relatório.

## Não verificado
- O comando literal do critério 3 sem `NODE_PATH` ou caminho do `playwright-core` (item 13). A execução usou a cópia 1.62.1 já existente em `~/.cache/codex-runtimes/`; nada foi instalado.
- Pacote publicado para concluir pelo quiz e pacote SCORM 2004: fora do que a fase mediu.
- Há outras mudanças na árvore de trabalho (`_plan/`, `README.md`, `NEXT.md`, `CHANGELOG.md`), fora dos arquivos desta fase; a origem delas não foi conferida.
