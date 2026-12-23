# Legenda dos status

Para consultar quando um status, emoji ou palavra dos arquivos de acompanhamento não estiver claro. Cada arquivo tem a sua própria legenda, porque o mesmo emoji pode querer dizer coisas um pouco diferentes de um arquivo para o outro.

| Arquivo | Para que serve |
|---|---|
| [`painel.csv`](painel.csv) | Retrato do que foi implementado e das pendências, por bloco e por fase. |
| [`fila.csv`](fila.csv) | Ordem de execução: o que já foi feito e o que vem a seguir. |
| [`Implementacao/indice.md`](Implementacao/indice.md) | Lista de todos os blocos e fases, com a situação do **plano** (ainda não do código). |
| `Implementacao/Bloco_NN/Fase_NN.md` | A linha `Status:` no começo de cada fase. |
| [`figma_links.md`](figma_links.md) | Situação de cada tela do Figma no site. |
| `Verificacao/Bloco_NN/Fase_NN.md` | Veredito do verificador sobre uma fase implementada. |

---

## 1. `painel.csv`

Colunas: `Bloco`, `Fase`, `Status`, `Título`, `Observação`.

**Coluna `Fase`**
- `todas`: a linha resume o **bloco inteiro**. Há uma por bloco.
- Número (`01`, `02`...): linha **extra** de uma fase. Só aparece quando a fase foge do estado do bloco (ficou com pendência, está parada ou foi cancelada).

**Coluna `Status`**

| Emoji | Significa |
|---|---|
| ✅ | Concluído: implementado, sem pendência. Aqui quer dizer **implementado**; quem diz se está correto é o verificador. |
| 🟡 | Implementado, **com pendência ou ressalva**. A `Observação` diz qual (por exemplo "falta upload manual do frontend" ou "evento real não conferido"). |
| ⏸️ | Em espera: aguarda uma decisão sua ou um dado. A `Observação` diz o quê. |
| ⏳ | Ainda não implementado, aguardando a vez. |
| 💡 | Aguardando descrição ou planejamento efetivo (ainda sem fases). |
| 🚫 | Cancelado. |

**Como ler a `Observação`**
- `APROVADO`: o verificador conferiu e está tudo certo.
- `APROVADO COM RESSALVAS`: está aceito, mas ficou algo anotado para olhar depois.
- `REPROVADO`: precisa voltar ao implementador (aparece na fila como 🔁).
- "Falta upload manual do frontend" ou "falta deploy VPS": o código está pronto, **mas nada foi publicado**. Só vale em produção depois que você sobe os arquivos ou a API é reiniciada na VPS.

---

## 2. `fila.csv`

Colunas: `Ordem`, `Bloco`, `Fase`, `Status`, `Título`, `Observação`.

- `Ordem`: posição na fila de execução. O número menor vem primeiro.
- `Fase` = `commit`: linha de **registro de commit** do bloco (não é uma fase de código). Diz qual commit guardou os planos, os relatórios e o código.

| Emoji | Significa |
|---|---|
| ✅ | Feito. Quando é uma fase, quer dizer **implementada e verificada** (o resultado do verificador está no `painel.csv`). Quando é `commit`, o commit já existe. |
| ⏳ | Aguardando: na fila, ainda não começou. A `Observação` diz o que ela espera (por exemplo outra fase). |
| ⏸️ | Pausada: tem pergunta sua sem resposta ou depende de algo parado. A `Observação` diz qual. |
| 🔁 | Refazer: a fase foi implementada, mas a sua decisão mudou ou o verificador reprovou. Volta ao implementador. |

---

## 3. `Implementacao/indice.md`

Colunas: `Bloco`, `Fase`, `Título`, `Status`, `Depende de`. Aqui o status é o do **plano**, não do código. O que já foi implementado está no `painel.csv` e na `fila.csv`.

| Palavra | Significa |
|---|---|
| pendente | A fase está planejada e pronta para o implementador. Ainda não foi feita (ou o índice ainda não foi atualizado depois de feita). |
| decidida | Fase de escolha por protótipo: você já escolheu e a decisão está no `decisao.md` do bloco. |
| bloqueada | A fase não pode começar: há pergunta sua em aberto ou depende de uma fase que ainda não foi feita. A coluna `Depende de` diz de quê. |
| prévia pronta, aguarda escolha | Só existe o protótipo HTML (em `modelos/`). Ainda não há fases: elas nascem depois que você escolher. |

A coluna `Depende de` diz quais fases ou blocos precisam estar prontos antes. "nada" quer dizer que pode começar quando quiser.

---

## 4. A linha `Status:` dentro de cada `Fase_NN.md`

| Palavra | Significa |
|---|---|
| pendente | Planejada, ainda não implementada. |
| bloqueada | Parada por pergunta sua ainda sem resposta, ou por uma fase anterior. |
| decidida | Fase de escolha por protótipo, já decidida. |
| implementada | O implementador terminou e gravou o relatório em `Retorno/`. Falta o verificador. |
| concluída | Implementada e verificada. O veredito entre parênteses (por exemplo "APROVADO COM RESSALVAS") diz como. |

---

## 5. `figma_links.md`

Cada linha é uma tela do Figma.

| Emoji | Significa |
|---|---|
| 🟡 | Implementado no site, com ressalvas (ver `painel.csv`). |
| 🟠 | Em andamento: fases implementadas ou em verificação. |
| 🔁 | Implementado, mas você mudou a decisão: precisa ser refeito. |
| ⏸️ | Decidido e planejado em fases, mas parado: aguarda suas respostas. |
| 💡 | Protótipo pronto, aguarda a sua escolha para virar fases. |
| 🔴 | Ainda não implementado. |
| (vazio) | Nada feito. |

---

## 6. Veredito do verificador (`Verificacao/`)

| Veredito | Significa |
|---|---|
| APROVADO | Todos os itens do checklist foram conferidos e passaram. A próxima fase pode começar. |
| APROVADO COM RESSALVAS | Os itens passaram, mas há algo anotado (pendência pequena, risco, coisa que só você pode conferir). Você decide se aceita ou manda ajustar. |
| REPROVADO | Um ou mais itens do checklist falharam. A fase volta ao implementador. |

---

## O que nenhum status quer dizer

- Nenhum emoji ou palavra aqui significa **publicado**. Publicar é sempre um passo manual seu: subir `dist/assets/` e `dist/index.html` na Hostinger (frontend) ou fazer o deploy e reiniciar a API na VPS (backend). O handoff de deploy de cada fase diz qual dos dois falta.
- Commit também não é publicação.
