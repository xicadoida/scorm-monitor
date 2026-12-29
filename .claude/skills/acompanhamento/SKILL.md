---
name: acompanhamento
description: Dona dos dois arquivos de acompanhamento do ciclo, o painel (`_plan/painel.csv`, retrato do que foi implementado e das pendências) e a fila (`_plan/fila.csv`, ordem de execução). Lê os planos, os Retornos, os vereditos e o registro de commits e acerta as linhas dos blocos pedidos. Use quando o usuário pedir "atualiza o painel", "atualiza a fila", "põe o bloco N na fila", "como está o bloco N", e é chamada pelo `orquestrador` no fim de cada bloco. Não planeja, não implementa, não verifica e não faz commit.
argument-hint: "[blocos: 9 · 9,13-15 · todos]  (sem argumento: os blocos mexidos nesta conversa)"
---

# Skill: Acompanhamento

## Objetivo

Manter o **painel** e a **fila** fiéis ao que está em `_plan/`, para o usuário saber, abrindo dois arquivos no Excel, o que já foi feito, o que ficou com pendência e o que vem a seguir.

Esta skill é a **única** que escreve nesses dois arquivos. `planejador`, `implementador`, `verificador`, `escriba` e `orquestrador` não tocam neles.

## Aviso obrigatório

Ao usar esta skill, **cite o uso** no início da resposta: `Usando a skill acompanhamento.`

## Quando roda

- **No fim de cada bloco**, chamada pelo `orquestrador` (`etapas.acompanhar`): bloco concluído, ou bloco que parou no meio.
- **No começo do modo fila** do `orquestrador`, para a fila conhecer os blocos já planejados.
- **Quando o usuário pede.** Depois de planejar, por exemplo: o `planejador` não atualiza nada sozinho; o usuário pede e esta skill põe o bloco novo no painel e na fila.

Não é preciso rodar a cada fase. O que manda é o que está nos arquivos de `_plan/`; o painel e a fila são um resumo que se refaz.

## Onde lê e onde escreve

Os caminhos vêm de `pastas.*` em [`../orquestrador/config.yaml`](../orquestrador/config.yaml); abaixo estão os padrões.

| Caminho | Papel | Permissão |
|---|---|---|
| `_plan/painel.csv` (`pastas.painel`) | painel | **dona: cria e edita** |
| `_plan/fila.csv` (`pastas.fila`) | fila | **dona: cria e edita** |
| `_plan/Implementacao/indice.md` e a linha `Status:` de cada `Fase_NN.md` | quais blocos e fases existem, e se estão bloqueados | só leitura |
| `_plan/Retorno/Bloco_NN/Fase_NN.md` | cabeçalho (`Status`) e Pendências | só leitura |
| `_plan/Verificacao/Bloco_NN/Fase_NN.md` | cabeçalho (`Veredito`, `Contagem`) e ressalvas | só leitura |
| arquivo de changelog (`projeto.changelog`) e `git log` | entradas `commitado (<hash>)` do bloco | só leitura |

Não leia código nem o corpo dos planos: aqui só interessa o estado.

## Regras

1. **Só escreve o que os arquivos dizem.** Estado vem de `Status`, `Veredito` e do registro de commits. Sem Retorno, a fase não foi implementada; sem veredito, não foi verificada. Não deduza.
2. **Não apaga linha nem muda a `Ordem`.** A ordem da fila é do usuário. Linha nova entra **no fim**, com o próximo número.
3. **Respeita o que o usuário escreveu à mão.** Linha em `⏸️` ou `🚫` com motivo na `Observação` fica como está, a menos que os arquivos mostrem um fato novo (a fase foi implementada, o veredito saiu). Na dúvida, não mexa e diga na resposta.
4. **Só mexe nos blocos pedidos.** Sem argumento: os blocos que mudaram nesta conversa. `todos` refaz tudo.
5. **Nunca faz commit**, `git add`, `push` ou `stash`.

## Formato dos dois arquivos

CSV separado por vírgula, **UTF-8 com BOM** (por causa dos emojis e do Excel); ao editar, mantenha o BOM e o tipo de quebra de linha que o arquivo já usa. Campo com vírgula vai entre aspas duplas (`"texto, com vírgula"`); dentro dos textos, use aspas simples, nunca duplas. Arquivo ausente: crie só com o cabeçalho.

### Painel (`painel.csv`)

Cabeçalho: `Bloco,Fase,Status,Título,Observação`.

- **Uma linha por bloco**, com `Fase` = `todas`. Bloco sem linha: crie.
- **Linha extra por fase** só quando a fase foge do estado do bloco: ficou com pendência ou ressalva, está em stand-by ou foi cancelada. O motivo vai na `Observação`, em uma frase.
- Fase que voltou a `✅` sem pendência: apague a linha extra dela (é a única linha que esta skill apaga).
- A linha do bloco é `✅` só quando todas as fases dele estão `✅`; senão `🟡`, ou `⏳` se nenhuma começou.
- Ao arquivar um bloco, as linhas dele saem do painel **só se o usuário pedir**.

| Emoji | Estado |
|---|---|
| ✅ | concluído: implementado, sem pendência, e aprovado se houve verificação |
| 🟡 | implementado, com pendência ou ressalva (`APROVADO COM RESSALVAS`, `REPROVADO`, Retorno `parcial`) |
| ⏸️ | stand-by (aguarda decisão ou dado) |
| 💡 | aguardando descrição ou planejamento efetivo (bloco ainda sem fases) |
| ⏳ | ainda não implementado (aguardando) |
| 🚫 | cancelado |

Na `Observação` da linha do bloco: quantas fases, o veredito de cada fase verificada e o que ficou pendente, em frases curtas.

### Fila (`fila.csv`)

Cabeçalho: `Ordem,Bloco,Fase,Status,Título,Observação`.

- `Ordem`: posição na fila de execução; o menor vem primeiro.
- **Uma linha por fase** de cada bloco planejado, na ordem das fases.
- **Uma linha `commit` por bloco**, logo depois da última fase dele: `Fase` = `commit`, título `Commit do Bloco NN`. Não é fase de código: registra em qual commit o bloco entrou.
- Bloco novo: as linhas das fases e a linha `commit` entram no fim da fila.

| Emoji | Significa |
|---|---|
| ✅ | feito. Fase: **implementada e verificada** (aprovada, ou com ressalvas aceitas). Linha `commit`: o commit existe, com o hash na `Observação` |
| ⏳ | aguardando: ainda não começou. A `Observação` diz o que espera, se espera algo |
| ⏸️ | pausada: tem pergunta do usuário sem resposta, fase `bloqueada` ou dependência parada. A `Observação` diz qual |
| 🔁 | refazer: implementada, mas reprovada pelo `verificador` ou com decisão que mudou. Volta ao `implementador` |
| 🚫 | cancelada |

Com `etapas.verificar` desligada, a fase vira `✅` na fila quando o Retorno diz `concluída`, e a `Observação` registra "sem verificação".

**Bloco inteiro.** Um bloco só está concluído na fila quando **todas** as fases dele e a linha `commit` estão `✅`. É essa leitura que o `orquestrador` usa no modo fila.

## Fluxo

1. Ler `config.yaml` (`pastas.*`, `projeto.changelog`) e os dois arquivos. Ausente: criar com o cabeçalho.
2. Para cada bloco pedido, ler o índice, a linha `Status:` das fases e os cabeçalhos de `Retorno/` e `Verificacao/`.
3. Procurar o commit do bloco: entrada `commitado (<hash>)` no changelog que cite o bloco, ou `git log` dos caminhos dele. Sem commit: linha `commit` em `⏳`.
4. Acertar as linhas do bloco no painel e na fila, pelas regras acima. Bloco que não está na fila entra no fim.
5. Conferir: os dois arquivos abrem como CSV (mesmo número de colunas em toda linha), o BOM continua lá e nenhuma `Ordem` se repete.

## Resposta final ao usuário

Curta: uma linha por bloco acertado (estado no painel e quantas fases `✅` na fila), as linhas novas que entraram na fila e o que **não** foi mexido por ter anotação do usuário.
