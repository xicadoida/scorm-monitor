# Bloco 09 · Fase 08: Frontend, última trilha no cartão pequeno de baixo

Status: pendente

## Pedido
Na home do IAClube, o cartão pequeno **de baixo** é sempre a última trilha do aluno. O de cima é o curso anterior. O grande continua o último curso.

## Premissas
- Ordem pedida pelo dono (23/12/2026): destaque = curso mais recente; lateral de cima = curso anterior; lateral de baixo = última trilha.
- 🤖 O cartão grande passa a ser sempre curso: a trilha tem lugar fixo e não se repete no destaque (muda a regra antiga de "trilha em destaque").
- Sem trilha (ou erro na rota), o lugar de baixo mostra o terceiro curso, como hoje. 🤖
- Abrir a tela de uma trilha (`src/pages/TrackPage` ou onde a trilha é carregada em `Dashboard.jsx`) chama `POST /tracks/{code}/visit`; falha é silenciosa. Ao voltar para o Início, a trilha nova já aparece.
- Cartão de trilha: selo "Trilha T1" com ícone de caminho, "1 de 4 cursos", mini caminho na capa e **pilha** de cartões atrás (decisão D1 do bloco), botão "Continuar". Prévia: `Bloco_09/modelos/inicio.html`. Nenhum nome de trilha contém "Trilha".
- Só IAClube.

## Depende de
- Fase_06

## Escopo
- Pode mexer: `src/components/home/`, `src/utils/homeCourses.js`, `src/pages/Dashboard.jsx`, tela da trilha, testes em `tests/frontend/`.
- Não mexer: `backend/`, `src/components/catalog/`, `Navbar.jsx`.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Abrir uma trilha e voltar ao Início mostra essa trilha no cartão pequeno de baixo, com selo, contagem e pilha.
- [ ] 2. O destaque é o último curso e o lateral de cima é o curso anterior.
- [ ] 3. Sem trilha ou com a rota falhando, o lugar mostra o terceiro curso, sem quebrar; no evento nenhuma trilha aparece.
- [ ] 4. `npm run lint` e `node --test tests/frontend/*.test.mjs` passam; sem letra abaixo de 15 px e sem rolagem horizontal de 500 a 1440 px.

## Handoff de deploy
Upload manual de `dist/assets/` e `dist/index.html`, junto com a Fase 06 publicada.
