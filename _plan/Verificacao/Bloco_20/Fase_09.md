# Verificação · Bloco 20 · Fase 09

Veredito: APROVADO
Contagem: OK 9 · FALHA 0 · NÃO VERIFICÁVEL 0 · NÃO PEDIDO 0

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Só o mestre envia, troca, cadastra curso e manda SVG; delegado e administrador de evento recusados sem gravar; painel deles sem os controles | OK | `courses.py:113,150,181` (`require_master`); `events.py:154` antes de ler e gravar, chamado em 328, 356, 393. `test_master_only_uploads.py` na suíte (403, `publish` não chamado; SVG sem gravação; PNG aceito). Sonda na API real: variações de `content_type` de SVG recusadas, 0 gravações; `PUT /courses` ignora `scorm_path`. Só há essas 3 rotas que põem pacote num curso. `adminRoles.browser.mjs`: delegado, administrador de evento, consulta e acumulado sem formulário nem troca (`AdminPage.jsx:1854,2082`) |
| 2 | Consulta vê a frequência por aluno, sem edição e sem e-mail | OK | `AdminPage.jsx:368,2314` (sem `onMark`); sonda: `GET /views/events/{id}/attendance` 200 para consulta, sem `@`; `GET /events` traz `active` e `archived_at`, que o seletor usa. Navegador: PASS "consulta vê a frequência por aluno do evento, sem controle nem e-mail" |
| 3 | Inscrição do cadastro normal entra na contagem do administrador do evento; mestre e delegado sem filtro não mudam | OK | `insights.py:66-98`: sem recorte e sem `event_id`, mesma conta de antes; `test_event_admin.InsightRegistrationTests` (usa `POST /auth/register`) na suíte OK; sonda: evento inexistente não dá 500 (mestre e delegado 200, administrador de evento 403) |
| 4a | Turma repetida e id de comentário gigante sem 500 | OK | `classes.py:61-67`, `comments.py:33`; sonda: 0, -1, 2^31, 2^63, 10^40 dão 422 nas 4 rotas `/comments/{id}`; turma repetida 200 `success: false`, 1 linha só |
| 4b | Menu "Filtrar" cabe em 1280×720 | OK | `CourseComments.jsx:71`; navegador: PASS. Controle: com `scrollIntoView` anulado, o mesmo teste falha com os 4 controles fora da janela |
| 4c | Administrador de evento e consulta vê os participantes dos outros eventos, sem ações | OK | `roles.js:101`, `AdminPage.jsx:1790`; sonda: `GET /views/students` para a conta acumulada traz os dois eventos, sem e-mail; navegador: PASS, só "Código" e "Nome", sem botão |
| 5 | `test_migrate_role_grants.py` sozinho; suíte do backend; testes do frontend; lint; build | OK | sozinho 5 OK; `unittest discover -s tests` 656 OK; `node --test --test-concurrency=1` 433/433; `npm run lint` 0 erros, 6 avisos; build OK (saída fora de `dist/`), com `api.iaclube.help` e sem `127.0.0.1:8000`. Em paralelo ver abaixo |
| 6 | Tabela de presença extraída e usada nos dois lugares, nenhuma rota nova | OK | `AttendanceTable.jsx`, `RolePage.jsx:115`, `AdminPage.jsx:368`; `follow.browser.mjs` 8 PASS |
| 7 | Roteiro de teste atualizado; escopo respeitado; documentação de código | OK | `roteiro_de_teste.md:8,69,70,77,84`; `access_control.py`, `models.py`, migrações e `public/` sem mudança; docstrings nas funções e componentes novos |

Navegador (Vite local, Edge): `adminRoles`, `adminAccess`, `courseCode`, `follow`, `search`, `switchEvent` e `appHistory` passaram.

## Falhas e lacunas
- Nenhuma falha nos critérios.

## Observações (não mudam o veredito)
- `node --test tests/frontend/*.test.mjs` em paralelo saiu com erro numa rodada (434 entradas, 433 ok): `homeComponents.test.mjs` caiu por `EBUSY`/`EPERM` em `node_modules/.vite`. Em série passa tudo. Intermitência já anotada antes no painel, não vem desta fase.
- `EventImageField.jsx` (fora do escopo) ainda anuncia SVG a quem não é mestre; o envio é recusado com mensagem.
- `NEXT.md`, `Bloco_12/modelos/conta.html`, `indice.md`, `fila.csv`, dúvidas e `Bloco_22/` aparecem alterados no `git status`; os horários conferidos são anteriores ao primeiro código da fase, não são dela.

## Não verificado
- Os demais `*.browser.mjs` (não tocam o que mudou).
- A tela nova não foi aberta contra a API real; o formato das respostas foi conferido na API (sonda) e a tela na API fictícia.
