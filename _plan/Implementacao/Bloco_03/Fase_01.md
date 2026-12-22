# Bloco 03 · Fase 01: Frontend, cabeçalho recolhível do curso (componente)

Status: pendente

## Pedido
Dentro de um curso, a pessoa precisa de um jeito de voltar ao resto da plataforma. Crie o componente do **cabeçalho recolhível**: uma pequena aba com seta dupla para baixo, fixa no topo; ao clicar, o cabeçalho desce por cima do curso, com o menu da plataforma; ao clicar de novo (seta dupla para cima), ele sobe. Esta fase entrega o componente pronto e testado, ainda sem ligá-lo ao player (isso é a Fase 02).

Referência visual: arquivo Figma `V3JB5dnKtwBUv0lBTtzuXK`, nó `1539:318` ("Header Isolado", item E1 de `_plan/figma_links.md`), link: https://www.figma.com/design/V3JB5dnKtwBUv0lBTtzuXK/IA-club?node-id=1539-318&m=dev

## Premissas
- O desenho mostra uma barra azul-escura com cantos de baixo arredondados e os de cima retos, a logo à esquerda, pílulas de contorno branco (Início, Meus Cursos, Todos Cursos, Conta) e o ícone de sair à direita. Ler os valores exatos (raio, alturas, tamanhos de texto) no nó do Figma com `get_design_context`.
- **Itens do menu** (pílulas), por ambiente:
  - IAClube: Início, Meus Cursos, Cursos, Conta, e o botão de sair.
  - Evento: Início, Meus {itens}, Todos os {itens}, Conta, e o botão de sair (`{itens}` vem de `item_name`, como na home do evento).
  O desenho do Figma tem "Todos Cursos"; usar o rótulo "Cursos" para ficar igual ao menu da home do IAClube (Bloco 02). Os rótulos e as chaves de aba ficam numa função única em `src/utils/playerNav.js`, para o cabeçalho e a home não divergirem. Se o Bloco 02 ainda não estiver implementado, usar as abas que existirem no `Dashboard.jsx` no momento.
- **Aba (alça):** pílula pequena colada ao topo, no centro, com seta dupla para baixo (dois chevrons). Tamanho visível discreto (cerca de 56×22 px) e área de toque de pelo menos 44×44 px. Levemente translúcida em repouso, opaca ao passar o mouse ou focar. Aberto, a alça fica presa embaixo do cabeçalho, com a seta dupla para cima.
- **Abrir e fechar:** clique ou toque na alça; fecha também com a tecla Esc, com clique na área escurecida atrás do cabeçalho e depois de escolher um item. O cabeçalho **sobrepõe** o curso (posição fixa, acima do iframe); não empurra nem redimensiona o curso. Enquanto está aberto, uma camada escura leve cobre o curso (assim um clique perdido não vai parar dentro do pacote SCORM).
- **Movimento:** desce e sobe em cerca de 200 ms. Para quem prefere menos movimento (`prefers-reduced-motion`), aparece e some sem deslizar.
- **Acessibilidade:** a alça é um botão com `aria-expanded` e `aria-controls`, nome "Abrir menu da plataforma" / "Fechar menu da plataforma". Ao abrir, o foco vai para o primeiro item; ao fechar, volta para a alça. Tab não escapa para o curso enquanto o cabeçalho está aberto.
- **Cores e logo:** a barra usa a cor primária do ambiente (`--lms-navy`, que já é trocada pelo tema do evento); logo do ambiente à esquerda (a do evento vem de `logo_url`; **evento sem logo: espaço vazio**, nunca a logo do IAClube; IAClube usa `/logo-iaclube.png`). Fonte: variável `--lms-font` da Fase 05 do Bloco 02, se existir.
- **Telas estreitas:** abaixo de uns 640 px a barra vira um painel com as pílulas em coluna, em largura total.
- Interface do componente (propriedades): `event`, `items` (lista com chave e rótulo), `onNavigate(chave)`, `onLogout`, `defaultOpen` (para testes). Sem lógica de rota dentro dele.
- Só lógica pura é testada por Node (montagem da lista de itens, rótulos com `item_name`). A conferência visual é do usuário.

## Depende de
- Recomendado: Bloco 02 aprovado (as abas e o tema do evento). Sem ele, a fase usa o que existir no código.

## Escopo
- Pode mexer: `src/components/PlayerHeader.jsx` (novo), `src/utils/playerNav.js` (novo), `src/styles/theme.js` (só se faltar um valor), `tests/frontend/playerNav.test.mjs` (novo).
- Não mexer: `src/App.jsx`, `src/pages/`, `backend/`, `public/scorm/`, `src/scorm/`, `src/utils/scormIsolation.js`.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `PlayerHeader.jsx` existe e renderiza a alça com `aria-expanded` e `aria-controls`; fechada, não mostra o menu; aberta, mostra o menu com os itens e o botão de sair.
- [ ] 2. A função de itens devolve, para IAClube, Início, Meus Cursos, Cursos, Conta, e, para evento com `item_name` "Módulo", Início, Meus Módulos, Todos os Módulos, Conta. Coberto por teste Node.
- [ ] 3. O componente fecha com Esc e com clique fora, devolve o foco à alça e chama `onNavigate(chave)` e depois fecha ao escolher um item.
- [ ] 4. Evento sem `logo_url` não renderiza nenhuma `<img>` de logo; IAClube renderiza `/logo-iaclube.png`.
- [ ] 5. O CSS/estilo respeita `prefers-reduced-motion` (sem transição de deslize) e usa área de toque de pelo menos 44 px na alça.
- [ ] 6. `npm run lint`, `npm run build` e `node --test tests/frontend/*.test.mjs` passam, e o diff não altera nada fora do escopo.
