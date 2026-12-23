# Bloco 08 · Fase 06: Frontend, revisão do cabeçalho (Navbar) contra os protótipos

Status: pendente

## Pedido
O dono comparou as capturas de tela da plataforma com os protótipos e o cabeçalho do site **não bate** com o dos protótipos (Blocos 05, 07, 08 e 10; ver a lista em Premissas). Fazer uma **revisão medida do cabeçalho**: dizer, com números, onde o `Navbar` real diverge do cabeçalho dos protótipos e corrigir o que for divergência clara. O resultado tem de ser **claramente visível** ao lado do protótipo.

## Premissas
- **Contexto:** o cabeçalho do Figma (E1, nó `1539:318`) foi implementado na Fase 04 do Bloco 07 (`src/components/Navbar.jsx`, estilos `.lms-nav*` em `src/styles/lmsFont.css`; verificada com ressalvas: evento real não conferido, evento com nome de item longo corta abas até 384 px). Mesmo assim o dono vê diferença entre o site e os protótipos. Esta fase **não refaz** o cabeçalho do zero: mede, compara e ajusta.
- **Protótipos de referência** (abrir no navegador sem janela a 1440 px, ao lado do app; as medidas do cabeçalho estão em `.hf` e vizinhas, nesses arquivos):
  - `_plan/Implementacao/Bloco_05/modelos/catalogo.html` (estilo F1 e N2, cabeçalho `.hf`);
  - `_plan/Implementacao/Bloco_07/modelos/modo-admin.html`;
  - `_plan/Implementacao/Bloco_08/modelos/trilha.html`;
  - `_plan/Implementacao/Bloco_10/modelos/jornada.html`.
  O Bloco 06 não tem protótipo (é de dados). O Bloco 12 (aba Conta, `modelos/conta.html`) desenha um cabeçalho simplificado só como moldura: **não** é referência de medida.
- **Medidas do E1 (Figma, a 1376 px úteis):** altura 109,45 px; raio 34,26; padding `0 53px 0 48px`; logo 129,55 × 56,09; abas com letra 20,15 px, altura 42,63, raio 20,15; larguras fixas das abas do IAClube (96, 101, 163,75, 163,75) a partir de 1400 px; item selecionado com fundo vermelho, letra branca e sem borda; ícone "sair" do desenho (36,98 × 37,02).
- **Evidência do dono:** capturas em `temp_capturas_de_tela/` (fora do plano, só leitura). `localhost_5173_ (7).png` é o Início atual; o dono vai juntar mais uma captura. Medir de novo no app, não nas capturas.
- **Regra para divergências:** corrigir só o que os protótipos **concordam entre si** e o Figma confirma. Se os protótipos discordam entre si (por exemplo logo, sombra, largura das abas), **não escolher**: registrar no relatório como pergunta ao dono, com recomendação.
- **Largura do cabeçalho:** a largura máxima de 1376 px do dashboard é da Fase 03 do Bloco 07 e não muda aqui; conferir só se o cabeçalho ocupa exatamente a largura do conteúdo em 1280, 1440, 1920 e 2560 px.
- Vale para o IAClube e para o ambiente de evento (no evento: cores, logo e abas do evento; sem logo o espaço fica vazio, como já decidido no Bloco 02 Fase 08).
- Telas menores: como o protótipo faz; sem protótipo para a largura, escalar de forma proporcional, sem letra abaixo de 15 px e sem rolagem horizontal (conferir 1280, 1024, 768 e 500 px).

## Decisões 🤖 (replanejado após o primeiro retorno; valem sobre as premissas acima)
Regra usada: nas divergências pequenas, vale o que a maioria dos protótipos faz.
- **Letra entre 1181 e 1399 px (IAClube):** 20,15 px como em três protótipos; o corte que reduz a 17 px passa de 1399 para 1180 px. As quatro abas não podem ser cortadas em 1181, 1280 e 1366 px. No evento, se o nome longo de item não couber, o que existir hoje para isso continua valendo.
- **Espaço acima do cabeçalho:** 72 px no computador (hoje 32). Telas pequenas como estão.
- **Entre 1025 e 1180 px:** abas com 16 px de padding e 10 px de espaço.
- **Contorno de foco:** amarelo de 3 px, como nos protótipos.
- **Aba "Minha jornada":** não entra aqui; entra com a tela, no Bloco 10. A contagem de abas não conta como divergência.
- **Menu de celular:** fica como está; decide no Bloco 10.
- **Rolagem a 500 px no Início de evento com nome longo:** fazer o texto do botão "Ver todos os ..." de `HomeEvento.jsx` (ou seu CSS) quebrar linha. Só isso nesse arquivo.

## Depende de
- Bloco 07 Fases 03 e 04 (largura e cabeçalho E1), já implementadas.
- Pode rodar antes ou depois das Fases 02 a 05 deste bloco: não toca o backend nem as telas de trilha.

## Escopo
- Pode mexer: `src/components/Navbar.jsx`, `src/styles/lmsFont.css`, `src/styles/theme.js` (só o que for do cabeçalho), `src/pages/Dashboard.jsx` (só as props do `Navbar`, se preciso), `tests/frontend/dashboardHeader.test.mjs` e novos testes do cabeçalho; `HomeEvento.jsx` ou seu CSS (só a quebra de linha do botão); criar `_plan/Retorno/Bloco_08/Fase_06.md` (relatório com a tabela de medidas).
- Não mexer: `backend/`, `public/scorm/`, o cabeçalho recolhível do curso (`PlayerHeader.*`, Bloco 03), o `AdminDock`, as abas Cursos, Trilhas, Conta e Início, protótipos em `_plan/Implementacao/*/modelos/`, `Fase_NN.md`.

## O que fazer
1. **Medir** o cabeçalho real a 1440 px (IAClube e um evento fictício) e o dos quatro protótipos: altura, raio, padding, logo, abas (letra, altura, raio, larguras), item selecionado, ícone "sair", espaçamentos, sombra, cor e fonte. Tabela: item, valor em cada protótipo, valor no site, situação (igual / diferente / protótipos discordam).
2. **Corrigir** cada linha "diferente" em que os protótipos concordam. Para as que discordam, deixar como estão e listar como pergunta.
3. **Reconferir** 1280, 1024, 768 e 500 px nos dois ambientes (sem rolagem horizontal, sem sobreposição, letra mínima 15 px) e as abas do evento com nome longo de item (o problema de 384 px da Fase 04).
4. **Relatório** em `_plan/Retorno/Bloco_08/Fase_06.md`: tabela de medidas antes e depois, o que foi corrigido, o que ficou como pergunta (com recomendação) e as pendências (evento real não aberto).

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. O relatório `_plan/Retorno/Bloco_08/Fase_06.md` traz a tabela de medidas do cabeçalho (site × quatro protótipos) com valores reais, cada linha com situação igual, diferente ou "protótipos discordam".
- [ ] 2. A 1440 px, IAClube e evento: toda linha marcada "diferente, protótipos concordam" foi corrigida e as medidas do site, reabertas no navegador, batem com as do protótipo (tolerância de 1 px).
- [ ] 3. A 1280, 1024, 768 e 500 px, nos dois ambientes: sem rolagem horizontal, sem sobreposição, nenhuma letra do cabeçalho abaixo de 15 px, e as abas de um evento com item de nome longo não são cortadas.
- [ ] 4. As decisões 🤖 estão aplicadas: a 1280 e 1366 px as abas do IAClube têm letra de 20,15 px; o espaço acima do cabeçalho é 72 px no computador; o foco por teclado tem contorno amarelo de 3 px.
- [ ] 5. `npm run lint`, `node --test tests/frontend/*.test.mjs` e `npm run build` passam; o bundle gerado não aponta para `127.0.0.1:8000`; nada mudou em `backend/`, `public/scorm/` nem no cabeçalho do curso.

## Handoff de deploy
- Só frontend: upload manual de `dist/assets/` para `public_html/assets/` e depois `dist/index.html` para `public_html/index.html`, preservando `public/scorm/` e `.htaccess`. Sem deploy VPS e sem migração. O implementador não publica nada.
