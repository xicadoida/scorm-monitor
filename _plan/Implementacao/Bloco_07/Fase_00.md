# Bloco 07 · Fase 00: Pré-fase, linha de base (onde estamos hoje) para o dock do administrador

Status: concluída (verificada: APROVADO COM RESSALVAS)

> **Renumeração (22/12/2026):** depois do relatório, as fases foram renumeradas. Onde este arquivo e o relatório dizem Fase 02, 03 e 04 (dock), leia **05, 06 e 07**. As novas 02, 03 e 04 são as cores do catálogo, a largura e o cabeçalho.

> Esta fase **não altera o site, o backend nem o banco**. Ela levanta **onde o projeto está hoje** naquilo que o Bloco 07 vai tocar e entrega um relatório que **realimenta o plano**: ao final, o planejador reescreve as Fases 02 a 04 com base nele. O bloco já sabe para onde vai (dock B8, `decisao.md`); falta saber de onde parte.

## Pedido
O dono sente que o plano do bloco está bem definido quanto ao destino, mas falta o diagnóstico do ponto de partida: quais recursos existem, o que o React realmente faz hoje e o que o protótipo definiu e o React não respeita. Sintoma que motivou o pedido: num monitor ultra-wide (cerca de 2.400 a 2.500 px de largura útil) o cabeçalho parece ocupar quase a tela inteira, enquanto o protótipo o mostra com largura limitada e centralizado.

Objetivo: **um relatório curto e claro** com três partes (inventário, protótipo × React, impacto nas fases) que permita ao dono e ao planejador ajustar as Fases 02, 03 e 04 antes de qualquer código.

## Premissas
- **Só diagnóstico.** O implementador não corrige nada. Achado = linha com severidade, evidência (arquivo e linha) e sugestão que **outra fase** executará.
- **Sem dados reais de aluno, sem credenciais, sem publicar.** Não iniciar `npm run dev` nem a API (os servidores do dono rodam nos terminais dele: Vite 5173, API 8000). O login real não pode ser usado pelo implementador.
- **Medição de largura:** (a) por leitura do código (obrigatória): somar a cadeia de contêineres e dizer a largura máxima efetiva em 1280, 1920, 2560 e 3440 px; (b) conferência do dono (passo manual, abaixo), "pendente do dono" até ele responder. Se o Edge estiver disponível, capturar os protótipos (`Bloco_05/modelos/catalogo.html`, `Bloco_07/modelos/modo-admin.html`) com `--window-size=2560,1300` para ver o desenho esperado em tela larga (nota: o protótipo foi desenhado a 1440 px e nunca foi visto em ultra-wide).
- **Capturas do dono (22/12/2026, ambiente local, conta admin, tela ultra-wide), em `temp_capturas_de_tela/` (fora do git; se a pasta não existir mais, seguir sem ela):** Início, Cursos, Cursos filtrado, Trilhas filtrada e Conta. Usar como retrato do ponto de partida e incluir nas seções 1 e 2:
  - o cabeçalho e o conteúdo ocupam quase toda a largura (cerca de 2.500 px);
  - o bloco admin atual ("Ambiente", "Ver relatório do professor", "Painel admin") aparece em todas as abas, abaixo do cabeçalho;
  - **defeito:** filtro Área ou Perfil selecionado fica ilegível (texto branco sem fundo). Causa provável: `--lms-navy` e `--lms-orange` só são definidas quando o evento tem cor própria (`src/App.jsx` perto da linha 113); na plataforma padrão `src/components/catalog/catalog.css` usa `var()` sem valor. A mesma causa explicaria os cartões brancos sem a capa em degradê. Confirmar, medir o alcance e propor a correção em fase própria antes do dock;
  - a aba Conta segue o estilo antigo.
- **Pistas já vistas (confirmar, não aceitar sem ler):**
  - `src/index.css` linhas 57 a 69: `#root { width: 1126px; max-width: 100%; margin: 0 auto }`. Isso limitaria tudo a 1126 px e **não explica** o sintoma. Descobrir por quê: CSS sobreposto em outro arquivo, algo fora do `#root` (`position`, `100vw`), regra `@media`, outra tela com contêiner próprio, ou **build publicado em `lms.iaclube.help` mais antigo** que o código.
  - `src/pages/Dashboard.jsx` por volta das linhas 922 a 945: `pageStyle` envolve o `<Navbar>`; na home do IAClube o conteúdo usa `isIAClubeHome ? undefined : eventContentStyle`, ou seja, **sem contêiner de largura máxima próprio**.
  - `src/styles/theme.js`: `navbar` e `navbarBare` sem `maxWidth`. `_plan/figma_links.md` registra que o `Navbar.jsx` ainda não segue o cabeçalho E1 (109,45 px, abas de 20,15 px).
- **Fora desta fase:** a estrutura de dados e a importação dos JSONs (`areas.json`, `trails.json`, `courses_merge.json`) é do **Bloco 06**. O dock não usa esses dados.

## Depende de
- Nada. As Fases 02, 03 e 04 só são liberadas depois que o dono ler este relatório e o planejador as atualizar (ver "Depois do relatório").

## Escopo
- Pode mexer: criar `_plan/Retorno/Bloco_07/Fase_00.md` (o relatório); arquivos temporários só no scratchpad, nunca no repositório.
- Não mexer: `src/`, `public/`, `public/scorm/`, `backend/`, `index.html`, qualquer banco, protótipos em `_plan/Implementacao/*/modelos/`, `Fase_NN.md` de qualquer bloco.

## O que o relatório deve conter (modelo fixo, uma tabela por seção, sem prosa longa)

### 1. Onde estamos: inventário do que o Bloco 07 toca ou reaproveita
Tabela: item, arquivo e linhas, o que faz hoje, situação (existe e serve / existe e precisa mudar / não existe), usado por qual fase (02, 03 ou 04). Cobrir no mínimo:
- O bloco admin atual do `Dashboard.jsx` (linhas ~760 a 813), com os nomes das props e funções (`onOpenReport`, `onOpenAdmin`, troca de ambiente, estado do erro).
- `src/utils/switchEvent.js` (`buildEnvironmentOptions`, `requestEventSwitch`, `applyEventSession`), `src/utils/environmentChooser.js` (`environmentInitial`, `environmentIconSrc`, `PLATFORM_ICON_SRC`), `src/utils/environmentSwitcher.js` (cores e bolinha do login).
- De onde o frontend recebe a lista de eventos (`GET /events`): campos realmente devolvidos (`name`, `slug`, `icon_url`, `color_primary`, `active`, `archived_at`...), quem chama, em que momento, e se o `Dashboard` já tem o array completo ou só `{value,label}`.
- Como o frontend sabe que a conta é admin (`isAdmin`, `is_admin`, `ADMIN_EMAILS`) e se a informação chega à tela de forma confiável.
- Tema: variáveis `--lms-navy`/`--lms-orange` (`src/App.jsx`), `colors` de `src/styles/theme.js`, e se `#0F3B6F` e `#E63616` do B8 já existem como token ou estão soltos.
- **Elementos fixos já na tela** que podem colidir com uma barra no pé da página: `position: fixed`/`sticky`, `z-index` (escala usada), `Footer.jsx`, paginação do catálogo, botões flutuantes, barras do player SCORM. Listar com arquivo e linha.
- Testes existentes que o bloco vai tocar ou quebrar (`tests/frontend/*` sobre Dashboard, switchEvent, environmentSwitcher; `*.browser.mjs`).

### 2. Protótipo × React: o que foi definido e o que o React faz
Tabela: item, valor definido (protótipo ou Figma, com arquivo e trecho), valor no React (arquivo e linha), situação (igual / diferente / sem definição no protótipo). Cobrir: largura máxima do conteúdo e do cabeçalho; altura do cabeçalho (109,45 px) e abas (20,15 px); colunas da grade (4/2/1); fundo `#F2F2F2`; borda do item selecionado do header; fonte mínima de 15 px (contagem por arquivo de todo `fontSize` abaixo de 15 px em `src/components`, `src/pages` e CSS do catálogo); medidas do dock B8 (`modelos/modo-admin.html`).
Mais:
- **Cadeia de largura do cabeçalho**, da raiz ao `<nav>` (arquivo, linha, `width`, `max-width`, `margin`, `padding`, `position`), com a largura efetiva em 1280, 1920, 2560 e 3440 px **para cada tela com cabeçalho** (Dashboard IAClube e de evento, Todos os cursos, Trilhas, Minha jornada, Conta, player, painel admin, login, escolha de ambiente), e o contêiner onde o limite some.
- **Causas prováveis** do cabeçalho largo, a mais provável primeiro, e a proposta de **regra única** (por exemplo um contêiner de largura máxima compartilhado) em duas linhas. Sem editar.
- **Passo manual do dono** (deixar escrito): na tela ultra-wide, F12, selecionar o `<nav>` e o `#root` e anotar as larguras; informar o zoom do navegador e se está em `lms.iaclube.help` (build publicado) ou `localhost:5173`. Marcar "pendente do dono" até ele responder.

### 3. Impacto nas fases do Bloco 07 (seção obrigatória)
Para **cada** uma das Fases 02, 03 e 04, uma linha por ponto, no formato **manter / alterar / acrescentar / remover**, com o motivo e o achado que o gerou (número da linha das seções 1 ou 2). Incluir também:
- Uma **fase nova necessária antes** (por exemplo, "corrigir a largura do cabeçalho", "criar token de cor", "mover elemento fixo que colide") quando o diagnóstico mostrar que o dock não pode ser feito sem ela: título e uma linha cada, **sem** criar `Fase_NN.md`.
- **Riscos** que o dono precisa saber antes de liberar o código.
- **Perguntas ao dono** (só as que realmente precisam dele, cada uma com a recomendação do implementador).

## Depois do relatório (fluxo)
1. Verificador confere o relatório contra o checklist abaixo.
2. O dono lê as seções 2 e 3 e responde às perguntas.
3. O **planejador** (que, neste caso, pode ler `Retorno/` e `Verificacao/` desta fase, como na exceção de replanejamento) atualiza `Fase_02.md`, `Fase_03.md` e `Fase_04.md` e cria as fases novas pedidas, registrando tudo no `indice.md`, `painel.csv` e `fila.csv`.
4. Só então as Fases 02 a 04 são liberadas para o implementador.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `_plan/Retorno/Bloco_07/Fase_00.md` existe com as três seções (inventário, protótipo × React, impacto nas fases), cada achado com arquivo e linha.
- [ ] 2. O inventário cobre todos os itens listados na seção 1, incluindo os elementos fixos que podem colidir com o dock e os campos reais devolvidos por `GET /events`.
- [ ] 3. A seção 2 traz a largura efetiva do cabeçalho em 1280, 1920, 2560 e 3440 px por tela e diz em qual contêiner (arquivo e linha) o limite some, ou conclui que o código não explica o sintoma e deixa o passo do dono pendente.
- [ ] 4. A seção 3 traz, para cada uma das Fases 02, 03 e 04, as linhas manter/alterar/acrescentar/remover, mais fases novas necessárias, riscos e perguntas (com recomendação).
- [ ] 5. `git status` e `git diff` não mostram alteração em `src/`, `public/`, `backend/`, bancos ou em qualquer `Fase_NN.md`.

## Handoff de deploy
- Nada a publicar: fase só de leitura e relatório. Sem deploy VPS, sem upload do frontend, sem migração.
