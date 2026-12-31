# Retorno · Bloco 28 · Fase 01

Status: implementada

## O que foi feito
- `_plan/Implementacao/Bloco_28/avaliacao.csv` (novo, UTF-8 com BOM): 209 itens.
  - 157 vêm das 171 linhas `precisa de você` (repetidas viraram um item só).
  - 34 vêm de 36 linhas `não vale corrigir` que tocam dado pessoal, permissão, isolamento entre eventos ou perda de dado (segunda opinião).
  - 18 são achados novos do Bloco 27.
- `Origem` usa `ressalvas.csv:<linha do arquivo, cabeçalho = 1>` e o caminho do veredito ou do Retorno.
- Nenhum código alterado.

### Totais

| Gravidade | confirmado | já resolvido | não reproduz | só na mão | Total |
|---|---|---|---|---|---|
| A (dado, segurança, acesso) | 60 | 0 | 0 | 0 | 60 |
| B (não funciona ou engana) | 73 | 0 | 0 | 0 | 73 |
| C (visual, texto, acessibilidade) | 52 | 0 | 0 | 1 | 53 |
| D (testes, ferramentas, sobras, publicação) | 16 | 1 | 1 | 5 | 23 |
| Total | 201 | 1 | 1 | 6 | 209 |

### Como ler o `confirmado`
- Quer dizer que a condição descrita continua no código atual. Não quer dizer que seja defeito: várias linhas da segunda opinião são regra aceita antes e seguem como estavam.
- A maior parte foi conferida por leitura do código. Foram executados: sondas na API com banco temporário (evidência começa com "sonda na API"), leitura `mode=ro` do banco local, `npm audit` e três arquivos de teste (`test_email_rules.py`, `test_student_preferences.py`, `heartbeat.test.mjs`).
- Nenhum teste de navegador nem medida em pixels foi repetido. Nos itens visuais a evidência diz isso.

## Documentação de código (`etapas.documentar_codigo`)
- Não se aplica: a fase não altera código.

## Estruturas de dados
- Estrutura: `_plan/Implementacao/Bloco_28/avaliacao.csv`.
- Chaves: `Id` (`B28-NNN`), `Origem` (lista separada por `; `), `Bloco`, `Fase`, `Item`, `Gravidade`, `Situação atual`, `Evidência`.
- Valores controlados: `Gravidade` = `A`, `B`, `C`, `D`; `Situação atual` = `confirmado`, `já resolvido`, `não reproduz`, `só na mão`.
- Origem única de: situação atual dos itens reavaliados neste bloco.

## Bateria de testes

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | Cobre todas as linhas `precisa de você` e a soma das origens fecha | passou | script de geração, comparando com o `ressalvas.csv` → `pdv 171 citadas 171 faltam []`, `repetidas []` |
| 2 | Toda linha tem `Gravidade` e `Situação atual` | passou | releitura com `csv.DictReader` → `linhas 209`, `ids unicos 209`, `vazios []` |
| 3 | Cada `confirmado` e `já resolvido` aponta arquivo, teste ou comando | passou | conferência automática de arquivo e número de linha citados. As sobras são do próprio conferidor: `.browser.mjs` usado como sufixo, `areas.json`, `trails.json` e `courses_merge.json` lidos como `.js`, e `public/.htaccess`, cuja extensão ele não reconhece |
| 4 | `git status` sem mudança de código feita pela fase | passou | `git status --short -- src backend tests public tools` → vazio |

## Pendências / dúvidas
- Apareceram durante a execução, e não são desta fase: `_plan/Implementacao/indice.md` modificado e `_plan/Implementacao/Bloco_29/` não rastreado (gravados às 07:51:47). Não foram abertos nem tocados. Conferir antes de um commit.
- Itens de VPS dos vereditos (`Bloco_X/pendencias_vps.md` sem linha do Bloco 27; banco da VPS por confirmar) ficaram fora do CSV, pela regra do perfil do projeto de não listar a VPS como ressalva.
- As sondas ficaram fora do repositório, na pasta temporária da sessão, e não são permanentes.
