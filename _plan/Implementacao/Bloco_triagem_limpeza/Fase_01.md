# Bloco de triagem e limpeza · Fase 01: Rodada de triagem (relatório e `triagem.csv`)

Status: pendente (sob demanda; pode rodar quantas vezes forem necessárias)

## Pedido
Classificar tudo o que é exemplo, adaptação ou rascunho no repositório e no banco local, dizendo para cada item o destino (fica, vira contrato, vira bloco novo, provisório e sai, a decidir). **Esta fase não altera o site nem apaga nada.** O resultado é a lista `triagem.csv` atualizada e um relatório da rodada.

## Premissas
- A lista inicial (`_plan/Implementacao/Bloco_triagem_limpeza/triagem.csv`, itens T01 a T14) foi montada pelo planejador com o que já se sabia; é o ponto de partida, não a lista completa.
- A rodada segue `prompt_triagem.md` e as regras do `README.md` do bloco (destinos, colunas, ambiente, risco, privacidade).
- Os três JSONs da raiz (`areas.json`, `trails.json`, `courses_merge.json`) são **fonte de contrato**, não lixo: a estrutura (chaves e relações) deve ser preservada; só os valores podem estar defasados. Esta fase compara a estrutura deles com as respostas da API (`GET /courses/public`, `/courses`, `/tracks`, `/tracks/{code}`, `/catalog`, `/catalog/filters`) e lista as divergências para o Bloco 13.
- Dado pessoal nunca entra no CSV nem no relatório. Do banco local, só nomes de tabela e contagens.
- Produção (VPS, Hostinger) não é acessada. O que só pode estar lá é listado como `a confirmar` para o dono.

## Depende de
- Nada (pode rodar a qualquer momento). Fica mais útil depois do relatório do Bloco 06 Fase 01, que já mapeou JSONs × banco × importador.

## Escopo
- Pode mexer: atualizar `_plan/Implementacao/Bloco_triagem_limpeza/triagem.csv` (todas as colunas **exceto** `Decisão do dono`) e criar ou acrescentar `_plan/Retorno/Bloco_triagem_limpeza/Fase_01.md` (uma seção "Rodada N" por execução).
- Não mexer: `src/`, `backend/`, `public/`, `public/scorm/`, `tests/`, qualquer banco, `dist/`, a coluna `Decisão do dono`, `Fase_NN.md` de qualquer bloco, qualquer arquivo listado no CSV (inclusive os que serão marcados `provisório, sai`).

## O que fazer
1. Seguir `prompt_triagem.md`: conferir as linhas existentes, procurar itens novos, classificar, preencher ambiente e risco.
2. Para os três JSONs, montar no relatório a tabela **chave do JSON × campo devolvido pela API × situação** (igual, diferente de nome, ausente na API) para cursos, trilhas e áreas.
3. Preencher `Bloco proposto` das linhas `vira bloco novo` (já existe o Bloco 13, contratos de dados do catálogo, para o formato de JSON, a exportação e as rotas por item).
4. Escrever o relatório da rodada: linhas novas, linhas alteradas, perguntas ao dono (com recomendação) e as propostas de bloco novo, na ordem de importância.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `triagem.csv` abre com BOM UTF-8 e as 13 colunas na ordem do README; todo ID é único e todo item tem `Destino`, `Ambiente` e `Risco ao apagar` preenchidos.
- [ ] 2. Todo caminho da coluna `Onde` foi conferido (existe ou foi marcado como inexistente); nenhuma linha afirma algo que não foi verificado.
- [ ] 3. A coluna `Decisão do dono` não foi alterada pelo agente (linhas novas entram como `pendente`; as antigas mantêm o valor).
- [ ] 4. O relatório `_plan/Retorno/Bloco_triagem_limpeza/Fase_01.md` traz a tabela chave do JSON × campo da API para cursos, trilhas e áreas, e a lista de propostas de bloco novo.
- [ ] 5. Nenhum dado pessoal no CSV nem no relatório, e `git status` não mostra alteração fora de `triagem.csv` e `_plan/Retorno/Bloco_triagem_limpeza/`.

## Handoff de deploy
- Nada a publicar: fase só de leitura e relatório. Sem deploy VPS, sem upload do frontend, sem migração.
