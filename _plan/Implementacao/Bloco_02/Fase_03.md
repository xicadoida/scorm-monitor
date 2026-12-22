# Bloco 02 · Fase 03: Admin, campos de imagem com dica, arquivo ou link

Status: pendente

## Pedido
No painel do administrador, nos formulários de **criar** e **editar** evento, mostrar com clareza que imagem vai em cada campo e permitir enviar arquivo ou colar link. Cada campo de imagem tem um ícone "i" com dica explicando onde a imagem aparece e como deve ser.

## Premissas
- Três campos de imagem, com estes textos de dica (o dono revisa na validação):
  - **Logo completa:** "Aparece no topo do site do evento, ao lado do menu. Use a versão horizontal, com o nome, de preferência com fundo transparente (PNG ou SVG). Se ficar vazio, o topo do evento fica sem logo."
  - **Ícone:** "Aparece dentro de um círculo na tela de escolha de ambiente. Use só o símbolo, em formato quadrado e sem texto. Se ficar vazio, mostramos a primeira letra do nome do evento."
  - **Logos de apoio:** "Aparecem no rodapé do evento, depois da palavra Apoio. Envie uma de cada vez. Se o rodapé estiver ligado e não houver nenhuma logo, o rodapé não aparece."
- Cada campo de imagem tem duas formas: "Enviar arquivo" e "Colar link". Mostrar uma miniatura da imagem atual e o botão "Remover". Mensagens de erro vêm da API (Fase 02) e aparecem junto ao campo.
- Na **criação** do evento, o evento ainda não tem id, então o envio de arquivo não está disponível: só link. O formulário diz que o envio de arquivo libera depois de criar (texto curto). Logos de apoio só existem na **edição**.
- Nova caixa "Mostrar na tela de escolha de ambiente" (liga `show_in_chooser`), com dica: "Desligada, o evento só abre pelo endereço direto (/endereço). Ligada, aparece como opção na primeira tela do site." Fica desabilitada enquanto o evento não tem endereço público (slug), com o motivo ao lado.
- O ícone "i" é um botão acessível: abre com mouse, foco do teclado e toque, fecha com Esc, e o texto fica ligado ao campo por `aria-describedby`. Sem biblioteca nova: componente pequeno em `src/components/`.
- Validação de link também no navegador (mesma regra da Fase 02: só http/https), em função pura em `src/utils/`, para avisar antes de enviar. A regra de verdade continua no servidor.
- `AdminPage.jsx` tem 2.530 linhas. Mexer só na seção de eventos (formulário de criar, em torno do estado `eventForm`, e o de editar, em torno de `eventEditForm`). Sem refatorar o resto.
- A conferência visual é do usuário, depois da fase. O verificador confere campos, textos e chamadas à API, não estética.

## Depende de
- Fase 02 (rotas e validações).

## Escopo
- Pode mexer: `src/pages/AdminPage.jsx` (só a seção de eventos), `src/components/` (componente de dica e campo de imagem, novos), `src/utils/eventImages.js` (novo), `tests/frontend/eventImages.test.mjs` (novo).
- Não mexer: `backend/`, `src/App.jsx`, `src/pages/Dashboard.jsx`, `src/pages/LoginPage.jsx`, `public/scorm/`.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Os formulários de criar e editar evento têm os campos Logo completa e Ícone, cada um com "i" e com o texto de dica acima, e as opções arquivo ou link (na criação, só link).
- [ ] 2. A edição de evento lista as logos de apoio com miniatura e "Remover", e permite adicionar por arquivo ou por link, chamando as rotas da Fase 02.
- [ ] 3. A caixa "Mostrar na tela de escolha de ambiente" existe e fica desabilitada, com motivo, quando o evento não tem endereço.
- [ ] 4. A função de validação de link recusa `javascript:`, `data:` e `ftp:` e aceita `https://`, coberta por teste em `tests/frontend/`.
- [ ] 5. `npm run lint`, `npm run build` e `node --test tests/frontend/*.test.mjs` passam, e o diff não altera nada fora do escopo.

