# Bloco 02 · Fase 08: Frontend, home de evento (Figma #9)

Status: pendente

## Pedido
Dentro de um evento, depois do login, a home usa o layout do desenho: topo sem barra de fundo, com a logo do evento e o menu em pílulas na cor do evento, a seção "Últimos acessos" com os módulos em cartões coloridos (status e nota) e um rodapé de apoio com as logos configuradas para aquele evento.

Referência: arquivo Figma `V3JB5dnKtwBUv0lBTtzuXK`, nó `1101:1751` ("Home", visão em evento), link: https://www.figma.com/design/V3JB5dnKtwBUv0lBTtzuXK/IA-club?node-id=1101-1751&m=dev

## Premissas
- Variante usada quando a sessão tem `event`. O IAClube (sem evento) continua com o layout da Fase 07.
- **Cores:** cor primária do evento (`color_primary`, variável `--lms-navy`) para pílulas, títulos, cartões e rodapé; cor secundária (`color_secondary`, `--lms-orange`) para os botões "Acessar" (no desenho, o teal). Os papéis das cores são **diferentes** dos do IAClube (lá a primária é a barra e a secundária é o vermelho dos botões e títulos). Evento sem cores configuradas usa as cores padrão do IAClube.
- **Topo:** sem barra de fundo; logo do evento (`logo_url`) à esquerda e menu à direita. **Sem logo: o espaço fica vazio**, sem imagem e sem a logo do IAClube. Decisão do dono. Hoje o `Navbar.jsx` cai na logo do IAClube quando não há `logo_url`; para evento isso deixa de acontecer.
- **Menu:** Início, "Meus {itens}", "Todos os {itens}", Conta e sair. `{itens}` vem de `item_name` do evento ("Módulo" → "Meus Módulos"), como já funciona hoje. Sem Trilhas e sem Minha jornada em evento. A aba inicial é Início.
- **Últimos acessos:** mesma lógica da Fase 07 (inscritos, por último acesso, até 6, nunca acessados por último), reaproveitando as funções. Cartão: chip de status à esquerda ("Em andamento", "Concluído" ou "Não iniciado"; as regras que já existem em `renderCourseCard`), nota "x/100" à direita (`score`, ou 0 se nulo), título e horas embaixo, botão "Acessar" na cor secundária. **Sem seção "Outros"** e sem card de trilha, como no desenho. Sem nenhum módulo: texto "Você ainda não acessou nenhum módulo." (com o `item_name` aplicado) e um botão "Ver todos os {itens}" que abre a aba correspondente.
- Enquanto o progresso carrega, mostrar cartões esqueleto na cor primária mais clara, como na Fase 07, sem animação para quem prefere menos movimento.
- `show_progress` falso no evento: não mostrar o chip de status nem a nota (o campo já existe para esconder progresso).
- **Rodapé:** só aparece se `show_footer` está ligado **e** há ao menos uma logo de apoio em `footer_logos`. Faixa de largura total na cor primária, no fim da página (a página precisa empurrar o rodapé para baixo mesmo com pouco conteúdo), com a palavra "Apoio" e as logos alinhadas à direita, altura de logo parecida com a de hoje (32 px). Sem logos ou rodapé desligado: nada aparece. O `Footer.jsx` atual (três PNGs fixos e margem de 360 px) é substituído por um que lê `footer_logos`. Os PNGs em `public/` ficam, porque a migração da Fase 01 aponta para eles.
- As abas "Meus {itens}" e "Todos os {itens}" mantêm o conteúdo atual; só passam a viver sob o novo topo e rodapé.
- Para administrador em ambiente de evento: manter os botões de administração visíveis. Se o Bloco 01 estiver implementado, manter o seletor de ambiente.
- Fonte: variável `--lms-font` (Montserrat) criada na Fase 05.
- Funções puras testadas por Node: decidir se mostra rodapé, inicial/status do cartão, rótulos com `item_name`. A conferência visual é do usuário, com o evento `test` do banco local (id 1, cores `#ffa200` e `#00e1ff`).

## Depende de
- Fase 07 (componentes e funções de home reaproveitados), Fase 06 (nota e último acesso) e Fase 01 (campo `footer_logos`).

## Escopo
- Pode mexer: `src/pages/Dashboard.jsx`, `src/components/Navbar.jsx`, `src/components/Footer.jsx`, `src/components/home/`, `src/App.jsx` (só o tema do evento, se preciso), `src/styles/theme.js`, `src/utils/`, `tests/frontend/`.
- Não mexer: `backend/`, `src/pages/AdminPage.jsx`, `src/pages/LoginPage.jsx`, `public/scorm/`, os arquivos de `public/footer-*.png`.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Em evento, o menu é Início, "Meus {itens}", "Todos os {itens}", Conta e sair, com `item_name` aplicado ("Módulo" gera "Meus Módulos"); não há Trilhas nem Minha jornada.
- [ ] 2. Evento sem `logo_url` renderiza o topo sem nenhuma imagem de logo (nem a do IAClube); evento com `logo_url` mostra a imagem.
- [ ] 3. O cartão mostra chip de status, nota "x/100" (0 quando nula) e botão "Acessar" na cor secundária; com `show_progress` falso, chip e nota não aparecem. Não há seção "Outros".
- [ ] 4. O rodapé só renderiza com `show_footer` ligado e pelo menos uma logo em `footer_logos`, mostra "Apoio" e as logos na ordem recebida; nos demais casos não renderiza. Coberto por teste da função pura.
- [ ] 5. `src/components/Footer.jsx` não referencia mais `/footer-ccom.png`, `/footer-nmi.png` nem `/footer-unb.png`, e não tem a margem fixa de 360 px.
- [ ] 6. O layout do IAClube (Fase 07) não mudou: o menu e as seções dele continuam como estavam depois da Fase 07.
- [ ] 7. O estado vazio tem o botão "Ver todos os {itens}" e há cartões esqueleto durante o carregamento.
- [ ] 8. `npm run lint`, `npm run build` e `node --test tests/frontend/*.test.mjs` passam, e o diff não altera nada fora do escopo.
