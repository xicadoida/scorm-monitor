# Bloco 20 · Cargos e delegação de acesso (administrador, professor, empresa, aluno)

**Estado:** dúvidas respondidas e liberado (24/12/2026), logo depois do Bloco 17. A Fase 01 só descreve o problema; as decisões estão em `_plan/_duvidas/Bloco_20_cargos_e_acessos.md`. **Não há fases de código** até o dono responder as dúvidas abertas e as fases seguintes serem escritas.

Origem: pedido do dono em 24/12/2026. Hoje só existe um "grão-mestre" (a conta do administrador). O dono quer poder **criar outros administradores e delegar acesso**, e ter cargos claros para **professor**, **empresa** e **aluno**.

## O objetivo, nas palavras do dono
- Gerenciar melhor os perfis dentro do painel do administrador (aba "Acessos e perfis").
- **Funcionalidade primeiro, tela depois.** Um novo design do painel completo do administrador ainda vem. Por isso a lógica (cargos, permissões, delegação) deve ficar pronta e real **antes** dele. Se alguma tela entrar agora, é ad hoc: elementos que já existem, com estética parecida, sem redesenhar o painel.

## Como o bloco anda
1. [Fase 01](Fase_01.md): descreve o problema e o que existe hoje (sem código).
2. Dúvidas: define **o quê, como, por quê e quando** (arquivo de dúvidas do bloco).
3. Depois das respostas: o planejador escreve as fases de código (modelo de dados e regras no backend primeiro, tela ad hoc por último).

## Prévia dos comentários do professor
Movida em 24/12/2026 para o **Bloco 10**, junto do protótipo do curso em par, porque é lá que o pop-up será implementado: [`../Bloco_10/modelos/curso_par.html`](../Bloco_10/modelos/curso_par.html), descrita no `README.md` do Bloco 10. As decisões de cargos e dados pessoais continuam aqui, nas dúvidas deste bloco. A reorganização das fases fica na **Fase 00 do Bloco 10**.

## Fora deste bloco
- Redesenho do painel do administrador (aguarda o novo design).
- Mudar a visualização da interface atual do aluno.
