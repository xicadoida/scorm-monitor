# Bloco 05 · Fase 06: Frontend, nova aba "Trilhas" no estilo N2 (só IAClube)

Status: pendente de **reimplementação/ajuste**. Existe uma primeira versão em 7087d15 (aba `trilhas`, `IACLUBE_TABS` com "Trilhas", `playerNav`, `GET /tracks`, aviso "Em breve", `tests/frontend/dashboardTrilhas.test.mjs`), feita com o cartão T0 e sem filtros. A navegação, o carregamento e os estados provavelmente ficam; o cartão e a linha de busca/filtros mudam. Não presumir que está certa.

## Modo revisão (reexecução do Bloco 05, 22/12/2026)
Esta fase já tem código. O dono pediu uma **revisão**, não uma reescrita:
1. Confira cada item de Pedido, Premissas e Checklist contra o código atual (e contra `decisao.md`, seção "Decisões de 22/12/2026").
2. Implemente **só o que falta ou diverge**. Não apague nem reescreva o que já cumpre; os testes existentes têm de continuar verdes.
3. O `Retorno` começa com **uma linha**: `Fase revisada: tudo ok, nada a implementar.` **ou** `Fase revisada: faltavam coisas; implementado: <lista curta>.` Depois, só o necessário (arquivos, bateria, pendências).

## Pedido
Criar a tela "Todas as trilhas" (tela 5 do Figma) como uma nova aba **Trilhas** na navegação do IAClube, no estilo **N2**: título "Trilhas de Aprendizagem", busca **B5**, filtros **D4** (Área e Perfil), grade de cartões de trilha **T5** (4 colunas, 8 por página) e a paginação numerada que o site já tem.

## Estado atual e o que muda
- **Já existe (7087d15):** navegação (`IACLUBE_TABS`, `playerNav.js`), carregamento de `GET /tracks`, busca por título, estados vazios e de erro, botão "Acessar" com aviso "Em breve", teste `dashboardTrilhas.test.mjs`.
- **Muda:** o cartão deixa de ser T0 (igual ao de curso, com etiqueta e três tags) e vira o **T5**; a busca em pílula vira B5; o `dashboardTrilhas.test.mjs` e `playerNav` só mudam se a navegação mudar (não deve).
- **Novo:** filtros D4 na aba, com estado próprio; área única da trilha na etiqueta.

## Premissas
- **Decisão do dono (revisada em 22/12/2026):** estilo N2; filtros **D4 (Área e Perfil)** e busca **B5** entram (revoga "filtros desligados"); paginação numerada ligada; cores do Figma ligadas; ordem: Título, Busca B5 e Filtros D4 na mesma linha, Grade, Paginação. Estado inicial do protótipo: `N2 · T5 · D4 · B5`.
- **Cartão da trilha: T5 "Caminho com área"** (escolhido em 22/12/2026; **substitui** a decisão anterior do T0). É o T1 (rota de pontos na capa, um ponto por curso, a última bolinha maior e branca) com o caminho limitado a **2/3 da largura** e **uma única etiqueta de área** no canto inferior esquerdo, alinhada ao botão "Acessar", em cor um pouco mais escura que o fundo da página. Sem etiqueta de perfil nem de quantidade; o código da trilha e "N cursos" são insígnias na capa. O desenho do componente é da Fase 04 (`CatalogCard`/cartão de trilha T5); esta fase só liga os dados: `buildTrackCard` com `code`, `courses_count` e a **área única** (campo `area` de `GET /tracks`, Fase 08; enquanto não existir, o frontend não deve adivinhar: mostra a primeira de `areas`, e isso fica registrado como provisório). Como o T5 não tem número nem degraus, a observação do dono sobre "trilha sem ordem" já fica atendida. T0 a T4 não são implementados.
- **Só no IAClube.** Trilhas não têm evento: no ambiente de evento a aba **não aparece** (o backend da Fase 03 também devolve lista vazia para sessão de evento). Premissa (o dono não respondeu "Evento mostra trilhas?"): **não**, fácil de reverter depois.
- Navegação: em `src/utils/homeCourses.js`, `IACLUBE_TABS` passa de **Início, Cursos, Conta** para **Início, Cursos, Trilhas, Conta**, com a chave `trilhas` (mesmo formato dos itens existentes). "Minha jornada" **continua fora** da navegação (é de outro bloco).
- `src/utils/playerNav.js` usa `IACLUBE_TABS` para montar o cabeçalho do curso (`buildPlayerNavItems`: Início, Meus Cursos, Cursos, Conta): incluir "Trilhas" no cabeçalho do curso na posição correspondente (depois de "Cursos", antes de "Conta") **só no IAClube**, e atualizar `tests/frontend/playerNav.test.mjs` para a nova lista. Clicar nela leva ao Dashboard na aba `trilhas` do mesmo jeito que as outras abas já levam.
- `Dashboard.jsx`: nova aba `trilhas`.
  - Carrega `GET /tracks` (Fase 03) quando a aba é aberta pela primeira vez (ou junto com a lista de cursos, se for o padrão do arquivo), com token e tratamento de erro iguais ao carregamento dos cursos. Falha de rede mostra "Não foi possível carregar as trilhas." (15 px ou maior) e não quebra as outras abas.
  - Tela: título "Trilhas de Aprendizagem" (24 px, peso 800, `var(--lms-orange)`), busca B5 (placeholder "Pesquise a trilha"), filtros D4 Área e Perfil, `CatalogGrid` com `buildTrackCard`, 8 por página, `renderPagination` existente (só com mais de 1 página).
  - **Filtros:** `applyCatalogFilters` (Fase 04) sobre `areas` e `profiles` de cada trilha, depois da busca por título e antes da paginação; mudar busca, área ou perfil volta para a página 1; contagens por opção e "Limpar filtros" como na Fase 05. Estado próprio da aba Trilhas (separado do da aba Cursos). Sem filtros na URL.
  - **Regra de pertencimento:** a trilha pertence a **uma** área (a da etiqueta) e aos perfis dela; o curso pertence às áreas e perfis das trilhas em que aparece (essa regra vive no backend, Fase 08).
  - Cartão de trilha: T5 (ver acima); título com a quebra dinâmica (Fase 07); capa em degradê navy→laranja (trilha não tem imagem).
  - Botão do cartão: **"Acessar"**. A tela "Visão de Trilha" (tela 7 do Figma) é de **outro bloco**; por ora o clique mostra o aviso "Em breve: a visão da trilha será a próxima tela." (mensagem na própria página, perto da grade, 15 px ou maior, que some ao trocar de aba ou ao clicar de novo). Sem navegação nova.
  - Estados vazios: sem trilhas, "Nenhuma trilha cadastrada ainda."; busca ou filtro sem resultado, "Nenhuma trilha encontrada."
  - Busca no cliente por título (`filterByTitle`); trocar a busca volta para a página 1.
- **Troca de ambiente:** se o administrador trocar para um evento enquanto está em `activeTab === "trilhas"`, voltar para `inicio`. Em evento, nunca renderizar a aba nem o item de menu.
- A aba "Trilhas" aparece também no menu do celular da Navbar (a Navbar já recebe `tabs`; não alterar o componente além do que `tabs` resolve, se algo precisar mudar, registrar no relatório).
- Banco local de desenvolvimento não tem trilhas: para conferência visual, o dono precisa rodar a importação do catálogo C1 ou inserir trilhas; isso **não** faz parte desta fase. Registrar no relatório o que foi testado só com dados de teste.
- Publicação: backend (Fases 03 e 08) exige deploy na VPS e reinício da API (e a migração da Fase 08, se aprovada); frontend exige build e upload manual (`dist/assets/` e `dist/index.html`). O frontend precisa ir **depois** do backend (sem a rota, a aba mostra o aviso de erro de carregamento).

## Fundo da página: #F2F2F2 (configuração padrão do protótipo)
O protótipo `catalogo.html` abre com fundo `#F2F2F2` (`--page`). Nesta tela o fundo da página passa a ser `#F2F2F2` em vez do `#EEF1F6` do `pageBackground` de `theme.js`. Aplicar **só** na aba Trilhas (`trilhas`), por um estilo local no `Dashboard.jsx` que sobrescreve o `background` do contêiner da página enquanto essa aba estiver ativa (as outras abas e telas não mudam; `theme.js` não é alterado). A etiqueta de área do cartão de trilha (Fase 04) mistura 10% de navy com esse fundo. Conferir no verificador: o contêiner da aba tem `#F2F2F2` e as demais abas continuam com `#EEF1F6`.

## Depende de
- Fases 03 (rota `GET /tracks`), 04 (componentes N2, T5, D4 e B5), 07 (quebra de título), 08 (área única da trilha e filtros) e 05 (mesma estrutura de grade e paginação no `Dashboard.jsx`).

## Escopo
- Pode mexer: `src/pages/Dashboard.jsx` (nova aba `trilhas`), `src/utils/homeCourses.js` (só `IACLUBE_TABS`), `src/utils/playerNav.js`, `tests/frontend/playerNav.test.mjs`, `tests/frontend/` (testes novos), `src/components/catalog/` (ajustes pequenos).
- Não mexer: `backend/`, `src/styles/theme.js`, `src/utils/homeEvent.js` (abas do evento), `public/`, protótipos em `_plan/`.

## Handoff de deploy
Precisa de **ambos**, nesta ordem: (1) deploy do backend na VPS e reinício da API (Fases 03 e 08; migração só se a Fase 08 criar colunas); (2) build e upload manual do frontend (`dist/assets/` e depois `dist/index.html`). Nada é publicado sem autorização do dono.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: esta é a última fase do Bloco 05; o bloco só é dado como pronto depois de todos estes itens confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `IACLUBE_TABS` e o cabeçalho do curso (`buildPlayerNavItems`) trazem "Trilhas" entre "Cursos" e "Conta" no IAClube; as abas de evento (`buildEventTabs`) **não** têm "Trilhas"; `tests/frontend/playerNav.test.mjs` foi atualizado e `node --test tests/frontend/*.test.mjs` passa.
- [ ] 2. A aba `trilhas` do `Dashboard.jsx` chama `GET /tracks` com o token do aluno e mostra título "Trilhas de Aprendizagem", busca "Pesquise a trilha", cartões T5 (insígnias de código e "N cursos" na capa, uma única etiqueta de área embaixo à esquerda, sem etiqueta de perfil), busca B5, filtros D4 e a paginação existente com 8 por página (conferir no código e em teste com 9 ou mais trilhas).
- [ ] 3. Estados tratados: lista vazia mostra "Nenhuma trilha cadastrada ainda.", busca ou filtro sem resultado mostra "Nenhuma trilha encontrada.", erro da API mostra "Não foi possível carregar as trilhas." sem quebrar as outras abas.
- [ ] 4. O botão "Acessar" do cartão de trilha mostra o aviso "Em breve: a visão da trilha será a próxima tela." e não navega; em ambiente de evento a aba não aparece e, ao trocar para evento estando em `trilhas`, a tela volta para `inicio` (conferir no código).
- [ ] 5. `npm run lint` e `npm run build` passam, o bundle não aponta para `127.0.0.1:8000`, nenhum texto novo tem fonte menor que 15 px e `git diff` não toca `backend/`, `theme.js` nem `homeEvent.js`.
