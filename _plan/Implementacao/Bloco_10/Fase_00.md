# Bloco 10 · Fase 00: Reavaliar e reorganizar as fases pendentes com as decisões do dono (planejamento, sem código)

Status: executada pelo planejador em 28/12/2026 (aguarda verificação); as decisões foram tomadas. Quem executa é a **skill planejador**, não o implementador: a fase só edita documentos de `_plan/`.

## Pedido
Quando as decisões do dono sobre o pop-up do curso (par Essentials e Hands On e comentários do professor) estiverem tomadas, reler **todas** as fases pendentes do Bloco 10, corrigi-las com base nessas decisões e **reorganizá-las** da forma mais eficiente: sem retrabalho, sem duas fases mexendo no mesmo arquivo em momentos diferentes à toa, com as dependências na ordem certa e cada fase pronta para o implementador executar sem perguntar nada.

## Premissas
- **Por que existe:** o pop-up do curso, a tela da trilha e o cartão de trilha são tocados por várias fases (par, favoritar, pontos do caminho, comentários do professor). Decidir tudo antes de reorganizar evita escrever as fases duas vezes.
- Pedido do dono (24/12/2026): o protótipo dos comentários (`modelos/curso_par.html`) mora **neste bloco**, junto do protótipo do curso em par (`modelos/curso_par.html`), porque é aqui que o pop-up será implementado. O dono também considera "enfiar" os comentários dentro do protótipo do par; a Fase 00 pode pedir essa fusão ao prototipador se ela ajudar a decidir.
- O dono já autorizou, em 23/12/2026, renumerar as fases **pendentes** do Bloco 10 para que o número siga a ordem de execução. A Fase 00 pode fazer o mesmo, **só entre as pendentes**, com tabela antes→depois no `README.md` do bloco. As fases já feitas (01 a 08) não mudam de número.
- Fases pendentes hoje: 09 (caminho com no máximo 10 pontos), 10 (favoritar trilha), 11 (par conta como um, backend e números) e 12 (tela da trilha e pop-up com o par). Conferir na tabela do `README.md` do bloco antes de começar, porque outras execuções podem ter mudado o estado.
- Os comentários do professor dependem do **Bloco 20** (cargos): o cargo "professor", o filtro de comentários e a regra de dados pessoais (só administradores veem dado pessoal; os outros cargos veem no máximo nome). A Fase 00 decide, com justificativa escrita, se a tela dos comentários vira fase nova **neste bloco** (usando o pop-up da Fase 12) e se os dados e rotas ficam no Bloco 20.
- 27/12/2026: os dados e as rotas dos comentários ficam no **Bloco 20, Fase 06** (`GET /courses/{course_code}/comments`) e o componente de lista e filtro na Fase 08 (`src/components/CourseComments.jsx`). Neste bloco fica só a tela dentro do pop-up, reaproveitando os dois.
- A fase **não decide pelo dono**. Se duas decisões se contradisserem ou faltar uma, a pergunta vai para `_plan/_duvidas/` pela skill `formatar-duvidas` e a fase fica parada naquele ponto.
- Não ler `Retorno/` nem `Verificacao/`: o estado das fases vem do `README.md` do bloco, do `indice.md` e do `painel.csv`.

## Depende de
Decisões do dono (a fase só começa com todas tomadas):
1. **Par Essentials e Hands On:** escolha no `modelos/curso_par.html` do pop-up (P1 a P6), da lista (L1 a L6), do botão de favoritar (F1 a F6), da cor (K1 a K4), dos interruptores e da ordem dos blocos.
2. **Comentários do professor:** estilo escolhido no `modelos/curso_par.html` (C2 a C8), mais a decisão da dúvida 11.2 do Bloco 20 (já respondida: o clique no cartão abre o pop-up em todas as listas em que o aluno vê um curso).
3. **Cargos** (dúvidas 1, 3 e 4 do Bloco 20): quais cargos existem, se valem por evento e quando entram, porque os comentários precisam do cargo professor.
4. Qualquer dúvida 🔴 que ainda esteja aberta em `_plan/_duvidas/Bloco_10_minha_jornada.md`.

## Escopo
- Pode mexer: as fases **pendentes** de `_plan/Implementacao/Bloco_10/` (editar, dividir, fundir, renumerar, criar novas), o `README.md` do bloco, `_plan/Implementacao/indice.md`, `_plan/painel.csv`, `_plan/fila.csv` (linhas do Bloco 10), e `_plan/_duvidas/` só para registrar dúvida nova ou referência.
- Não mexer: código (`src/`, `backend/`, `public/`), `Retorno/`, `Verificacao/`, as fases 01 a 08 e o resto dos outros blocos (a não ser a citação "Bloco 10, Fase N" quando um número mudar). Linhas de outras execuções em `indice.md`, `painel.csv` e `fila.csv` não podem ser apagadas nem revertidas; reler antes de gravar.

## O que a fase faz
1. **Ler** todas as fases pendentes, as decisões da lista acima, os protótipos e o `README.md` do bloco.
2. **Corrigir** cada fase pendente: a decisão entra em `## Premissas` por extenso (não "ver D3"), o escopo e o checklist acompanham, e some a frase "aguarda decisão" de tudo que já foi decidido.
3. **Reorganizar**: agrupar o que mexe nos mesmos arquivos (`CourseDetailModal`, `TrackDetail.jsx`, `JourneyTrackCard.jsx`, `backend/course_pairs.py`), pôr a ordem pelas dependências e do mais simples ao mais complicado, fundir fases pequenas demais e dividir as grandes demais. Cada fase continua com 2 a 6 itens de checklist.
4. **Criar** a fase (ou as fases) dos comentários do professor no pop-up, a partir da prévia e das dúvidas 2 e 11 do Bloco 20, com a dependência explícita dos cargos.
5. **Atualizar** o `README.md` do bloco (tabela de fases e mapa antes→depois, se houve renumeração), o `indice.md`, o `painel.csv` e o `fila.csv`, sem tocar nas linhas alheias.
6. **Responder** ao dono só com: o que mudou em cada fase, a nova ordem de execução, até onde ele já pode pedir implementação e o que ficou parado por dúvida.

## Cobertura de testes
Não se aplica: fase de documentação, sem código.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Cada decisão da lista "Depende de" aparece por extenso nas `## Premissas` das fases pendentes que ela afeta, e nenhuma fase pendente diz "bloqueada" ou "aguarda decisão" por algo já decidido.
- [ ] 2. `README.md` do bloco, `indice.md`, `painel.csv` e `fila.csv` listam as mesmas fases pendentes, na mesma ordem e com o mesmo estado, e todo link `Fase_NN.md` aponta para um arquivo que existe.
- [ ] 3. Se houve renumeração, o `README.md` tem a tabela antes→depois e uma busca pelos números antigos nas fases pendentes não acha referência esquecida.
- [ ] 4. Existe fase para os comentários do professor no pop-up, com dependência dos cargos do Bloco 20 e a regra de dados pessoais, ou uma justificativa escrita (nas Premissas) de por que ficou no Bloco 20.
- [ ] 5. Nenhum arquivo de código, `Retorno/` ou `Verificacao/` foi alterado, e as fases 01 a 08 estão como estavam.

## Handoff de deploy
Nada a publicar: só documentos. Sem VPS e sem upload de frontend.
