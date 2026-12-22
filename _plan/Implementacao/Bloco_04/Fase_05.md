# Bloco 04 · Fase 05: Frontend, bolinha de ambientes no login

Status: pendente

## Pedido
No canto superior direito da tela de login (IAClube e evento), uma **bolinha** mostra o ícone de **outro** ambiente. Ao clicar, os outros ambientes saem de dentro dela, descem em cascata e cada um ganha um rótulo com o nome; escolher um leva à tela de login daquele ambiente. A bolinha **substitui** o link "Trocar de ambiente".

Referência visual: protótipo `_plan/Implementacao/Bloco_04/modelos/login.html` (bolinha e lista).

## Premissas
Decisões do dono:
- A bolinha vale para as duas versões. A lista vem de `GET /environments` (Bloco 02, Fase 04). Ela **substitui** o link "Trocar de ambiente" (e a propriedade `onChangeEnvironment`) do Bloco 02, Fase 05.
- "Outros ambientes" = a lista pública **sem o ambiente atual**. Sem nenhum outro, a bolinha **não aparece**. Com 1 outro, o ícone fica fixo. Com 2 ou mais, o ícone troca a cada **3 s**, em ciclo fechado.
- Rodízio e animações ficam **ligados** sempre que a lógica permitir.
- A lista aberta mostra, para cada outro ambiente, o **nome** (rótulo à esquerda) e o **círculo** com o ícone à direita. Ambiente sem ícone: círculo com a inicial do nome (cores de `discColors`).

Valores do protótipo:
- **Bolinha:** fixa em `top: 24px; right: 28px`, `z-index: 50`, 72px, fundo branco, borda 3px na cor do ambiente **que a bolinha mostra no momento** (IAClube `#152A47`; evento `safeLoginColor(color_primary)`), sombra suave. Até 640px: `top: 12px; right: 12px`, 56px.
- **Ícone:** IAClube = `/icon-iaclube.png` (`environmentIconSrc`); evento = `icon_url`; sem imagem, ou se ela falhar, círculo com a inicial (30px, peso 800; 24px nos círculos da lista).
- **Troca do ícone** a cada 3 000 ms, com fade de 0,45 s (de opacidade 0 e escala 0,85 até o normal). A borda acompanha a cor do ambiente exibido. O rodízio **pausa com a lista aberta**.
- **Lista:** coluna logo abaixo da bolinha, com a largura dela (72px; 56px no celular), itens com 10px de espaço. Cada item: círculo de 52px com borda de 3px na cor do ambiente (hover: escala 1,08) e, à esquerda, o rótulo em pílula branca, `#152A47`, 34px de altura, padding horizontal 14px, sombra `0 3px 12px rgba(0,0,0,.2)`, `white-space: nowrap`; no hover o rótulo inverte (fundo `#152A47`, texto branco).
- **Animação de abrir:** cada círculo sai de dentro da bolinha (parte de `translateY` negativo e escala 0,35) até a posição, em 0,42 s, atraso de 90 ms por item; o rótulo aparece em 0,3 s com atraso de `90 ms × índice + 260 ms`. **Fechar:** o caminho inverso em 0,26 s; a lista só sai da tela depois de ~280 ms.
- **Fechar:** tecla Esc (devolve o foco à bolinha) e clique fora. Escolher um item também fecha.
- **Acessibilidade:** botão com `aria-haspopup="true"`, `aria-expanded`, `aria-controls`, `title="Trocar de ambiente"` e texto só para leitor de tela "Trocar de ambiente. Agora em <nome do ambiente atual>."; lista `role="menu"` e itens `role="menuitem"` (botões); foco visível com contorno de 3px `#152A47`.
- Com `prefers-reduced-motion`: sem animação de abrir/fechar e **sem rodízio** (fica o primeiro outro ambiente, fixo).

Decisões do planejador:
- Arquivos novos: `src/utils/environmentSwitcher.js` (funções puras), `src/components/EnvironmentSwitcher.jsx` e `.css`, `tests/frontend/environmentSwitcher.test.mjs`.
- Funções puras: `otherEnvironments(environments, currentSlug)` (sem ambiente atual; `currentSlug` vazio significa que o atual é o IAClube) e `nextRotationIndex(index, count)` (`(index + 1) % count`, com `count` 0 devolvendo 0). O componente recebe só os "outros" e um `onSelect`.
- A bolinha **não aparece** nas telas de link por e-mail (`resetToken` ou `verificationToken`): trocar de ambiente no meio dessas telas só confundiria.
- Ao escolher um **evento**, vai para `/<slug>` com carregamento completo (`environmentPath`), como a tela de escolha já faz. Ao escolher o **IAClube**, mostra o login do IAClube **sem recarregar** (recarregar `/` abriria a tela de escolha): o `App` limpa o ambiente de evento, o tema, o código de curso pendente e os avisos do ambiente anterior e leva o endereço a `/` com `replaceState`. Recarregar a página depois disso cai na tela de escolha, e isso é aceito.
- **Lista no App:** o `App` já guarda a lista em `chooserEnvironments`. No login de evento ela é buscada em segundo plano e hoje só é guardada se tiver evento; passa a ser guardada se tiver **qualquer** item (o IAClube conta como outro ambiente). No login do IAClube sem lista (por exemplo, aberto por `/CODIGO-DO-CURSO`), busque também em segundo plano. Falha de rede ou lista vazia: sem bolinha, o login funciona como sempre.
- Remover o link "Trocar de ambiente" e a propriedade `onChangeEnvironment` de `LoginPage.jsx` e de `App.jsx`. A tela de escolha da raiz (Bloco 02, Fase 05) **não muda**.

## Depende de
- Fase 02 (cores: `safeLoginColor`, `discColors`), Fase 03 (login E3) e Bloco 02, Fases 04 e 05 (`GET /environments`, `environmentChooser.js`).

## Escopo
- Pode mexer: `src/components/EnvironmentSwitcher.jsx` e `EnvironmentSwitcher.css` (novos), `src/utils/environmentSwitcher.js` (novo), `src/pages/LoginPage.jsx`, `src/pages/LoginPage.css` (só para tirar o estilo do link removido), `src/App.jsx` (só o login: lista, escolha e remoção de `onChangeEnvironment`), `tests/frontend/environmentSwitcher.test.mjs` (novo), `tests/frontend/loginPage.browser.mjs` e `tests/frontend/fixtures/login.jsx`/`login.html`.
- Não mexer: `src/pages/EnvironmentChooser.jsx` e `.css`, `src/utils/environmentChooser.js`, `src/pages/RegisterPage.jsx`, `src/styles/theme.js`, `backend/`, `public/scorm/`.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `otherEnvironments` tira o ambiente atual (o IAClube quando não há evento; o evento de mesmo `slug` caso contrário), mantém a ordem recebida e devolve lista vazia quando não sobra nenhum. `nextRotationIndex` percorre `0, 1, …, n-1, 0` e devolve 0 com `n` igual a 0 ou 1. Coberto por `node --test`.
- [ ] 2. Renderizado: com 0 outros ambientes, ou com `resetToken` ou `verificationToken`, o `LoginPage` não tem a bolinha; com 1 ou mais, tem o botão "Trocar de ambiente" com `aria-expanded="false"` e o texto de leitor de tela com o nome do ambiente atual.
- [ ] 3. `grep` não encontra "Trocar de ambiente" como link visível nem `onChangeEnvironment` em `src/pages/LoginPage.jsx` e `src/App.jsx` (o texto só existe como `title`/texto de leitor de tela da bolinha).
- [ ] 4. `EnvironmentSwitcher.css` tem os valores da seção Premissas (72px e 56px, borda 3px, rótulo de 34px, atraso de 90 ms por item, `prefers-reduced-motion` sem animação). O código só liga o rodízio com 2 ou mais outros ambientes, lista fechada e sem `prefers-reduced-motion`, com intervalo de 3 000 ms.
- [ ] 5. Comportamento: abrir mostra um item por outro ambiente (rótulo e círculo); Esc e clique fora fecham; escolher um evento leva a `/<slug>`; escolher o IAClube a partir de um evento mostra o login do IAClube sem recarregar e com o endereço `/`. Coberto por teste de navegador com a fixture; sem navegador, registrado como não testado e conferido por leitura do código.
- [ ] 6. `npm run lint`, `npm run build` e `node --test tests/frontend/*.test.mjs` passam, o bundle não contém `127.0.0.1:8000`, e `git diff` não toca os arquivos listados em "Não mexer".
