# Bloco 05 · Fase 06: Frontend, nova aba "Trilhas" no estilo N2 (só IAClube)

Status: pendente

## Pedido
Criar a tela "Todas as trilhas" (tela 5 do Figma) como uma nova aba **Trilhas** na navegação do IAClube, no estilo **N2**: título "Trilhas de Aprendizagem", busca em pílula, grade de cartões de trilha (4 colunas, 8 por página) e a paginação numerada que o site já tem.

## Premissas
- **Decisão do dono (Bloco 05):** estilo N2; filtros desligados; paginação numerada ligada; ordem: Título, Busca, Grade, Paginação.
- **Cartão da trilha: T0 (igual ao do curso), decidido para esta entrega.** O dono ainda não escolheu entre T1 Caminho, T2 Pilha, T3 Degraus e T4 Mapa (`decisao.md`). Esta fase entrega o T0, que já sai pronto dos componentes da Fase 04 e não precisa de dado novo. Quando o dono escolher, o desenho novo entra numa fase própria, usando o espaço `footer` do `CatalogCard`; nada aqui precisa ser desfeito. Como o T0 não tem números nem degraus, a observação do dono sobre "trilha sem ordem" já fica atendida.
- **Só no IAClube.** Trilhas não têm evento: no ambiente de evento a aba **não aparece** (o backend da Fase 03 também devolve lista vazia para sessão de evento). Premissa (o dono não respondeu "Evento mostra trilhas?"): **não**, fácil de reverter depois.
- Navegação: em `src/utils/homeCourses.js`, `IACLUBE_TABS` passa de **Início, Cursos, Conta** para **Início, Cursos, Trilhas, Conta**, com a chave `trilhas` (mesmo formato dos itens existentes). "Minha jornada" **continua fora** da navegação (é de outro bloco).
- `src/utils/playerNav.js` usa `IACLUBE_TABS` para montar o cabeçalho do curso (`buildPlayerNavItems`: Início, Meus Cursos, Cursos, Conta): incluir "Trilhas" no cabeçalho do curso na posição correspondente (depois de "Cursos", antes de "Conta") **só no IAClube**, e atualizar `tests/frontend/playerNav.test.mjs` para a nova lista. Clicar nela leva ao Dashboard na aba `trilhas` do mesmo jeito que as outras abas já levam.
- `Dashboard.jsx`: nova aba `trilhas`.
  - Carrega `GET /tracks` (Fase 03) quando a aba é aberta pela primeira vez (ou junto com a lista de cursos, se for o padrão do arquivo), com token e tratamento de erro iguais ao carregamento dos cursos. Falha de rede mostra "Não foi possível carregar as trilhas." (15 px ou maior) e não quebra as outras abas.
  - Tela: título "Trilhas de Aprendizagem" (24 px, peso 800, `var(--lms-orange)`), busca "Pesquise a trilha", `CatalogGrid` com `buildTrackCard`, 8 por página, `renderPagination` existente (só com mais de 1 página).
  - Cartão de trilha: etiqueta = `code` da trilha; tags = primeira área, primeiro perfil e "N cursos" (a Fase 04 já monta isso); capa em degradê navy→laranja (trilha não tem imagem).
  - Botão do cartão: **"Acessar"**. A tela "Visão de Trilha" (tela 7 do Figma) é de **outro bloco**; por ora o clique mostra o aviso "Em breve: a visão da trilha será a próxima tela." (mensagem na própria página, perto da grade, 15 px ou maior, que some ao trocar de aba ou ao clicar de novo). Sem navegação nova.
  - Estados vazios: sem trilhas, "Nenhuma trilha cadastrada ainda."; busca sem resultado, "Nenhuma trilha encontrada."
  - Busca no cliente por título (`filterByTitle`); trocar a busca volta para a página 1.
- **Troca de ambiente:** se o administrador trocar para um evento enquanto está em `activeTab === "trilhas"`, voltar para `inicio`. Em evento, nunca renderizar a aba nem o item de menu.
- A aba "Trilhas" aparece também no menu do celular da Navbar (a Navbar já recebe `tabs`; não alterar o componente além do que `tabs` resolve, se algo precisar mudar, registrar no relatório).
- Banco local de desenvolvimento não tem trilhas: para conferência visual, o dono precisa rodar a importação do catálogo C1 ou inserir trilhas; isso **não** faz parte desta fase. Registrar no relatório o que foi testado só com dados de teste.
- Publicação: backend (Fase 03) exige deploy na VPS e reinício da API; frontend exige build e upload manual (`dist/assets/` e `dist/index.html`). O frontend precisa ir **depois** do backend (sem a rota, a aba mostra o aviso de erro de carregamento).

## Depende de
- Fases 03 (rota `GET /tracks`), 04 (componentes N2) e 05 (mesma estrutura de grade e paginação no `Dashboard.jsx`).

## Escopo
- Pode mexer: `src/pages/Dashboard.jsx` (nova aba `trilhas`), `src/utils/homeCourses.js` (só `IACLUBE_TABS`), `src/utils/playerNav.js`, `tests/frontend/playerNav.test.mjs`, `tests/frontend/` (testes novos), `src/components/catalog/` (ajustes pequenos).
- Não mexer: `backend/`, `src/styles/theme.js`, `src/utils/homeEvent.js` (abas do evento), `public/`, protótipos em `_plan/`.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: esta é a última fase do Bloco 05; o bloco só é dado como pronto depois de todos estes itens confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `IACLUBE_TABS` e o cabeçalho do curso (`buildPlayerNavItems`) trazem "Trilhas" entre "Cursos" e "Conta" no IAClube; as abas de evento (`buildEventTabs`) **não** têm "Trilhas"; `tests/frontend/playerNav.test.mjs` foi atualizado e `node --test tests/frontend/*.test.mjs` passa.
- [ ] 2. A aba `trilhas` do `Dashboard.jsx` chama `GET /tracks` com o token do aluno e mostra título "Trilhas de Aprendizagem", busca "Pesquise a trilha", cartões N2 (etiqueta com o `code`, tags com área, perfil e "N cursos") e a paginação existente com 8 por página (conferir no código e em teste com 9 ou mais trilhas).
- [ ] 3. Estados tratados: lista vazia mostra "Nenhuma trilha cadastrada ainda.", busca sem resultado mostra "Nenhuma trilha encontrada.", erro da API mostra "Não foi possível carregar as trilhas." sem quebrar as outras abas.
- [ ] 4. O botão "Acessar" do cartão de trilha mostra o aviso "Em breve: a visão da trilha será a próxima tela." e não navega; em ambiente de evento a aba não aparece e, ao trocar para evento estando em `trilhas`, a tela volta para `inicio` (conferir no código).
- [ ] 5. `npm run lint` e `npm run build` passam, o bundle não aponta para `127.0.0.1:8000`, nenhum texto novo tem fonte menor que 15 px e `git diff` não toca `backend/`, `theme.js` nem `homeEvent.js`.
