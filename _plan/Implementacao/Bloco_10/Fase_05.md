# Bloco 10 · Fase 05: Frontend, telas Minha jornada (6), Meus Cursos (6.1) e Minhas Trilhas (6.2) no Dashboard

Status: pendente (depende das Fases 02, 03 e 04).

## Pedido
Ligar os componentes e a rota `GET /students/{code}/journey` à navegação do aluno, entregando as três telas do Figma e trocando a atual "Meus Cursos".

## Premissas
- **Decisão do dono**: ordem original: título e painel P3, barra de filtros (abas G2, menu D4 Situação, busca B5), lista.
- Navegação (estado, sem react-router): nova aba **"Minha jornada"** no menu do IAClube (`IACLUBE_TABS` em `src/utils/homeCourses.js`), no lugar de "Meus Cursos" como destino principal; o botão "Ver todos os meus cursos →" de `HomeIAClube.jsx` passa a abrir a aba Cursos da jornada. Ambiente de evento: manter a tela "Meus Cursos" atual (sem trilhas); **não** migrar o evento neste bloco.
- Tela 6 (aba **Tudo**): `<h1>` "Minha jornada"; painel P3; duas seções, "Minhas trilhas" e "Meus cursos", cada uma com carrossel igual ao do protótipo (🤖: sem botões ◀ ▶ nem barra de rolagem; arrasta com o mouse, desliza no toque e anda com as setas do teclado quando focado, com `tabindex="0"` e `aria-label`) e link "Ver todas (N) →" que muda para a aba Trilhas ou Cursos. Seção vazia some.
- Telas 6.1 (aba **Cursos**) e 6.2 (aba **Trilhas**): grade N2 de **8 por página** (4/3/2/1 colunas conforme a largura), paginação ◀ 1…N ▶ pelo componente `CatalogPagination` do Bloco 16 (se ainda não existir, o `renderPagination` do `Dashboard.jsx`), reiniciando na página 1 ao mudar situação ou busca.
- Situação e busca filtram nas três abas; vazio: "Você ainda não começou nenhum curso ou trilha." / "Nenhum resultado para esta busca." (`journeyEmptyMessage`). 🤖 Quando só o filtro "Situação" esvazia a lista, vale o mesmo "Nenhum resultado para esta busca." (como no protótipo): passar `hasQuery: true` quando houver busca **ou** filtro ativo.
- Dados: **uma** chamada a `/students/{code}/journey` (Fase 02), no lugar do loop de progresso curso a curso nesta tela; estados de carregando e erro com "Tentar de novo". Recarregar após voltar do player para atualizar o progresso.
- Ações: botão do cartão de curso abre o player (`onOpenCourse`); botão do cartão de trilha abre a tela da trilha do Bloco 08 se existir, senão leva ao primeiro curso não concluído da trilha (decisão provisória, anotar no relatório).
- Aba ativa vai para o histórico do navegador (Voltar volta à aba anterior), seguindo o padrão de `appHistory.js`, sem quebrar `player`/`admin`/`report`.
- `AGENTS.md`: nada de credencial em `VITE_*`; usar `API_URL` já existente.

- **O botão já existe:** o Bloco 09 Fase 09 pôs "Minha jornada" em `IACLUBE_TABS` com a chave `meus-cursos`, abrindo a tela atual "Meus Cursos", no site e no menu do curso. Não criar outra aba: trocar o conteúdo que essa chave abre no IAClube (e o link "Voltar ao início" dessa tela deixa de ser preciso).

## Depende de
- Bloco 10 Fases 02, 03 e 04; Bloco 05 (paginação e busca).

## Escopo
- Pode mexer: `src/pages/Dashboard.jsx` (nova aba e renders), `src/components/home/HomeIAClube.jsx` (o link), `src/utils/homeCourses.js` (aba), `src/utils/appHistory.js` (só o necessário), `src/pages/Journey.jsx` + CSS (novos, para tirar peso do Dashboard), testes em `tests/frontend/`.
- Não mexer: `backend/`, `Navbar.jsx`, player, protótipos.

## Cobertura de testes (obrigatória)
- SSR (`node:test`): aba Tudo com as duas seções e "Ver todas (N)"; aba Cursos com 8 cartões na página 1 e paginação quando há mais de 8; estado vazio; erro de carga.
- Interação (`*.browser.mjs`, playwright-core + Edge, API simulada): trocar abas, filtrar por Situação, buscar (com e sem acento), "Ver todas" muda de aba, Voltar volta à aba anterior.
- Regressão: a home do evento continua mostrando "Meus Cursos" como antes; `appHistory.browser.mjs` e `switchEvent.browser.mjs` seguem passando.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. A aba "Minha jornada" existe no IAClube e mostra título, painel P3, abas, D4, busca e as duas seções, com dados reais da rota `journey`.
- [ ] 2. As abas Trilhas e Cursos mostram grade de 8 por página com paginação; Situação e busca filtram e voltam à página 1.
- [ ] 3. O progresso mostrado vem da API (uma chamada), não do loop antigo; voltar do player atualiza os números.
- [ ] 4. Ambiente de evento não mudou; o botão Voltar do navegador volta à aba anterior sem sair do site.
- [ ] 5. Layout conferido em 1280, 1024 e 500 px sem rolagem horizontal da página; `node --test tests/frontend/*.test.mjs`, `npm run lint` e `npm run build` passam.

## Handoff de deploy
**Ordem:** (1) deploy da Fase 02 na VPS e reinício da API (migração só se a Fase 02 criou tabela); (2) gerar o build com `VITE_API_URL=https://api.iaclube.help`, conferir que o bundle não aponta para `127.0.0.1:8000`; (3) **upload manual** de `dist/assets/` e `dist/index.html` na Hostinger, preservando SCORM e `.htaccess`.
