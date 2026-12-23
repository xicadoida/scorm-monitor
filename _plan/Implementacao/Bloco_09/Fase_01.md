# Bloco 09 · Fase 01: Diagnóstico da tela de Início × Cursos e Trilhas (só relatório)

Status: pendente

## Pedido
O dono vê que a aba Início (home do IAClube e home do evento) não conversa com as abas Cursos e Trilhas, que são o padrão de referência. Antes de planejar qualquer mudança de código, produzir um **relatório claro de diagnóstico** que mostre, com medidas reais, onde a home e as duas abas divergem e o que a home precisaria para seguir o padrão. **Esta fase não altera o site.**

## Premissas
- **Padrão de referência (decisão do dono, 23/12/2026):** a aba Cursos e a aba Trilhas no estilo N2 (Bloco 05; código em `src/components/catalog/`: `CatalogCard.jsx`, `CatalogTrackCard.jsx`, `CatalogGrid.jsx`, `CatalogTitle.jsx`, `catalog.css`), e o protótipo `_plan/Implementacao/Bloco_05/modelos/catalogo.html` (estilos A0 atual, F1 fiel ao Figma e N2). A home deve se aproximar deles, não o contrário.
- **O que é a home hoje:** `src/components/home/HomeIAClube.jsx` (seções "Últimos acessos" e "Outros cursos", link "Ver todos os meus cursos →"), `HomeCourseCard.jsx`, `HomeEvento.jsx`, `HomeEventCard.jsx` e `Home.css`, chamados por `src/pages/Dashboard.jsx` quando a aba é `inicio`. A home do IAClube usa o desenho Figma nó `42:1542`; a do evento, o nó `1101:1751` (ver `_plan/figma_links.md`).
- **Capturas de tela do dono** em `temp_capturas_de_tela/` (fora do plano, só leitura): `localhost_5173_ (7).png` é o Início atual (23/12/2026, com o cabeçalho e a largura de 1376 px já aplicados pelo Bloco 07); `(5)` e `(6)` são Cursos e Trilhas, tiradas **antes** da largura e do cabeçalho novos: refaça as medições no app, não nas capturas. Capturas novas do implementador ficam no scratchpad, fora do repositório.
- **Cabeçalho (`Navbar`) fica fora:** é a Fase 06 do Bloco 08. Aqui o cabeçalho só entra como contexto (largura e espaçamento em relação ao conteúdo).
- Largura útil, fundo `#F2F2F2` e cores padrão já foram tratados no Bloco 07 (Fases 02 a 04); partir desse estado.
- Texto de interface com no mínimo 15 px nos protótipos; no site, registrar o tamanho real.

## Depende de
- Bloco 05 Fases 04 a 06 (cartão N2, abas Cursos e Trilhas) e Bloco 07 Fases 02 a 04, já implementadas.
- Nenhuma decisão aberta do dono.

## Escopo
- Pode mexer: criar `_plan/Retorno/Bloco_09/Fase_01.md` (o relatório); arquivos temporários e capturas só no scratchpad, nunca no repositório.
- Não mexer: `src/`, `public/`, `public/scorm/`, `backend/`, `index.html`, qualquer banco, protótipos em `_plan/Implementacao/*/modelos/`, `Fase_NN.md` de qualquer bloco.

## O que o relatório deve conter (modelo fixo, uma tabela por seção, sem prosa longa)

### 1. Onde estamos: inventário da home e do padrão
Tabela: item, arquivo e linhas, o que faz hoje, situação (existe e serve / existe e precisa mudar / não existe). Cobrir no mínimo:
- Os componentes da home do IAClube e da home do evento (lista acima) e as linhas do `Dashboard.jsx` que os chamam, com as props e as funções de dados (`buildLatestAccess`, `buildOtherCourses`, `estimateProgress`, `formatHours` em `src/utils/homeCourses.js`).
- O cartão de curso do catálogo (`CatalogCard`) e o da trilha (`CatalogTrackCard`): props, estados (capa ausente, botão desativado, rodapé) e se já aceitam o que a home precisa (barra de progresso, percentual, rótulo "Acessar" ou "Inscrever", estado de inscrição em andamento).
- A grade (`CatalogGrid`) e a paginação, o título (`CatalogTitle`, quebra de título), e o que de `Home.css` e `catalog.css` é duplicado.
- Os estados da home: carregando (esqueleto), vazio, erro, e o equivalente nas abas Cursos e Trilhas.
- Os testes existentes que tocam a home (`tests/frontend/*`) e os que quebrariam se o cartão mudasse.

### 2. Início × Cursos × Trilhas: o que é igual e o que é diferente
Tabela: item, Início (arquivo, linha, valor medido), Cursos e Trilhas (arquivo, linha, valor medido), protótipo (arquivo e trecho), situação (igual / diferente / sem definição no protótipo). Medir no app aberto no navegador sem janela, a **1440 px** e conferir a **1280, 1024, 768 e 500 px**, para a home do IAClube e para uma home de evento (dado fictício). Cobrir no mínimo:
- Cartão: fundo, capa, raio, altura, quebra de título, tamanho e fonte do título e do subtítulo ("0h"), botão (tamanho, raio, posição), barra de progresso e percentual, etiquetas.
- Grade: colunas por largura, espaçamento, largura total do conteúdo em relação ao cabeçalho.
- Títulos de seção e de página (tamanho, peso, cor, fonte, margem) e o link "Ver todos os meus cursos →" (tamanho de letra real, onde fica, se o padrão do catálogo tem equivalente).
- Cabeçalho da seção: busca, filtros Área e Perfil, paginação (a home usa ou não; se deveria).
- Home do evento: cartões coloridos por status e nota (`HomeEventCard`) contra o cartão do catálogo no evento; cores `--lms-navy` e `--lms-orange`.
- Acessibilidade e responsividade: foco visível, `aria-label`, rolagem horizontal, letra abaixo de 15 px.
- **Espaço vazio:** o que a home mostra quando há 1 cartão em "Últimos acessos" (a captura mostra 1 de 3 colunas).

### 3. Impacto e proposta (seção obrigatória)
- Lista **manter / alterar / acrescentar / remover** para a home do IAClube e para a do evento, cada linha com o motivo e o número da linha das seções 1 ou 2 que a gerou.
- **Fases novas propostas** (título e uma linha cada, na ordem de execução), por exemplo: cartão da home reaproveitando `CatalogCard`; seções e títulos; home do evento. Sem escrever os `Fase_NN.md`: isso é do planejador, depois da leitura do dono.
- **Riscos** que o dono precisa saber (testes que quebram, impacto no evento, conflito com o Bloco 10, que também usa cartões N2).
- **Perguntas ao dono** (só as que realmente precisam dele, cada uma com a recomendação do implementador).

## Depois do relatório (fluxo)
1. O verificador confere o relatório contra o checklist abaixo.
2. O dono lê a seção 3 e responde às perguntas.
3. O **planejador** (que, neste caso, pode ler `Retorno/` e `Verificacao/` desta fase, como na exceção de replanejamento) cria as fases de implementação do Bloco 09 e registra tudo no `indice.md`, `painel.csv` e `fila.csv`.
4. Só então as fases de código são liberadas para o implementador.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `_plan/Retorno/Bloco_09/Fase_01.md` existe com as três seções (inventário, Início × Cursos × Trilhas, impacto e proposta), cada achado com arquivo e linha.
- [ ] 2. A seção 1 cobre todos os itens listados, incluindo as props reais de `CatalogCard` e `CatalogTrackCard` e se aceitam barra de progresso e botão "Inscrever/Acessar".
- [ ] 3. A seção 2 traz medidas reais (px) a 1440 px para cartão, grade, títulos e link, para a home do IAClube e a de evento, e a conferência de 1280, 1024, 768 e 500 px sem rolagem horizontal, sem inventar valor que não foi medido.
- [ ] 4. A seção 3 traz manter/alterar/acrescentar/remover para as duas homes, as fases novas propostas, os riscos e as perguntas (com recomendação).
- [ ] 5. `git status` e `git diff` não mostram alteração em `src/`, `public/`, `backend/`, bancos ou em qualquer `Fase_NN.md`.

## Handoff de deploy
- Nada a publicar: fase só de leitura e relatório. Sem deploy VPS, sem upload do frontend, sem migração.
