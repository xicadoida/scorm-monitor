# Bloco 23 · Fase 11: Cantinho na versão final do design

Status: bloqueada (espera o retorno do responsável pelo design; dúvida 5)

## Pedido
Aplicar no modo admin a versão final do botão de voltar para a tela do aluno. Pedido do dono (28/12/2026): o bloco é importante e roda logo, com esta fase esperando o retorno sobre `modelos/voltar_aluno.html`.

## Premissas
- A Fase 01 constrói o cantinho no estilo E7 de `_plan/Implementacao/Bloco_23/modelos/voltar_aluno.html`, que é a **preferência provisória** do dono: botão redondo com escudo, embaixo, alinhado ao começo do cabeçalho, que abre `Visão do aluno`.
- Estilo final (E1 a E7) e texto do botão: **em aberto**. Quem desbloqueia escreve aqui o estilo, o texto e a fala do dono antes de implementar.
- Se o retorno confirmar o E7 com o mesmo texto, não há código a mudar: marcar a fase como dispensada.
- A dock do administrador na tela do aluno não muda (Fase 00).

## Depende de
- Fase 01 do Bloco 23
- Retorno do responsável pelo design (dúvida 5)

## Escopo
- Pode mexer: o componente do cantinho e o que o usa em `src/components/admin/`, `src/pages/AdminPage.jsx`, `src/styles/`, testes em `tests/frontend/`.
- Não mexer: `backend/`, `public/scorm/`, telas do aluno, `AdminDock.jsx`, `AdminDock.css`, `src/utils/adminDock.js`.

## Cobertura de testes
- O botão final leva à tela do aluno sem encerrar a sessão; os testes do cantinho da Fase 01 acompanham o desenho final.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. As Premissas registram o estilo e o texto finais, com a fala do dono.
- [ ] 2. O painel mostra a volta no estilo final em 1920, 1280 e 500 px, e ela chama `onBack`.
- [ ] 3. Não sobra código do estilo provisório, e a dock do aluno não mudou.
- [ ] 4. `npm run lint`, `node --test tests/frontend/*.test.mjs` e `npm run build` passam.

## Handoff de deploy
Só frontend: upload manual.
