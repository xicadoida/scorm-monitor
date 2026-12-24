# Bloco 10 · Fase 12: Cartão de trilha da jornada com no máximo 10 pontos no caminho

Status: pendente

## Pedido
Pedido do dono (23/12/2026), olhando um cartão de trilha com **16 cursos**: o caminho da capa desenha 16 bolinhas em duas linhas e fica pesado. **Nunca passar de 10 bolinhas.**

## Premissas
- O cartão é o `JourneyTrackCard` (`src/components/journey/JourneyTrackCard.jsx`), da aba Minhas Trilhas e da Minha jornada. Hoje ele desenha **um ponto por curso, sem limite**.
- Os outros cartões de trilha **já têm limite menor** e não mudam: aba Trilhas do catálogo (`MAX_PATH_POINTS = 8` em `src/utils/catalogCards.js`) e home (`HOME_PATH_LIMIT = 6` em `src/utils/homeCourses.js`).
- 🤖 **Limite:** 10 pontos, numa constante própria (`JOURNEY_PATH_LIMIT = 10`) no mesmo arquivo do componente ou em `src/utils/journey.js`. Trilha com até 10 itens continua igual a hoje.
- 🤖 **Como cortar:** os pontos só mostram a rota, não a conclusão (quem diz o andamento é o anel); então basta desenhar **10 pontos**, o último sendo o ponto final maior. Não é preciso mapear progresso para pontos.
- 🤖 **O texto "N cursos" na capa não muda:** continua com o total real da trilha (ex.: "16 cursos"). Só o desenho limita.
- 🤖 **Conta por unidade (Fase 09):** o corte conta os itens que a lista `courses` tiver na hora. Quando a Fase 09 rodar, ela troca a lista por uma unidade por par; o limite de 10 continua valendo sobre as unidades.
- 🤖 **Efeito da Fase 09:** quando o par Essentials e Hands On contar como um, a maior trilha cai de 16 para 8 itens e quase nenhuma passa de 10. O limite continua valendo para as trilhas longas que sobrarem.
- O cálculo da largura do caminho (`--journey-steps`) usa o **número de pontos desenhados**, não o de cursos.
- Só frontend. Sem backend e sem migração.

## Depende de
- Fase 04 (o componente já existe). Não depende da Fase 09 nem da 11.

## Escopo
- Pode mexer: `src/components/journey/JourneyTrackCard.jsx`, `src/components/journey/journey.css` (só se o limite pedir ajuste), `src/utils/journey.js` (só a constante e uma função pequena de corte), testes de `tests/frontend/` do componente e do corte.
- Não mexer: o desenho do ponto, o anel, o catálogo, a home, o backend, `Fase_02` a `Fase_11`.

## Cobertura de testes
- Frontend (`node:test`): a função de corte devolve no máximo 10 itens; com 3, 10, 11 e 16 cursos devolve 3, 10, 10 e 10; a lista vazia continua sem caminho.
- Navegador (fixture da jornada): uma trilha de 16 cursos desenha 10 pontos, o último é o ponto final, e a capa continua dizendo "16 cursos".

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Um cartão de trilha da jornada com 16 cursos desenha 10 pontos no caminho, com o último como ponto final, e a capa mostra "16 cursos".
- [ ] 2. Trilhas com até 10 cursos desenham um ponto por curso, como antes.
- [ ] 3. Os cartões do catálogo (limite 8) e da home (limite 6) não mudaram.
- [ ] 4. `npm run lint`, `npm run build` e `node --test tests/frontend/*.test.mjs` passam, e o teste de navegador da jornada passa com a conferência nova.

## Handoff de deploy
Só frontend: upload manual de `dist/assets/` e depois `dist/index.html` na Hostinger (preservar SCORM e `.htaccess`). Sem VPS.
