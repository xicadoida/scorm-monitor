# Bloco 07 · Fase 07: Frontend, trocar a caixa "Ambiente" e os dois botões pelo AdminDock no dashboard

Status: pendente

## Pedido
No `Dashboard.jsx`, remover o bloco atual do administrador (caixa "Ambiente" com `<select>`, botão "Ver relatório do professor" e botão "Painel admin") e montar o `AdminDock` (Fase 06) com os dados da Fase 05, mantendo exatamente a lógica de troca de ambiente que já existe.

## Premissas
- **Decisão do dono (Bloco 07):** o dock aparece **só no dashboard** (não no curso, no relatório nem no painel admin) e **só para `isAdmin`**. O aluno comum não vê nada e o comportamento dele não muda. O botão Relatório chama `onOpenReport` e o botão Painel admin chama `onOpenAdmin`, os mesmos de hoje.
- Estado atual (conferido em `src/pages/Dashboard.jsx`; bloco admin perto das linhas 948 a 1001; as linhas podem ter se movido com a Fase 03): estados `environmentEvents`, `switchingEnvironment` e `switchError`; efeito que faz `fetch(\`${API_URL}/events\`)` quando `isAdmin`; `environmentOptions = buildEnvironmentOptions(environmentEvents)` com item extra para o ambiente atual; `handleSwitchEnvironment(slug)` que ignora o ambiente atual, chama `onSwitchEnvironment(slug)` e guarda a mensagem em `switchError`; bloco `{isAdmin && (...)}` logo abaixo do `<Navbar>` com o `<select aria-label="Ambiente">` e os dois botões; `<p role="alert">` com `switchError`.
- **Mantém:** a busca de eventos (`/events`), `handleSwitchEnvironment`, `switchingEnvironment` e `switchError`, e as props `onSwitchEnvironment`, `onOpenReport`, `onOpenAdmin`, `isAdmin`. Em `App.jsx` **nada muda** (a troca, o tema do evento e o histórico seguem como estão).
- **Muda:** o JSX do bloco admin é substituído por `<AdminDock environments={buildAdminDockEnvironments(environmentEvents, event?.slug)} switching={switchingEnvironment} error={switchError ? buildSwitchErrorView(switchError) : null} onSwitch={handleSwitchEnvironment} onOpenReport={onOpenReport} onOpenAdmin={onOpenAdmin} />`, fora do fluxo da página (é `position: fixed`). O `<p role="alert">` antigo sai (o aviso agora é do dock). O que só servia à caixa antiga e ao `<select>` (estilos inline de 13 px, `environmentOptions` se não tiver outro uso) é removido; conferir com busca no arquivo antes de apagar.
- Como o dock é fixo no pé da tela, quando `isAdmin` a página ganha um espaço no fim (uns 96 px), colocado **depois do `<Footer>`** (ou no contêiner externo da página, não no conteúdo), para o dock não cobrir a paginação, o último cartão nem o rodapé do evento. Só para admin.
- **Testes de navegador que dependem do `<select>` e dos botões antigos precisam ser atualizados** (não existem mais): `tests/frontend/switchEvent.browser.mjs` (usa `getByLabel('Ambiente')`, `selectOption`, botão "Painel admin" e o alerta de erro, linhas 25 a 103) e a fixture `tests/frontend/fixtures/switch-event.html` e `.jsx`; `tests/frontend/appHistory.browser.mjs` (usa o botão "Painel admin", linhas 22 a 73). Trocar `selectOption` por clique na bolinha do ambiente (`getByRole('button', { name: <nome> })`) e manter as mesmas verificações (troca ok, falha mantém o ambiente com aviso). Se os testes de navegador não puderem rodar no ambiente, atualizá-los mesmo assim e dizer no Retorno que não rodaram.
- Na fixture de troca, o evento fictício ganha `icon_url`; conferir também um evento com rodapé. Em `appHistory.browser.mjs`, o botão passa a se chamar "Relatório". `environmentOptions` e o import de `buildEnvironmentOptions` saem do `Dashboard` (passam para o módulo da Fase 05).
- 🤖 **Ajuste menor:** o que for pequeno, simples e fiel ao protótipo pode ser feito e relatado no Retorno, sem esperar resposta. Não vale para publicar, apagar, algo irreversível ou mudar escopo.
- Os testes de navegador precisam de `playwright-core`, que não está em `node_modules`; **não instalar** sem pedido, dizer no Retorno que não rodaram.
- Texto do aviso de erro: o título é fixo e o detalhe é a mensagem que `requestEventSwitch` devolve (por exemplo "Apenas administradores podem trocar de ambiente.").
- Nada de backend, nada de `App.jsx`. `public/` e `src/components/Navbar.jsx` não mudam.
- Sobre o fundo `#F2F2F2` e o item selecionado do cabeçalho sem borda (decisão global dos Blocos 05 a 09): **fora desta fase**; nenhum bloco planeja o cabeçalho e o fundo do site (ver Fase 05 do Bloco 05, que registra o mesmo). Fica como pendência do dono.

- 🤖 **Celular em evento com nome de item longo:** abaixo de 385 px o texto das abas do cabeçalho é cortado e há rolagem horizontal (`.lms-nav-tab` usa `white-space: nowrap`). Corrigir nesta fase em `src/styles/lmsFont.css`, permitindo quebrar o texto nas telas estreitas, e conferir 360 e 375 px.
- **Antes de encerrar:** abrir o app no navegador sem janela e clicar em todas as abas; nenhuma pode ficar em branco nem lançar erro de JavaScript.

- 🤖 **Dois defeitos da dica do dock (achados na verificação da Fase 06), corrigir aqui** (pode mexer em `src/components/AdminDock.jsx` e `.css`): (a) se a dica passa de uma bolinha para outra sem fechar, a posição não é recalculada e ela pode sair da tela (perto de `AdminDock.jsx:103`; reproduzir em 500 px com foco numa bolinha e o mouse em outra); (b) quando o foco por Tab rola a faixa, o `onScroll` apaga a dica recém-aberta (perto de `AdminDock.jsx:122`), e até 560 px o usuário de teclado fica sem o nome.
- 🤖 **Antes de `GET /events` responder** (ou se ele falhar), o ambiente atual do dock mostra o **nome** do evento (`event.name`), como o dashboard faz hoje, e não o slug.

- 🤖 **Aviso de erro aberto não pode cobrir o fim da página:** enquanto o aviso da troca estiver visível, o espaço reservado no fim cresce o suficiente (aviso mais dock) para a paginação e o rodapé continuarem clicáveis, em 1440 e 360 px. Sem botão de fechar e sem mudar o desenho do aviso.

## Depende de
- Fases 05 e 06 deste bloco (e, antes delas, 02 e 03). Bloco 01 (troca de ambiente) já feito.

## Escopo
- Pode mexer: `src/pages/Dashboard.jsx` (só o bloco admin e o que serve só a ele), `tests/frontend/switchEvent.browser.mjs`, `tests/frontend/fixtures/switch-event.*`, `tests/frontend/appHistory.browser.mjs`, `tests/frontend/dashboardTrilhas.test.mjs` (só se quebrar).
- Não mexer: `src/App.jsx`, `src/components/Navbar.jsx`, `src/utils/switchEvent.js`, `backend/`, `public/`, `src/components/AdminDock.*` (salvo ajuste mínimo que a integração exija, dito no Retorno).

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Com `isAdmin` verdadeiro, o dashboard renderiza o `AdminDock` e **não** renderiza mais o `<select aria-label="Ambiente">`, o botão "Ver relatório do professor" nem o `<p role="alert">` antigo; com `isAdmin` falso não renderiza nada do modo admin (conferir no código e em renderização estática dos dois casos).
- [ ] 2. Clicar numa bolinha chama `handleSwitchEnvironment` com o `slug` do ambiente (`""` para o IAClube), mantendo o comportamento: ignora o ambiente atual, mostra "Trocando…" durante a troca, e em falha mantém o ambiente e mostra o aviso com a mensagem de `requestEventSwitch`.
- [ ] 3. Os botões Relatório e Painel admin chamam `onOpenReport` e `onOpenAdmin`; o dock não aparece no player do curso, no relatório nem no painel admin (as outras telas não o montam).
- [ ] 4. `tests/frontend/switchEvent.browser.mjs`, a fixture e `appHistory.browser.mjs` foram atualizados para o dock (sem `selectOption` nem seletor `Ambiente`); `node --test tests/frontend/*.test.mjs` passa e os testes de navegador rodaram ou o Retorno diz por que não.
- [ ] 5. Com `isAdmin`, o conteúdo do dashboard tem espaço extra no fim para o dock não cobrir a paginação; sem `isAdmin`, nada muda no layout.
- [ ] 6. `npm run lint` e `npm run build` passam; o bundle não aponta para `127.0.0.1:8000`; `git diff` não toca `App.jsx`, `Navbar.jsx`, `backend/` nem `public/`.

- [ ] 7. Com o aviso de erro aberto, a paginação da aba Cursos continua clicável no fim da rolagem, em 1440 e 360 px.

## Handoff de deploy
**Só frontend:** build e upload manual de `dist/assets/` em `public_html/assets/` e depois de `dist/index.html` (preservar SCORM e `.htaccess`). Sem deploy no VPS e sem migração. Nada é publicado sem autorização do dono.
