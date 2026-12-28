# Bloco 22 · Fase 07: Conceder um cargo, formulário no cartão (frontend)

Status: pendente

## Pedido
Na aba **Acessos e perfis**, o cartão "Conceder um cargo" (formulário no próprio cartão, estilo G1), com a busca de cursos em balões para o professor. Só o mestre o vê.

## Premissas
- Visual escolhido pelo dono (28/12/2026), prévia `_plan/Implementacao/Bloco_22/modelos/painel_permissoes_admin.html#cab-E1-m-cmk-g1-x2-u1`: desta fase, o cartão **G1 "formulário no cartão"**. Estilo do painel admin do Bloco 23, escopado em `.adm-`.
- 🤖 O **pop-up de conceder cargo** (U1 na prévia) só abre pelo botão `+ Conceder cargo` do estilo G5, que o dono **não** escolheu; com o G1 não há esse botão. Por isso o pop-up U1 **não entra** no bloco. A mesma prévia usa o formulário dentro do pop-up da pessoa ("Dar outro cargo"), que é da Fase 08.
- Campos do formulário (da prévia): **Pessoa** (e-mail ou código da conta); **Cargo** (Administrador delegado, Administrador de evento, Consulta, Professor, Empresa); **Evento** (só nos cargos de evento: administrador de evento, professor e empresa); para professor, ainda: caixa "Liberar para lançar frequência (desligado por padrão)" e "Cursos que ele acompanha e comenta". Botão "Conceder cargo".
- Texto do cartão: título "Conceder um cargo"; subtítulo "{alcance do cargo, com a primeira letra maiúscula}. O mestre não entra aqui: ele vem da configuração do servidor." (alcances: "plataforma", "um evento por concessão", "plataforma, só leitura").
- 🤖 **Pessoa** é campo de texto (e-mail ou código), como na seção `Cargos` provisória do Bloco 20, e não uma lista de pessoas: não há rota leve que liste todas as contas. Reaproveite `buildGrantRequest` de `src/utils/roles.js` para montar o corpo de `POST /roles`.
- 🤖 **Eventos e cursos:** o seletor de evento usa a lista de eventos que o painel já carrega; os cursos oferecidos são os do **evento escolhido** (a lista de cursos do painel filtrada por `event_id`). Trocar o cargo ou o evento limpa os cursos escolhidos.
- **Busca de cursos em balões** (pedido do dono): campo "Buscar curso pelo nome"; ao digitar, lista de sugestões com os cursos do evento ainda não escolhidos, sem diferenciar maiúsculas nem acentos; clicar numa sugestão cria um balão com o nome e um **×** para tirar; sem curso escolhido, "Nenhum curso escolhido.". O componente é compartilhado com a Fase 08.
- 🤖 **Regra de tela (como na prévia):** professor exige ao menos um curso ("Escolha ao menos um curso para o professor."). O backend segue aceitando lista vazia como "todos os cursos do evento"; a tela é que não envia vazio.
- Mensagens: sucesso "{Cargo} concedido a {nome da pessoa}." (verde); recusas da API aparecem como estão (`message` da resposta: conta não encontrada, já tem o cargo, etc.), em estilo de erro. Depois de conceder, o formulário limpa e a lista de pessoas (Fase 08) recarrega.
- Regras de prioridade e conta mestre: a API recusa; a tela só mostra a mensagem. Delegado e demais não veem este cartão.
- A seção `Cargos` provisória do Bloco 20 **continua existindo** até a Fase 09, que a remove.

## Depende de
- Fases 02 e 10 deste bloco (a Fase 10 cria a aba `Acessos e perfis` no visual novo); Bloco 23 inteiro

## Escopo
- Pode mexer: `src/components/admin/GrantRoleForm.jsx` e `src/components/admin/CourseChips.jsx` (novos, com CSS escopado em `.adm-`), `src/utils/permissions.js` (se a Fase 06 já o criou, só acrescentar; senão criar) ou `src/utils/grantForm.js` (novo, puro), `src/pages/admin/AcessosTab.jsx` (só para incluir o cartão), `tests/frontend/`.
- Não mexer: `backend/`, `public/`, telas do aluno, a seção `Cargos` provisória.

## O que fazer
1. Utilitário puro: alcance e texto do cargo, validação do formulário (pessoa preenchida, professor com curso), busca de cursos sem acento, corpo do `POST /roles`.
2. `CourseChips.jsx`: busca, sugestões, balões com ×, teclado (Enter escolhe a primeira sugestão, Esc fecha a lista) e `aria-label` em cada ×.
3. `GrantRoleForm.jsx`: o cartão G1, com mensagens e recarga ao concluir.
4. Incluir o cartão em `AcessosTab.jsx`.
5. Celular: campos em uma coluna abaixo de 1024 px.

## Cobertura de testes
- `tests/frontend/grantForm.test.mjs`: validação (professor sem curso), busca de cursos com acento e caixa diferentes, corpo do pedido por cargo (cargo de plataforma sem `event_id`; professor com frequência e cursos).
- Teste de navegador (novo, ex. `grantRole.browser.mjs`, API mockada): conceder professor com cursos em balões envia o corpo certo; recusa 409 mostra a mensagem; trocar de evento limpa os balões; só o mestre vê o cartão.
- `adminRoles.browser.mjs` e `adminAccess.browser.mjs` continuam passando. `npm run lint` e `npm run build`.

## Handoff de deploy
Upload manual do frontend na Hostinger, só depois do backend publicado. VPS: ver Bloco X.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. O mestre concede cada um dos cinco cargos pelo cartão, e o corpo do `POST /roles` traz só os campos que o cargo aceita.
- [ ] 2. Professor: o campo de cursos mostra os do evento escolhido, a busca ignora acento e caixa, balões têm ×, e sem curso a tela recusa com a mensagem da premissa.
- [ ] 3. Mensagens de sucesso e de erro da API aparecem; só o mestre vê o cartão.
- [ ] 4. A seção `Cargos` provisória continua funcionando e as telas do aluno não mudam.
- [ ] 5. `node --test tests/frontend/*.test.mjs` (arquivo a arquivo se o cache do Vite der EBUSY), os `*.browser.mjs` do painel, `npm run lint` e `npm run build` passam.
