# Bloco 10 · Fase 11: Tela da trilha mostra o par como um só e o pop-up deixa escolher a versão

Status: pendente (depende da Fase 09)

> Renumerada em 28/12/2026 (era a Fase 12). **Liberada:** o dono escolheu o desenho no protótipo `modelos/curso_par.html` (estado `#abc-P6-L1-F4-K2-pju-o-...`, 28/12/2026).

## Pedido
Na tela da trilha (`src/pages/TrackDetail.jsx`), a lista de cursos mostra **um item por par** Essentials e Hands On, só com o nome-base ("Agentes de IA"). Ao clicar, o pop-up do curso (`CourseDetailModal`) mostra as **duas versões lado a lado** (Essentials, teórica, e Hands On, prática), cada uma com os seus detalhes e o seu botão "Ir para o curso". Pedido do dono em 23/12/2026; desenho escolhido em 28/12/2026.

## Premissas
Decisões do dono, por extenso (28/12/2026, protótipo `curso_par.html`):
- **Pop-up P6, "lado a lado alinhado":** janela larga com as duas versões em duas colunas, **sem cartões**; uma divisória vertical no meio; as linhas (chips de tipo e horas, título da versão, descrição, capítulos e o botão) ficam **alinhadas** entre as duas colunas. Empilha em uma coluna até 700 px.
- **Lista L1, "só o nome do par":** o par aparece como **um item** com o nome-base, sem etiquetas e sem texto extra.
- **Ordem dos blocos de cada coluna:** Escolha da versão (título e chips), Descrição, Capítulos (a ordem original do protótipo).
- **Interruptores ligados:** (p) **progresso de cada versão** (Concluído, Em andamento com percentual, Não iniciado) em cada coluna; (u) **curso sem par segue o padrão dos pares**: um curso sem o parceiro na trilha abre o mesmo pop-up, com a versão que existe (a coluna do que ele é, sem a do parceiro ausente) e sem cartão de "Hands On" inexistente. Desligados: (j) prévia da Minha jornada (é da Fase 12), (x) simular falha (só do protótipo), (e) esconder etiquetas (as etiquetas de tipo e horas aparecem).
- **Cor e botão de favoritar (F4, K2)** pertencem à Fase 12; esta fase não os implementa.
- Regras já decididas (dúvida 9): o par aparece como um só; ocupa a posição do primeiro dos dois; a carga dos dois continua somando; os dois cursos continuam sendo dois cartões e duas matrículas; Essentials ou Hands On sem parceiro na trilha é um item comum (`pair_key` nulo).
- 🤖 **Dados:** a Fase 09 entrega `pair_key` e `pair_role` em cada curso de `GET /tracks/{code}`. O front só **agrupa** por `pair_key` (função pura em `src/utils/trackDetail.js`); não reconhece o par pelo título.
- 🤖 **Rótulos da versão:** o nome vem de `pair_role` ("Essentials" e "Hands On"); o chip de tipo e o de horas vêm do próprio curso (`course_type`, `duration_hours`), como o pop-up faz hoje. Nada é inventado.
- 🤖 **Cada versão tem a sua matrícula e o seu botão:** "Ir para o curso" age sobre a versão da coluna (mesmo fluxo de inscrever e abrir do pop-up atual); o texto do botão cita a versão ("Ir para Essentials", "Ir para Hands On"), como no protótipo.
- 🤖 **Progresso por versão:** sem backend novo. `enrolledCourses` **não** traz progresso; ele está em `progressData`, no `Dashboard` (`src/pages/Dashboard.jsx`), que hoje não é passado ao `TrackDetail`. Passar por props e calcular como o resto do site (estimativa 0/50/100, então "em andamento" mostra 50%). Versão sem matrícula mostra "Não iniciado".
- 🤖 **Curso cujo título não termina em Essentials nem Hands On:** pop-up de uma coluna, sem título de coluna, botão "Ir para o curso". O título do par vem de `pair_name` (Fase 09); o front não corta o título sozinho.
- 🤖 **Par com uma versão aberta e outra restrita (`closed` ou `paid`):** o item da lista só mostra "Acesso restrito" se as **duas** forem restritas; no pop-up, cada coluna segue o seu próprio curso.
- 🤖 **Abertura do pop-up:** abre com as duas colunas; nada de versão "escolhida" (o P6 mostra as duas ao mesmo tempo). O foco vai para o botão fechar; Tab percorre as duas colunas.
- Texto de pelo menos 15 px, foco visível, `role="dialog"` com `aria-modal`, pop-up fecha por Esc, X e clique no fundo, como hoje. Até 1024 px e no celular tudo continua utilizável (as colunas empilham até 700 px).

## Depende de
- Fase 09 (`pair_key`, `pair_role`), Bloco 08 Fases 04 e 05 (tela da trilha e pop-up, já entregues). A Fase 07 do bloco (ficha em tópicos) já foi feita: manter a ficha como está.

## Escopo
- Pode mexer: `src/pages/TrackDetail.jsx` e `.css` (lista), `src/components/CourseDetailModal.jsx` e `.css` (pop-up do par), `src/utils/trackDetail.js` (agrupamento), `src/utils/courseDetail.js` (rótulos), `src/pages/Dashboard.jsx` (só passar `progressData` ao `TrackDetail`), `src/components/Modal.jsx` e `Modal.css` (`.modal-card` tem 674 px fixos: criar opção de largura, sem mudar o padrão), `tests/frontend/`.
- Não mexer: backend, `public/scorm/`, o cartão de trilha do catálogo, a ficha da trilha, o botão de favoritar (Fase 12), os comentários (Fase 13), `Navbar.jsx`.

## Cobertura de testes
- `node:test`: o agrupamento junta os dois cursos do par num item, na posição do primeiro; curso sem `pair_key` fica sozinho; ordem preservada; trilha sem par não muda; rótulo de progresso por versão (concluído, em andamento com percentual, não iniciado).
- Testes existentes que ficam defasados com o padrão novo: `tests/frontend/courseDetail.browser.mjs` ("Ir para o curso" nas linhas 53 e 139; chips acima do título nas 110-112), `courseDetail.test.mjs` e `restrictedCards.test.mjs` (teste do pop-up de curso restrito).
- Teste de navegador (API simulada): lista com 5 pares e 1 curso comum mostra 6 itens; clicar num par abre o pop-up com as duas colunas alinhadas; "Ir para o curso" de cada coluna usa o curso da versão; o curso comum abre o pop-up do padrão dos pares com uma coluna só; Esc fecha. Conferir 1280, 1024 e 500 px.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. A lista da tela da trilha mostra um item por par, só com o nome-base, na posição do primeiro dos dois; curso sem parceiro continua um item comum.
- [ ] 2. O pop-up do par mostra Essentials e Hands On lado a lado, alinhados e separados por uma divisória, cada um com tipo, horas, progresso, descrição, capítulos e o seu botão; os botões abrem a versão certa.
- [ ] 3. O pop-up de um curso sem parceiro mostra uma coluna só, no mesmo padrão, sem coluna vazia.
- [ ] 4. Teclado (Tab, Esc), texto de pelo menos 15 px e largura de 1280, 1024 e 500 px conferidos em navegador sem janela (colunas empilham até 700 px).
- [ ] 5. `npm run lint`, `npm run build` e `node --test tests/frontend/*.test.mjs` passam.

## Handoff de deploy
Só frontend, depois da Fase 09 no ar na VPS (a lista depende de `pair_key`): upload manual de `dist/assets/` e `dist/index.html`.
