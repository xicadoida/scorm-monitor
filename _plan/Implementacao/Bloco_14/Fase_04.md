# Bloco 14 · Fase 04: Parar de contar quem fica parado

Status: pendente

## Pedido
Não contar tempo de quem deixou o curso aberto e saiu. O dono levantou deslogar após um tempo sem trocar de tela nem interagir com o SCORM.

## Premissas
- "Atividade" é mouse, teclado, toque ou rolagem na página **e dentro do curso**, além de vídeo ou áudio tocando. Sem isso, quem lê ou assiste dentro do curso seria tratado como parado.
- Medido em 23/12/2026: na mesma origem, que é o modo atual, o app recebe mouse, clique e rolagem de dentro do curso (Rise 1.2 e iSpring 2004). Não usar as mensagens SCORM como sinal: o iSpring não informa mudança de tela.
- Curso na mesma origem: o app escuta o documento do curso, inclusive os quadros criados depois da abertura. Curso em origem isolada: o player de conteúdo avisa o app por mensagem, no mesmo canal já usado pela ponte SCORM.
- Decisão do dono: **não deslogar**. Depois de **10 minutos** sem atividade, a tela pergunta "Você ainda está aí?" e o app deixa de enviar o batimento. O curso continua aberto, no mesmo ponto.
- 🤖 A contagem para quando o aviso aparece, sem prazo extra de resposta. Volta com o botão do aviso ou com qualquer atividade, e o aviso some.
- O limite de 10 minutos fica em uma constante de `src/utils/heartbeat.js`.

## Depende de
- Fase_02

## Escopo
- Pode mexer: `src/App.jsx`, `src/utils/heartbeat.js`, player de conteúdo isolado, testes.
- Não mexer: `public/scorm/` (pacotes publicados), `backend/`.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Após 10 minutos sem atividade (relógio simulado) aparece o aviso, o batimento para, o curso segue aberto e a sessão do usuário não cai; atividade ou o botão retomam.
- [ ] 2. Mouse, teclado, rolagem dentro do curso e vídeo tocando mantêm a contagem, nos dois modos de player, inclusive em quadros criados depois da abertura.
- [ ] 3. `npm run lint` e `node --test tests/frontend/*.test.mjs` passam.

## Handoff de deploy
Upload manual do frontend; o player isolado tem publicação própria.
