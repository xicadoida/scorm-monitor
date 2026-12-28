# Bloco 20 · Fase 09: Envio de curso só pelo mestre e ajustes da verificação

Status: pendente

## Pedido
1. Fechar o envio de arquivo de curso: só o administrador mestre envia ou troca pacote SCORM.
2. Corrigir os defeitos pequenos achados nas Fases 02 a 08 (o dono mandou fazer agora).

## Premissas
- **Decisão do dono (28/12/2026):** "Apenas o administrador-mestre tem essa permissão por default." Um curso SCORM é um programa que roda no mesmo endereço da plataforma e pode ler o login de quem o abre. O dono aceita o risco para quem receber a permissão. **Dar a permissão a um delegado ou administrador de evento, com pop-up de aviso, é do Bloco 22 e não entra aqui.** Nesta fase: só o mestre, sem exceção.
- Decisão do dono: o convite de e-mail do administrador de evento **continua como está**. Não mexer.
- Mestre = e-mail em `ADMIN_EMAILS`; no backend, `current_user.is_master` e `require_master`. Delegado continua com `is_admin` verdadeiro, então **`is_admin` não serve** para esta trava.
- Editar dados do curso, publicar, ocultar e arquivar continuam como hoje para delegado e administrador de evento.
- 🤖 `POST /courses` (cadastro sem arquivo, que aponta para um `scorm_path`) também é só do mestre: com ele se aponta um curso para o pacote de outro evento.
- 🤖 **Logo em SVG** também é só do mestre: SVG pode conter programa e as imagens de evento ficam em `lms.iaclube.help/event-logos`, o mesmo endereço da plataforma. PNG, JPG, WEBP e ICO continuam para quem já envia hoje. Imagem informada por link não muda.
- Dado pessoal continua só dos administradores: nada nesta fase pode entregar e-mail, tipo de pessoa ou convite à consulta, à empresa ou ao professor.

## Depende de
- Fases 02 a 08 (feitas)

## Escopo
- Pode mexer: `backend/routes/courses.py`, `events.py`, `insights.py`, `classes.py`, `comments.py`, `backend/tests/`; `src/utils/roles.js`, `src/pages/AdminPage.jsx`, `src/pages/RolePage.jsx`, `src/components/CourseComments.jsx`, um componente novo em `src/components/` para a tabela de frequência; `tests/frontend/`; `_plan/Implementacao/Bloco_20/roteiro_de_teste.md`.
- Não mexer: `backend/access_control.py` (a separação das permissões é do Bloco 22), modelos e migrações, player, `public/scorm/`, convite de e-mail.

## O que fazer
### Envio de arquivo (backend e tela)
1. `POST /courses/upload`, `POST /courses/{code}/replace-file` e `POST /courses`: exigir `require_master`.
2. Envio de imagem de evento (logo, ícone e logo de apoio): arquivo `image/svg+xml` recusado para quem não é mestre, com mensagem clara; nada é gravado.
3. Painel: quem não é mestre não vê o formulário "Cadastrar curso" nem o botão de trocar arquivo; no lugar, o texto "Só o administrador mestre envia ou troca arquivo de curso." A regra fica em `roles.js`.

### Ajustes
4. **Consulta vê frequência:** na aba Frequência, o perfil só leitura escolhe um evento e vê a tabela de presença por aluno, somente leitura, com `GET /views/events/{id}/attendance`. Extrair a tabela que já existe em `RolePage.jsx` para um componente e usar nos dois lugares. Nenhuma rota nova.
5. **Contagem de inscrições por evento** (`/admin/insights/summary` e `profile-stats`): o cadastro atual grava o perfil com `event_id` vazio, então a conta sai zerada. Quando há recorte por evento (administrador de evento, ou filtro de evento de qualquer administrador), contar pelas pessoas com vínculo ou convite no evento (`event_student_codes`), e não por `RegistrationProfile.event_id`. A quebra por evento só mostra eventos dentro do recorte. Sem filtro, mestre e delegado veem os mesmos números de hoje.
6. **Erros 500:** nome de turma repetido responde `{"success": false, "message": ...}`; id de comentário fora do limite de inteiro do banco responde 404 ou 422, em todas as rotas `/comments/{id}`.
7. **Menu "Filtrar"** dos comentários: no detalhe do curso do painel, em janela de 1280×720, todos os critérios e "Limpar filtros" ficam alcançáveis sem sair da janela.
8. **Administrador de evento que também é consulta:** na aba Alunos, os eventos que ele não administra hoje aparecem com "0 cadastrados". Mostrar neles os participantes (nome e código, sem ações) a partir de `GET /views/students`.
9. `tests/test_migrate_role_grants.py` passa quando roda sozinho (falta importar os modelos).
10. Roteiro de teste: tirar o que manda delegado ou administrador de evento enviar curso e acrescentar o que cada um deve ver no lugar.

## Cobertura de testes
- Backend: mestre envia, troca e cadastra; delegado e administrador de evento recebem 403 nas três rotas e nada é publicado; SVG recusado para os dois e aceito do mestre; PNG continua aceito. Atualizar os testes antigos que esperavam o envio por delegado ou administrador de evento.
- Backend: inscrição feita pelo cadastro normal entra na contagem do administrador do evento; turma repetida e id gigante não dão 500.
- Frontend: `roles.js` (envio só do mestre; consulta vê frequência) e o agrupamento de alunos para quem acumula os dois cargos. Conferir os `*.browser.mjs` que tocam o painel.
- `python -m unittest discover -s tests`, `node --test tests/frontend/*.test.mjs`, `npm run lint`, `npm run build`.

## Handoff de deploy
Sem migração. Upload manual do frontend só depois do backend publicado. VPS: ver Bloco X.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Só o mestre consegue `POST /courses/upload`, `replace-file` e `POST /courses`, e enviar imagem SVG; delegado e administrador de evento são recusados sem gravar nada, e o painel deles não mostra esses controles.
- [ ] 2. A consulta vê a frequência por aluno de um evento, sem nenhum controle de edição e sem e-mail.
- [ ] 3. A inscrição feita pelo cadastro normal aparece na contagem do administrador do evento, e os números de mestre e delegado sem filtro não mudam.
- [ ] 4. Turma repetida e id de comentário gigante não respondem 500, o menu "Filtrar" cabe na janela e quem é administrador de evento e consulta vê os participantes dos outros eventos sem ações.
- [ ] 5. `test_migrate_role_grants.py` passa sozinho e a suíte inteira do backend, os testes do frontend, o lint e o build passam.
