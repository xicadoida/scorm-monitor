# Retorno · Bloco 09 · Fase 09

Status: implementada

## O que foi feito

Cabeçalho atual do Figma:
- `src/utils/homeCourses.js`: `IACLUBE_TABS` é Início, Cursos, Trilhas, Minha jornada, Conta ("Minha jornada" usa a chave `meus-cursos`).
- `src/utils/playerNav.js`: no IAClube o menu do curso é a própria `IACLUBE_TABS` (sem "Meus Cursos" separado).
- `src/pages/Dashboard.jsx`: o cabeçalho recebe `activeTab` como está; `meus-cursos` não marca "Início". O link "Voltar ao início" não mudou.
- `src/styles/lmsFont.css`: "Minha jornada" com 189 px; evento com barra branca, item atual na primária com letra branca, demais itens e sair na primária, foco `#152A47`, logo até 260 px; IAClube de 1181 a 1279 px com espaço interno 36/40 px e 16 px entre botões.
- `src/components/PlayerHeader.jsx` e `.css`: classe `player-header--event` (barra branca, pílulas e sair na primária, sombra com o menu aberto, foco `#152A47`). A dica "Menu da plataforma" tem 15 px e, até 640 px, quebra em duas linhas.
- `src/components/Navbar.jsx`: só comentários.
- `tests/frontend/courseDetail.browser.mjs`: ignora o `POST .../visit`.
- `tests/frontend/switchEvent.browser.mjs`: confere que o dock não cobre "Apoio" nem as logos; mede o espaço reservado pelo `padding-bottom` do rodapé; cliques do IAClube em "Minha jornada".
- `tests/frontend/playerNav.test.mjs` e `dashboardHeader.test.mjs`: nova ordem, logo de 260 px e testes das abas, das cores de evento e do cabeçalho do curso.

Retrabalho (seção "Retrabalho depois da primeira verificação"):
- `src/styles/lmsFont.css`: no evento, de 1181 a 1439 px, Início e Conta usam a largura do rótulo. Bastou isso: espaço entre botões, espaço interno, logo, altura, margens e letra não mudaram. A 1440 px Início e Conta seguem com 163,75 px.
- `src/components/CourseDetailModal.jsx`: o aviso passa a dizer "Feche e tente de novo pela sua lista de cursos."
- `tests/frontend/dashboardHeader.test.mjs` e `courseDetail.test.mjs`: um teste novo em cada (faixa do evento e texto do aviso).

## Documentação de código
- Atualizados os comentários e docstrings de `homeCourses.js` (`IACLUBE_TABS`), `playerNav.js` (`buildPlayerNavItems`), `Navbar.jsx`, `PlayerHeader.jsx`, `lmsFont.css` (inclui a faixa nova) e `PlayerHeader.css` · exceções: nenhuma.

## Estruturas de dados
- Estrutura: `IACLUBE_TABS` (`src/utils/homeCourses.js`) · Chaves: `key`, `label` · Valores de `key`: `inicio`, `todos-cursos`, `trilhas`, `meus-cursos`, `conta` · Origem única do menu do IAClube no dashboard e no curso.

## Bateria de testes (um item por linha do checklist)

Navegador: Edge sem janela, com barra de rolagem visível (15 px) nas medições, Vite próprio na porta 5199 (encerrado ao fim), API fictícia das fixtures. No evento, os scripts trocaram na fixture a cor para `#63BF7F` e a logo para fundo transparente com texto escuro. Scripts, logs e capturas, temporários, em `C:/Users/Cadu/AppData/Local/Temp/claude/s/764668882865/scratchpad/` (`f0909/medir.mjs`, `f0909r/`).

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | Menu do IAClube, larguras a 1440 px e "Minha jornada" | passou | `node f0909/medir.mjs` → Início 96, Cursos 101, Trilhas 163,75, Minha jornada 189, Conta 163,75, sair 32,34 × 33,13, barra 109,44 px; depois do clique só "Minha jornada" atual (`rgb(230,54,22)`), tela com 3 "Acessar"; do curso, "Minha jornada" leva à mesma aba |
| 2 | Cabeçalho do evento com `#63BF7F` | passou | `node f0909/medir.mjs` → fundo `rgb(255,255,255)`; "Início" com fundo `rgb(99,191,127)` e letra branca; demais com letra e borda `rgb(99,191,127)`; sair `rgb(99,191,127)`; logo é o `data:` do evento; 53 px à direita |
| 3 | 1181 a 1440 px em uma linha; 360 a 1440 px sem rolagem nem letra abaixo de 15 px; margens | passou | `node f0909/medir.mjs` → IAClube e evento, 273 larguras, 0 problemas; margem `20px 0 32px` (`-8px 0 32px` até 1024 px); IAClube com 48/53 px a partir de 1280 px e 36/40 px de 1181 a 1279 px |
| 4 | Cabeçalho do curso | passou | `node f0909/medir.mjs` → IAClube: Início, Cursos, Trilhas, Minha jornada, Conta em branco sobre `rgb(15,59,111)`; evento: barra branca, 4 pílulas e sair em `rgb(99,191,127)`; 15 px e sem rolagem a 360, 1280 e 1440 px |
| 6 | Logo de 260 px em uma linha, "Módulo" e "Treinamento"; aviso do pop-up | passou | `node f0909r/linhas.mjs`, de 1181 a 1440 px, px a px, nas 4 abas, logo medida em 260 × 56 px. Antes: fora de uma linha em 1181-1189 ("Módulo") e em 1181-1284 e 1400-1429 ("Treinamento"). Depois: nenhuma largura, altura 109,44, sem rolagem, menor letra 17 px, menor folga logo-botões 34,9 px; a 1440 px com "Módulo" Início e Conta 163,75. `node f0909r/aviso.mjs` → aviso na tela sem "Meus Cursos" |
| 5 | lint, build, testes Node e os dois de navegador | passou | `npm run lint` → 0 erros, 7 avisos (antigos, `App.jsx` e `AdminPage.jsx`); `npm run build` → exit 0, aponta para `https://api.iaclube.help`, sem `127.0.0.1:8000`; `node --test tests/frontend/*.test.mjs` → 277 passam, 0 falhas; `courseDetail.browser.mjs` e `switchEvent.browser.mjs` → exit 0 |

Fumaça extra: `adminAccess`, `appHistory`, `catalog`, `courseCode`, `homeEvento`, `homeIAClube`, `loginPage` e `trackExit` (`*.browser.mjs`) → exit 0.

Não testado: `scormGateway.browser.mjs` e `scormIsolation.browser.mjs` (pedem servidores próprios, fora do checklist); API e evento reais; comparação visual lado a lado com o Figma (a conferência foi contra as medidas e cores escritas na fase).

## Pendências / dúvidas
- Barra de evento é branca: evento cuja logo seja clara ou branca some nela. Vale o dono olhar as logos dos eventos ativos antes de publicar.
- Com cor primária clara como `#63BF7F`, letra branca no item atual e letra verde no branco têm contraste baixo (cerca de 2,2:1); segue o desenho e a premissa da fase.
- A tela que "Minha jornada" abre continua com o título "Meus cursos" (conteúdo de tela, outro bloco).
- Publicação: só upload manual do frontend (`dist/assets/` e depois `dist/index.html`). O `dist/` gerado agora leva tudo o que está no working tree, inclusive a Fase 08.
