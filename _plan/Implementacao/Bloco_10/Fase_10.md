# Bloco 10 · Fase 10: Tela da trilha mostra o par como um só e o pop-up deixa escolher a versão

Status: bloqueada (aguarda o dono escolher o desenho no protótipo `modelos/curso_par.html`; depende da Fase 09)

## Pedido
Na tela da trilha (`src/pages/TrackDetail.jsx`), a lista de cursos mostra **um item por par** Essentials e Hands On, só com o nome-base ("Agentes de IA"). Ao clicar, o pop-up do curso (`CourseDetailModal`) deixa o aluno escolher a versão (Essentials, teórica, ou Hands On, prática) e vê os detalhes e o botão "Ir para o curso" daquela versão. Pedido do dono em 23/12/2026; o desenho vem do protótipo.

## Premissas
- **Bloqueada por decisão do dono.** O protótipo `_plan/Implementacao/Bloco_10/modelos/curso_par.html` (README do bloco, seção "Prévia extra") compara 4 pop-ups (P1 Abas, P2 Alternador, P3 Cartões de escolha, P4 Lado a lado), 3 listas (L1 só o nome do par, L2 nome do par com etiquetas, L3 separados como hoje) e 3 posições do botão de favoritar (F1 a F3, que pertencem à Fase 06). **Antes de implementar, o planejador reescreve esta fase com a escolha**: estilo do pop-up, estilo da lista e a ordem dos blocos do pop-up.
- Regras já decididas (dúvida 9): o par aparece como um só; ocupa a posição do primeiro dos dois; Essentials ou Hands On sem parceiro na trilha continua um item comum que abre o pop-up de hoje; a carga dos dois continua somando; os dois cursos continuam sendo dois cartões e duas matrículas.
- 🤖 **Dados:** a Fase 09 entrega `pair_key` e `pair_role` em cada curso de `GET /tracks/{code}`. O front só **agrupa** por `pair_key` (em `src/utils/trackDetail.js`, função pura); não reconhece o par pelo título.
- 🤖 **Rótulos da versão:** o nome da versão vem de `pair_role` ("Essentials" e "Hands On"); o chip de tipo e o de horas vêm do próprio curso (`course_type`: Teórico ou Prático, `duration_hours`), como o pop-up faz hoje. Nada é inventado.
- 🤖 **Cada versão tem a sua matrícula e o seu botão:** "Ir para o curso" age sobre a versão escolhida (mesmo fluxo de inscrever e abrir do pop-up atual). O pop-up abre na versão que o aluno já começou; se nenhuma, no Essentials.
- 🤖 O progresso por versão só aparece se o dono ligar o interruptor "progresso" no protótipo e a tela da trilha já tiver essa informação; senão fica de fora desta fase.
- Texto de pelo menos 15 px, foco visível, `role` de abas ou de rádio conforme o estilo escolhido, navegação por teclado (setas entre as versões), pop-up fecha por Esc, X e clique no fundo, como hoje. Até 1024 px e no celular tudo continua utilizável (no lado a lado as colunas empilham).

## Depende de
- Fase 09 (`pair_key`, `pair_role`), Bloco 08 Fases 04 e 05 (tela da trilha e pop-up) e a escolha do dono. Se a Fase 07 já tiver sido feita, manter a ficha como está.

## Escopo
- Pode mexer: `src/pages/TrackDetail.jsx` e `.css` (lista), `src/components/CourseDetailModal.jsx` e `.css` (seletor de versão), `src/utils/trackDetail.js` (agrupamento), `src/utils/courseDetail.js` (rótulos), `tests/frontend/`.
- Não mexer: backend, `public/scorm/`, o cartão de trilha do catálogo, a ficha da trilha, o botão de favoritar (Fase 06), `Navbar.jsx`.

## Cobertura de testes
- `node:test`: o agrupamento junta os dois cursos do par num item, na posição do primeiro; curso sem `pair_key` fica sozinho; ordem preservada; trilha sem par não muda.
- Teste de navegador (API simulada): lista com 5 pares e 1 curso comum mostra 6 itens; clicar num par abre o pop-up com a escolha e troca o conteúdo ao trocar de versão; "Ir para o curso" usa o curso da versão escolhida; o curso comum abre o pop-up de hoje, sem escolha; Esc fecha. Conferir 1280, 1024 e 500 px.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. A lista da tela da trilha mostra um item por par, com o nome-base, na posição do primeiro dos dois; curso sem parceiro continua um item comum.
- [ ] 2. O pop-up do par deixa escolher Essentials ou Hands On; ao trocar, tipo, horas, descrição e capítulos mudam, e "Ir para o curso" abre a versão escolhida.
- [ ] 3. O pop-up de um curso comum é igual ao de hoje.
- [ ] 4. Teclado (Tab, setas, Esc), texto de pelo menos 15 px e largura de 1280, 1024 e 500 px conferidos em navegador sem janela.
- [ ] 5. `npm run lint`, `npm run build` e `node --test tests/frontend/*.test.mjs` passam.

## Handoff de deploy
Só frontend, depois da Fase 09 no ar na VPS (a lista depende de `pair_key`): upload manual de `dist/assets/` e `dist/index.html`.
