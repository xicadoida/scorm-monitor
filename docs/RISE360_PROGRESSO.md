# Rise 360: como saber os capítulos concluídos

O que os pacotes Rise 360 do projeto gravam no SCORM e como o painel conta a retenção por capítulo. Medido em 29/12/2026.

## Como foi medido

Os pacotes de `public/scorm/` (só leitura) foram abertos no Chrome sem janela (playwright-core), com uma API SCORM falsa na página que registrava cada gravação. Sem banco e sem API do LMS. Pacotes usados: `curso_006` (SCORM 1.2, cinco capítulos e um quiz), `curso_005` (SCORM 1.2, sete capítulos) e `mat1` (SCORM 2004).

As amostras capturadas estão em `backend/tests/fixtures/rise360/amostras.json`. Elas só têm marcas de andamento e o identificador do pacote (`cpv`): nenhum dado de pessoa.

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
| `qd`, `s`, `ps` | só no quiz: respondido, nota e nota mínima. O quiz não recebeu `c` |
| `i` | blocos dentro da lição (não usado) |

A posição é a do pacote, e não a ordem de visita: quem percorre só o capítulo 3 grava a chave `"2"`.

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

O quiz não recebe `c`, então não há conclusão medida para ele: o capítulo fica sem número (`—`) e não entra na queda (o capítulo seguinte também não é comparado com o anterior ao quiz). Ele é reconhecido de dois jeitos:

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
