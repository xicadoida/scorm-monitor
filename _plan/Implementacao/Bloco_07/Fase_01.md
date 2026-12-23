# Bloco 07 · Fase 01: Acesso ao modo admin, descrição do problema e escolha pelo protótipo

Status: concluída (estilo B8 Dock branca, ver decisao.md). Fase só de decisão, sem código: o orquestrador pula.

> Esta fase **não altera o site**. Ela descreve o problema por inteiro e leva o dono a escolher, no protótipo, como o acesso ao modo admin deve ficar. O código só será planejado depois da escolha (registrada em `decisao.md`).

## Pedido
Replanejar o que o administrador vê hoje no dashboard: uma caixa "Ambiente" (troca entre a plataforma padrão e os eventos) e dois botões ("Ver relatório do professor" e "Painel admin"). O dono diz que a caixa resolve o problema, mas é feia. Os três itens não precisam continuar três botões nem naquele lugar, mas o administrador precisa de algo **suficientemente visível** para acessar o modo admin quando entra com um e-mail que tem esse privilégio.

### O que o código tem hoje
- `src/pages/Dashboard.jsx` (linhas 760 a 813): só quando `isAdmin`, uma linha logo abaixo do cabeçalho com `<select>` "Ambiente" (opções de `buildEnvironmentOptions`, em `src/utils/switchEvent.js`), botão preto "Ver relatório do professor" (`onOpenReport`) e botão verde "Painel admin" (`onOpenAdmin`). Erro da troca aparece em texto vermelho abaixo.
- O cabeçalho (`src/components/Navbar.jsx`) não sabe que a conta é de administrador. O tema do evento vem de `--lms-navy` e `--lms-orange`, definidos em `src/App.jsx`.
- A linha só existe no dashboard. Dentro do curso e nas outras telas não há atalho para o painel nem indicação do ambiente atual.
- Texto dos botões e da caixa está em 13 px; cores fixas (`#111827`, `#059669`) fora do tema.

### Pontos a decidir no protótipo
1. Onde fica: linha própria (A0), faixa no topo (B1), botão dentro do cabeçalho com painel flutuante (B2) ou com painel que empurra a página (B4), botão flutuante com gaveta (B3) barra flutuante com os ambientes como botões (B5) ou aba pendurada no cabeçalho que abre a gaveta (B6).
2. Como o administrador percebe em que ambiente está (hoje só a caixa mostra).
3. Como lidar com muitos eventos (a caixa rola sozinha; os outros estilos precisam de regra).
4. Se o acesso também aparece dentro do curso.

## Premissas
- A lógica de troca (`POST /auth/switch-event`), os dados do seletor e a regra `is_admin` não mudam; só a apresentação.
- Aluno comum não vê nada disso e o comportamento dele não muda.
- Texto de interface com no mínimo 15 px (preferência do dono, mesma do login e das telas 4 e 5).
- O visual do modo admin usa sempre o navy e o amarelo do IAClube, nunca as cores do evento, para ficar legível em qualquer tema.
- Nada publicado: build, upload manual do frontend e deploy ficam fora desta fase.

## Depende de
- Nada para a escolha. Para o código: Bloco 01 (seletor de ambiente, Fases 01 e 02) e, no caso do B2, o cabeçalho novo do Bloco 02.

## Escopo
- Pode mexer: só `_plan/Implementacao/Bloco_07/` (README, `modelos/`, `decisao.md`).
- Não mexer: `src/`, `public/`, `backend/`, `index.html`, `public/scorm/`.

## Como abrir o protótipo
Duplo clique em `_plan/Implementacao/Bloco_07/modelos/modo-admin.html`.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Li e entendi o problema (descrição acima).
- [ ] 2. `decisao.md` existe, com estilo escolhido, ordem dos itens, interruptores e a URL do estado.
- [ ] 3. `modelos/modo-admin.html` abre sem servidor e mostra a versão atual (A0) e pelo menos 3 propostas (B1 a B6).
- [ ] 4. Nenhum arquivo de `src/`, `public/` ou `backend/` foi alterado por esta fase.
