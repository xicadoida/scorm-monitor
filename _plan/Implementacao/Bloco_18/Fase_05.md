# Bloco 18 · Fase 05: Telas mostram o percentual real, e roteiro de teste

Status: pendente (depende da Fase 04)

## Pedido
As barras e anéis de progresso passam a mostrar o percentual medido, e o dono ganha um roteiro curto para conferir na mão, zerando e testando de novo.

## Premissas
- `GET /progress/{student_id}/{course_id}` devolve `progress_percent` (0 a 100).
- Hoje o percentual é estimado por `estimateProgress` (`src/utils/homeCourses.js`), usado na home (`HomeIAClube.jsx` e a do evento) e em `Dashboard.jsx`. Ela passa a usar `progress_percent` quando vier número, e mantém a estimativa quando não vier (API antiga).
- O status do curso ("Não iniciado", "Em andamento", "Concluído") continua com a regra atual: curso aberto e com 0% é "Em andamento".
- Voltar do curso para a tela atualiza o número sem recarregar a página.
- Roteiro em `docs/TESTE_PROGRESSO.md`, em linguagem simples: matricular, abrir, completar um capítulo, conferir 20% (ou a fração do curso), zerar no painel admin, repetir, fazer o quiz reprovando e aprovando.

## Depende de
- Fase 04. A Fase 03 para o passo de zerar do roteiro.

## Escopo
- Pode mexer: `src/utils/homeCourses.js`, `src/components/home/`, `src/pages/Dashboard.jsx`, `docs/TESTE_PROGRESSO.md` (novo), `tests/frontend/`.
- Não mexer: `backend/`, player, `public/`.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Com `progress_percent` 40, as barras da home e da lista de cursos mostram 40%; sem o campo, mostram a estimativa antiga.
- [ ] 2. Voltar do curso atualiza o número sem recarregar.
- [ ] 3. `docs/TESTE_PROGRESSO.md` existe com os passos e o resultado esperado em cada um.
- [ ] 4. `npm run lint`, `npm run build` e `node --test tests/frontend/*.test.mjs` passam.

## Handoff de deploy
Upload manual do frontend, depois de a Fase 04 estar publicada. VPS: ver Bloco X.
