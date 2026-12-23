# Bloco de triagem e limpeza · Fase 02: Execução da limpeza (só sob ordem expressa do dono)

Status: bloqueada

## Pedido
Apagar, no ambiente **local**, somente o que o dono aprovou na `triagem.csv` como `provisório, sai`, com backup antes e relatório do que foi feito.

## Premissas
- **Só roda quando o dono disser, por escrito, que o resto está fechado** e que a limpeza pode começar. Sem essa ordem, a fase fica `bloqueada`: nenhum agente a inicia por conta própria, nem o orquestrador.
- Só entra uma linha com `Destino` = `provisório, sai` **e** `Decisão do dono` = `aprovado`. Qualquer outra combinação é ignorada.
- Linha com `Risco ao apagar` = `alto` exige confirmação por escrito do dono **de novo**, item por item, no momento da execução.
- O banco local fica em `.venv-c001/local-dev.db` (o `zLimpar.md` da raiz tem comandos antigos de limpeza; **não executá-los** sem passar por esta fase).
- Produção (VPS, Hostinger) não é tocada. As linhas com `Ambiente` = `também em produção` viram uma lista de passos para o dono executar.

## Depende de
- Fase 01 com ao menos uma rodada verificada e sem linhas `a decidir`.
- Ordem expressa do dono (não há como automatizar).
- Os blocos que dependem dos dados de exemplo estarem fechados (o dono decide quais).

## Escopo
- Pode mexer: só os itens aprovados da `triagem.csv` (arquivos, pastas e linhas do banco local); atualizar `Situação` para `executado` e `Observação`; criar `_plan/Retorno/Bloco_triagem_limpeza/Fase_02.md`.
- Não mexer: qualquer item não aprovado, `src/`, `backend/` (código), `public/scorm/`, produção, a coluna `Decisão do dono`, `git commit` e `git push` (quem comita é o dono).

## O que fazer
1. Listar no relatório, antes de qualquer ação, as linhas que serão executadas (ID, item, onde, risco) e conferir uma a uma com o CSV.
2. **Backup**: cópia do banco local e das pastas a apagar para um lugar fora do repositório, com o caminho registrado no relatório.
3. Executar na ordem do menor para o maior risco. Antes de apagar linhas do banco, contar quantas serão atingidas e conferir com o esperado; se a contagem não bater, parar e relatar.
4. Depois de cada item: reconferir que o que **não** estava na lista continua no lugar (por exemplo, os JSONs da raiz).
5. Atualizar `Situação` das linhas executadas e relatar o que ficou para o dono fazer em produção.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: esta fase só termina quando todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. O relatório traz a ordem expressa do dono (data e trecho) e a lista dos itens executados, todos com `Destino` = `provisório, sai` e `Decisão do dono` = `aprovado` no CSV.
- [ ] 2. Existe backup do banco local e das pastas apagadas fora do repositório, e o relatório cita o caminho.
- [ ] 3. Nada fora da lista foi alterado: `areas.json`, `trails.json`, `courses_merge.json`, `src/`, `backend/` e `public/scorm/` seguem iguais (`git status` e `git diff`).
- [ ] 4. As contagens do banco antes e depois batem com o esperado; nenhum aluno real foi removido.
- [ ] 5. As linhas `também em produção` estão no relatório como passos para o dono, sem nenhuma ação em produção.

## Handoff de deploy
- Nada a publicar. Só ambiente local. O que existir em produção é passo manual do dono, descrito no relatório.
