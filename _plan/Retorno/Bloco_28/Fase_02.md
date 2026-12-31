# Retorno · Bloco 28 · Fase 02

Status: implementada

## O que foi feito
- `_plan/Implementacao/Bloco_28/decisoes.csv` (novo): os 201 itens `confirmado`, em 27 lotes e 5 frentes, ordenados por gravidade e lote, com a coluna `Dono` vazia.
- `_plan/Implementacao/Bloco_28/abordagem.md` (novo): resumo para o dono e os 27 lotes na ordem proposta, com arquivos prováveis, risco e teste.
- `_plan/Implementacao/Bloco_28/roteiro_na_mao.md` (novo): os 6 itens `só na mão`, juntados por tela, com passo, resultado esperado e campo para anotar.

**Para o dono:** preencher a coluna `Dono` de `_plan/Implementacao/Bloco_28/decisoes.csv` com `sim`, `não` ou o que quer no lugar. As Fases 03 a 07 esperam esse preenchimento.

## Documentação de código (se `etapas.documentar_codigo`)
- Não se aplica: a fase não muda código.

## Estruturas de dados (se criou ou alterou alguma)
- Estrutura: `decisoes.csv` (UTF-8 com BOM) · Chaves: `Id,Frente,Lote,Gravidade,O que acontece hoje,Recomendação,Alternativa,Tamanho,Exige migração,Dono`
- Valores controlados: `Frente` = as 5 das Fases 03 a 07; `Lote` = `L01` a `L27` com nome, cada lote dentro de uma só frente; `Gravidade` = A, B, C, D; `Tamanho` = P, M, G; `Exige migração` = sim, não; `Dono` vazio.
- Origem única de: recomendação, alternativa, lote e tamanho de cada item. `Id` e `Gravidade` vêm de `avaliacao.csv`.

## Bateria de testes (um item por linha do checklist)

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | Todo `confirmado` está em `decisoes.csv`, com recomendação e frente | passou | script Python com `csv` cruzando com `avaliacao.csv` → `confirmados 201 faltando 0 sobrando 0`; `sem recomendacao 0 sem frente 0` |
| 2 | `decisoes.csv` abre como CSV, com `Dono` vazia | passou | mesmo script, leitura com `strict=True` → `BOM True`, `linhas 201 colunas por linha {10}`, `Dono preenchido 0`. Não aberto no Excel |
| 3 | Todo `só na mão` está em `roteiro_na_mao.md` | passou | mesmo script → `so na mao ['B28-186', 'B28-191', 'B28-198', 'B28-199', 'B28-200', 'B28-207'] faltando no roteiro []` |
| 4 | Nenhuma mudança de código | passou | `git status --short` → só caminhos de `_plan/` (o `indice.md` modificado e o `Bloco_29/` já estavam assim antes da fase) |

Fumaça: os arquivos e testes citados em `abordagem.md` existem no repositório (conferido por script; a única sobra é o sufixo `.component.test.mjs` usado como texto). Os passos de `roteiro_na_mao.md` não foram executados: são para o dono.

## Pendências / dúvidas
- As recomendações partem da evidência de `avaliacao.csv`; o código foi relido só em parte dos itens. Cada fase de correção precisa confirmar antes de mudar.
- A fase não define o que cada letra de gravidade significa; os arquivos só dizem que A vem primeiro.
- Os 6 itens `só na mão` ficaram no roteiro e fora de `decisoes.csv`, que o checklist pede só para os `confirmado`.
- B28-201 corrige um roteiro em `_plan/` (Bloco 24): a Fase 07 precisa liberar esse caminho.
