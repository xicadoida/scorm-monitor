# Bloco 09 · Fase 05: Home do evento no estilo H3

Status: pendente

## Pedido
Trocar a aba Início de **evento** pelo desenho H3: "Últimos acessos" (destaque e 2 laterais com status e nota), "Outros módulos" (4 cartões N2) e Resumo com Frequência. Os módulos usam o nome do item do evento ("Módulos", "Cursos"...).

## Premissas
- **Decisões do dono (23/12/2026):** "Outros módulos" volta no evento (os demais módulos do evento, quase aleatórios); o Resumo mostra **Frequência**, sem nota média; todos os interruptores do protótipo ficam ligados.
- **Ordem (`#uor-H3-ev`):** Últimos acessos, Outros módulos, Resumo.
- **Cores do evento:** primária `--lms-navy`, secundária `--lms-orange`. Título de seção na **secundária** (como em "Todos os Módulos"), cartão branco com texto na primária; botão na primária (como no protótipo). Não usar cor fixa.
- **Status e nota:** continuam nos cartões (chip de status e "n/100"); **`show_progress` falso** esconde status e nota; esta fase só trata a home (as demais abas do evento não mudam). Cartões de "Outros módulos" não mostram status (ainda não iniciados).
- **Dados:** os módulos inscritos já chegam (`latestCourses`, `progressData`, `attendance`). Para "Outros módulos" e capas é preciso a **lista pública do ambiente**: `Dashboard.jsx` hoje só a carrega nas abas Cursos e (IAClube) Início; passar a carregá-la também no Início do evento (linha da variável `needsPublicList`). Nenhuma rota nova. Falha ao carregar: aviso de erro na seção, e o resto da home segue.
- **Semente do embaralhamento** de "Outros módulos": criada uma vez por abertura da home (`useRef`/`useState`), para a ordem não mudar a cada clique.
- **Sem inscritos:** vazio com "Ver todos os {itens}". Sem módulos para "Outros": a seção não aparece.
- **Remover** `HomeEventCard.jsx` e as regras antigas de `Home.css` que ficarem sem uso.
- **Rodapé do evento (`src/components/Footer.jsx`, chamado no fim de `Dashboard.jsx`):** o dono viu na prévia um rodapé fora do lugar e **não consegue conferir o do site real**, porque nenhum evento existente tem rodapé ativo (D3). Não mudar o `Footer` sem defeito medido: conferir com um evento fictício **com** rodapé e registrar no relatório.
- Testes que tocam a home do evento: `dashboardHeader.test.mjs` (botão "Ver todos os {itens}" com estilo em linha), `homeEvent.test.mjs`, `switchEvent.browser.mjs`. Ajustar os que dependem do formato antigo.

## Correções 🤖 (após o primeiro retorno; valem sobre as premissas acima)
- **Semente do embaralhamento:** a mesma enquanto a página estiver aberta (sobrevive a ir ao player e voltar, que desmonta o `Dashboard`). Recarregar a página sorteia de novo.
- **Carregamento da lista do aluno:** "Outros módulos" não pode listar módulo já inscrito nem mostrar "Inscrever" nele enquanto a lista de inscritos ainda não chegou. `App.jsx` fica liberado só para informar que essa lista está carregando; enquanto isso, mostrar o esqueleto. Usar o mesmo sinal na home do IAClube, onde hoje aparece "Você ainda não acessou nenhum curso." antes dos cartões.
- **Rodapé:** acima de 1440 px ele não acompanha a coluna do conteúdo (defeito medido no primeiro retorno). Corrigir em `Footer.jsx`, só o alinhamento e a largura.

## Depende de
- Fases 01 a 04 deste bloco (a 04 estabelece o padrão e remove o que sobra do cartão antigo).

## Escopo
- Pode mexer: `src/components/home/HomeEvento.jsx`, `src/components/home/HomeEventCard.jsx` (apagar), `src/components/home/Home.css`, `src/pages/Dashboard.jsx` (só `needsPublicList`, as props da home do evento e o cálculo do Resumo), testes em `tests/frontend/`.
- Liberado pelas correções: `src/App.jsx` (só o sinal de carregamento da lista do aluno), `src/components/home/HomeIAClube.jsx` (só usar o sinal) e `src/components/Footer.jsx` (só alinhamento e largura).
- Não mexer: `src/components/catalog/*`, `Navbar.jsx`, `backend/`, a aba Conta e a Carteira de frequência.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Num evento fictício (item "Módulo", primária e secundária diferentes das do IAClube), o Início mostra destaque e 2 laterais com status e nota, "Outros módulos" com até 4 cartões, e o Resumo com Frequência (texto "—" quando não há dado).
- [ ] 2. Com `show_progress` falso, status e nota somem e o Resumo continua mostrando Frequência; as cores (título, botão, capa) seguem as do evento, inclusive ao trocar as variáveis.
- [ ] 3. A ordem de "Outros módulos" é a mesma ao navegar entre abas e voltar ao Início na mesma sessão; os módulos já inscritos nunca aparecem nessa seção.
- [ ] 4. Estados: carregando, vazio (botão "Ver todos os {itens}"), erro da lista pública (aviso com "Tentar de novo") e 1 inscrito (só destaque), sem rolagem horizontal de 500 a 1440 px e sem letra abaixo de 15 px.
- [ ] 5. Num evento fictício com rodapé ativo, o rodapé fica no pé da página e alinhado à coluna do conteúdo a 1440 e 500 px e a 1920 e 2560 px.
- [ ] 7. Com a lista do aluno atrasada em relação à pública, nenhuma das duas homes mostra o aviso de vazio nem módulo inscrito como "Inscrever".
- [ ] 6. `npm run lint` e `node --test tests/frontend/*.test.mjs` passam, e o cabeçalho e o fundo não mudaram (medidas da Fase 01).

## Handoff de deploy
- Só frontend: upload manual de `dist/assets/` e `dist/index.html`. Sem VPS e sem migração. Nada é publicado sem autorização.
