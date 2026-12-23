# Bloco 09 · Fase 09: Frontend, cabeçalho atual do Figma (IAClube e evento)

Status: pendente

## Pedido
O dono passou antes um desenho antigo do cabeçalho e o site foi feito a partir dele. Corrigir o cabeçalho para os dois desenhos atuais: o do IAClube e o do ambiente de evento. O de evento é novo e serve de referência para qualquer evento (o exemplo é um evento ativo no site principal).

Referências (arquivo Figma `V3JB5dnKtwBUv0lBTtzuXK`):
- IAClube, nó `1608:303` ("Header Isolado"): https://www.figma.com/design/V3JB5dnKtwBUv0lBTtzuXK/IA-club?node-id=1608-303&m=dev
- Evento, nó `1608:735` ("Header Isolado Evento"): https://www.figma.com/design/V3JB5dnKtwBUv0lBTtzuXK/IA-club?node-id=1608-735&m=dev

Não há arquivo do Figma a baixar: a logo do IAClube já é `public/logo-iaclube.png`, o ícone de sair já está em `Navbar.jsx` e a logo do evento é dado (`event.logo_url`).

## Medidas e cores do desenho

**Comum aos dois** (o cabeçalho de hoje já usa estas medidas; não mudar posição, tamanho nem margens): altura 109,45 px; raio 34,26 px; espaço interno à esquerda 48 px e à direita 53 px; logo com 56,09 px de altura; botões em pílula com 42,63 px de altura, raio 20,15 px, Montserrat 700 de 20,15 px; 22,84 px entre botões; sair de 32,35 × 33,13 px.

**IAClube** (fundo `#0F3B6F`, letra e borda brancas, item atual preenchido em `#E63616` sem borda; as cores continuam vindo de `--lms-navy` e `--lms-orange`):

| Ordem | Rótulo | Largura |
|---|---|---|
| 1 | Início | 96 px |
| 2 | Cursos | 101 px |
| 3 | Trilhas | 163,75 px |
| 4 | Minha jornada (novo) | 189 px |
| 5 | Conta | 163,75 px |
| 6 | sair (ícone) | 32,35 px |

**Evento** (o cabeçalho hoje é uma barra na cor do evento; no desenho é **branco**):
- Fundo `#FFFFFF`.
- Item atual: preenchido na cor primária do evento (`--lms-navy`; no desenho, verde `#63BF7F`), letra branca, sem borda.
- Demais itens: fundo transparente, borda e letra na cor primária.
- Ícone de sair na cor primária.
- Ordem: Início (163,75 px), "Meus {itens}" (largura do rótulo), "Todos os {itens}" (largura do rótulo), Conta (163,75 px), sair. Os rótulos já saem certos de `buildEventTabs`.
- Logo do evento à esquerda: altura 56,09 px, largura máxima 260 px (hoje 240 px).

## Premissas
- 🤖 **"Minha jornada" abre a tela que hoje é "Meus Cursos"** (chave `meus-cursos`). A tela própria de Minha jornada é de outro bloco, que troca o conteúdo depois; sem destino, o botão do desenho ficaria morto. Nessa tela, o botão "Minha jornada" fica marcado como atual. Hoje o `Dashboard.jsx` marca "Início" quando `activeTab` é `meus-cursos` no IAClube: isso deixa de acontecer. O link "Voltar ao início" da tela fica como está.
- A lista `IACLUBE_TABS` (`src/utils/homeCourses.js`) é a fonte do menu do site e do curso: Início, Cursos, Trilhas, Minha jornada, Conta. O menu do curso deixa de ter "Meus Cursos" separado (`buildPlayerNavItems` em `src/utils/playerNav.js`).
- **O cabeçalho recolhível do curso** (`PlayerHeader`) segue o mesmo desenho: mesma ordem e rótulos; em evento, barra branca, pílulas e sair na cor primária, com uma sombra leve para separar do conteúdo do curso 🤖. O tamanho menor das pílulas dele, a alça e a dica continuam. O IAClube no curso continua azul.
- 🤖 No desenho de evento o grupo de botões quase encosta na borda direita (cerca de 6 px). Usar os mesmos 53 px do IAClube, pela regra do dono de que o cabeçalho tem as mesmas margens em todo lugar.
- Letra branca sobre o item atual do evento, como no desenho, mesmo com cor primária clara. Evento sem cor configurada usa o azul padrão (`#0F3B6F`).
- 🤖 Foco por teclado: no cabeçalho azul continua o contorno amarelo `#F2B134`; no cabeçalho branco de evento usar `#152A47` (o amarelo quase não se vê no branco).
- O texto do Figma "Inicio" é escrito com acento: "Início".
- O IAClube precisa de uma linha só de 1181 px para cima: com o quinto botão a folga fica pequena. Se preciso, reduzir nessa faixa (1181 a 1279 px) o espaço entre botões e o espaço interno, sem mudar a altura nem o tamanho da letra.
- Regra global do projeto: nenhum texto abaixo de 15 px e sem rolagem horizontal.

## Testes que já estão quebrados e entram nesta fase (só o teste)
- `tests/frontend/courseDetail.browser.mjs`: espera só o POST de inscrição; agora abrir uma trilha também envia `POST /tracks/{code}/visit`. O teste deve ignorar ou aceitar esse pedido.
- `tests/frontend/switchEvent.browser.mjs`: afirma que o dock do administrador não cobre o rodapé do evento. O rodapé agora vai até o pé da página, por baixo do dock, de propósito (o espaço do dock fica **dentro** do rodapé, ver `Footer.jsx`). O que não pode ficar coberto são o texto "Apoio" e as logos. Ajustar também a medida do espaço reservado, que deixou de ser um elemento irmão do rodapé, e os cliques em "Meus Cursos" no IAClube (agora "Minha jornada").

## Retrabalho depois da primeira verificação
- 🤖 **Menu de evento em uma linha de 1181 a 1440 px**, com logo de 260 px e nome de item "Módulo" ou "Treinamento". Hoje quebra em duas linhas (com "Treinamento", até 1429 px). Nessa faixa podem encolher os botões Início e Conta (largura do rótulo), o espaço entre botões, o espaço interno e, se ainda preciso, a logo. Altura do cabeçalho, margens e tamanho mínimo de 15 px continuam. A 1440 px com "Módulo" as larguras de Início e Conta continuam 163,75 px. Nome de item muito longo pode continuar quebrando.
- 🤖 `src/components/CourseDetailModal.jsx` avisa "Feche e tente em Meus Cursos", botão que o IAClube não tem mais. O aviso passa a não citar o nome do botão (por exemplo, "Feche e tente de novo pela sua lista de cursos."). Este arquivo entra no escopo só para essa frase.

## Depende de
- Fase 08 (mexe em `Dashboard.jsx` e já está implementada).

## Escopo
- Pode mexer: `src/components/Navbar.jsx`, `src/components/PlayerHeader.jsx`, `src/components/PlayerHeader.css`, `src/styles/lmsFont.css`, `src/utils/homeCourses.js`, `src/utils/playerNav.js`, `src/pages/Dashboard.jsx` (só o que o cabeçalho pedir), `tests/frontend/`.
- Não mexer: `backend/`, `public/`, `src/pages/AdminPage.jsx`, `src/pages/LoginPage.jsx`, conteúdo das telas e o dock do administrador.

## Como conferir
Os testes `*.browser.mjs` e a medição em navegador usam o Vite e respostas fictícias; ver o cabeçalho de cada arquivo. Para o evento, usar cor primária `#63BF7F` e uma logo de fundo transparente com texto escuro.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. No IAClube, o menu é Início, Cursos, Trilhas, Minha jornada, Conta e sair, com as larguras da tabela a 1440 px; "Minha jornada" abre a tela que era "Meus Cursos" e fica marcada como atual.
- [ ] 2. Em evento com cor primária `#63BF7F`, a barra tem fundo branco, o item atual é verde com letra branca, os demais itens e o sair têm borda, letra ou traço verdes, e a logo do evento aparece (nunca a do IAClube).
- [ ] 3. De 1181 a 1440 px o cabeçalho do IAClube fica em uma linha, com 109,45 px de altura; de 360 a 1440 px não há rolagem horizontal nem letra abaixo de 15 px, e as margens do cabeçalho são as de antes.
- [ ] 4. No cabeçalho do curso, o IAClube mostra Início, Cursos, Trilhas, Minha jornada e Conta sobre azul; o de evento mostra barra branca com pílulas na cor primária.
- [ ] 6. Em evento com logo de 260 px, o cabeçalho fica em uma linha de 1181 a 1440 px com "Módulo" e com "Treinamento", e o aviso do pop-up de curso não cita "Meus Cursos".
- [ ] 5. `npm run lint`, `npm run build` e `node --test tests/frontend/*.test.mjs` passam, e `courseDetail.browser.mjs` e `switchEvent.browser.mjs` também.
