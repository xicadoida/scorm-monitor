# Bloco 08 · Fase 05: Frontend, pop-up 7.1 do curso (detalhe, capítulos e "Ir para o curso")

Status: pendente (depende da Fase 04). Referência: `Bloco_08/modelos/trilha.html`, pop-up 7.1.

## Pedido
Ao clicar em um curso da tela da trilha, abrir um pop-up com o detalhe do curso e um botão que leva ao curso.

## Premissas
- **Decisão do dono**: tipo e horas **lado a lado** acima do nome do curso. Layout do protótipo: overlay `rgba(0,0,0,.5)`; cartão branco de 674 px (máx. da tela), raio 32; topo com dois chips (tipo "Teórico"/"Prático" e horas, ex.: "3h") e botão X; título do curso em vermelho (≈32 px/800); descrição (18 px); seção "Capítulos do curso" com lista numerada (título e "N min" só quando houver minutos); botão "Ir para o curso".
- Chip de tipo omitido quando o curso não tem tipo; horas omitidas se vazio; capítulos omitidos se vazios (sem título vazio). Texto de interface com **mínimo de 15 px**.
- Componente de modal **novo e reutilizável** `src/components/Modal.jsx` (não existe nenhum hoje): `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, foco inicial no botão X e devolvido ao elemento que abriu, fecha com X, clique no overlay e **Esc**, `body` sem rolagem enquanto aberto (restaurar ao fechar/desmontar), rolagem interna se o conteúdo passar da altura. Armadilha de foco (Tab circula dentro do pop-up) é **melhoria sobre o protótipo**: incluir.
- `src/components/CourseDetailModal.jsx` usa o `Modal` e os dados de `courses[]` da Fase 03 (sem nova chamada).
- "Ir para o curso": se o aluno já está matriculado, abre o player (`onOpenCourse(course)` como em `App.jsx`); se não, inscreve com o fluxo existente de `handleEnroll(course)` (POST `/students/{code}/enroll/{course_code}`) e só então abre. Durante a inscrição o botão mostra "Inscrevendo…" e desabilita; erro mostra mensagem no próprio pop-up e mantém o pop-up aberto. Reusar o estado de matrícula que o `Dashboard` já tem; não criar outro.
- Função pura em `src/utils/courseDetail.js`: `courseTypeLabel(type)` ("theoretical"→"Teórico", "workshop"→"Prático", outro→`null`), `formatHours(h)`, `formatChapterMinutes(m)`.

## Depende de
- Bloco 08 Fase 04 (a tela chama o pop-up) e Fase 03 (dados).

## Escopo
- Pode mexer: `src/components/Modal.jsx` e `CourseDetailModal.jsx` + CSS (novos), `src/utils/courseDetail.js` (novo), `src/pages/TrackDetail.jsx` e `Dashboard.jsx` (ligar o pop-up e a inscrição), testes novos em `tests/frontend/`.
- Não mexer: `backend/`, player, `public/scorm/`, rotas de matrícula.

## Cobertura de testes (obrigatória, `node:test`)
- Funções puras: rótulos de tipo, horas e minutos, incluindo valores vazios.
- SSR do pop-up: tipo e horas na mesma linha antes do nome; ausência de tipo/capítulos omite o bloco; `role="dialog"`, `aria-modal`, `aria-labelledby` apontando ao título.
- Navegador (`*.browser.mjs`, playwright-core + Edge): abre, foco no X, Esc fecha, clique fora fecha, Tab não escapa, rolagem do corpo bloqueada e restaurada, foco volta ao botão de origem.
- "Ir para o curso" com matrícula faz POST e abre o player; com falha mostra erro e não fecha.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Clique em curso da trilha abre o pop-up com tipo e horas lado a lado acima do nome, descrição e capítulos.
- [ ] 2. X, Esc e clique no overlay fecham; foco volta ao item de origem; rolagem do fundo é bloqueada e restaurada.
- [ ] 3. "Ir para o curso" inscreve (se preciso) e abre o curso; erro de inscrição aparece no pop-up.
- [ ] 4. Dados ausentes (tipo, capítulos, horas) não deixam rótulo órfão; funciona em 1280, 1024 e 500 px.
- [ ] 5. `node --test tests/frontend/*.test.mjs`, `npm run lint` e `npm run build` passam.

## Handoff de deploy
Só frontend: **upload manual** de `dist/assets/` e `dist/index.html`, junto com a Fase 04. Sem deploy no VPS por esta fase.
