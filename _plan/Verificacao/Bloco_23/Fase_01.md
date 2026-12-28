# Verificação · Bloco 23 · Fase 01

Veredito: APROVADO COM RESSALVAS
Contagem: OK 18 · FALHA 1 · NÃO VERIFICÁVEL 1 · NÃO PEDIDO 2

Os seis critérios de aceite foram confirmados. A FALHA é uma afirmação errada do relatório e não atinge critério.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: logo com desenho de ~48 px, grupos, teste dos quatro cargos | OK | `AdminHeader.jsx:50`, `admin.css:38-44`, `adminShell.test.mjs:39-57` (arquivo 10/10); `adminHeader.browser.mjs`: "logo com o desenho em 48 px" e os quatro cargos PASS |
| 2 | Critério 2: seis abas pelo menu, sair, cantinho, borda direita | OK | `adminHeader.browser.mjs` 7/7; `AdminHeader.jsx:88`, `StudentViewCorner.jsx:73`, `App.jsx:972`; medição própria: borda direita do botão redondo = do cabeçalho em 13 larguras de 320 a 1920 |
| 3 | Critério 3: Ubuntu vem do build | OK | `fonts.googleapis`/`gstatic` ausentes de `src/` e `index.html`; build gera `ubuntu-latin-700` e `ubuntu-latin-ext-700`; no `dist` de teste só pacotes de `public/scorm/` citam o Google Fonts |
| 4 | Critério 4: sem rolagem horizontal em 1280 e 500 px, barra legível | OK | Medição própria: excesso 0 nas seis abas em 1280, 500 e 375; capturas conferidas |
| 5 | Critério 5: testes revistos; testes, lint e build passam | OK | `node --test` arquivo a arquivo: 44 arquivos, 542/542 (no comando único `accountPreferences.test.mjs` acusa falha; sozinho passa 9/9); lint 0 erros e 6 avisos; build ok (`--outDir` temporário); navegador: adminHeader 7, adminRoles 13, adminAccess 1, courseCode 10, appHistory 6, switchEvent 1, search 4, follow 8, todos PASS; sem `admin-tab`, `Voltar ao painel` ou `Painel Administrativo` em `src/`, `tests/` e `tools/` |
| 6 | Critério 6: cabeçalho na mesma largura e posição do `.lms-nav` | OK | Medição própria, x/largura iguais: 264,5/1376 (1920), 32/1201 (1280), 32/421 (500) |
| 7 | Peças base e `admin.css` criados, sem gaveta | OK | `src/components/admin/`; busca `gaveta\|drawer` em `src/` e `tests/` sem resultado; peças montadas no navegador: janela com linhas de ponta a ponta, Esc fecha e devolve o foco |
| 8 | Medidas da barra e alinhamento dos menus | OK | Medido: 72 px, respiro 12/53/12/48 e 22 px; até 1180, 24 e 12 px; até 900, grupos embaixo e cantos de 28 px; menus à direita no computador e à esquerda até 900 (`adminHeader.browser.mjs`) |
| 9 | Fundo `#F2F2F2`, largura `.lms-page` e 32 px dos lados | OK | `AdminShell.jsx:34-35`, `admin.css:14`; fundo calculado `rgb(242, 242, 242)` |
| 10 | Sair igual ao da plataforma: 24 px, clique de 42 px, sem caixa, encerra a sessão | OK | `adminShell.test.mjs:59-66` compara o SVG; navegador: 42x42, ícone 24x24, borda 0, "Sair encerra a sessão" PASS |
| 11 | Cantinho E6: 44 px, opacidade .5/1, abre à esquerda, vira `×`, fecha por `×`, clique fora e Esc | OK | `StudentViewCorner.jsx:31-78`, `admin.css:177-230`; ícone igual ao de `voltar_aluno.html:112`. O botão fica a 21 px do pé (os 14 px são da moldura), como no protótipo (`voltar_aluno.html:67`) |
| 12 | Conteúdo das abas mantido, nada some, Acessos e perfis com `Cargos`, sem API ou permissão | OK | Diff de `AdminPage.jsx`: saem o cabeçalho antigo (o "Voltar" virou o cantinho) e as abas; `adminRoles.browser.mjs` 13/13 |
| 13 | Escopo respeitado e CSS preso a `.adm` | OK | No frontend só `App.jsx` (uma linha), `AdminPage.jsx`, `components/admin/`, `package.json`, lock e testes; `adminShell.test.mjs:107-116` |
| 14 | Documentação de código | OK | Cabeçalho nos arquivos novos e docstring nos componentes e funções exportados; sem código comentado nem comentário de histórico |
| 15 | Relatório: "o conteúdo das abas mantém a tipografia e as cores atuais" | FALHA | A tipografia mudou de Segoe UI para Montserrat: o diff de `AdminPage.jsx` tira `fontFamily: 'Segoe UI'` e `admin.css:15` põe `var(--lms-font)`; `h2` e `td` das abas calculam Montserrat. O resultado é o que a premissa pede; o erro é só do relatório |
| 16 | Relatório: estilo do v2 igual ao antigo; selo `Perfil:` ausente no v2 | OK | O v2 só acrescenta 64 linhas de CSS (e-mails, permissões, visão do aluno); `role-pill` aparece só em CSS |
| 17 | Relatório: cabeçalho acompanha a rolagem acima de 900 px; menu pela largura do texto até 420 px | OK | `admin.css:22`, `:474`, `:501-506`; com a página rolada o cabeçalho fica em y=12 |
| 18 | Relatório: peças base ainda não usadas pelas abas | OK | Só o selo (casca) e o botão (cantinho) são usados |
| 19 | Relatório: não regravou `dist/` | OK | `dist/index.html` de 17:49, anterior aos arquivos da fase (19:47), sem classes `adm-` no bundle |
| 20 | Relatório: `npm install` avisou de 1 vulnerabilidade moderada | NÃO VERIFICÁVEL | Não repeti a instalação nem rodei `npm audit` |
| 21 | Clique fora num campo de formulário deixa o foco no campo | NÃO PEDIDO | `StudentViewCorner.jsx:37-40`; a premissa diz que o foco volta ao botão redondo. Declarado no relatório |
| 22 | Em 375 px, blocos de Frequência e de Acessos e perfis passam mais do elemento pai | NÃO PEDIDO | Medido: +32 e +52 px; com o respiro antigo de 20 px eram +8 e +28. Sem rolagem na página. O relatório não cita |

## Falhas e lacunas
- Item 15: corrigir a frase do relatório; nada a mudar no código.
- Item 22: o vazamento em 375 px já existia e aumentou com os 32 px de respiro pedidos; está fora dos critérios (1280 e 500, sem vazamento). Vale acertar quando essas abas forem refeitas.
- Item 21: o dono decide se o foco deve sempre voltar ao botão redondo.

## Não verificado
- Aviso de vulnerabilidade do `npm install` (item 20).
- Uso contra a API real: os testes de navegador usam a API fictícia das fixtures.
- Navegadores além do Edge e aparelho físico.
- Publicação na Hostinger: não faz parte da verificação.
