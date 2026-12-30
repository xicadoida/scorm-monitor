# Bloco 25 · Fase 02: Concluídos no fim da fila e textos de aba vazia (frontend)

Status: pendente

## Pedido
Onde houver uma fila de cursos do aluno (Início e Minha jornada), os concluídos vão para o fim, ainda visíveis e com 100%. A aba Trilhas vazia ganha texto próprio.

## Premissas
- Decisão do dono (29/12/2026): "perder prioridade" é aparecer no fim da fila quando há várias opções. O curso não some; os demais mantêm a ordem atual entre si, e os concluídos também mantêm a ordem atual entre si.
- Filas cobertas: na Minha jornada, carrossel e grade de cursos (abas Tudo e Cursos); no Início (IAClube e evento), a lista "Últimos acessos" (cartão em destaque e laterais), aplicando a ordem antes do corte no limite.
- A lista "Outros cursos" só tem cursos sem inscrição e não muda. O catálogo "Todos os cursos" já põe concluídos no fim (`getPublicPriority`) e não muda.
- 🤖 A regra é para cursos. Trilhas continuam com favoritas na frente e depois por último acesso.
- Concluído é o mesmo critério que cada tela já usa: `journeyStatus(progress) === "con"` na jornada; `progressData[course_code].completed` no Início.
- 🤖 Textos de vazio, sem busca nem filtro. Aba Trilhas: "Nenhuma trilha por aqui. Abra uma trilha ou marque como favorita." Aba Cursos: "Você ainda não começou nenhum curso." Aba Tudo: o texto atual.

## Depende de
- Fase 01

## Escopo
- Pode mexer: `src/utils/journey.js`, `src/utils/homeCourses.js`, `src/pages/Journey.jsx`, `src/pages/Dashboard.jsx` (só a montagem de `latestCourses`), `tests/frontend/`.
- Não mexer: `backend/`, desenho e CSS dos cartões, ordem das trilhas, catálogo.

## O que fazer
1. Criar função pura que joga os concluídos para o fim mantendo a ordem (ordenação estável) e aplicá-la nas filas cobertas.
2. `journeyEmptyMessage` recebe a aba e devolve o texto de cada uma.
3. Conferir se o painel "Continue de onde parou" e os contadores continuam iguais.
4. Ajustar os testes defasados (`journey*.test.mjs`, `homeCourses.test.mjs` e os de navegador que citem a ordem ou o texto).

## Cobertura de testes
- Concluído com acesso mais recente fica depois dos não concluídos, na jornada e no Início.
- Só concluídos: a lista não fica vazia e o destaque do Início é o primeiro deles.
- Aba Trilhas vazia com cursos inscritos mostra o texto de trilhas.

## Handoff de deploy
Upload manual do frontend na Hostinger.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Na jornada, um curso concluído acessado por último aparece depois dos não concluídos, ainda com 100% (teste).
- [ ] 2. No Início, o destaque é um curso não concluído quando houver algum (teste).
- [ ] 3. A aba Trilhas sem trilhas mostra o texto próprio (teste).
- [ ] 4. `node --test tests/frontend/*.test.mjs`, `npm run lint` e `npm run build` passam.
