# Retorno · Bloco 07 · Fase 00

Status: implementada

Fase só de diagnóstico. Nenhum código, protótipo ou `Fase_NN.md` foi alterado. Uma conferência depende do dono (fim da seção 2).

## O que foi feito
- `_plan/Retorno/Bloco_07/Fase_00.md`: este relatório.
- `_plan/painel.csv`: linhas do Bloco 07.

## Resumo para o dono
1. **Defeito grave (A1):** na plataforma IAClube, nas abas Cursos e Trilhas, os botões **Inscrever / Acessar ficam invisíveis** (letra branca sem fundo, sobre cartão branco). O filtro selecionado, a capa em degradê e os pontos da trilha também somem. Causa: `--lms-navy` e `--lms-orange` sem valor.
2. **Largura (A2):** o código explica o sintoma por inteiro. Não há **nenhum** limite de largura: a regra de 1126 px está em `src/index.css`, que **nunca é importado**. O protótipo limita o conteúdo a 1376 px.
3. **Cabeçalho (A3):** o site tem faixa de cerca de 60 px; o protótipo (Figma E1) tem 109,45 px.
4. O dock pode ser feito sem essas correções, mas recomendo corrigir A1 e A2 antes.

## Seção 1 · Onde estamos (inventário)

"Situação": **serve** / **mudar** / **não existe**.

| # | Item | Arquivo e linhas | O que faz hoje | Situação | Fase |
|---|---|---|---|---|---|
| 1.1 | Bloco admin | `src/pages/Dashboard.jsx:948-997` (as linhas 760-813 citadas no plano estão desatualizadas) | `isAdmin &&`: `<select aria-label="Ambiente">` (`value=event?.slug`, `disabled=switchingEnvironment`), "Ver relatório do professor" (`onOpenReport`, 967), "Painel admin" (`onOpenAdmin`, 983); 13 px; aparece em todas as abas | mudar | 04 |
| 1.2 | Erro da troca | `Dashboard.jsx:110`, `999-1001` | `switchError` em `<p role="alert">` | mudar | 04 |
| 1.3 | Lógica da troca | `Dashboard.jsx:212-229` | `environmentOptions` (mais item extra do ambiente atual, 214-215); `handleSwitchEnvironment(slug)` ignora o atual, liga "trocando" e guarda `error.message` | serve (`environmentOptions` sai) | 04 |
| 1.4 | Troca no App | `src/App.jsx:391-399`, `929` | `switchEnvironment` pede o token, grava a sessão, zera cursos e atualiza o aluno. O `Dashboard` **não é remontado**: erro e estado "recolhido" sobrevivem à troca; ir a relatório, painel ou curso remonta | serve | 03, 04 |
| 1.5 | `switchEvent.js` | `src/utils/switchEvent.js`: `buildEnvironmentOptions` 14-22, `requestEventSwitch` 38-63, `applyEventSession` 74-78 | Opções `{value,label}` (só ativo, não arquivado, com slug); POST `/auth/switch-event`; grava sessão e faz `pushState` | serve | 02, 04 |
| 1.6 | `environmentChooser.js` | `PLATFORM_ICON_SRC` 7, `environmentInitial` 17-20, `environmentIconSrc` 97-100 | Inicial em maiúscula; ícone do IAClube ou `icon_url` (para evento, `kind` é dispensável) | serve | 02 |
| 1.7 | `environmentSwitcher.js` | `environmentColor` 45-47; `src/utils/loginTheme.js:5`, `23-30` | Cor da plataforma = `LOGIN_NAVY` **`#152A47`**, diferente do `#0F3B6F` do B8; `safeLoginColor` valida o hexadecimal do evento | serve, com ressalva | 02 |
| 1.8 | `GET /events` | `backend/routes/events.py:169-180`; `backend/event_utils.py:41-57` | Só admin. Devolve `id, name, slug, logo_url, icon_url, footer_logos, show_in_chooser, color_primary, color_secondary, item_name, show_progress, show_footer, active, archived_at, created_at` | serve | 02 |
| 1.9 | Quem chama | `Dashboard.jsx:108`, `196-210` | Ao montar, se `isAdmin`. O `Dashboard` **tem o array completo** em `environmentEvents`. Falha ou 403 vira `[]` | serve | 04 |
| 1.10 | Como sabe que é admin | `src/App.jsx:71`; `backend/routes/auth.py:501`, `573`; `backend/auth_utils.py:122-125`, `206`, `254-255` | `Boolean(loggedStudent.is_admin)`, vindo do login/troca e guardado no `localStorage`; não é revalidado ao recarregar. O backend protege as rotas. Confiável para desenhar; se o e-mail sair de `ADMIN_EMAILS`, o dock continua até novo login, só com o IAClube | serve | 04 |
| 1.11 | Variáveis de tema | `src/App.jsx:110-116`, `920` | `--lms-navy`/`--lms-orange` **só existem em evento com cor**, e **seguem o evento** | mudar (A1) | 03 |
| 1.12 | Tokens `#0F3B6F` e `#E63616` | `src/styles/theme.js:2-3` (`colors.navy`, `colors.orange`) | Existem como constantes JS; **não há variável CSS própria da marca** | não existe em CSS | 03 |
| 1.13 | Base de CSS | `src/main.jsx:1-4`; `src/index.css`, `src/App.css` | `index.css` e `App.css` não são importados: sem `body{margin:0}`, sem `box-sizing` global, sem fonte herdada em botões | não existe | 03 |
| 1.14 | Aviso vermelho | `src/pages/LoginPage.css:146-155`, `242-245` | `.login-error` `#9b1c1c` com tremida e `prefers-reduced-motion`; o CSS é do login | copiar o padrão | 03 |

### Elementos fixos ou sobrepostos (colisão com o dock)

Não há `position: sticky` no `src/`.

| # | Elemento | Arquivo e linha | z-index | Colide com o dock? |
|---|---|---|---|---|
| 1.15 | Rodapé do evento | `src/components/Footer.jsx:46`; `Dashboard.jsx:1053` | no fluxo | **Sim**, no fim da rolagem. Está **fora** do contêiner do conteúdo |
| 1.16 | Paginação do catálogo | `Dashboard.jsx:551+`; `theme.js:288-296` | no fluxo | Sim, no fim da rolagem |
| 1.17 | Menu Área/Perfil | `src/components/catalog/catalog.css:341-344` | 30 | Sim em tela baixa: o dock (8000) cobre o fim da lista |
| 1.18 | Bolinha de ambientes | `src/components/EnvironmentSwitcher.css:6-9` | 50 | Não (só no login) |
| 1.19 | Cabeçalho do curso | `src/components/PlayerHeader.css:4-9`, `21-23` | 2000 / 1999 | Não (o dock não vai ao player) |
| 1.20 | Modais do admin | `src/pages/AdminPage.jsx:1662`, `2082`, `2150`, `2638` | 20 | Não (outra tela) |
| 1.21 | Listas suspensas / dica | `AdminPage.jsx:66`, `118` (5); `InfoHint.jsx:5` (20) | 5 / 20 | Não (painel admin) |

Não há botão flutuante no site. Escala em uso: 1, 5, 20, 30, 50, 1999, 2000; o dock em 8000 fica acima de tudo.

### Testes que o bloco toca

| # | Arquivo | Dependência |
|---|---|---|
| 1.22 | `tests/frontend/switchEvent.browser.mjs:25-103` | `getByLabel('Ambiente')`, `selectOption`, "Painel admin", alerta. Quebra |
| 1.23 | `tests/frontend/appHistory.browser.mjs:22-86` | Botões "Painel admin" e "Ver relatório do professor" (no dock o texto é "Relatório"). Quebra |
| 1.24 | `tests/frontend/fixtures/switch-event.jsx` | Evento fictício sem `icon_url` |
| 1.25 | `tests/frontend/dashboardTrilhas.test.mjs:66` | Lê o texto do `Dashboard.jsx`; hoje passa |
| 1.26 | `switchEvent.test.mjs`, `environmentSwitcher.test.mjs` | Funções puras; não mudam |

Linha de base: `node --test tests/frontend/*.test.mjs` deu 167 de 167 na segunda rodada completa; na primeira, `environmentSwitcher.test.mjs` falhou uma vez como arquivo (cerca de 17 s) e passou sozinho (11 de 11): teste instável. Os `*.browser.mjs` não rodaram: não há `playwright-core` em `node_modules`.

## Seção 2 · Protótipo × React

"admin.html" = `_plan/Implementacao/Bloco_07/modelos/modo-admin.html`.

| # | Item | Definido (protótipo/Figma) | React | Situação |
|---|---|---|---|---|
| 2.1 | Largura máxima (cabeçalho e conteúdo) | `.pv-pg { max-width:1440px; padding:… 32px; margin:0 auto }` = **1376 px** úteis (admin.html:30; `Bloco_05/modelos/catalogo.html:21`). Captura em 2560: cabeçalho de 1376 px centrado | nenhuma (`Dashboard.jsx:929-930`; `theme.js:180`) | diferente |
| 2.2 | Margem do `body` | 0 (admin.html:23) | 8 px do navegador (moldura branca nas capturas) | diferente |
| 2.3 | Altura do cabeçalho | 109,45 px, raio 34,26, padding 0 53 0 48 (admin.html:296) | cerca de 60 px nas capturas, raio 999, padding 10/24 (`theme.js:106-116`) | diferente |
| 2.4 | Abas do cabeçalho | letra e raio 20,15 px, altura 42,63 (admin.html:300) | 14 px (`theme.js` `navPillBase`, linha 125) | diferente |
| 2.5 | Logo do cabeçalho | 129,55 × 56,09 (admin.html:298) | altura 38 (`theme.js` `navbarLogo`) | diferente |
| 2.6 | Abas existentes | Início, Cursos, Trilhas, Minha jornada, Conta | IAClube sem "Minha jornada" (`src/utils/homeCourses.js:9-14`); evento: Início, Meus, Todos os, Conta (`homeEvent.js:29-37`) | diferente (outro bloco) |
| 2.7 | Borda do item selecionado | sem borda (admin.html, `.hf .pv-pill.on`) | borda da mesma cor do fundo (`theme.js` `navPillActive`) | igual no visual |
| 2.8 | Colunas da grade | 4 / 2 / 1 em 1099 e 560 (admin.html:73-75) | igual (`catalog.css:38-55`); home 3/2/1 (`Home.css:4-21`) | igual (catálogo); home sem definição no N2 |
| 2.9 | Fundo `#F2F2F2` | todas as páginas (decisao.md) | só Cursos e Trilhas (`Dashboard.jsx:59`, `923-926`); Início, Meus e Conta usam `#EEF1F6` (`theme.js:8`) | diferente |
| 2.10 | Título do catálogo e cartão | título vermelho, capa em degradê, botão vermelho | título preto, sem capa e sem botão na plataforma (A1) | diferente |
| 2.11 | Aba Conta | estilo do site novo não detalhado | estilo antigo, Segoe UI (`Dashboard.jsx:769+`) | sem definição no protótipo |
| 2.12 | Fonte mínima 15 px | 15 px | ver contagem abaixo | diferente |
| 2.13 | Dock B8 | tabela abaixo | não existe | não existe |

### A1 · Variáveis de cor sem valor (defeito confirmado)

- Causa: `catalog.css` usa `var(--lms-navy)`/`var(--lms-orange)` sem reserva em 31 linhas (22 a 459); só `App.jsx:110-116` define, e só em evento com cor.
- Prova: `catalog.css` carregado no Edge sem janela, sem definir as variáveis: `.catalog-button` e `.catalog-dd-trigger` (selecionado) com fundo `rgba(0,0,0,0)` e letra `rgb(255,255,255)`; `.catalog-cover` sem imagem de fundo; bordas `none`. O `dist/` local também não define padrão.
- Alcance: toda a plataforma IAClube nas abas Cursos e Trilhas (botões, filtros, busca, capa, etiquetas, pontos da trilha); evento com uma das cores vazia. Home, cabeçalho e conta não são afetados (usam reserva).
- Correção proposta (fase própria): `:root { --lms-navy:#0F3B6F; --lms-orange:#E63616 }` em `src/styles/lmsFont.css`; as cores do evento continuam sobrescrevendo. Conferir o rodapé, cuja reserva é `#152A47` (`Footer.jsx`).

### A2 · Cadeia de largura do cabeçalho

| Nível | Arquivo e linha | width / max-width | margin | padding | position |
|---|---|---|---|---|---|
| `html`/`body` | nenhum CSS importado (`main.jsx:1-4`) | auto | 8 px (navegador) | 0 | static |
| `#root` | `index.html` (`<div id="root">`); regra de `index.css:57-69` **morta** | auto | 0 | 0 | static |
| div de tema | `App.jsx:920` | auto | 0 | 0 | static |
| `pageStyle` | `Dashboard.jsx:923-929`; `theme.js:180-185`; `Dashboard.jsx:49-54` | auto | 0 | 32 (IAClube) / 0 (evento) | static |
| contêiner do conteúdo | `Dashboard.jsx:930`, `56` | auto | 0 | 0 (IAClube) / 32 (evento) | static |
| `<nav>` | `Navbar.jsx:34`; `theme.js:106-116`, `141-148` | auto | 0 0 32px | 10 24 (IAClube) / 0 (evento) | static |

O limite "some" em `src/main.jsx:1-4`: `index.css` não é importado (e nunca foi, desde o commit inicial `5fa4590`). Nenhum contêiner abaixo define outro.

Largura efetiva em px (sem barra de rolagem; com ela, cerca de 15 a menos):

| Tela | Contêiner | 1280 | 1920 | 2560 | 3440 |
|---|---|---|---|---|---|
| Dashboard IAClube (Início) | nav e conteúdo | 1200 | 1840 | 2480 | 3360 |
| Cursos | idem | 1200 | 1840 | 2480 | 3360 |
| Trilhas | idem | 1200 | 1840 | 2480 | 3360 |
| Conta | idem (cartões da conta: 420, `theme.js` `accountCard`) | 1200 | 1840 | 2480 | 3360 |
| Dashboard de evento | idem | 1200 | 1840 | 2480 | 3360 |
| Minha jornada | tela não existe | - | - | - | - |
| Player (cabeçalho fixo) | `PlayerHeader.css:4-9`, `33-43` | 1280 | 1920 | 2560 | 3440 |
| Painel admin | `AdminPage.jsx:2675` (1240) | 1224 | 1240 | 1240 | 1240 |
| Relatório (sem cabeçalho) | `ReportPage.jsx:135-140` | 1200 | 1840 | 2480 | 3360 |
| Login (sem cabeçalho) | cartão, `LoginPage.css` | 480 | 480 | 480 | 480 |
| Cadastro | cartão, `RegisterPage.jsx:79` | 380 | 380 | 380 | 380 |
| Escolha de ambiente | cartão, `EnvironmentChooser.css` | 528 | 528 | 528 | 528 |

As capturas do dono batem com a conta: cabeçalho de x=40 a x=2520 = 2480 px numa largura de 2560.

Achado lateral: no player, `height:100vh` (`App.jsx:944`) somado à margem de 8 px do `body` gera cerca de 16 px de rolagem extra.

**Causa provável (única):** falta de limite de largura, porque o CSS que o tinha não é carregado. Build publicado antigo não é necessário para explicar.

**Regra única proposta** (sem editar agora): `body { margin: 0 }` e um contêiner compartilhado `.lms-page { max-width: 1376px; margin-inline: auto }` em volta do cabeçalho e do conteúdo, com o rodapé fora, em largura total. **Não** importar o `index.css` atual: traz 1126 px, `text-align:center` e modo escuro.

### Contagem de `fontSize` abaixo de 15 px (arquivo: quantidade, linhas e valor)

| Arquivo | Qtd | Linhas (px) |
|---|---|---|
| `pages/AdminPage.jsx` | 33 | 69, 75, 82 (13); 85 (12); 123 (13); 865, 877, 1533, 1649, 1676, 1677, 1859, 1863 (12); 1961 (13); 1969 (12); 2007 (13 e 12); 2036, 2042, 2051 (13); 2255, 2474 (12); 2492, 2556, 2562, 2598 (13); 2619, 2624 (11); 2663 (14); 2673 (11); 2678 (12); 2713, 2752 (13) |
| `pages/Dashboard.jsx` | 16 | 794, 884, 910 (14); 858, 898, 950, 957, 975, 991 (13); 896, 912 (12); 903, 911 (10, duas vezes na 911); 906 (11); 1040 (14) |
| `styles/theme.js` | 12 | 54, 94, 100, 239, 250, 304 (13); 77, 88, 125, 198, 283 (14); 262 (12) |
| `components/EventImageField.jsx` | 4 | 16, 29 (12); 17 (13); 100 (14) |
| `components/InfoHint.jsx` | 2 | 13 (13); 27 (12) |
| `components/home/HomeIAClube.jsx` | 2 | 31, 81 (14) |
| `components/Footer.jsx` | 1 | 18 (14) |
| `components/PlayerHeader.css` | 1 | 169 (13) |
| `components/home/HomeEventCard.jsx` | 1 | 24 (12) |
| `components/home/HomeEvento.jsx` | 1 | 59 (14) |
| `pages/EnvironmentChooser.css` | 1 | 92 (12) |
| `pages/RegisterPage.jsx` | 1 | 126 (13) |
| `components/catalog/*` | 0 | - |

### Medidas do dock B8 (admin.html)

| Parte | Medida e cor | Linha |
|---|---|---|
| Posição | fixed, centro, `bottom:18px`, z 8000, `max-width: calc(100vw - 24px)` | 238 |
| Barra | raio 999, borda 3 px, padding 8/10/8/8, gap 12, branca, borda `#0F3B6F`, sombra `0 14px 34px rgba(15,59,111,.28)` | 239, 277 |
| Selo | altura 48, 16 px/800, vermelho, letra branca | 242, 265 |
| Bolinhas | 48×48, borda 3 px azul; atual: só anel vermelho; hover `translateY(-4px) scale(1.08)` | 247-251, 279-280 |
| Nome / tipo | 16 px/800, ellipsis em 170 px / 15 px/500 | 253-254, 282 |
| Botões | altura 48, 15 px/800; Painel vermelho; Relatório e recolher brancos com contorno azul | 255-258, 270, 283 |
| Recolher | 40×40 | 258 |
| Pílula recolhida | borda 3 px, círculo 40 px vermelho | 259-260, 285 |
| Cortes | 900 px (só ícone, sem tipo); 560 px (selo só escudo, sem nome) | 286-287 |

As linhas são do trecho `.b5`, `.b7`, `.b8` do arquivo (aproximadas em 1 ou 2 linhas dentro do bloco).

### Passo do dono (pendente do dono)
Na tela ultra-wide: F12, selecionar o `<nav>` e anotar a largura; selecionar o `#root` e anotar a largura; informar o zoom do navegador e se é `lms.iaclube.help` ou `localhost:5173`. Esperado: `<nav>` = largura da janela menos 80 px; `#root` = menos 16 px. No site publicado, ver também se os botões Inscrever aparecem na aba Cursos (A1).

## Seção 3 · Impacto nas fases

### Fase 02 (dados do dock)

| Ação | Ponto | Motivo | Achado |
|---|---|---|---|
| manter | Módulo puro lendo o array `events` completo; sem backend | Campos e array confirmados | 1.8, 1.9 |
| manter | Reaproveitar `environmentInitial`, `environmentIconSrc`, filtro de `buildEnvironmentOptions` | Servem como estão | 1.5, 1.6 |
| alterar | Cor do item: `safeLoginColor(color_primary, colors.navy)`, não o valor cru nem `environmentColor` para a plataforma | Valida o hexadecimal; `environmentColor` daria `#152A47` | 1.7 |
| acrescentar | Teste com `color_primary` inválido | Campo de texto livre no banco | 1.7 |
| remover | nada | - | - |

### Fase 03 (componente AdminDock)

| Ação | Ponto | Motivo | Achado |
|---|---|---|---|
| manter | Desenho, medidas, cortes 900/560, acessibilidade, só callbacks | Protótipo define tudo | 2.13 |
| alterar | "Variáveis do tema": **não** usar `--lms-navy`/`--lms-orange`; usar `colors.navy`/`colors.orange` (ou `--admin-azul`/`--admin-vermelho` definidas a partir deles) | Essas variáveis seguem o evento e somem na plataforma | 1.11, 1.12, A1 |
| alterar | Aviso de erro: copiar o padrão, sem importar `LoginPage.css` | A classe é do login | 1.14 |
| acrescentar | `box-sizing: border-box`, `font-family: var(--lms-font)` na raiz e nos botões, tamanhos explícitos | Não há CSS base | 1.13 |
| remover | nada | - | - |

### Fase 04 (integração)

| Ação | Ponto | Motivo | Achado |
|---|---|---|---|
| manter | Só dashboard, só admin; `handleSwitchEnvironment`, `switching`, `switchError`; `App.jsx` intocado | Fluxo serve | 1.3, 1.4, 1.10 |
| alterar | Espaço do fim: colocar **depois do `<Footer>`** (ou no contêiner da página), não no conteúdo | O rodapé fica fora do conteúdo e seria coberto | 1.15, 1.16 |
| alterar | Referência do bloco atual: linhas 948-1001 | Plano desatualizado | 1.1 |
| acrescentar | `icon_url` no evento da fixture; conferir evento com rodapé | Cobrir ícone e colisão | 1.24, 1.15 |
| acrescentar | No `appHistory.browser.mjs`, o botão passa a se chamar "Relatório" | Texto muda | 1.23 |
| remover | `environmentOptions` e o import de `buildEnvironmentOptions` no `Dashboard` | Passam para o módulo da Fase 02 | 1.3 |

### Fases novas sugeridas (sem `Fase_NN.md`)

| Ordem | Título | Uma linha | Obrigatória para o dock? |
|---|---|---|---|
| 1 | Cores padrão do catálogo (urgente; pode ser do Bloco 05) | Dar valor padrão a `--lms-navy`/`--lms-orange` e conferir Cursos e Trilhas | Não, mas é defeito que impede inscrição pela tela |
| 2 | Largura máxima e base de página | `body{margin:0}` e contêiner de 1376 px no dashboard; acertar o `100vh` do player | Não; recomendada antes, para conferir o dock sobre o layout final |
| 3 | Cabeçalho E1 e fundo `#F2F2F2` | `Navbar` com as medidas do Figma e fundo global | Não; hoje fora de todos os blocos |

### Riscos
- Se o build publicado já tem o catálogo novo, A1 está afetando alunos agora (não conferido: o site publicado não foi acessado).
- Testes de navegador não rodam nesta máquina sem `playwright-core`; a Fase 04 os altera sem poder executá-los.
- O dock cobre o fim do menu Área/Perfil em telas baixas e, sem o espaço certo, o rodapé do evento (1.15, 1.17).
- A correção de largura muda o visual de todas as abas de uma vez; pede conferência em 1280 e ultra-wide.

### Perguntas ao dono

| # | Pergunta | Recomendação |
|---|---|---|
| P1 | Corrigir os botões invisíveis (A1) já, antes do dock? | Sim, imediatamente, e publicar o frontend |
| P2 | Limitar o site a 1376 px centrado, como no protótipo? | Sim |
| P3 | O cabeçalho E1 (109 px) entra agora? | Não junto do dock; fase própria depois de A1 e largura |

## Documentação de código
Não se aplica: nenhum código criado ou alterado.

## Bateria de testes

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | Relatório com três seções, achados com arquivo e linha | passou | este arquivo |
| 2 | Inventário completo, fixos e campos de `GET /events` | passou | seção 1 (1.1-1.26); leitura de `events.py:169-180` e `event_utils.py:41-57` |
| 3 | Larguras em 4 resoluções e contêiner onde o limite some | passou (conta por leitura do código; medição no navegador do dono pendente) | seção 2, A2; `grep "import .*\.css" src` → `index.css` ausente; capturas batem com 2480 em 2560 |
| 4 | Seção 3 por fase, fases novas, riscos, perguntas | passou | seção 3 |
| 5 | Sem alteração em `src/`, `public/`, `backend/`, bancos, `Fase_NN.md` | passou | `git status --porcelain` → só `?? _plan/Retorno/Bloco_07/` (mais `_plan/painel.csv`, se rastreado); `git diff` sem arquivo de código nem `Fase_NN.md` |

## Pendências / dúvidas
- Pendente do dono: passo de medição (fim da seção 2) e perguntas P1 a P3.
- A1 é defeito fora do escopo desta fase; não foi corrigido.
