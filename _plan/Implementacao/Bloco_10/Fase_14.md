# Bloco 10 · Fase 14: O clique no cartão abre o pop-up em todas as listas

Status: pendente (depende das Fases 11 e 13)

> Fase **nova** (28/12/2026): a decisão já estava tomada e nenhuma fase a fazia.

## Pedido
Em todas as listas em que o aluno vê um curso, clicar no cartão abre o pop-up de detalhes antes de entrar no curso. O botão do cartão continua indo direto.

## Premissas
- **Decisão do dono (24/12/2026):** clicar em **qualquer lugar do cartão, menos no botão vermelho**, abre primeiro o pop-up de detalhes. O **botão vermelho** continua indo direto ao curso (ou inscrevendo, como hoje). Vale em **todas** as listas em que o aluno vê um curso: Minha jornada, Início, aba Cursos e tela da trilha.
- A tela da trilha já abre o pop-up (Fases 05 do Bloco 08 e 11 deste bloco). Falta: Minha jornada, Início (IAClube e evento), aba Cursos (IAClube e evento). Telas de administrador, professor e empresa não mudam.
- O pop-up é o **mesmo componente** (`CourseDetailModal`, já no formato da Fase 11), com os comentários da Fase 13 dentro. Não criar outro.
- 🤖 **Fora da trilha não há par:** os cartões de curso continuam dois (Essentials e Hands On), e o pop-up de cada um mostra só aquele curso, em uma coluna.
- 🤖 **Dados:** as listas não trazem descrição nem capítulos. Rota nova `GET /courses/{course_code}/detail`, só com login, que devolve o mesmo formato de um item de `courses[]` de `GET /tracks/{code}` (`course_code`, `title`, `access`, `short_description`, `description`, `course_type`, `duration_hours`, `thumbnail_url`, `chapters`, `pair_key` nulo, `pair_role`, `pair_name`). Responde **404** para curso que a pessoa não vê nas listas (inativo, não publicado ou de outro ambiente), usando as regras que as listas já usam (`published_filters` e `course_is_available_for_event`). Curso `closed` ou `paid` visível responde 200: o pop-up mostra "Acesso restrito". O administrador segue as regras que já valem para ele.
- 🤖 **Carregamento:** o pop-up abre na hora com o que o cartão já sabe (título) e completa quando a resposta chega. Se falhar, mostra "Não foi possível carregar os detalhes." e mantém o botão de entrar.
- 🤖 **Acesso por teclado:** o título do cartão vira um `button` cuja área de clique cobre o cartão; o botão de ação fica acima dela. Nada de um controle dentro de outro. Nos carrosséis da Minha jornada, arrastar continua sem contar como clique.
- Matrícula e abertura do curso usam as funções que as listas já usam (`handleEnroll`, `onOpenCourse`, `openCourseFromJourney`).

## Depende de
- Fase 09 (`pair_role`, `pair_name`), Fase 11 (pop-up) e Fase 13 (comentários no pop-up).

## Escopo
- Pode mexer: `backend/routes/courses.py` (rota nova), `backend/tests/`, `src/pages/Dashboard.jsx`, `src/pages/Journey.jsx`, `src/components/catalog/CatalogCard.jsx`, `src/components/home/`, `src/components/journey/JourneyCourseCard.jsx`, um componente novo que busca o detalhe e mostra o `CourseDetailModal`, CSS dos cartões, `tests/frontend/`.
- Não mexer: o desenho dos cartões, o que o botão vermelho faz, cartões de trilha, telas de administrador e de cargos, `public/scorm/`.
- Conferir se `renderCourseCard` (`Dashboard.jsx`) ainda é usada; se for, entra na regra.
- Sem migração.

## Cobertura de testes
- Backend (`unittest`): curso visível devolve o detalhe com capítulos em ordem; inativo, não publicado e de outro evento dão 404; restrito devolve 200; sem login, 401 ou 403; nenhum dado pessoal na resposta.
- Frontend (`node:test` e `*.browser.mjs` com API simulada): em cada lista, clicar no cartão abre o pop-up e não abre o curso; clicar no botão vermelho não abre o pop-up e faz o de antes; Enter no título abre; Esc fecha; falha na rota mostra a mensagem.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Na Minha jornada, no Início e na aba Cursos (IAClube e evento), clicar fora do botão vermelho abre o pop-up com descrição e capítulos.
- [ ] 2. O botão vermelho continua abrindo o curso ou inscrevendo, sem passar pelo pop-up.
- [ ] 3. `GET /courses/{code}/detail` responde 404 para o que a pessoa não vê e 200 para o restrito visível, coberto por teste.
- [ ] 4. Tudo funciona por teclado; 1280, 1024 e 500 px sem rolagem horizontal.
- [ ] 5. `python -m unittest discover -s tests` (em `backend/`), `npm run lint`, `npm run build` e `node --test tests/frontend/*.test.mjs` passam.

## Handoff de deploy
Backend sem migração (VPS: ver Bloco X), depois o upload manual do frontend.
