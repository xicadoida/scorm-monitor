# Bloco 09 · Fase 06: Trilha na home (destaque e cartão pequeno, com pilha)

Status: bloqueada (depende da rota da jornada do Bloco 10 Fase 02)

## Pedido
Quando o último acesso for uma **trilha**, o cartão grande mostra a trilha; e o cartão pequeno de trilha é visivelmente diferente do de curso. Hoje a home não mostra trilha, porque **não existe no backend progresso nem último acesso por trilha**.

## Premissas
- **Dados:** o progresso (%), os cursos concluídos, o próximo curso e o último acesso de cada trilha vêm da **rota da jornada do aluno** do Bloco 10 Fase 02 (`GET /students/{code}/journey`), que ainda está bloqueada em perguntas ao dono. Esta fase **não cria rota própria**. 🤖 Escolhido para o cálculo de trilha existir num só lugar.
- **Cartão grande de trilha** (protótipo `#uor-H3-ia-dt-f`): capa com o caminho de pontos (um por curso) e o código `T1`, "N cursos", chamada "Continue sua trilha", título, **passos** (um por curso, concluídos preenchidos e o atual com contorno), a frase "1 de 4 cursos concluídos. Próximo: {curso}", a barra de progresso e o botão "Continuar a trilha".
- **Cartão pequeno de trilha:** selo "Trilha T1" com ícone de caminho, "1 de 4 cursos", mini caminho na capa, e **pilha** de cartões atrás. **Decisão do dono (D1, 23/12/2026): a pilha fica**, só nos cartões de trilha da home (não nas abas Trilhas e Minha jornada). Nenhum nome de trilha contém a palavra "Trilha".
- **Ordem:** a trilha entra na lista dos últimos acessos pelo último acesso mais recente de qualquer um dos seus cursos.
- **Só IAClube:** o evento não tem trilha.

## Depende de
- Bloco 10 Fase 02 (rota da jornada) implementada, e as Fases 02 a 04 deste bloco.
- Nenhuma decisão aberta do dono; só a rota da jornada (Bloco 10 Fase 02, que espera 6 respostas dele).

## Escopo (provisório)
- Pode mexer: `src/components/home/` (cartão de trilha, selo, passos), `src/utils/homeCourses.js` (mistura de curso e trilha na lista), `src/pages/Dashboard.jsx` (carregar a jornada), testes.
- Não mexer: `backend/`, `src/components/catalog/*`, `Navbar.jsx`.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Com uma trilha como último acesso, o cartão grande mostra capa com caminho, `T1`, passos, "N de M cursos concluídos", o próximo curso e "Continuar a trilha"; com curso como último acesso, continua o cartão de curso.
- [ ] 2. O cartão pequeno de trilha mostra o selo, a contagem e o mini caminho, e a pilha de cartões aparece atrás do cartão pequeno de trilha (e só nele, nunca nos cartões de curso).
- [ ] 3. No ambiente de evento nenhuma trilha aparece; sem dados da jornada (erro), a home mostra só cursos e o aviso de erro, sem quebrar.
- [ ] 4. `npm run lint` e `node --test tests/frontend/*.test.mjs` passam; sem letra abaixo de 15 px e sem rolagem horizontal de 500 a 1440 px.

## Handoff de deploy
- Frontend: upload manual de `dist/assets/` e `dist/index.html`; só funciona junto com a rota da jornada (Bloco 10 Fase 02) publicada. Nada é publicado sem autorização.
