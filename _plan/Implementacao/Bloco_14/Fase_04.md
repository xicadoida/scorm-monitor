# Bloco 14 · Fase 04: Parar de contar quem fica parado

Status: bloqueada (D1 e D2 de `_plan/_duvidas/Bloco_14_tempo_de_estudo.md`)

## Pedido
Não contar tempo de quem deixou o curso aberto e saiu. O dono levantou deslogar após um tempo sem trocar de tela nem interagir com o SCORM.

## Premissas
- "Atividade" é mouse, teclado, toque ou rolagem na página **e dentro do curso**, além de vídeo ou áudio tocando. Sem isso, quem lê ou assiste dentro do curso seria tratado como parado.
- Medido em 23/12/2026: na mesma origem, que é o modo atual, o app recebe mouse, clique e rolagem de dentro do curso (Rise 1.2 e iSpring 2004). Não usar as mensagens SCORM como sinal: o iSpring não informa mudança de tela.
- Curso na mesma origem: o app escuta o documento do curso, inclusive os quadros criados depois da abertura. Curso em origem isolada: o player de conteúdo avisa o app por mensagem, no mesmo canal já usado pela ponte SCORM.
- Antes de parar, a tela pergunta "Você ainda está aí?".

## Depende de
- D1 (parar de contar ou deslogar) e D2 (quantos minutos). Fase_02.

## Escopo (provisório)
- Pode mexer: `src/App.jsx`, `src/utils/heartbeat.js`, player de conteúdo isolado, testes.
- Não mexer: `public/scorm/` (pacotes publicados), `backend/`.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Sem atividade pelo tempo decidido aparece o aviso e acontece o que D1 definir.
- [ ] 2. Interação dentro do curso e vídeo tocando mantêm a contagem, nos dois modos de player.
- [ ] 3. `npm run lint` e `node --test tests/frontend/*.test.mjs` passam.

## Handoff de deploy
Upload manual do frontend; o player isolado tem publicação própria.
