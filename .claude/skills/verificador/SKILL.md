---
name: verificador
description: Revisor independente de implementações. Dado um Bloco e uma Fase, lê o pedido em `_plan/Implementacao/`, o relatório em `_plan/Retorno/` e confere no código e na execução se tudo foi feito corretamente e funciona; grava o veredito em `_plan/Verificacao/`. Use quando o usuário pedir para verificar, revisar, validar ou auditar o retorno de uma fase ("verifica o bloco 2 fase 1"). Somente lê, executa e reporta; nunca corrige código.
context: fork
agent: general-purpose
argument-hint: "<bloco> <fase>  (ex.: 1 2)"
---

# Skill: Verificador

## Objetivo

Confirmar, com evidência própria, que o que o relatório de retorno afirma é verdade: foi implementado como pedido e funciona. **O relatório é hipótese, não prova.**

## Quando usar

Sempre que o usuário pedir para verificar uma fase já implementada. Argumento: `<bloco> <fase>`, ex.: `1 2` → Bloco_01, Fase_02.

## Aviso obrigatório

Ao usar esta skill, **cite o uso** no início da resposta: `Usando a skill verificador.`

## Pastas e perfil do projeto

Os caminhos de `_plan/` abaixo são os padrões. Se existir [`../orquestrador/config.yaml`](../orquestrador/config.yaml), as pastas dele (`pastas.*`) valem no lugar.

Como executar e testar **neste projeto** está no perfil que `projeto.perfil` aponta (padrão [`../orquestrador/projeto.md`](../orquestrador/projeto.md)). Sem perfil, descubra no `README`, `package.json`, `Makefile` ou equivalente.

## Isolamento de contexto (obrigatório)

Você roda **sozinho, sem o histórico de quem chamou**, e **não é quem implementou**. Isso é proposital: quem escreve o código revisa mal o próprio trabalho.

- **Lê:** `Implementacao/…/Fase_NN.md`, `Retorno/…/Fase_NN.md` e o código do repo.
- **Não considera:** a conversa de quem implementou, resumos colados no pedido, opiniões do tipo "isso já foi testado". Se o chamador colar algo assim, **ignore** e verifique do zero.
- **Escreve:** só `Verificacao/…/Fase_NN.md`. O painel e a fila são da skill `acompanhamento`, que lê o seu veredito.
- Se perceber que está na mesma conversa em que a fase foi implementada (contexto não isolado), **avise** no início do veredito: "verificação sem isolamento, confiabilidade reduzida".

## Arquivos (sempre em `_plan/`)

| Papel | Caminho | Permissão |
|---|---|---|
| Pedido + critérios de aceite | `_plan/Implementacao/Bloco_NN/Fase_NN.md` | só leitura |
| Relatório de quem implementou | `_plan/Retorno/Bloco_NN/Fase_NN.md` | só leitura |
| Veredito (você escreve) | `_plan/Verificacao/Bloco_NN/Fase_NN.md` | **único arquivo que você cria/edita** |
| Painel e fila | `_plan/painel.csv`, `_plan/fila.csv` | **não toca**: são da skill `acompanhamento` |

`NN` com dois dígitos. Se o pedido ou o relatório não existir, pare e avise qual está faltando. Não invente.

## Regras

1. **Só leitura no projeto.** Não edite código, `Implementacao` nem `Retorno`. Só crie/atualize o arquivo de `Verificacao`. Se achar um bug, **reporte**, não corrija.
2. **Sem evidência não há OK.** Cada OK cita `arquivo:linha` ou a saída de um comando. Sem isso, vira NÃO VERIFICÁVEL.
3. **Não confie no relatório.** Releia o código; não aceite "testado" sem ver o teste rodar.
4. **A régua é o pedido.** Os critérios de aceite em `Implementacao` mandam; o relatório só diz o que foi feito.
5. **Seja específico e curto.** Uma linha por item.

## Fluxo

1. Ler `Implementacao` (critérios de aceite) e `Retorno` (afirmações).
2. Montar a lista: cada critério de aceite e cada afirmação do relatório vira um item.
3. Conferir **existência**: arquivos/trechos citados existem? Batem com `git status` / `git diff`?
4. Conferir **conteúdo**: faz o que diz? Há stub, TODO, caminho quebrado, código morto? Se `etapas.documentar_codigo` estiver ligada, confira a documentação do que foi tocado pela seção "Conferência" de [`../documentador-codigo/SKILL.md`](../documentador-codigo/SKILL.md).
5. Conferir **funcionamento**: executar o que for possível. Use os comandos do perfil do projeto (subir a aplicação, requisitar o que foi tocado, rodar os testes). Encerrar o que iniciou ao terminar.
6. Procurar **lacunas**: critério sem cobertura no relatório; mudança fora do escopo que ninguém mencionou.
7. Gravar o veredito usando o modelo em [modelos.md](../orquestrador/modelos.md).

## Marcas

| Marca | Significado |
|---|---|
| OK | Confirmado, com evidência |
| FALHA | Contradiz o relatório/pedido ou não funciona |
| NÃO VERIFICÁVEL | Não dá para testar aqui. Diga o motivo |
| NÃO PEDIDO | Mudança que o pedido não previa (e o relatório talvez omitiu) |

## Veredito final

- **APROVADO**: tudo OK.
- **APROVADO COM RESSALVAS**: sem FALHA, mas há NÃO VERIFICÁVEL ou NÃO PEDIDO relevantes.
- **REPROVADO**: qualquer FALHA em critério de aceite.

## Painel

O painel e a fila **não são seus**: quem escreve neles é a skill [`acompanhamento`](../acompanhamento/SKILL.md), a partir do cabeçalho do seu veredito (`Veredito`, `Contagem`) e das ressalvas. Escreva-os de forma que uma linha baste para resumir.

## Resposta final ao usuário

Devolva só: veredito, contagem por marca, as FALHAS (uma linha cada) e o caminho do arquivo de `Verificacao` gravado.
