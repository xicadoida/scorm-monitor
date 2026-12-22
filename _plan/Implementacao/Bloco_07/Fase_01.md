# Bloco 07 · Fase 01: Visão de Trilha e pop-up do curso, descrição do problema e escolha pelo protótipo

Status: decidida (a escolha está em `decisao.md`; esta fase não altera o site)

## Pedido
Planejar a tela 7 do Figma ("Visão de Trilha": o que a pessoa vê ao clicar em "Acessar" no cartão de uma trilha) e o pop-up 7.1 (detalhe de um curso da trilha). Hoje o botão "Acessar" do cartão de trilha só mostra o aviso "Em breve: a visão da trilha será a próxima tela".

## Premissas
- **Decisão do dono** (`decisao.md`): estilo **V4** (título "Trilhas de Aprendizagem", chip com o código e o nome da trilha, ficha em cartão branco com chips, lista de cursos em pílulas com botão Acessar); cores do Figma ligadas; **sem numerar** os cursos; pílula **sem fundo** (só ganha fundo azul no hover); ordem Título, Ficha, Cursos; pop-up com **tipo e horas lado a lado** acima do nome do curso. URL do protótipo: `#012-V4-t0.c0.s100`.
- O protótipo mostra dados que o site ainda não tem (tema, público-alvo, pré-requisito, competência de saída, tipo do curso, descrição e capítulos). As Fases 02 e 03 tratam disso.
- Fases deste bloco: 02 e 03 backend (dados e rota de detalhe), 04 tela da trilha, 05 pop-up do curso.

## Depende de
- Bloco 05 (cartão de trilha e aba Trilhas), recomendado: o botão "Acessar" do cartão é a porta de entrada desta tela.

## Escopo
- Pode mexer: nada (fase de descrição).
- Não mexer: `src/`, `public/`, `backend/`.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `decisao.md` existe com estilo V4, interruptores e URL do estado.
- [ ] 2. `modelos/trilha.html` abre sem servidor e mostra V1 a V4.
- [ ] 3. Nenhum arquivo de `src/`, `public/` ou `backend/` foi alterado por esta fase.
