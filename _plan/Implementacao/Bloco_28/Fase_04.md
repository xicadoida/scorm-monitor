# Bloco 28 · Fase 04: Correções: dados e API
Status: bloqueada

## Pedido
O dono quer mais uma rodada sobre as ressalvas dos blocos anteriores: avaliar, planejar a abordagem e corrigir.

## Premissas
- Faz só os itens da frente **dados e API** de `_plan/Implementacao/Bloco_28/decisoes.csv` em que a coluna `Dono` está `sim` ou traz uma instrução. Instrução escrita pelo dono vale mais que a recomendação.
- `Dono` vazio ou `não`: não mexa.
- Frente sem nenhum item aprovado: registre isso no relatório e encerre sem mudar código.
- 🤖 Reconfira cada item antes de mudar; o que já não existir é só registrado.
- 🤖 Achado novo não se corrige: vai para Pendências do relatório.

## Entrega
Código e testes dos itens aprovados. No relatório, uma linha por `Id`: o que foi feito, onde e qual teste comprova.

## Depende de
- D1: o dono precisa preencher a coluna `Dono` de `decisoes.csv`.
- Fase 03.

## Escopo
- Pode mexer: `src/`, `backend/`, `tests/`, `tools/`, `docs/`, no que os itens aprovados pedirem.
- Não mexer: `public/scorm/`, o banco local, `.env*`, `_plan/`. Sem deploy, push ou dependência nova não aprovada.

## Cobertura de testes
Teste no backend para cada item, com banco descartável. Migração nova, se aprovada, é repetível, exige `--database` e `--confirm-target` e tem teste. No fim: `python3 -m unittest discover -s tests` em `backend/` (no ambiente `.venv-c001`), `node --test tests/frontend/*.test.mjs`, `npm run lint` e `npm run build`.

## Checklist de verificação (critérios de aceite)
> Estes itens são a base para seguir em frente; a próxima fase só começa depois de confirmados em `Verificacao`.

- [ ] Cada `Id` aprovado desta frente está feito ou tem o motivo de não estar
- [ ] Nenhum `Id` sem aprovação foi alterado
- [ ] Cada correção de comportamento tem teste ou conferência descrita no relatório
- [ ] Testes do backend e do frontend, lint e build passam

## Handoff
Dizer se mexeu no backend (VPS, com migração ou não), no frontend (upload manual) ou nos dois, e acrescentar o que a VPS exige em Pendências.
