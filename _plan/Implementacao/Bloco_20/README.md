# Bloco 20 · Cargos e delegação de acesso (administrador, professor, empresa, aluno)

**Estado:** Fases 02 a 08 implementadas e verificadas; falta a [Fase 09](Fase_09.md) (`/orquestrador 20 all`). Decisões em `_plan/_duvidas/Bloco_20_cargos_e_acessos.md`; nenhuma aberta. O painel de permissões é o Bloco 22.

Origem: pedido do dono em 24/12/2026. Hoje só existe um "grão-mestre" (a conta do administrador). O dono quer poder **criar outros administradores e delegar acesso**, e ter cargos claros para **professor**, **empresa** e **aluno**.

## O objetivo, nas palavras do dono
- Gerenciar melhor os perfis dentro do painel do administrador (aba "Acessos e perfis").
- **Funcionalidade primeiro, tela depois.** Um novo design do painel completo do administrador ainda vem. Por isso a lógica (cargos, permissões, delegação) deve ficar pronta e real **antes** dele. Se alguma tela entrar agora, é ad hoc: elementos que já existem, com estética parecida, sem redesenhar o painel.

## Fases

| Fase | O que entrega |
|---|---|
| [01](Fase_01.md) | Descrição do problema (**dispensada**) |
| [02](Fase_02.md) | Modelo de cargos, migração e cálculo de permissões |
| [03](Fase_03.md) | Conceder cargos e administrador delegado (backend) |
| [04](Fase_04.md) | Administrador de evento (backend) |
| [05](Fase_05.md) | Consulta, empresa e professor (backend) |
| [06](Fase_06.md) | Comentários do professor (backend) |
| [07](Fase_07.md) | Tela provisória de cargos e painel por cargo |
| [08](Fase_08.md) | Tela provisória do professor e da empresa, e comentários |
| [09](Fase_09.md) | Envio de curso só pelo mestre e ajustes da verificação |

Ordem: a numérica. Backend primeiro (02 a 06), telas provisórias depois (07 e 08).

## Prévia dos comentários do professor
Movida em 24/12/2026 para o **Bloco 10**, junto do protótipo do curso em par, porque é lá que o pop-up será implementado: [`../Bloco_10/modelos/curso_par.html`](../Bloco_10/modelos/curso_par.html), descrita no `README.md` do Bloco 10. As decisões de cargos e dados pessoais continuam aqui, nas dúvidas deste bloco. A reorganização das fases fica na **Fase 00 do Bloco 10**.

## Fora deste bloco
- Redesenho do painel do administrador (aguarda o novo design).
- Mudar a visualização da interface atual do aluno.
- Mostrar o comentário público ao aluno no pop-up do curso, e o clique no cartão abrir o pop-up (dúvidas 2.6 e 11): Bloco 10, Fase 00.
