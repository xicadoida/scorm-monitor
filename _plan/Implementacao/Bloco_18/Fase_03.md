# Bloco 18 · Fase 03: Painel admin, botão de zerar o progresso

Status: pendente

## Pedido
O administrador zera pela tela o progresso de um aluno num curso, sem mexer no banco.

## Premissas
- Usa `POST /students/{student_code}/courses/{course_code}/reset-progress` (Fase 02), que devolve `{"archived": n}`.
- **Onde:** na ficha do aluno da aba `Alunos` (`src/pages/admin/AlunosTab.jsx`, `StudentWindow`), no cartão `Cursos do aluno`, um botão `Zerar progresso` em cada curso com status `in_progress` ou `completed`. A lista já vem de `GET /students/{code}/journey`.
- 🤖 A linha do curso mostra também o percentual (`course.progress`), porque é o que o dono quer conferir.
- O botão só aparece com `access.shows.accountActions` e sem `readOnly`. Delegado sem o poder `Contas de aluno` ainda o vê (o painel não lê poderes retirados): a API recusa e a mensagem dela aparece.
- **Confirmação em pop-up** (decisão do dono, 23/12/2026: "com POP-UP de confirmação"). 🤖 O pop-up toma o lugar da ficha enquanto está aberto (uma janela por vez, `AdminWindow`), e ao fechar a ficha volta.
- O pop-up diz o nome do aluno e do curso e o que some: conclusão, nota, ponto de retomada, tempo de estudo do curso e a atividade substitutiva na frequência. A matrícula continua. Botões `Cancelar` e `Zerar progresso`.
- Pedido por `adminRequest` (`src/components/admin/adminRequest.js`). Falha: a mensagem de `failure` aparece no pop-up e nada muda. Sucesso: volta à ficha, a lista é lida de novo e um aviso diz quantos registros foram guardados.
- A ação segue o padrão das outras ações da ficha, definidas em `src/pages/AdminPage.jsx`.
- O registro `completion_<aluno>_<curso>` do `localStorage` é só gravado, nunca lido: não precisa de tratamento.
- Sem texto abaixo de 15 px no que for novo.

## Depende de
- Fase 02.

## Escopo
- Pode mexer: `src/pages/admin/AlunosTab.jsx`, `src/pages/AdminPage.jsx` (só a ação), `src/components/admin/admin.css`, `tests/frontend/`.
- Não mexer: `backend/`, telas do aluno, player, `public/`.

## Cobertura de testes
- Navegador com API simulada: botão só nos cursos iniciados; cancelar não faz pedido; sucesso relê a lista; 403, 500 e queda de rede mostram a mensagem no pop-up; consulta não vê o botão.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. A ficha tem `Zerar progresso` só nos cursos em andamento ou concluídos, e só chama a API depois de confirmar no pop-up.
- [ ] 2. Cancelar não faz pedido; falha da API aparece no pop-up e a lista não muda.
- [ ] 3. Depois de zerar, a lista mostra o curso como não iniciado e um aviso com a quantidade.
- [ ] 4. A linha do curso mostra o percentual que a API mandou.
- [ ] 5. `node --test tests/frontend/*.test.mjs`, os `*.browser.mjs` do painel, `npm run lint` e `npm run build` passam.

## Handoff de deploy
Upload manual do frontend, depois de a rota da Fase 02 estar publicada. VPS: ver Bloco X.
