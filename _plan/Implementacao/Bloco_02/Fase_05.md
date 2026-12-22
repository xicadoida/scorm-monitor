# Bloco 02 · Fase 05: Frontend, tela de escolha de ambiente (Figma #1)

Status: pendente

## Pedido
Quando a pessoa abre o site na raiz e não está logada, a primeira tela deixa de ser o login e passa a ser a **escolha de ambiente**: um cartão com "Bem vindo(a)" e um ícone redondo para o IAClube e um para cada evento listado. Ao escolher, a pessoa segue para o login daquele ambiente.

Referência: arquivo Figma `V3JB5dnKtwBUv0lBTtzuXK`, nó `1078:755` ("Pop-up Multilogin"), link: https://www.figma.com/design/V3JB5dnKtwBUv0lBTtzuXK/IA-club?node-id=1078-755&m=dev

## Premissas
- Conteúdo do desenho: cartão azul-escuro de cantos bem arredondados, título "Bem vindo(a)" em amarelo e negrito, texto branco "a nossa plataforma de cursos, selecione qual versão da plataforma que você quer acessar", e uma fileira de círculos brancos (cerca de 72 px) centralizados. Usar os textos exatamente assim. O fundo do desenho é branco; no app usar o fundo de página que já existe (`pageBackground`).
- Dados: `GET /environments` (Fase 04). Ícone do IAClube: arquivo `public/icon-iaclube.png`. Se ele não existir, o implementador tenta exportar o símbolo (cabeça amarela) do nó do Figma acima com a ferramenta de download de assets. Se não conseguir, usa um **monograma**: círculo azul-escuro com "IA" em amarelo e negrito, desenhado em SVG dentro do próprio componente (sem arquivo externo), e registra pendência no Retorno para o dono trocar pelo símbolo oficial. Não inventar nem redesenhar a marca.
- **Ícone ausente de evento:** mostrar a **primeira letra do nome**, em maiúscula, dentro do círculo (cor do texto: `color_primary` do evento, ou o azul padrão se não houver). Decisão do dono.
- Cada círculo é um botão com nome acessível (o nome do ambiente). Em repouso a tela é igual ao desenho. Ao passar o mouse ou focar com o teclado, o círculo cresce uns 6% e o **nome do ambiente aparece numa legenda pequena e branca logo abaixo**, porque os ícones sozinhos não dizem aonde levam. Funciona só com teclado, com anel de foco visível. Para quem prefere menos movimento (`prefers-reduced-motion`), a legenda aparece e o círculo não cresce. Em telas de toque, as legendas ficam sempre visíveis.
- Mais de quatro ambientes: os círculos quebram de linha, centralizados. Nenhum limite.
- **Quando mostrar:** só em `/`, sem sessão salva, sem `reset_token`, sem token de confirmação de e-mail, sem código de curso no endereço, **e** com pelo menos um evento na lista. Nos outros casos o comportamento atual não muda (link de curso, link de evento `/<slug>`, recuperação de senha, confirmação de e-mail, sessão salva).
- Falha ao buscar a lista (rede ou erro da API) não bloqueia: vai direto para o login, como hoje. Enquanto carrega, mostrar um estado de espera simples.
- Escolher o IAClube mostra o login do IAClube **sem mudar o endereço** (estado do app, não rota). Recarregar a página volta à escolha. Escolher um evento navega para `/<slug>` (carregamento completo da página), que já abre o login do evento.
- A tela de login ganha um link discreto "Trocar de ambiente" que volta à escolha, só quando a escolha está disponível. No login do evento o link leva a `/`.
- Fonte: o desenho usa Montserrat. Instalar `@fontsource-variable/montserrat` (npm), que entra no próprio build e é servida do mesmo site, sem Google Fonts nem outro servidor externo, com `font-display: swap` (o texto aparece na hora com a fonte padrão e troca quando a Montserrat chega). Definir uma variável `--lms-font` (Montserrat, depois a fonte atual) e aplicá-la **só nas telas novas**; o resto do app não muda de fonte. As Fases 07 e 08 reutilizam essa variável. O build passa a gerar arquivos de fonte em `dist/assets/`, que sobem junto no envio manual. Conferir com `npm audit` que a dependência nova não traz alerta.
- Funções puras em `src/utils/` (inicial do nome, decidir se mostra a escolha), com teste Node. O comportamento de tela é conferido pelo dono; o verificador confere dados, textos, roteamento e testes.

## Depende de
- Fase 04 (rota `GET /environments`).

## Escopo
- Pode mexer: `src/App.jsx` (só o início e a escolha de página), `src/pages/EnvironmentChooser.jsx` (novo), `src/pages/LoginPage.jsx` (só o link "Trocar de ambiente"), `src/utils/` (funções novas), `src/styles/theme.js` (só se faltar um valor), `public/icon-iaclube.png` (novo, se exportado), `package.json` e `package-lock.json` (só a fonte), `src/main.jsx` ou `src/index.css` (só para carregar a fonte e definir `--lms-font`), `tests/frontend/`.
- Não mexer: `backend/`, `src/pages/Dashboard.jsx`, `src/pages/AdminPage.jsx`, `public/scorm/`, `.env.production`.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Em `/`, sem sessão e com ao menos um evento na lista, aparece o cartão com os textos exatos do desenho e um botão por ambiente, IAClube primeiro.
- [ ] 2. Sem eventos listados, ou com a API falhando, o login do IAClube aparece direto, como hoje.
- [ ] 3. Escolher o IAClube mostra o login do IAClube sem mudar o endereço; escolher um evento leva a `/<slug>`.
- [ ] 4. Evento sem `icon_url` mostra a primeira letra do nome em maiúscula; evento com `icon_url` mostra a imagem. Coberto por teste da função pura.
- [ ] 5. A escolha não aparece com sessão salva, com `?reset_token`, com link de confirmação de e-mail, nem com código de curso no endereço. Coberto por teste da função que decide.
- [ ] 6. `package.json` lista `@fontsource-variable/montserrat`, o build não contém endereço externo de fonte (nenhum `fonts.googleapis.com` ou `fonts.gstatic.com` em `dist/`) e `npm audit` não aponta alerta novo.
- [ ] 7. `npm run lint`, `npm run build` e `node --test tests/frontend/*.test.mjs` passam.
