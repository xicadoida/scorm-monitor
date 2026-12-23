# Bloco 18 · Fase 03: Painel admin, botão de zerar o progresso

Status: pendente

## Pedido
O administrador zera pela tela o progresso de um aluno num curso, para testar a medição sem mexer no banco.

## Premissas
- Usa a rota `POST /students/{student_code}/courses/{course_code}/reset-progress` (Fase 02), que devolve quantas sessões foram arquivadas.
- 🤖 O botão "Zerar progresso" fica no painel admin, onde já se veem as sessões ou os cursos de um aluno (`src/pages/AdminPage.jsx`), uma ação por aluno e curso.
- Antes de zerar, confirmação com o nome do aluno e do curso e o que some: conclusão, nota, ponto de retomada e a atividade substitutiva da frequência. A matrícula continua.
- Depois, a lista se atualiza e um aviso diz quantas sessões foram guardadas. Em erro, a mensagem da API aparece e nada muda na tela.
- 🤖 Se o navegador guardar registro local de conclusão (`completion_<aluno>_<curso>` em `localStorage`, gravado em `src/App.jsx`), conferir se algum lugar lê esse registro; se ler, o curso zerado não pode aparecer como concluído.
- Sem texto abaixo de 15 px no que for novo.

## Depende de
- Fase 02.

## Escopo
- Pode mexer: `src/pages/AdminPage.jsx`, `src/utils/`, `tests/frontend/`.
- Não mexer: `backend/`, player, `public/`.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. O painel admin tem a ação "Zerar progresso" por aluno e curso, e só chama a API depois da confirmação.
- [ ] 2. Cancelar não faz pedido nenhum; erro da API aparece na tela.
- [ ] 3. Depois de zerar, o curso reaberto começa do início (conferido em navegador com o pacote de teste).
- [ ] 4. `npm run lint`, `npm run build` e `node --test tests/frontend/*.test.mjs` passam.

## Handoff de deploy
Upload manual do frontend, depois de a rota da Fase 02 estar publicada. VPS: ver Bloco X.
