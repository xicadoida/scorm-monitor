# Retorno · Bloco 14 · Fase 04

Status: implementada

## O que foi feito
- `src/utils/heartbeat.js`: `IDLE_LIMIT_MS` (10 min); `startHeartbeat` ganhou `onIdle` e `end.activity()`: parado, envia um último batimento, para o relógio e volta na atividade seguinte; novo `watchActivity(win, onActivity)`, que escuta mouse, teclado, toque, rolagem e `timeupdate` de vídeo/áudio na janela e nos quadros de mesma origem (nova varredura a cada 5 s, para quadros criados ou recarregados depois).
- `src/App.jsx`: observa a atividade enquanto o player está aberto; caixa "Você ainda está aí?" com botão "Continuar", por cima do curso, que segue montado. Sem logout.
- `src/scorm/isolatedRuntime.js` (player isolado): observa o próprio documento e o curso e avisa o LMS com a mensagem `activity` (no máximo uma a cada 5 s), com documento, canal e escopo.
- `src/utils/scormIsolation.js` (ponte SCORM): aceita `activity` com as mesmas conferências de origem, fonte, canal, documento e escopo das chamadas SCORM.
- Testes: `heartbeat.test.mjs` (+9, e o relógio falso ganhou `setTimeout`; um teste antigo passou a esperar 5 min escondido em vez de 10), `scormIsolation.test.mjs` (+1), `scormGateway.browser.mjs` (assere que o aviso de atividade chega ao LMS com o escopo; mesma contagem de PASS).

Decisões pequenas (🤖, para conferir):
- 🤖 Textos: "O tempo de estudo parou de contar." e botão "Continuar".
- 🤖 Mouse e toque sobre a própria caixa não contam: sem isso, o toque tirava a caixa antes do clique, que caía no curso.
- 🤖 Vídeo mudo em laço (tipo GIF) não conta: manteria a contagem para sempre.
- 🤖 A caixa não bloqueia a tela nem toma o foco do curso.

## Documentação de código
- Cabeçalho e docstrings de `src/utils/heartbeat.js`; comentários de "porquê" em `src/App.jsx`, `src/scorm/isolatedRuntime.js`, `src/utils/scormIsolation.js` e nos testes · exceções: nenhuma.

## Estruturas de dados
- Mensagem da ponte SCORM `iaclube-scorm-v1`, novo `type: 'activity'` · Chaves: `protocol`, `type`, `documentId`, `channel`, `scope` (só no gateway) · Origem única do protocolo: `src/utils/scormIsolation.js`.

## Bateria de testes (um item por linha do checklist)

Sonda fora do repositório (`scratchpad/b14f4/probe.mjs` e `run.py`): App e player isolado reais, compilados dos fixtures, em duas origens loopback, Edge sem janela, relógio do Playwright, API fictícia do fixture (os batimentos são os pedidos registrados nela).

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | 10 min sem atividade: aviso, batimento para, curso aberto, sessão não cai; atividade ou botão retomam | passou | `python run.py` → nos dois modos: sem aviso aos 9 min; aviso aos 10 min; 10 batimentos e nenhum a mais em 10 min; curso no mesmo ponto, token mantido, zero `/auth/logout`; "Continuar" (só o evento de clique) e cada atividade tiram o aviso e o batimento volta; sair parado encerra uma vez |
| 2 | Mouse, teclado, rolagem no curso e vídeo tocando mantêm a contagem, nos dois modos, inclusive em quadros criados depois | passou | mesma sonda → mouse e teclado reais, rolagem real, roda e toque por evento disparado, sempre com o documento do LMS sem receber nada; quadro `srcdoc` criado após a abertura; vídeo (arquivo só de áudio) tocando 27 min de relógio sem aviso; pausado, o aviso aparece. Pacote Rise publicado (`public/scorm/curso`), mesma origem: mouse e rolagem mantêm a contagem. 23 de 23 |
| 3 | `npm run lint` e `node --test tests/frontend/*.test.mjs` passam | passou | lint → 0 erros, 6 avisos (os mesmos de antes); Node → 355/355 em duas rodadas seguidas. Numa rodada `catalogStates.test.mjs` falhou após 37 s (porta do Vite em disputa) e passou isolado (4/4): oscilação já registrada |

Fumaça: navegador `loginPage` 16, `courseCode` 10, `adminAccess` 1, `scormIsolation` 12, `scormGateway` 10, `appHistory` 6, `switchEvent` 1, `trackExit` 5, `journeyScreen` 21, `courseDetail` 13, todos passaram; `vite build` para fora do repositório ok, com `api.iaclube.help` e sem `127.0.0.1:8000`.

## Pendências / dúvidas
1. **Vídeo de outro site embutido no curso (YouTube, Vimeo) não é visto**, nem o mouse sobre ele: quem só assistir por mais de 10 min recebe o aviso. O navegador não deixa ler o quadro de outra origem.
2. **Narração do iSpring não conferida:** o pacote iSpring local não tem mídia. Áudio que o player crie sem colocar na página (`new Audio()`) não seria visto.
3. Cada retomada depois do aviso pode somar até 30 s a mais: o servidor credita até 90 s no primeiro batimento, enviado 60 s após a volta. Mesma causa da pendência 2 da Fase 02 (falta um sinal de retomada no backend).
4. Toque em celular não testado em aparelho.
5. **Ordem de publicação (modo isolado):** publicar o player antes ou junto do LMS. LMS novo com player antigo mostra o aviso a quem está ativo dentro do curso. O `.env.production` não define origem de player nem gateway, então hoje vale o modo de mesma origem.

Handoff: falta upload manual de `dist/assets/` e `dist/index.html` (e a publicação do player isolado, onde houver), junto com as Fases 02 e 03. VPS: ver Bloco X. Nada commitado.
