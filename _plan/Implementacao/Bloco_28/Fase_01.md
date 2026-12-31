# Bloco 28 · Fase 01: Avaliação do que sobrou
Status: pendente

## Pedido
O dono quer mais uma rodada sobre as ressalvas dos blocos anteriores: avaliar, planejar a abordagem e corrigir.

## Premissas
- Matéria-prima: `_plan/Implementacao/Bloco_27/ressalvas.csv` (787 linhas em 31/12/2026: 171 `precisa de você`, 82 `corrigida`, 71 `só dá para conferir na mão`, 280 `não vale corrigir`, 183 `já resolvida`).
- Somam-se os achados novos do próprio Bloco 27: ressalvas em `_plan/Verificacao/Bloco_27/` e, em `_plan/Retorno/Bloco_27/`, o que aparece em Pendências como "visto fora das ressalvas". A leitura dessas pastas está autorizada.
- 🤖 Entram: todas as `precisa de você`, os achados novos e, das `não vale corrigir`, só as que tocam dado pessoal, permissão, isolamento entre eventos ou perda de dado (segunda opinião).
- 🤖 Cada item é reconferido no código atual. Repetidos viram um só, citando as linhas de origem.
- 🤖 Gravidade: `A` dado, segurança ou acesso; `B` função que não funciona ou engana; `C` visual, texto ou acessibilidade; `D` testes, ferramentas, sobras e publicação.

## Entrega
`_plan/Implementacao/Bloco_28/avaliacao.csv` (UTF-8 com BOM): `Id,Origem,Bloco,Fase,Item,Gravidade,Situação atual,Evidência`. `Situação atual`: `confirmado`, `já resolvido`, `não reproduz`, `só na mão`.

## Depende de
- Bloco 27 concluído.

## Escopo
- Pode mexer: `_plan/Implementacao/Bloco_28/avaliacao.csv`. Nenhum código.
- Não mexer: `src/`, `backend/`, `tests/`, `public/`, o banco local, `.env*`, `Bloco_27/ressalvas.csv` (só leitura) e os outros arquivos de `_plan/`.

## Cobertura de testes
Sem mudança de código. Testes rodados para provar um defeito ficam fora do repositório, com banco descartável.

## Checklist de verificação (critérios de aceite)
> Estes itens são a base para seguir em frente; a próxima fase só começa depois de confirmados em `Verificacao`.

- [ ] `avaliacao.csv` cobre todas as linhas `precisa de você` do Bloco 27 (cada `Id` cita a origem, e a soma das origens fecha)
- [ ] Toda linha tem `Gravidade` e `Situação atual`
- [ ] Cada `confirmado` e `já resolvido` aponta arquivo, teste ou comando
- [ ] `git status` não mostra mudança de código feita por esta fase

## Handoff
Nada a publicar. Informar no relatório os totais por gravidade.
