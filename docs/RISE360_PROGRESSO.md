# Rise 360: como saber os capítulos concluídos

O que os pacotes Rise 360 do projeto gravam no SCORM e como o painel conta a retenção por capítulo. Medido em 29/12/2026; a conclusão do curso, em 30/12/2026.

## Como foi medido

Os pacotes de `public/scorm/` (só leitura) foram abertos no Chrome sem janela (playwright-core), com uma API SCORM falsa na página que registrava cada gravação. Sem banco e sem API do LMS. Pacotes usados: `curso_006` (SCORM 1.2, cinco capítulos e um quiz), `curso_005` (SCORM 1.2, sete capítulos) e `mat1` (SCORM 2004).

As amostras capturadas estão em `backend/tests/fixtures/rise360/amostras.json`. Elas têm marcas de andamento e o identificador do pacote (`cpv`); a `quiz_aprovado` guarda também as respostas das atividades, digitadas pelo próprio roteiro de medição (texto e identificadores de alternativas). Nenhum dado de pessoa.

## O que o pacote grava

| Momento | `suspend_data` | `lesson_location` |
|---|---|---|
| Abrir sem clicar em `Start course` | nada | nada |
| Começar, percorrer capítulos, responder o quiz | texto compactado, acumulado | `index.html#/lessons/<id da última lição>` |
| Reabrir com o que foi salvo | o mesmo conteúdo continua | idem |
| Fechar | nada novo (só `session_time` e `exit`) | nada novo |

`lesson_location` só diz onde a pessoa parou, não o que concluiu. A resposta está no `suspend_data`.

### Formato

```json
{"v":2,"d":[123,34,112,114,111,103,114,101,115,115,34,58,256, ...],"cpv":"1UrM5X1Q"}
```

`d` é um JSON compactado em LZW (`scormcontent/lib/lzwcompress.js`): códigos abaixo de 256 são o próprio caractere; de 256 em diante, entradas do dicionário montado durante a leitura.

Descompactada, a amostra `so_capitulo_3` (só o capítulo 3 percorrido até o fim) fica assim, sem o detalhe dos blocos (`i`):

```json
{"progress":{"lessons":{"0":{"p":17},"2":{"c":1,"p":100}},"p":17}}
```

| Chave | Significado observado |
|---|---|
| `progress.lessons` | uma entrada por lição já aberta; a chave é a posição da lição na lista do pacote, a partir de 0 |
| `c: 1` | lição concluída |
| `p` (na lição) | percentual percorrido da lição; no quiz tem outro sentido |
| `progress.p` | percentual do curso |
| `qd`, `s`, `ps` | só no quiz: respondido, nota e nota mínima. O quiz só recebe `c` quando aprovado |
| `i` | blocos dentro da lição (não usado) |

A posição é a do pacote, e não a ordem de visita: quem percorre só o capítulo 3 grava a chave `"2"`.

## Quando o curso chega a 100%

**O quiz aprovado entra em `p`? Sim, `p` vai a 100.** No `curso_006`, os cinco capítulos levam `p` a 83 e o `lesson_status` continua `incomplete`. Aprovar o quiz (nota 100, mínima 80) leva `p` a 100 e a lição do quiz fica com `"c":1,"p":100,"s":100,"ps":80,"qd":true`. O pacote então envia `cmi.core.lesson_status = passed`.

**O curso sem quiz envia `passed` ao concluir tudo? Sim.** No `curso_005`, os sete capítulos levam `p` por 14, 29, 43, 57, 71, 86 e 100; só no último o `lesson_status` passa de `incomplete` para `passed`.

| Amostra | `progress.p` | `lesson_status` | `cmi.core.score.raw` |
|---|---|---|---|
| `quiz_aprovado` | 100 | `passed` | não enviado |
| `todas_sem_quiz` | 100 | `passed` | não enviado |

**Nenhum dos dois pacotes envia a nota (`cmi.core.score.raw`)**, nem o que tem quiz: a nota do pacote fica no `suspend_data` (`s`). O player do LMS calcula a própria nota a partir do resultado de cada pergunta (`cmi.interactions.N.result`, em `src/App.jsx`) e a envia à API. O `scormcontent/index.html` dos dois declara `quizId = null`, `completionPercentage = 100` e `reporting = 'passed-incomplete'`, ou seja, o `passed` sai do percentual do curso, e não do quiz. Um pacote publicado para concluir pelo quiz pode se comportar de outro jeito (não medido).

Para repetir a medição (não usa banco, API nem rede; precisa do `playwright-core`, informado como argumento, em `PLAYWRIGHT_CORE` ou no `node_modules`):

```bash
BROWSER_CHANNEL=chrome node tests/frontend/rise360Progress.browser.mjs /caminho/playwright-core/index.mjs
```

Com `RISE_PACKAGE=<pasta de public/scorm>` o roteiro percorre outro pacote SCORM 1.2 e só imprime o que foi gravado.

## Como o painel conta

A leitura fica em `backend/chapter_retention.py` (funções puras); as rotas são `GET /courses/{code}/panel` (barras) e `GET /courses/retention` (maior queda de cada curso, para o Início).

- O capítulo N da ficha do curso (`course_chapters`) é a lição de chave `N-1`.
- Barra do capítulo N: alunos que o concluíram sobre os alunos que abriram o curso (contas ativas com alguma sessão nele).
- Vale o `suspend_data` não vazio mais recente de cada aluno, porque cada abertura cria uma sessão sem nada gravado.
- Quem abriu e não gravou nada não concluiu capítulo nenhum.
- Fica fora da conta quem tem registro que não dá para ler, e quem consta como concluído sem registro.
- Queda destacada: 15 pontos ou mais entre um capítulo e o seguinte.

`Sem dado` aparece quando o curso não tem capítulo cadastrado, quando nenhum aluno tem registro legível (inclui pacote que não é Rise) ou quando há lição concluída além do último capítulo cadastrado, sinal de que a ficha não é a do pacote.

### Quiz

O painel não conta a conclusão do quiz (que só existe quando há aprovação, ver acima): o capítulo fica sem número (`—`) e não entra na queda (o capítulo seguinte também não é comparado com o anterior ao quiz). Ele é reconhecido de dois jeitos:

- pelo título do capítulo na ficha, quando começa com a palavra `Quiz` (é como o catálogo o cadastra);
- pela resposta de algum aluno (`qd`/`ps`), qualquer que seja o título.

Antes da primeira resposta, o registro não diz onde o quiz está. Um quiz cadastrado com outro título aparece em 0%, com queda, até alguém responder.

## Limites

O servidor não lê a estrutura do pacote: ele supõe que os capítulos cadastrados são as primeiras lições, na mesma ordem. A barra sai errada, sem aviso, quando:

- o pacote tem **título de seção**: ele ocupa uma posição (a amostra `so_capitulo_3_com_secao` grava a chave `"3"` para o terceiro capítulo, com um título inserido antes do segundo). Só é percebido se alguém concluir uma lição depois do último capítulo cadastrado;
- a ficha tem os capítulos em outra ordem, pula algum ou tem mais capítulos que o pacote (os que sobram ficam em 0%);
- o pacote foi trocado e os alunos ainda têm o registro do antigo.

Para um curso novo, confira na ficha: um capítulo por lição do pacote, na ordem. O quiz pode ficar fora da ficha ou entrar com o título começando por `Quiz`.

Não medido: quiz no meio do curso, lição de outro tipo que não `blocks` e `quiz`, e outras versões do Rise além das dos pacotes acima. O título de seção foi inserido só na memória do navegador, porque nenhum pacote do projeto tem um.

## Percentual do curso

A conta é `journey.course_progress`, feita na leitura (nada é gravado), e aparece na jornada, nos cursos das trilhas, na visão de cargos e em `GET /progress/{student_id}/{course_id}` (campo `progress_percent`). Vale a primeira regra que se aplicar:

1. alguma sessão `passed`: 100 (revisar depois não diminui);
2. vale o `suspend_data` não vazio mais recente do aluno no curso, o mesmo das barras de retenção; sem nenhum: 0;
3. registro do Rise: `progress.p`, que dá uma parte igual a cada capítulo e ao quiz aprovado; sem `p`: 0;
4. registro que não dá para ler (outra ferramenta, texto cortado ou grande demais): 50;
5. sem sessão `passed`, o valor para em 99.

O status não sai do percentual (`journey.course_status`): curso aberto em 0% está `in_progress`. O percentual das trilhas continua sendo a contagem de cursos concluídos.

### Nota mínima do curso

O quiz que o pacote aprovou com nota (`s`) abaixo de `courses.passing_score` perde a parte dele. Como o registro não diz quantas partes o pacote tem, o total é recuperado de `p` e das lições concluídas; com um quiz, a conta é exata até 15 partes.

**Limite:** isso só vale enquanto não há sessão `passed`. Os dois pacotes medidos declaram `passed` sem enviar a nota, mas o player envia a nota calculada pelas respostas, e a API troca o `passed` por `failed` quando ela fica abaixo de `passing_score`. O curso só chegaria a 100 abaixo da nota com um pacote que declare `passed` sem enviar nem a nota nem o resultado das perguntas.
