---
name: formatar-duvidas
description: Formata os documentos de dúvidas da pasta `pastas.duvidas` (padrão `_plan/_duvidas/`). Use ao criar, editar ou reorganizar qualquer arquivo de dúvidas numeradas com decisões do usuário. Impõe a folha de estilo `duvidas.css` na primeira linha, índice em tabela, um bloco ancorado por dúvida, link de volta ao índice e um vocabulário fixo de emojis de estado. É chamada pelo `planejador` quando sobram decisões que só o usuário pode tomar.
---

# Skill: Formatar dúvidas

## Objetivo

Padronizar os arquivos de dúvidas para quem os abre ver o estado de tudo em segundos e navegar por links.

## Quando usar

Sempre que criar, editar, atualizar ou reorganizar um arquivo da pasta de dúvidas (`pastas.duvidas` em [`../orquestrador/config.yaml`](../orquestrador/config.yaml); padrão `_plan/_duvidas/`).

A skill `planejador` chama esta quando sobram decisões que só o usuário pode tomar: grave as perguntas na pasta e cite no chat só os itens.

## Aviso obrigatório

Ao usar esta skill, **cite o uso** no início da resposta: `Usando a skill formatar-duvidas.`

## Resolver antes de perguntar

Antes de gravar ou atualizar o arquivo, tente resolver cada pergunta. Vai para o usuário **só** o que só ele pode resolver.

- **Resolva você** quando o código, o protótipo, uma convenção do repositório, uma decisão já registrada ou uma conferência que você mesmo consegue fazer (só leitura) responde, ou quando há um padrão razoável e fácil de reverter.
- **Deixe para o usuário** quando muda escopo, custo ou resultado sem padrão no repositório, quando depende de gosto ou de informação que só ele tem, quando é irreversível, publica algo ou exige acesso que você não tem.
- O que você resolveu **fica no arquivo**, com o estado 🤖, o campo `🤖 **Resolvida por mim:**` (o que foi escolhido e em que se baseou) e sem campo `❓ **Pergunta:**`. O usuário pode reverter; aí vira decisão dele (✅).
- No chat, diga quantas resolveu e liste só as que sobraram para ele.

**Decisão menor:** se é pequena, simples e respeita o protótipo em geral (desenho de referência ou prévia aprovada), decida e **execute** sem esperar resposta. Registre em uma linha, como 🤖 no arquivo de dúvidas ou em `## Premissas` da fase. Não vale para o que publica, apaga, é irreversível ou muda escopo ou custo.

## Estrutura do arquivo (ordem fixa)

1. **Primeira linha, sempre:** `<link rel="stylesheet" href="duvidas.css">`, seguida de **uma linha vazia** (ver "Folha de estilo").
2. Título (`# ...`) e uma linha de contexto (status geral, escopo).
3. **Índice**: uma **tabela**, não um sumário padrão do Markdown.
4. **Legenda** de emojis, em uma linha.
5. Um bloco por dúvida, em ordem numérica.

```markdown
<link rel="stylesheet" href="duvidas.css">

# Dúvidas do Bloco 02
```

## Folha de estilo

O arquivo de dúvidas é lido na visualização de Markdown do editor. A folha [`assets/duvidas.css`](assets/duvidas.css) deixa o texto quase branco em tema escuro, para a leitura não depender das cores do tema; trechos de código e links continuam com as cores do tema.

1. O `href` é relativo ao arquivo de dúvidas: a folha tem de estar **na mesma pasta** dele (`pastas.duvidas`), com o nome `duvidas.css`.
2. Antes de gravar um arquivo de dúvidas, confira se `duvidas.css` existe na pasta. Se não existe, **copie** [`assets/duvidas.css`](assets/duvidas.css) para lá, sem mudar o conteúdo.
3. Se já existe, **não sobrescreva**: o usuário pode ter ajustado as cores.
4. Arquivo de dúvidas antigo, sem a linha: acrescente-a (e a linha vazia) na primeira vez que for editá-lo. Não saia editando arquivos só para isso.
5. Nada antes da linha do `<link>`: nem linha vazia, nem comentário, nem título.

## Índice

Âncora no título: `<a id="indice"></a>`.

| Coluna | Conteúdo |
|---|---|
| `Nº` | número da dúvida, **sempre um link** para o bloco: `[3](#d3)` |
| `Estado` | emoji de estado |
| `Resumo` | até ~8 palavras, sem ponto final |

```markdown
<a id="indice"></a>
## Índice

| Nº | Estado | Resumo |
|---|---|---|
| [1](#d1) | ✅ | Formato do arquivo de saída |
| [2](#d2) | 🟡📢 | Versão nova ou atual |
| ↳ [2.1](#d2) | 🔴 | Subir também as de manutenção? |
| [3](#d3) | 🚨🔴 | Valores dos estados |

🔴 aberta · 🟡 respondida com pendência · ✅ fechada · 🤖 resolvida pelo Claude · 🚨 urgente · 📢 subdúvida aberta · ⏸️ stand-by · ⛔ fora do escopo por ora
```

Subdúvida (`N.k`) aparece numa sub-linha logo abaixo da dúvida de origem, com `↳` antes do número.

## Estados

| Emoji | Significado |
|---|---|
| ✅ | **terminada** (decisão do usuário) |
| 🤖 | **resolvida pelo Claude**; o usuário pode reverter |
| 🔴 | **aberta** |
| 🟡 | **respondida**, mas ficou algo em aberto |
| 🚨 | **urgente**: precisa de resposta logo |
| 📢 | **subdúvida** aberta |
| ⏸️ | **stand-by**: parada de propósito; voltar depois |
| ⛔ | **fora do escopo por ora**: aguarda decisão; não desenvolver até lá |

Combinações: `🚨` vai **antes** (`🚨🔴`); `📢` vai **depois** (`🟡📢`); `🤖` segue a mesma regra do `✅`; `✅` nunca combina com `🚨` nem `📢` (se há pendência, o estado é `🟡`); `⛔` é um estado por si só. O mesmo emoji aparece no índice **e** no título do bloco.

## Bloco de cada dúvida

Âncora `<a id="dN"></a>` antes do título. Título: `## N · <emoji> Título curto`.

Campos, nesta ordem, **só os que se aplicam**:

| Campo | Uso |
|---|---|
| `**Contexto:**` | 1 a 2 linhas: o que acontece e por que a pergunta existe, com um exemplo concreto |
| opções | 2 a 4, de preferência 3 (A, B, C); a recomendada com ⭐; para cada uma, uma frase com 👍 prós e 👎 contras |
| `⭐ **Recomendação:**` | 1 linha |
| `❓ **Pergunta:**` | exatamente o que se decide ("A, B ou C?") |
| `🤖 **Resolvida por mim:**` | quando o Claude resolveu: o que foi escolhido e em que se baseou; no lugar de `❓ **Pergunta:**` |
| `📝 **Decisão:**` | quando respondida: o que foi escolhido, com a fala do usuário citada |
| `📢 **Pendências:**` | subdúvidas `N.1`, `N.2`, cada uma com seu emoji |

Último item do bloco, sempre: `[⬆️ Voltar ao índice](#indice)`.

**Subdúvida pequena** (1 a 3 linhas, sem opções) fica como linha da tabela de Pendências. **Subdúvida grande** vira bloco `### N.k · <emoji> Título`, com âncora `dN-k`, logo depois do bloco de origem, e termina com `[⬆️ Voltar a N](#dN)`. Nunca ganha número novo.

## Regras de conteúdo

1. **Cada pergunta é uma seção própria.** Nunca junte várias numa lista dentro de outra seção.
2. Se a pergunta não cabe em uma frase, a seção está confusa: reescreva.
3. **Toda pergunta de decisão vai para o arquivo, não para o chat.** No chat, só os itens ("decidir 3 e 4") e uma linha de cada. Não repita as opções no chat.
4. Emojis de apoio, sem encher o texto: ⭐ recomendada · 👍 👎 prós e contras · 📝 decisão · ⚠️ risco · 🔗 depende de outro item · 💡 sugestão · 👉 próximo passo · 📦 impacto em dados ou arquivos · 🧪 precisa ser testado.
5. Tabela quando houver vários itens com as mesmas colunas; para o resto, listas e frases curtas.

## Manutenção

1. **Nunca renumere.** Dúvida fechada continua no arquivo, com ✅. Dúvida nova recebe o próximo número.
2. Mudou o estado? Atualize **os três lugares**: linha do índice, título do bloco e `📝 Decisão`/`📢 Pendências`.
3. Índice e blocos sempre batem: mesmo número, mesmo estado, mesmo resumo.
4. Âncoras em minúsculas: `d1`, `d2`, `indice`, `d2-1`.
5. Sem tabela de conteúdo padrão do Markdown. Sem "—" em tabela para "ainda não existe": escreva `(novo)` ou `n/a`.
6. **Assunto novo não entra em arquivo antigo.** Vai para o arquivo em trabalho. Só acrescente a um arquivo antigo se o usuário pedir de forma expressa; na dúvida, pergunte. Exceção: corrigir o ponto exato que ficou errado por causa de uma decisão nova, com a menor edição possível.

## Fora do escopo

As pastas `Retorno/`, `Verificacao/` e `Implementacao/` têm modelo próprio em [`../orquestrador/modelos.md`](../orquestrador/modelos.md).
