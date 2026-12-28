# Bloco 10 · Fase 13: Comentários do professor dentro do pop-up do curso (estilo C2.1)

Status: pendente (depende da Fase 11)

> Fase **nova** (28/12/2026), criada pela Fase 00. O Bloco 20 entregou os dados e a tela provisória; aqui fica só a tela **dentro do pop-up**, que é deste bloco.

## Pedido
No pop-up do curso (`CourseDetailModal`), mostrar os comentários do professor sobre o curso, com um **balão** no canto e uma segunda tela **dentro da mesma janela**. O aluno lê os comentários públicos; o professor escreve e vê os dele; o administrador vê tudo e oculta.

## Premissas
Decisões do dono, por extenso (24 e 28/12/2026), protótipo `modelos/curso_par.html` (grupo "Comentários do professor"):
- **Estilo C2.1.** Um **balão redondo azul** no cantinho inferior direito da janela, com o **número de comentários** em uma bolinha laranja. Ao clicar, a janela troca para a tela de comentários **sem mudar de tamanho** (tem a altura da maior das duas telas). Nessa tela o balão vira uma **seta para voltar**, e o título do curso, em laranja, ganha na frente **a mesma seta do balão** (laranja, mais grossa), clicável para voltar aos detalhes; **não há linha "Voltar aos detalhes do curso"**: o espaço sob o título fica com cerca de metade do que ela ocupava (18 px). O título dessa tela fica no peso 800.
- A lista cresce até **3 comentários**; do 4º em diante a janela não cresce e a lista rola, com barra de rolagem própria. O botão "Ir para o curso" continua no pé da janela.
- Nos pop-ups **lado a lado** (o do par, Fase 11), a tela de comentários mostra **só o título** do par (sem as duas colunas); abaixo de 1240 px de largura o balão entra dentro da janela. Em curso sem par (uma coluna), vale o mesmo.
- **Quem vê o quê** (regras do Bloco 20, já implementadas): aluno matriculado no curso vê só comentários **públicos**; professor atribuído ao curso vê os **seus** e os públicos, escreve, escolhe a visibilidade e apaga os seus; administrador vê todos, filtra e **oculta/reexibe**; cada comentário novo começa **administrativo**. Sem comentário público, o **aluno não vê balão nem tela** (interruptor "sem comentário público" do protótipo). Dado pessoal (e-mail e semelhantes) **nunca** aparece: só o nome do autor. Sem permissão (403), o balão simplesmente não aparece.
- **Menu "Filtrar"** no canto superior direito da lista, só para professor e administrador, no estilo dos menus do catálogo: Quem vê (todos, só administradores, públicos, ocultos; o professor não tem "Ocultos"), Sobre (curso todo, Essentials, Hands On) e Autor, com contagem e "Limpar filtros". O aluno não vê o menu.
- Cada comentário mostra autor, data, a etiqueta do assunto ("Curso todo", "Essentials" ou "Hands On") e o texto.
- 🤖 **Reuso, sem duplicar regra:** os dados e as rotas são do Bloco 20 (`GET /courses/{course_code}/comments` e as de escrever, editar, apagar e ocultar, com `can_write` e `can_moderate`); as regras de filtro, rótulos e mensagens ficam em `src/utils/comments.js`. A tela do pop-up usa essas funções; se `src/components/CourseComments.jsx` (lista, filtro, escrita e moderação, hoje usado em `AdminPage.jsx` e `RolePage.jsx`) puder receber uma variante visual do pop-up sem virar duas cópias da lógica, usar essa variante; senão, criar um componente de apresentação novo que chame as mesmas funções e rotas. Não mudar o que o administrador e o professor já veem nas telas do Bloco 20.
- 🤖 **No pop-up do par os comentários são por curso** (`GET /courses/{course_code}/comments`): chamar os **dois** códigos, juntar por data (mais novo primeiro) e somar a contagem. Uma versão que responda 403 é ignorada; o balão só some se as duas negarem ou se não houver nada para quem não escreve.
- 🤖 **Onde o professor grava no par** (`about` aceita `curso`, `essentials`, `hands_on`): "Essentials" grava no código do Essentials, "Hands On" no do Hands On, "Curso todo" no primeiro código em que ele pode escrever (`can_write`). Oferecer em "Sobre" só as versões em que ele pode escrever. Editar, apagar e ocultar usam o id do comentário. Em curso sem par, um código só.
- 🤖 **Quando carrega:** só ao abrir o pop-up e só se o usuário tem papel que lê comentários; a contagem do balão vem da mesma resposta da lista. Erro de rede: o balão não aparece e o pop-up segue como hoje (não bloqueia o curso).
- Texto de pelo menos 15 px; o balão e o título-botão têm nome acessível ("Ver comentários do curso (N)" e "Voltar aos detalhes do curso"); foco visível; Esc fecha o pop-up como hoje.

## Depende de
- Fase 11 (o pop-up do par e o padrão dos pares) e Bloco 20 Fases 06 (rotas e regras) e 08 (lista, filtro, escrita e moderação), já implementadas. Se os cargos mudarem no Bloco 20, reler `_plan/Implementacao/Bloco_20/Fase_06.md`.

## Escopo
- Pode mexer: `src/components/CourseDetailModal.jsx` e `.css` (balão, segunda tela, título-botão), `src/components/CourseComments.jsx` (só variante visual do pop-up, se for o caminho), componente novo em `src/components/` se preciso, `src/utils/comments.js` (só se faltar função pura), `tests/frontend/`.
- Não mexer: `backend/`, as regras de cargo, `AdminPage.jsx` e `RolePage.jsx` (comportamento), `public/scorm/`, o botão de favoritar (Fase 12), a lista da tela da trilha (Fase 11).

## Cobertura de testes
- `node:test`: contagem e regra de quem vê o balão (aluno sem comentário público: sem balão; com: balão com o número; professor e administrador: balão e menu "Filtrar"); filtros (cada critério, combinado e limpo; professor sem "Ocultos"); rótulos do assunto.
- Teste de navegador (API simulada): abrir o pop-up, clicar no balão, ver a tela de comentários com o mesmo tamanho de janela, voltar pelo título e pelo balão; 4º comentário faz a lista rolar sem aumentar a janela; professor escreve (começa administrativo) e apaga o seu; administrador oculta e reexibe; aluno não vê o menu. Conferir 1280, 1024 e 500 px (no celular o balão fica dentro da janela).

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Com comentários públicos, o pop-up mostra o balão com o número; clicar abre a tela de comentários na mesma janela, sem mudar o tamanho, e o título laranja com a seta (e o balão) volta aos detalhes.
- [ ] 2. Aluno vê só os públicos e não vê o menu "Filtrar"; sem comentário público não aparece balão; professor escreve, edita e apaga os seus (novo começa administrativo); administrador oculta e reexibe; ninguém vê e-mail nem outro dado pessoal do autor.
- [ ] 3. O menu "Filtrar" (Quem vê, Sobre, Autor) funciona para professor e administrador, sem "Ocultos" para o professor, com "Limpar filtros".
- [ ] 4. Do 4º comentário em diante a lista rola dentro da janela; no pop-up do par a tela mostra só o título; texto de pelo menos 15 px e 1280, 1024 e 500 px conferidos.
- [ ] 5. As telas do Bloco 20 (`AdminPage` e `RolePage`) seguem iguais; `npm run lint`, `npm run build` e `node --test tests/frontend/*.test.mjs` passam.

## Handoff de deploy
Só frontend: upload manual de `dist/assets/` e `dist/index.html`. As rotas de comentários já estão no Bloco 20 (backend e migração dele publicados antes, ver Bloco X).
