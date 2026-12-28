# Bloco 10 · Fase 10: Cartão de trilha da jornada, um ponto por par e no máximo 10 pontos

Status: pendente (depende da Fase 09)

> Renumerada em 28/12/2026 (era a Fase 09, mais a conta dos pontos por par que estava na antiga Fase 11).

## Pedido
Pedido do dono (23/12/2026), olhando um cartão de trilha com **16 cursos**: o caminho da capa desenha 16 bolinhas em duas linhas e fica pesado. **Nunca passar de 10 bolinhas.** Junto, o par Essentials e Hands On conta como **um** ponto (decisão do dono, dúvida 9): o caminho desenha um ponto por unidade (par ou curso sem par), no máximo 10.

## Premissas
- O cartão é o `JourneyTrackCard` (`src/components/journey/JourneyTrackCard.jsx`), da aba Minhas Trilhas e da Minha jornada. Hoje ele desenha **um ponto por curso, sem limite**.
- Os outros cartões de trilha **já têm limite menor** e não mudam: aba Trilhas do catálogo (`MAX_PATH_POINTS = 8` em `src/utils/catalogCards.js`) e home (`HOME_PATH_LIMIT = 6` em `src/utils/homeCourses.js`).
- 🤖 **Limite:** 10 pontos, numa constante própria (`JOURNEY_PATH_LIMIT = 10`) no mesmo arquivo do componente ou em `src/utils/journey.js`. Trilha com até 10 itens continua igual a hoje.
- 🤖 **Como cortar:** os pontos só mostram a rota, não a conclusão (quem diz o andamento é o anel); então basta desenhar **10 pontos**, o último sendo o ponto final maior. Não é preciso mapear progresso para pontos.
- **Um ponto por unidade:** a Fase 09 entrega `pair_key` e `pair_role` em cada curso da trilha. O cartão **agrupa por `pair_key`** (função pura em `src/utils/journey.js`; não reconhece par pelo título): o par vale um ponto, na posição do primeiro dos dois; curso sem `pair_key` vale um ponto. O limite de 10 vale sobre as **unidades**.
- 🤖 **Efeito:** com o par contando como um, a maior trilha cai de 16 para 8 itens e quase nenhuma passa de 10; o limite continua valendo para as trilhas longas que sobrarem.
- O texto "N cursos" da capa já sai pronto do backend (`courses_count`, por unidade, Fase 09): o cartão só mostra o número que recebe.
- O cálculo da largura do caminho (`--journey-steps`) usa o **número de pontos desenhados**, não o de cursos.
- Só frontend. Sem backend e sem migração.

## Depende de
- Fase 04 (o componente já existe) e Fase 09 (`pair_key`, `pair_role` e a contagem por unidade).

## Escopo
- Pode mexer: `src/components/journey/JourneyTrackCard.jsx`, `src/components/journey/journey.css` (só se o limite pedir ajuste), `src/utils/journey.js` (a constante, o agrupamento por `pair_key` e a função de corte), testes de `tests/frontend/` do componente e do corte.
- Não mexer: o desenho do ponto, o anel, o catálogo, a home, o backend, as Fases 02 a 06.

## Cobertura de testes
- Frontend (`node:test`): o agrupamento junta os dois cursos do par em um ponto, na posição do primeiro; curso sem `pair_key` fica sozinho; a função de corte devolve no máximo 10 unidades; com 3, 10, 11 e 16 unidades devolve 3, 10, 10 e 10; a lista vazia continua sem caminho.
- Testes existentes que mudam: `tests/frontend/journeyComponents.test.mjs:95-106` (espera 12 e 20 pontos; passam a 10) e `tests/frontend/journeyComponents.browser.mjs:216` (exige quebra de linha em trilhas de 12 e 20; com no máximo 10 pontos não há quebra; fixture em `tests/frontend/fixtures/journey.jsx:29`).
- Navegador (fixture da jornada): uma trilha de 16 unidades desenha 10 pontos, o último é o ponto final, e a capa mostra a contagem recebida; uma trilha com 4 cursos, sendo 2 um par, desenha 3 pontos.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Um cartão de trilha da jornada com 16 unidades desenha 10 pontos no caminho, com o último como ponto final, e a capa mostra a contagem recebida da API.
- [ ] 2. O par Essentials e Hands On desenha um só ponto; trilhas com até 10 unidades desenham um ponto por unidade.
- [ ] 3. Os cartões do catálogo (limite 8) e da home (limite 6) não mudaram.
- [ ] 4. `npm run lint`, `npm run build` e `node --test tests/frontend/*.test.mjs` passam, e o teste de navegador da jornada passa com a conferência nova.

## Handoff de deploy
Só frontend: upload manual de `dist/assets/` e depois `dist/index.html` na Hostinger (preservar SCORM e `.htaccess`). Sem VPS.
