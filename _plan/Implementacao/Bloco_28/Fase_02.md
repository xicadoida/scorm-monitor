# Bloco 28 · Fase 02: Plano de abordagem e lista para o dono aprovar
Status: pendente

## Pedido
O dono quer mais uma rodada sobre as ressalvas dos blocos anteriores: avaliar, planejar a abordagem e corrigir.

## Premissas
- Parte de `avaliacao.csv`; só os itens `confirmado` e `só na mão`.
- 🤖 Nada é corrigido antes de o dono aprovar: boa parte dos itens exige escolha de comportamento, texto ou aparência.
- 🤖 Itens que se resolvem juntos formam um lote. Cada item vai para uma das frentes das Fases 03 a 07: acesso e permissões (03), dados e API (04), comportamento das telas (05), visual, texto e acessibilidade (06), testes, ferramentas e sobras (07).
- 🤖 Escreva a recomendação para quem não lê código: o que muda para a pessoa, em uma frase. A primeira opção é sempre a recomendada.

## Entrega
- `_plan/Implementacao/Bloco_28/decisoes.csv` (UTF-8 com BOM): `Id,Frente,Lote,Gravidade,O que acontece hoje,Recomendação,Alternativa,Tamanho,Exige migração,Dono`. A coluna `Dono` sai **vazia**: o dono preenche `sim`, `não` ou o que quer no lugar. Ordem: gravidade, depois lote.
- `_plan/Implementacao/Bloco_28/abordagem.md`: os lotes, na ordem proposta, com arquivos prováveis, risco e teste de cada um; no topo, um resumo de até uma página para o dono.
- `_plan/Implementacao/Bloco_28/roteiro_na_mao.md`: os itens `só na mão` juntados por tela, com passo, resultado esperado e campo para anotar.

## Depende de
- Fase 01 verificada.

## Escopo
- Pode mexer: os três arquivos acima. Nenhum código.
- Não mexer: `src/`, `backend/`, `tests/`, `public/`, o banco local, `.env*`, `Bloco_27/ressalvas.csv` (só leitura) e os outros arquivos de `_plan/`.

## Cobertura de testes
Sem mudança de código.

## Checklist de verificação (critérios de aceite)
> Estes itens são a base para seguir em frente; a próxima fase só começa depois de confirmados em `Verificacao`.

- [ ] Todo item `confirmado` da avaliação está em `decisoes.csv`, com recomendação e frente
- [ ] `decisoes.csv` abre como CSV, com a coluna `Dono` vazia
- [ ] Todo item `só na mão` está em `roteiro_na_mao.md`
- [ ] Nenhuma mudança de código

## Handoff
No relatório, dizer ao dono onde preencher `decisoes.csv` e que as Fases 03 a 07 esperam isso.
