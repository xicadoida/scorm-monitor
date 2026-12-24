# Bloco 10 · Fase 07: Ficha da trilha mais cuidada (competência de saída em tópicos)

Status: pendente

## Pedido
A ficha da tela da trilha (tela 7.1 do Figma, `src/pages/TrackDetail.jsx`) está fraca. O dono (23/12/2026) apontou o caso mais claro: "Competência de saída" aparece como um parágrafo único, com várias frases curtas separadas por ponto e vírgula, tudo na mesma linha. Deve virar **lista de tópicos**, uma competência por linha. Aproveitar para dar mais atenção ao cartão da ficha como um todo (Tema, Público-alvo, Pré-requisito, Competência de saída), sem mudar o que ele mostra.

## Premissas
- Hoje `buildTrackDetail` (`src/utils/trackDetail.js`) junta as frases de `exit_competencies` num texto com `joinCompetencies` ("a; b; c."). A API já manda uma **lista de frases** (`exit_competencies`: lista de textos); nenhuma rota muda.
- 🤖 O grupo `exit_competencies` passa a trazer `items` (lista de frases limpas: sem espaços nas pontas e sem `.` nem `;` no fim, sem item vazio). O campo `text` e a função `joinCompetencies` continuam como estão, porque o pop-up do curso e os testes atuais ainda os usam; não apagar.
- 🤖 Os tópicos usam `<ul>` com marcadores visíveis; cada item é uma frase com a primeira letra como veio da API (não mexer em maiúscula) e **sem ponto final**. Uma competência só também vira lista de um item. Sem competência, o grupo continua não aparecendo.
- 🤖 Melhorias do cartão (todas só de apresentação): separador fino entre os grupos; mais espaço entre rótulo e valor e entre os tópicos; chips com várias linhas sem o formato de pílula esticada (raio menor, por exemplo 14 px, só quando o texto quebra; uma linha continua pílula); rótulos e textos com pelo menos 15 px, como já está. Cores e fonte do tema atual; nenhuma cor nova fora de `src/styles/theme.js` e das variáveis já usadas na tela.
- Largura de 340 px da coluna da ficha e ordem dos grupos (Tema, Público-alvo, Pré-requisito, Competência de saída) não mudam. Até 1024 px a ficha continua empilhando como hoje.
- O chip do pré-requisito segue clicável e o chip de público-alvo segue sendo um item flexível, porque o Bloco 11 Fase 04 vai pôr o ícone do perfil ali. Esta fase não mexe em ícones.
- Não há protótipo novo: a conferência visual é do dono, comparando com a captura que ele mandou (cartão atual).

## Depende de
- Nada novo. A tela da trilha já existe (Bloco 08 Fase 04). Pode rodar a qualquer momento; se o Bloco 11 Fase 04 já tiver sido feita, conservar o ícone no chip.

## Escopo
- Pode mexer: `src/utils/trackDetail.js` (campo `items`), `src/pages/TrackDetail.jsx` (`SheetValue` e lista de tópicos), `src/pages/TrackDetail.css` (regras da ficha), `tests/frontend/trackDetail.test.mjs` e os testes de navegador da tela da trilha em `tests/frontend/`.
- Não mexer: backend, `public/scorm/`, o pop-up do curso (`CourseDetailModal`), o cartão de trilha da home e do catálogo, `Navbar.jsx`, as demais fases do Bloco 10.

## Cobertura de testes
- `node:test` (`tests/frontend/trackDetail.test.mjs`): `items` sai limpo (tira `.`, `;` e espaços do fim, descarta vazio), mantém a ordem, é lista vazia sem competência e o grupo some; `text` e `joinCompetencies` seguem iguais.
- Teste de navegador da tela da trilha (API simulada, no padrão dos `*.browser.mjs` existentes): com 3 competências aparecem 3 `<li>` dentro de uma lista em "Competência de saída", sem ponto e vírgula visível; com 1, aparece 1; sem, o grupo não aparece. Conferir em 1280, 1024 e 500 px que nada estoura a largura do cartão.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Na tela da trilha, "Competência de saída" é uma lista com um tópico por competência, sem ponto e vírgula nem ponto final no fim de cada tópico (conferido com 3 competências, com 1 e com nenhuma).
- [ ] 2. O cartão da ficha tem separador entre os grupos e espaçamento maior; Tema, Público-alvo e Pré-requisito continuam com o mesmo conteúdo, e o chip do pré-requisito continua abrindo a trilha.
- [ ] 3. Nenhum texto da ficha fica abaixo de 15 px, e nada estoura o cartão em 1280, 1024 e 500 px (captura de navegador sem janela).
- [ ] 4. `joinCompetencies` e o campo `text` continuam funcionando (testes atuais passam) e o pop-up do curso não mudou.
- [ ] 5. `npm run lint`, `npm run build` e `node --test tests/frontend/*.test.mjs` passam.

## Handoff de deploy
Só frontend: gerar o build e subir `dist/assets/` e depois `dist/index.html` à mão. Sem deploy na VPS, sem migração.
