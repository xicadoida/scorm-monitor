# Retorno · Bloco 18 · Fase 01

Status: implementada

## O que foi feito
- `tests/frontend/rise360Progress.browser.mjs` (novo): abre o pacote no Chrome sem janela com uma API SCORM 1.2 falsa, percorre as lições, aprova o quiz e compara `p`, nota do quiz, `lesson_status` e `score.raw` com as amostras. Os arquivos saem do disco e nenhum pedido vai à rede. `RISE_PACKAGE=<pasta>` mede outro pacote e só imprime.
- `backend/tests/fixtures/rise360/amostras.json`: amostras `quiz_aprovado` (`curso_006`) e `todas_sem_quiz` (`curso_005`), com as chaves extras `lesson_status` e `score_raw`.
- `docs/RISE360_PROGRESSO.md`: seção "Quando o curso chega a 100%", e ajuste das duas frases que diziam que o quiz nunca recebe `c`.

Respostas medidas:
- **Quiz aprovado entra em `p`:** sim. `curso_006` vai de 83 (cinco capítulos, `incomplete`) a 100; a lição do quiz fica `c:1, p:100, s:100, ps:80, qd:true`; envia `passed`.
- **Sem quiz, envia `passed`:** sim. `curso_005` passa por 14, 29, 43, 57, 71, 86, 100 e só no último envia `passed`.

## Documentação de código
- `tests/frontend/rise360Progress.browser.mjs`: cabeçalho e comentários de porquê · exceções: funções curtas de apoio com comentário de uma linha ou nenhum, no estilo dos outros `*.browser.mjs`.

## Estruturas de dados
- Estrutura: `backend/tests/fixtures/rise360/amostras.json` · Chaves: `nome`, `pacote`, `como`, `lesson_location`, `suspend_data`, e nas duas novas `lesson_status`, `score_raw` · Valores controlados: `lesson_status` é o `cmi.core.lesson_status` do SCORM 1.2; `score_raw` vazio quer dizer "o pacote não enviou" · Origem única de: o que os pacotes gravaram. `p` e a entrada do quiz não são repetidos em chave própria: saem do `suspend_data`.

## Bateria de testes (um item por linha do checklist)

`PW` = `/home/cadu/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core` (1.62.1, cópia já existente nesta máquina).

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | Amostras `quiz_aprovado` e `todas_sem_quiz` | passou | 18 linhas acrescentadas ao JSON, sem mudar as antigas; as duas com `suspend_data`, `lesson_status: "passed"`, `score_raw: ""` |
| 2 | Documento responde as duas perguntas | passou | seção "Quando o curso chega a 100%", com os valores |
| 3 | Roteiro roda de novo e chega aos mesmos `p` e `lesson_status` | passou, **com condição** | `BROWSER_CHANNEL=chrome PLAYWRIGHT_CORE=$PW/index.mjs node tests/frontend/rise360Progress.browser.mjs` → `PASS: quiz_aprovado igual à amostra`, `PASS: todas_sem_quiz igual à amostra`, saída 0. O comando **literal**, sem caminho, falha aqui com `Cannot find module 'playwright-core'`. Com um link temporário `node_modules/playwright-core -> $PW` (removido depois), o literal passou com as mesmas duas linhas `PASS` |
| 4 | Backend passa e o diff não toca `src/`, rotas nem `public/scorm/` | passou | em `backend/`: `../.venv-c001/bin/python -m unittest discover -s tests` → `Ran 916 tests ... OK`; `git status --short -- src backend public tests docs` → só os três arquivos desta fase |

Fumaça extra: `RISE_PACKAGE=curso_005 ... rise360Progress.browser.mjs $PW/index.mjs` → saída 0, `p=100`, `passed`. `npm run lint` → 0 erros, 4 avisos em `src/` (arquivos não tocados).

## Pendências / dúvidas
- **A nota não chega ao LMS.** Nenhum dos dois pacotes envia `cmi.core.score.raw`, nem o que tem quiz: o `scormcontent/index.html` declara `quizId = null`, e o `passed` sai de `p >= 100`. Quem precisar da nota só a tem em `suspend_data` (`s`). Pacote publicado para concluir pelo quiz não foi medido.
- **`playwright-core` não está no projeto** (nem em `package.json`, nem em `node_modules`). Para o item 3, passar o caminho (argumento ou `PLAYWRIGHT_CORE`) ou instalar o pacote. Não instalei nada.
- **Fora do escopo:** o comentário de `QUIZ_TITLE` em `backend/chapter_retention.py` diz que o Rise não marca o quiz como concluído; quando aprovado, marca (`c:1`). A conta do painel não muda, porque o quiz é reconhecido por `qd`/`ps` antes de olhar `c`.
- O roteiro só abre pacote SCORM 1.2 e depende dos nomes de classe CSS desta versão do Rise; `mat1` (2004) não entra.
