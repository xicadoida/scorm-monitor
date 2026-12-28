# Bloco 22 · Fase 08: Pessoas e cargos, tabela e pop-up da pessoa (frontend)

Status: pendente

## Pedido
Na aba **Acessos e perfis**, o cartão "Pessoas e cargos" em tabela (estilo E1), e o pop-up que abre ao clicar no nome de uma pessoa para mudar cargo, evento, frequência e cursos, revogar e dar outro cargo. Só o mestre vê este cartão.

## Premissas
- Visual escolhido pelo dono (28/12/2026), prévia `_plan/Implementacao/Bloco_22/modelos/painel_permissoes_admin.html#cab-E1-m-cmk-g1-x2-u1`: desta fase, **E1 "tabela de pessoas"** (quem olha: mestre; confirmação antes de revogar **ligada**; mostrar o mestre fixo **ligado**) e o **pop-up da pessoa**. Estilo do painel admin do Bloco 23, escopado em `.adm-`.
- Dados: `GET /roles` (concessões ativas, com `id`, `student_code`, `name`, `email`, `role`, `event_id`, `event_name`, `can_mark_attendance`, `course_codes`) agrupadas por pessoa; `GET /roles/masters` (Fase 02) para a linha fixa do mestre; `PATCH /roles/{id}` (Fase 02: muda cargo, evento, frequência e cursos; **devolve a concessão nova, com id novo, quando o cargo ou o evento mudam**), `POST /roles` e `DELETE /roles/{id}`.
- **Tabela** (colunas Pessoa, Cargos, Detalhes), uma linha por pessoa **com cargo**; pessoa sem cargo não aparece (ela é só aluna). Em Pessoa: bolinha com as iniciais, **nome clicável** (abre o pop-up), e-mail pequeno embaixo. Em Cargos: uma etiqueta por cargo, com o evento ao lado nos cargos de evento ("Professor · Evento Teste") e um **×** que revoga aquele cargo; o mestre aparece como etiqueta "Administrador mestre · fixo", sem ×. Em Detalhes (só professor): "lança frequência" ou "só vê frequência", e "N curso(s)"; para os outros cargos, `n/a`. Mensagem sem pessoa: "Ninguém tem cargo ainda."
- Texto do cartão: título "Pessoas e cargos"; subtítulo "Uma pessoa pode ter vários cargos; eles se somam. O × tira só aquele cargo. Clique no nome para editar a pessoa."
- **Confirmação de revogar** (ligada): faixa dentro do cartão "Revogar **{Cargo} · {evento}** de **{nome}**? A pessoa continua aluna; conta e histórico não mudam." com **Cancelar** e **Revogar**. Revogar chama `DELETE /roles/{id}`.
- **Pop-up da pessoa** (centralizado, fecha com Esc, com o botão Fechar e clicando fora; foco preso dentro e devolvido ao nome ao fechar). Título: nome da pessoa; embaixo, o e-mail. Conteúdo:
  - **"Cargos de {primeiro nome}"**: um quadro por cargo, com a etiqueta, o botão **Revogar** (com a mesma confirmação, dentro do quadro) e, abaixo, "**Mudar para**" (lista de cargos), "**Evento**" (nos cargos de evento) e, em professor, a caixa "Liberado para lançar frequência" e a busca de cursos em balões (`CourseChips`, da Fase 07). Botão **Salvar mudança**: envia `PATCH /roles/{id}`; mensagem "Detalhes salvos." (nada de cargo ou evento mudou) ou "{Cargo antigo} passa a {Cargo novo}.".
  - Sem cargo: "Nenhum cargo: só aluno."
  - **"Dar outro cargo"**: Cargo, Evento (se pedir), opções de professor, botão **Adicionar cargo** (`POST /roles` com o código da pessoa).
  - Botão **Fechar**.
  - Recusas da API (já tem o cargo, curso fora do evento, prioridade) aparecem no pop-up como estão, em estilo de erro. Professor sem curso: a tela recusa com "Escolha ao menos um curso para o professor." (a mesma regra da Fase 07).
- **Mestre** no pop-up: só o e-mail e a faixa "Administrador mestre: fixo, vem da configuração do servidor. Não dá para mudar nem revogar aqui."
- 🤖 Depois de qualquer gravação, recarregar `GET /roles` (o id de uma concessão pode ter mudado). Se o pop-up estava aberto, ele continua na mesma pessoa, com os dados novos.
- 🤖 As outras três formas da lista (pessoa em detalhe, grupos por cargo, quadro por cargo) **não entram**: o dono escolheu a tabela.
- Prioridade e conta mestre são recusadas pela API; a tela só mostra a mensagem. Delegado e demais não veem este cartão.
- A seção `Cargos` provisória continua existindo até a Fase 09.

## Depende de
- Fases 02, 07 e 10 deste bloco (a Fase 10 cria a aba `Acessos e perfis` no visual novo); Bloco 23 inteiro

## Escopo
- Pode mexer: `src/components/admin/PeopleRoles.jsx` e `src/components/admin/PersonRolesModal.jsx` (novos, com CSS escopado em `.adm-`), `src/utils/roleGroups.js` (novo, puro) ou o utilitário que a Fase 07 já criou, `src/pages/admin/AcessosTab.jsx` (só para incluir o cartão), `tests/frontend/`.
- Não mexer: `backend/`, `public/`, telas do aluno, `GrantRoleForm.jsx` e `CourseChips.jsx` (só reaproveitar), a seção `Cargos` provisória.

## O que fazer
1. Utilitário puro: agrupar concessões por pessoa, texto de detalhes, mensagem de troca, corpo do `PATCH` (só o que mudou).
2. `PeopleRoles.jsx`: a tabela, as etiquetas com ×, a faixa de confirmação e a linha do mestre.
3. `PersonRolesModal.jsx`: o pop-up completo, com acessibilidade (papel `dialog`, `aria-modal`, rótulo, foco, Esc).
4. Incluir o cartão em `AcessosTab.jsx` e recarregar `GET /roles` depois de cada gravação.
5. Celular: tabela com rolagem horizontal abaixo de 1024 px; pop-up quase em tela cheia em 500 px.

## Cobertura de testes
- `tests/frontend/roleGroups.test.mjs`: agrupar por pessoa (vários cargos, vários eventos), texto de detalhes, corpo do `PATCH` só com o que mudou.
- Teste de navegador (novo, ex. `peopleRoles.browser.mjs`, API mockada): o × abre a confirmação e Revogar chama `DELETE`; clicar no nome abre o pop-up; mudar cargo e salvar chama `PATCH` e mostra "passa a"; "Dar outro cargo" chama `POST`; o mestre aparece fixo, sem ×; Esc fecha o pop-up.
- `adminRoles.browser.mjs` e `adminAccess.browser.mjs` continuam passando. `npm run lint` e `npm run build`.

## Handoff de deploy
Upload manual do frontend na Hostinger, só depois do backend publicado. VPS: ver Bloco X.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. A tabela lista uma linha por pessoa com cargo, com etiquetas, ×, detalhes de professor e a linha fixa do mestre sem ×.
- [ ] 2. Revogar pede confirmação e chama `DELETE /roles/{id}`; Cancelar não grava nada.
- [ ] 3. O pop-up da pessoa muda cargo, evento, frequência e cursos (um `PATCH`), revoga e dá outro cargo, mostra as recusas da API e fecha por Esc, Fechar e clique fora.
- [ ] 4. Depois de gravar, a lista recarrega e o pop-up segue na mesma pessoa; o mestre no pop-up é só leitura.
- [ ] 5. `node --test tests/frontend/*.test.mjs` (arquivo a arquivo se o cache do Vite der EBUSY), os `*.browser.mjs` do painel, `npm run lint` e `npm run build` passam.
