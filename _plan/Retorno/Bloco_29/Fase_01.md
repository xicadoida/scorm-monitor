# Retorno · Bloco 29 · Fase 01

Status: implementada

## O que foi feito
- `_plan/Implementacao/Bloco_29/mapa_inicio.md` (novo): pedidos do Início com arquivo e linha, cenários observados, 7 defeitos numerados com passo para reproduzir e fase, e observações.
- Nenhum código alterado.
- Diagnóstico da premissa confirmado numa cópia do banco local: faltam `enrollments.source` e as três tabelas de e-mail; o original segue sem as duas migrações (`sha256sum -c` OK). As migrações rodaram sem erro na cópia e completaram o esquema. As cópias com dados reais foram apagadas do scratchpad.

## Dois desvios das regras da skill
- A entrega fica em `_plan/Implementacao/`, pasta em que a skill manda não escrever. Gravei porque o "Pode mexer" da fase lista exatamente esse arquivo.
- Li **só a primeira linha** (título) de `Fase_02.md` e `Fase_03.md`, porque a entrega pede a fase que trata cada defeito. A atribuição se baseia apenas nos títulos.

## Documentação de código (se `etapas.documentar_codigo`)
- Não se aplica: nenhum código criado ou alterado.

## Estruturas de dados (se criou ou alterou alguma)
- Nenhuma.

## Bateria de testes (um item por linha do checklist)

Ambiente: banco descartável, API em 8765, Vite em 5199, Google Chrome sem janela. Scripts em `/tmp/claude-1001/s/754957823358/scratchpad/b29/` (temporários, fora do repositório): `seed.py`, `matrix.py`, `variants.py`, `driver.mjs` (modos `base`, `each`, `down`, `hang`, `extra`, `restrito`, `repro`). As suítes de backend e frontend não foram rodadas: não houve mudança de código.

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | O mapa lista todos os pedidos do Início, com arquivo e linha | passou | `node driver.mjs base` e `each` → pedidos observados por variante, todos na tabela (1-14); `grep -n "fetch(" src/pages/Dashboard.jsx src/App.jsx` → os que sobram são de outras abas ou do player, e `logout` (linha 16); `sed -n <linha>p` das linhas citadas → todas com `fetch` |
| 2 | Cada cenário das premissas tem o resultado observado | passou | banco vazio: `matrix.py states` e `driver.mjs base` (S5, S6); desatualizado: `matrix.py matrix` (cada tabela e coluna) e S7; aluno sem inscrição: S4; cada pedido falhando: `driver.mjs each`; API fora: `down`, `hang` |
| 3 | Cada defeito tem passo para reproduzir | passou | 7 defeitos, 7 passos; observados: 1 (S7a), 2 (K3), 3 (D4), 4 (K1), 5 (K2), 6 (R1), 7 (V4) |
| 4 | Nenhuma mudança de código | passou | `git status --short --untracked-files=all` → só arquivos novos em `_plan/` (o mapa e, depois dele, este Retorno); `git diff --stat` → vazio |

Limites do que foi observado: os pedidos 15 a 19 do mapa não foram forçados a falhar (comportamento lido no código, e o mapa diz isso); o mesmo vale para as células marcadas "não testado" ou "lido no código". Os passos manuais foram executados pelo script, não à mão num navegador aberto. Nada foi conferido no Edge nem em largura de celular.

## Pendências / dúvidas
- Dono: aplicar no banco local `migrate_add_enrollment_source.py` e `migrate_add_email_rules.py` (comandos no início do mapa). Sem a primeira, o Início segue em 500.
- Planejador: o defeito 6 (curso concluído que vira restrito) tem uma parte na regra da API (`GET /progress` responde 403) que o mapa não atribui a nenhuma fase.
- Planejador: confirmar que o escopo da Fase 03 alcança `src/App.jsx` (defeito 5).
- Publicação: nada a publicar.
