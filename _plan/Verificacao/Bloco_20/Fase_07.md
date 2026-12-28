# Verificação · Bloco 20 · Fase 07

Veredito: APROVADO COM RESSALVAS
Contagem: OK 14 · FALHA 0 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 1

Além da API fictícia do fixture, o painel (Vite local) foi exercitado contra a **API real** em SQLite descartável, semeada por `backend/tests/roles_fixtures.py`, com login real de cada cargo. Scripts e banco ficaram no scratchpad da sessão; nada do projeto foi alterado.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | C1: só o mestre vê Cargos e por ela concede, edita e revoga os cinco | OK | `AdminPage.jsx:2947` (`access.shows.roles`), `utils/roles.js:30-35`. API real: 5 `POST /roles` 200, `PATCH /roles/9` 200, 5 `DELETE` 200; delegado e administrador de evento sem a seção. "Editar" só no professor (`AdminPage.jsx` `grant.role === "professor"`; `routes/roles.py:209` recusa os outros com 422). Ver ressalva 1 |
| 2 | C2: delegado, administrador de evento e consulta com as abas e ações da tabela, sem 403 quebrando | OK | API real, todas as abas e o relatório: nenhuma resposta >= 400 na carga de nenhum cargo, nem com dois cargos. Delegado em `PUT`, `DELETE` e redefinir senha da conta mestre: 403 com a mensagem em alerta. Administrador de evento: matrícula, turma, módulo, convite (incluir e remover), presença, salvar evento e relatório, todos 200; sem cadastrar aluno, ações de conta, criar ou arquivar evento, nem seletor de ambiente |
| 3 | C3: consulta sem escrita ligada nem coluna de e-mail, tipo ou convite | OK | API real: únicos controles ligados são a busca de cursos e o seletor de turma; colunas `Código,Nome,Ações` e relatório sem E-mail; nenhum pedido diferente de GET. "convites" aparece só no texto explicativo de Eventos (`AdminPage.jsx:2601-2604`), sem dado |
| 4 | C4: mestre e aluno comum, painel e dashboard como antes | OK | Diff: com `master` todos os `shows` são verdadeiros e `readOnly` falso, sem `fieldset`; corpo de `POST /classes` igual. Aluno, professor e empresa sem a barra (API real). Os 18 `*.browser.mjs` anteriores, fora os dois SCORM, com saída 0. Mudança visível: recusa de escrita agora abre alerta (antes era silenciosa) e as listas esperam `GET /roles/me` |
| 5 | C5: `node --test`, lint e build | OK | `node --test tests/frontend/*.test.mjs` → 417/417 (na 1ª de 3 rodadas `journeyScreen.test.mjs` falhou por corrida do cache `node_modules/.vite`; passou sozinho e nas seguintes). `npm run lint` → 0 erros, 6 avisos (HEAD: os mesmos 3 em `App.jsx` e 3 em `AdminPage.jsx`). `vite build` para o scratchpad → concluído, mesmos hashes do `dist/`, com `api.iaclube.help` e sem `127.0.0.1:8000` |
| 6 | `utils/roles.js`: `panelAccess`, `fetchPanelAccount`, `buildGrantRequest`, rótulos | OK | `src/utils/roles.js:4-121`; `tests/frontend/roles.test.mjs` cobre cada linha da tabela, dois cargos e conta sem cargo |
| 7 | `App.jsx`: `admin` e `report` por `panelAccess`; cargos voltam à sessão | OK | `App.jsx:413-418, 870, 963`; `isAdmin` mantido no restante; browser "cargo revogado é reconhecido" passou |
| 8 | `Dashboard.jsx`: barra por cargo, sem seletor e sem `GET /events` para evento e consulta | OK | `Dashboard.jsx` `showDock`/`canSwitch`/`renderDock`; `.admin-dock` é `position: fixed` (`AdminDock.css:6`), o `div` extra não muda o leiaute; API real: `ambientes=0` |
| 9 | `AdminPage.jsx`: cargos antes da carga, `fieldset`, `/views/students`, evento na turma, falha isolada | OK | `AdminPage.jsx` `loadAccount`, `fetchList`, `WriteGuard`; browser "um 403 numa lista não deixa a tela vazia" passou; `POST /classes` real com `event_id` 200 |
| 10 | `ReportPage.jsx`: consulta em `/views/sessions`, sem e-mail na tela e no CSV | OK | `ReportPage.jsx:19-22, 48-61, 153-158`; CSV conferido só no código |
| 11 | Testes novos e ajustados | OK | `adminRoles.browser.mjs` → 10 PASS, saída 0; `dashboardWidth` e os dois fixtures só acompanham a variável e a prop novas |
| 12 | Documentação de código | OK | Funções e componentes públicos novos com docstring (`roles.js`, `RolesSection`, `apiMessage`, `sendWrite`, `fromViewStudent`, `WriteGuard`, `ReportPage`); sem comentário redundante |
| 13 | Recusas em alerta e conta protegida | OK | API real: "Só o administrador mestre pode alterar a conta de um administrador."; com dois cargos, excluir módulo e desativar curso do evento B → 403 "Você não tem acesso a este ambiente." |
| 14 | Escopo | OK | Só `roles.js`, `AdminPage`, `ReportPage`, `Dashboard`, `App` e `tests/frontend/`; nenhum arquivo de `backend/` ou `public/` mais novo que a verificação da Fase 06 |
| 15 | Consulta não vê o "Relatório de presença" | NÃO PEDIDO | `AdminPage.jsx:2378` esconde a seção quando `personalData` é falso (a API exige `admin_write` em `/attendance/reports`). O retorno não menciona. Ver ressalva 2 |
| 16 | Capturas da barra, da seção Cargos e da aba Frequência "conferidas" | NÃO VERIFICÁVEL | Nenhuma imagem gravada; a conferência visual é do dono |
| 17 | Envio de arquivo pelo painel (curso, troca de SCORM, imagens do evento) e publicação na Hostinger | NÃO VERIFICÁVEL | Precisa de FTP e de produção; não executado |

## Falhas e lacunas
Nenhuma falha em critério de aceite. Ressalvas a confirmar:
1. "Editar" existe só para professor: a API não altera os outros quatro cargos. Trocar o evento de um administrador de evento ou de uma empresa é revogar e conceder. O critério 1 diz "edita cada um dos cinco".
2. A consulta não vê dado de frequência no painel: a aba mostra módulos, partes e formulários desligados, sem o relatório. A API tem `GET /views/events/{id}/attendance`, que a tela não usa (não estava no pedido desta fase).
3. Administrador de evento que também é consulta: os outros eventos aparecem em Alunos com "0 cadastrados; 0 com acesso confirmado" (`AdminPage.jsx:1730-1734`: `/events` vem pela consulta, `/students` só dos eventos que administra). O número engana; o retorno cita cursos, turmas e módulos, não este caso.
4. Cargo concedido depois do login só faz a barra aparecer no login seguinte (declarado no retorno).

## Não verificado
- Upload de curso, SCORM e imagens pelo painel; produção; capturas de tela.
- `scormIsolation.browser.mjs` e `scormGateway.browser.mjs` (precisam do servidor Python de teste).
- `adminRoles.browser.mjs` segue fora de `BROWSER_CASES` em `tools/run_regressions.py`.
