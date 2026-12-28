# Bloco 21 · Fase 02: Planejar a solução para baixar o pacote SCORM

Status: dispensada (28/12/2026: o planejamento foi feito; as fases de código são a 03 e a 04)

## Pedido
Fase **só de planejamento**, executada pelo **planejador** depois que a Fase 01 for verificada. Com o `Estudo.md` pronto e as decisões do dono sobre o caminho, escrever as fases de código que fazem o **administrador mestre** baixar e verificar o pacote SCORM de qualquer curso. Não escreve código.

## Premissas
- Regra do dono (24/12/2026): só o administrador mestre baixa; a solução deve ser a que o estudo da Fase 01 recomendar e o dono aprovar.
- O planejador lê `Estudo.md` e as dúvidas do bloco; decisões que só o dono toma vão para `_plan/_duvidas/Bloco_21_baixar_pacote_scorm.md` (skill `formatar-duvidas`).
- Cada fase nova segue o modelo de fase (Pedido, Premissas, Depende de, Escopo, Cobertura de testes, Checklist, Handoff). Fases de backend com migração ou rota nova vão para a lista de deploy da VPS (adiada; ver Bloco X).
- Se o estudo concluir que o original não foi guardado, as fases cobrem também o que fazer com os cursos já no ar.

## Depende de
- Fase 01 do Bloco 21 (verificada) e decisão do dono sobre o caminho.

## Escopo
- Pode mexer: `Fase_NN.md` novas do Bloco 21, `indice.md`, `painel.csv`, `fila.csv`, as dúvidas do bloco.
- Não mexer: qualquer código, `Retorno/`, `Verificacao/`.

## Cobertura de testes
- Não se aplica: fase de planejamento. As fases criadas trazem a própria cobertura (acesso só do mestre, registro de download, arquivo íntegro).

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Existem fases de código novas no Bloco 21, cada uma com checklist verificável e escopo "Pode mexer" e "Não mexer".
- [ ] 2. Alguma fase garante que só o administrador mestre baixa o pacote, com teste de acesso negado para os demais cargos.
- [ ] 3. `indice.md`, `painel.csv` e `fila.csv` refletem as fases novas, e as decisões do dono estão nas Premissas, não só nas dúvidas.
- [ ] 4. Nenhum código foi alterado por esta fase.

## Handoff de deploy
Nada a publicar: só planejamento. As fases criadas trazem o próprio handoff.
