# Bloco 08 · Fase 04: Frontend, página "Trilhas de Aprendizagem" (V4: ficha e lista de cursos)

Status: pendente (depende da Fase 03). Referência visual: `Bloco_08/modelos/trilha.html`, estilo V4, URL `#012-V4-t0.c0.s100`.

## Pedido
Ao clicar em "Acessar" no cartão de uma trilha (aba Trilhas do IAClube), abrir a tela da trilha no estilo V4, no lugar do aviso "Em breve: a visão da trilha será a próxima tela." de `Dashboard.jsx`.

## Premissas
- **Decisão do dono** (`decisao.md`): título `<h1>` "Trilhas de Aprendizagem" (vermelho, 24 px/800); abaixo, chip com o **código** da trilha (ex.: "T2") e o **nome** (28 px/800), **sem** etiquetas de cursos/horas; **ficha** em cartão branco (raio 20) com grupos Tema, Público-alvo (chips), Pré-requisito (chip-botão que abre a trilha indicada) e Competência de saída (texto corrido: as frases de `exit_competencies` juntas com "; " e ponto final), **em duas colunas** (`grid: 340px 1fr`, gap 56, uma coluna até 1024 px); **lista de cursos** como pílulas (borda 2 px azul `#152A47`, raio 32, mínimo 48 px de altura, 20 px/600, **sem fundo**, no hover fundo azul e letra branca) com botão **Acessar** vermelho (raio 22, mínimo 128 px) ao lado. **Sem numerar** os cursos. Ordem: Título, Ficha, Cursos. Cores do Figma ligadas (usar `theme.js`; nada de hexadecimal solto novo).
- Chips de **Público-alvo**: montar de forma que o Bloco 11 (Fase 05) possa acrescentar o ícone do perfil antes do nome sem refazer o chip (o perfil chega com `name` e `area`). Nesta fase os chips mostram só o nome.
- Grupo da ficha sem dado (Fase 02) é **omitido**, não mostra "—".
- Texto de interface com **mínimo de 15 px**.
- Clicar em um curso (pílula ou Acessar) abre o pop-up da Fase 05; nesta fase o clique só chama `onOpenCourseDetail(curso)` (recebido por props) e o teste usa um espião.
- Navegação: o app não usa react-router; página por estado em `App.jsx`/`Dashboard.jsx`. A tela da trilha é um **subestado da aba Trilhas** (`selectedTrackCode`), com o botão Voltar do navegador voltando à lista (acrescentar ao `appHistory.js` seguindo o padrão de `INTERNAL_PAGES`, sem quebrar o histórico existente). Botão visível "← Voltar às trilhas".
- Dados: `GET /tracks/{code}` (Fase 03), carregado ao abrir; estados de carregando, erro (com "Tentar de novo") e trilha inexistente. Só IAClube (evento não tem trilhas).
- Componentes novos: `src/pages/TrackDetail.jsx` (+ CSS próprio ou `src/styles/`), `src/utils/trackDetail.js` (função pura que organiza a ficha em grupos, omite os vazios e ordena os cursos).
- Acessibilidade: `<h1>`, lista como `<ul>`, botões com nome acessível "Acessar <curso>", foco visível.

## Depende de
- Bloco 08 Fase 03; Bloco 05 (aba Trilhas e cartão, para o "Acessar").

## Escopo
- Pode mexer: `src/pages/TrackDetail.jsx` e CSS novos, `src/utils/trackDetail.js` (novo), `src/pages/Dashboard.jsx` (trocar o aviso pela tela), `src/utils/appHistory.js` (só o necessário), `tests/frontend/trackDetail.test.mjs` (novo).
- Não mexer: `backend/`, `public/`, `Navbar.jsx`, protótipos, o pop-up (Fase 05).

## Cobertura de testes (obrigatória, `node:test`)
- `trackDetail.js`: grupos vazios omitidos; cursos mantêm a ordem recebida; trilha sem cursos devolve lista vazia.
- Render SSR (`renderToStaticMarkup`): `<h1>`, chip com código, nome, ficha, uma pílula e um botão "Acessar" por curso; mensagem quando não há cursos.
- Histórico: abrir a trilha e voltar leva à lista de trilhas, não sai do site.
- Pílula sem fundo no estado normal (conferência do CSS) e tamanhos mínimos de fonte.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. "Acessar" no cartão de uma trilha abre a tela V4 com título, chip, nome, ficha e cursos na ordem da API; o aviso "Em breve" sumiu.
- [ ] 2. A ficha omite grupos sem dado e o Pré-requisito abre a trilha indicada.
- [ ] 3. O botão Voltar do navegador e o "← Voltar às trilhas" voltam à lista; recarregar a página não deixa tela quebrada.
- [ ] 4. Estados de carregando, erro com "Tentar de novo" e 404 aparecem, em 1280, 1024 e 500 px sem rolagem horizontal.
- [ ] 5. `node --test tests/frontend/*.test.mjs`, `npm run lint` e `npm run build` passam.

## Handoff de deploy
Só frontend: **upload manual** de `dist/assets/` e `dist/index.html` (Hostinger), depois do deploy da Fase 03 na VPS. Confirmar `VITE_API_URL=https://api.iaclube.help` no build.
