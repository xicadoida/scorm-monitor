# Bloco 10 · Fase 06: Cartão da última trilha na home sem etiqueta e sem contagem

Status: pendente

## Pedido
Pedido do dono (23/12/2026), ao olhar a home: o cartão da última trilha tem a etiqueta "Trilha S1" (`home-track-seal`) e o texto "0 de 8 cursos" (`home-track-count`). Os dois são redundantes: a **pilha de cartões atrás** do cartão já diz que é uma trilha. **Tirar os dois.** O dono quer isto com urgência: esta fase é a **primeira** a rodar depois da Fase 05.

## Premissas
- O cartão fica com: capa com o mini caminho (pontos), **nome da trilha**, barra de progresso com o percentual e o botão "Continuar". Nada mais.
- O mini caminho (um ponto por curso, `pathCount`) **continua**. Só saem a etiqueta e a contagem.
- Os componentes são de `src/components/home/HomeTrackCard.jsx` e `src/components/home/Home.css`. O cartão só apresenta; a conta do texto vem de `buildHomeTrack` em `src/utils/homeCourses.js`.
- 🤖 **Código morto sai junto:** `PathIcon` (só o selo usa), as regras CSS `.home-track-head`, `.home-track-seal`, `.home-track-seal svg` e `.home-track-count`, e o campo `countLabel` de `buildHomeTrack` e do cartão, se nada mais o usar (conferir com busca antes de apagar). `percent`, `pathCount`, `code` e `name` ficam.
- 🤖 **Altura do cartão:** sem a linha da etiqueta o título sobe. Não compensar com altura fixa: o cartão encolhe sozinho e a pilha atrás continua colada embaixo. O dono confere no navegador.
- 🤖 **Leitor de tela:** a etiqueta dizia "Trilha S1". Para não perder essa informação, o `article` do cartão ganha `aria-label="Trilha {code}: {name}"`. Nada muda para quem enxerga.
- A mesma etiqueta em **outros lugares** (aba Trilhas do catálogo, tela da trilha, cartões da Minha jornada) **não** é desta fase.
- O teste de navegador `tests/frontend/homeIAClube.browser.mjs` hoje confere `.home-track-seal` ("Trilha T1") e `.home-track-count` ("1 de 4 cursos"): trocar por conferir que os dois **não existem** e que o nome e o percentual continuam.
- Só frontend. Sem backend, sem migração.

## Depende de
- Nada (o cartão existe desde o Bloco 09 Fase 06). Pode rodar logo após as Fases 02 a 05.

## Escopo
- Pode mexer: `src/components/home/HomeTrackCard.jsx`, `src/components/home/Home.css` (só as regras do selo e da contagem), `src/utils/homeCourses.js` (só `countLabel`), `tests/frontend/homeIAClube.browser.mjs` e os testes de `buildHomeTrack` em `tests/frontend/`.
- Não mexer: `HomeIAClube.jsx` (salvo se passar `countLabel` ao cartão), o mini caminho, a pilha de cartões, o backend, `public/scorm/`, `Fase_02` a `Fase_12`.

## Cobertura de testes
- Frontend (`node:test`): `buildHomeTrack` devolve `code`, `name`, `percent` e `pathCount` e não devolve `countLabel`.
- Navegador (`homeIAClube.browser.mjs`): o cartão da última trilha mostra o nome e o percentual, tem o botão "Continuar" e **não** tem `.home-track-seal` nem `.home-track-count`; o `article` tem o `aria-label` com código e nome.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. O cartão da última trilha na home não mostra a etiqueta "Trilha {código}" nem o texto "N de M cursos"; continuam o mini caminho, o nome, a barra com o percentual e o botão "Continuar".
- [ ] 2. A pilha de cartões atrás do cartão continua igual.
- [ ] 3. Sem sobra de código: `PathIcon`, `.home-track-head`, `.home-track-seal`, `.home-track-count` e `countLabel` não existem mais em `src/` (ou, se algum ainda é usado em outro lugar, o Retorno diz onde).
- [ ] 4. `npm run lint`, `npm run build` e `node --test tests/frontend/*.test.mjs` passam, e `homeIAClube.browser.mjs` passa com a conferência nova.

## Handoff de deploy
Só frontend: upload manual de `dist/assets/` e depois `dist/index.html` na Hostinger (preservar SCORM e `.htaccess`). Sem VPS.
