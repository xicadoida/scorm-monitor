# Modelos dos arquivos e do fluxo

Voltar: [SKILL.md](SKILL.md) (orquestrador)

Índice: [Fluxo e isolamento](#fluxo-e-isolamento) · [Implementacao](#implementacao) · [Retorno](#retorno) · [Verificacao](#verificacao) · [Documentação](#documentacao)

## Fluxo e isolamento

Os agentes rodam **em sequência**, cada um **sem herdar o contexto do anterior**. Entre as etapas 1 a 3, a única ponte são os arquivos em `_plan/`. Quem implementou nunca verifica o próprio trabalho.

| Ordem | Skill | Onde roda | Lê | Escreve | Não lê |
|---|---|---|---|---|---|
| 0 (opcional) | `prototipador` | conversa principal, só quando o usuário pede uma prévia | pedido, telas atuais, seção "Interface e prévias" do `projeto.md` | `Implementacao/Bloco_NN/modelos/`, o `README.md` do bloco, a linha do `indice.md` | `Retorno/`, `Verificacao/` |
| 1 | `planejador` | conversa principal (fala com o usuário) | pedido, repo, `_plan/_duvidas/` (e a prévia do bloco, se houver) | `Implementacao/`, `_duvidas/` | `Retorno/`, `Verificacao/` |
| 2 | `implementador` | subagente isolado (`context: fork`) | só o `Fase_NN.md` da `Implementacao/` (+ lista de falhas da `Verificacao/`, se for retrabalho) e o padrão da `documentador-codigo` | código do projeto (já documentado, `etapas.documentar_codigo`), `Retorno/` | `_duvidas/`, outras fases, conversa do planejador |
| 3 | `verificador` | subagente isolado (`context: fork`) | `Implementacao/`, `Retorno/`, código (confere também a documentação de código) | `Verificacao/` | conversa do implementador, raciocínio dele |
| 4 | `acompanhamento` | conversa principal, no fim do bloco (`etapas.acompanhar`) ou quando o usuário pede | índice, cabeçalhos de `Retorno/` e `Verificacao/`, registro de commits | só `painel.csv` e `fila.csv` | código, corpo dos planos |
| 5 | `escriba` | conversa principal, no fim do bloco (`etapas.registrar_changelog`), ou a cada fase com commit `por_fase` | `git status`, `git diff`, topo do changelog | só o arquivo `projeto.changelog`; faz o commit só com o commit automático ligado (`commit.*`) | |
| 6 | `documentador-manual` | conversa principal, no fim do bloco, só se mudou algo de `projeto.documentacao.usuario.cobre` (`etapas.documentar_manual`) | o que mudou nesses caminhos e a pasta do manual | só `projeto.documentacao.usuario.pasta` | `_plan/` |

O `orquestrador` não aparece na tabela porque não é uma etapa: ele só chama as de cima, na ordem, e para quando precisa do usuário. As etapas 1 a 3 trocam informação **só pelos arquivos de `_plan/`**; as etapas 4 a 6 vêm depois, com o bloco já aprovado (ou parado), e leem o resultado no repositório.

Há **dois tipos de documentação**, para públicos diferentes e, por isso, em momentos diferentes: a de **código** acontece *dentro* da etapa 2 (quem escreve o código o documenta, para quem vai mantê-lo); o **manual** é a etapa 6 (para quem usa a aplicação, escrito depois que tudo está aprovado). Detalhes em [Documentação](#documentacao).

As regras de quem chama (e o laço do ciclo) estão em [SKILL.md](SKILL.md).

## Implementacao

`_plan/Implementacao/Bloco_NN/Fase_NN.md`: escrito por quem planeja.

```markdown
# Bloco NN · Fase NN: <título>

Status: pendente | bloqueada

## Pedido
<o que deve ser feito, em poucas linhas>

## Premissas
- <o que o planejador decidiu sozinho, e por quê>

## Depende de
- <Fase_NN anterior ou dúvida de `_plan/_duvidas/`, ex.: "D3" · ou "nada">

## Escopo
- Pode mexer: <arquivos/pastas>
- Não mexer: <arquivos/pastas>

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. <item verificável, ex.: "a rota /clientes responde 200">
- [ ] 2. <item verificável>
```

## Retorno

`_plan/Retorno/Bloco_NN/Fase_NN.md`: escrito por quem implementou.

```markdown
# Retorno · Bloco NN · Fase NN

Status: implementada | parcial | bloqueada

## O que foi feito
- <arquivo>: <mudança>

## Documentação de código (se `etapas.documentar_codigo`)
- <arquivos documentados> · exceções: <ex.: "função X sem docstring porque ..." · ou "nenhuma">

## Estruturas de dados (se criou ou alterou alguma)
- Estrutura: <nome/arquivo> · Chaves: <lista> · Valores controlados: <quais> · Origem única de: <o quê>

## Bateria de testes (um item por linha do checklist)

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | ... | passou / falhou | `comando` → `saída resumida` |

## Pendências / dúvidas
- <ou "nenhuma">
```

O implementador **não** escreve "aprovado" nem "verificado": quem decide isso é o verificador.

## Verificacao

`_plan/Verificacao/Bloco_NN/Fase_NN.md`: escrito só pelo verificador.

```markdown
# Verificação · Bloco NN · Fase NN

Veredito: APROVADO | APROVADO COM RESSALVAS | REPROVADO
Contagem: OK n · FALHA n · NÃO VERIFICÁVEL n · NÃO PEDIDO n

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | ... | OK | `arquivo:linha` ou saída do comando |

## Falhas e lacunas
- <o que está errado e onde>

## Não verificado
- <o que e por quê>
```

## Documentacao

Dois tipos, dois públicos. Cada skill traz o modelo completo; aqui está o que muda entre eles.

| | `documentador-codigo` | `documentador-manual` |
|---|---|---|
| Para quem | quem **mantém** o código | quem **usa** a aplicação |
| Quando | durante a implementação (etapa 2) | no fim do bloco aprovado (etapa 5) |
| Quem aplica | o próprio `implementador` | a skill, chamada pelo orquestrador |
| Onde | no código (docstrings, cabeçalho, comentários de "porquê"); `projeto.documentacao.codigo.pasta` se houver documentos técnicos | `projeto.documentacao.usuario.pasta` (`README.md` + `documentos/`) |
| Escopo | só o que a fase tocou | a aplicação, do ponto de vista de quem usa |
| Conferido por | `verificador` (docstring em público novo; sem lógica alterada) | quem pedir: os comandos citados rodam como escritos |

### Níveis do manual (`projeto.documentacao.usuario.nivel`)

| Nível | Conteúdo |
|---|---|
| `basico` (padrão) | as principais coisas, uma por documento, caminho feliz passo a passo |
| `intermediario` | o básico **mais** como juntar as principais coisas para um objetivo maior |

Não existe nível avançado. Em todo nível, cada documento fecha com **Erros conhecidos** (`sintoma → causa → o que fazer`), só com os que sabemos que acontecem. Estrutura do documento e do índice: [documentador-manual](../documentador-manual/SKILL.md#modelos). Padrão de escrita do código: [documentador-codigo](../documentador-codigo/SKILL.md#o-padrão).
