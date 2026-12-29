---
name: documentador-manual
description: Escreve e mantém os manuais de quem USA a aplicação, em nível básico (as principais coisas e como juntá-las) ou intermediário, sempre com os erros conhecidos e a saída de cada um. Nunca avançado. Pasta, nível e área coberta vêm de `projeto.documentacao.usuario` em `../orquestrador/config.yaml`. Use ao criar, alterar ou revisar o índice `README.md` e os documentos (um arquivo por assunto), ou quando uma mudança em comando, opção, tela ou caminho exigir atualizar o manual. Não documenta o código (isso é da `documentador-codigo`) nem o planejamento em `_plan/`.
---

# Skill: Documentador de manual

## Aviso obrigatório

Ao usar esta skill, **cite o uso** no início da resposta: `Usando a skill documentador-manual.`

## Para quem é

Quem **usa** a aplicação, não quem a mantém. Esta skill responde "como eu faço X?", nunca "como X é feito por dentro". Documentação de código (docstrings, comentários, arquitetura) é da skill `documentador-codigo`.

## Configuração

Leia `projeto.documentacao.usuario` em [`../orquestrador/config.yaml`](../orquestrador/config.yaml). Campo ausente: use o padrão.

| Campo | Padrão | Significa |
|---|---|---|
| `pasta` | `docs` | onde esta skill escreve; abaixo, `<manual>` |
| `nivel` | `basico` | `basico` ou `intermediario` (ver "Níveis") |
| `cobre` | `[]` | caminhos cuja mudança pede atualizar o manual |

`projeto.documentacao.usuario: null` = projeto sem manual mantido: não use esta skill.

O usuário pode pedir um nível na hora ("faz o intermediário"); o pedido vale no lugar do `nivel`.

## Níveis

| Nível | Conteúdo | Quando |
|---|---|---|
| `basico` | as principais coisas, uma por documento, com o caminho feliz passo a passo | padrão |
| `intermediario` | tudo do básico **mais** como juntar as principais coisas para um objetivo maior | só quando pedido ou configurado |

**Não existe nível avançado.** Se o usuário pedir, diga que o manual cobre o básico e o intermediário e pergunte o que falta. Casos raros e detalhes internos não entram.

## Quando usar

- Documentar algo novo que o usuário vai usar.
- Mudar um comando, uma opção, uma tela, uma chave de configuração ou um caminho que o usuário toca.
- Reorganizar ou revisar o manual existente.

## Quando não usar

- Comentário, docstring ou explicação do código: `documentador-codigo`.
- Planejamento em `_plan/` (dúvidas, fases, retorno).
- Qualquer texto fora de `<manual>/README.md` e `<manual>/documentos/`.

## Onde fica cada coisa

- `<manual>/README.md`: **só o índice**.
  - Título e uma frase.
  - Tabela **Comandos principais**, com as colunas `Quero…`, `Comando`, `Detalhes`. `Detalhes` é um link para um documento.
  - Lista de documentos, uma linha cada.
  - Sem explicação longa.
- `<manual>/documentos/`: **um arquivo por assunto**. Nome em minúsculas, sem acento, `.md` (ex.: `instalacao.md`, `primeiros-passos.md`).

## Estrutura fixa de cada documento

1. Título (`# ...`) e uma frase.
2. **Como usar**: o comando ou os passos, em bloco de código ou lista numerada. Vem **antes** de qualquer explicação.
3. **Detalhes**: explicação, opções, exemplos. No `basico`, só o que o usuário precisa para o caminho feliz.
4. **Erros conhecidos** (só se houver): lista `sintoma → causa → o que fazer`. Entram **só** os erros que sabemos que acontecem; não invente.
5. **Ver também**: links para documentos relacionados.
6. Último item: `[⬆️ Voltar ao README](../README.md)`.

## Regras de forma

- Comando mais importante primeiro; explicação depois.
- Frases curtas, sem jargão interno. Termo técnico inevitável: explique na primeira vez.
- Comandos em bloco de código. Tabelas só quando houver vários itens com as mesmas colunas.
- Sem tabela de conteúdo padrão do Markdown.
- Links relativos. Toda âncora (`#...`) tem de existir.
- Cada fato mora em **um** documento. Os outros apontam para ele; não copiam.
- **Sem detalhe de implementação**: nome de função, estrutura interna e decisão de projeto ficam fora.

## Manutenção

- Mudou algo que o usuário toca? Atualize o documento correspondente **na mesma tarefa**.
- Todo comando citado tem de funcionar como está escrito. Rode de verdade antes de entregar.
- Documento novo entra na lista do `<manual>/README.md`.
- Erro conhecido que deixou de existir sai do documento.
- Não escreva código nem edite arquivos fora de `<manual>/README.md` e `<manual>/documentos/`. Se o manual revelar erro no código, **avise**; não corrija.

## Modelos

Modelo de documento (`<manual>/documentos/<assunto>.md`):

````markdown
# <Assunto>

<Uma frase: o que este documento resolve.>

## Como usar

```
<comando mais importante>
```

## Detalhes

<Explicação, opções, exemplos.>

## Erros conhecidos

- <sintoma> → <causa> → <o que fazer>

## Ver também

- [<outro assunto>](<outro>.md)

[⬆️ Voltar ao README](../README.md)
````

Modelo do `<manual>/README.md`:

````markdown
# <Nome do projeto> · <pasta>

<Uma frase: para que serve esta pasta.>

## Comandos principais

| Quero… | Comando | Detalhes |
|---|---|---|
| <fazer isto> | `<comando>` | [<assunto>](documentos/<assunto>.md) |

## Documentos

- [<assunto>](documentos/<assunto>.md): <uma linha>
````
