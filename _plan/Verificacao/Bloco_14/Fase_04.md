# Verificação · Bloco 14 · Fase 04

Veredito: APROVADO COM RESSALVAS
Contagem: OK 12 · FALHA 1 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 0

Os três critérios de aceite passam. A FALHA é de uma estimativa do Retorno (pendência 3), não de critério.

Sonda própria, fora do repositório: App real (`index.html` + `main.jsx`) em Vite nas portas 5196 e 5197 (encerrado depois), Edge headless, relógio do Playwright, API fictícia por interceptação, nos dois modos de player (mesma origem e isolado). O processo que já estava na porta 8000 não foi tocado.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: aviso após 10 min, batimento para, curso aberto, sessão não cai; atividade ou botão retomam | OK | Nos dois modos: sem aviso aos ~9 min; aviso aos 10 min; 10 batimentos e nenhum a mais em 20 min; mesmo iframe e mesmo estado no curso; token mantido, sem `/auth/logout` nem `/finish`; "Continuar" por mouse, Enter e toque tira o aviso e o batimento volta. Sair parado encerra uma vez |
| 2 | Critério 2: mouse, teclado, rolagem no curso e vídeo tocando mantêm a contagem, nos dois modos, inclusive em quadros criados depois | OK | Sonda: mouse, teclado, roda e toque dentro do curso; quadro aninhado criado após a abertura e quadro que navegou; mouse a cada 8 min por 48 min sem aviso; vídeo (arquivo só de áudio) tocando 30 min sem aviso, pausado gera aviso. Pacotes publicados `curso` (Rise) e `teste2` (iSpring) parados chegam ao aviso e o mouse retoma, nos dois modos. 54/54 sintéticos e 8/8 nos pacotes |
| 3 | Critério 3: lint e testes do frontend passam | OK | `npm run lint`: 0 erros, 6 avisos; `node --test tests/frontend/*.test.mjs`: 355/355 |
| 4 | Premissas: limite em constante de `heartbeat.js`; a contagem para quando o aviso aparece; sem logout | OK | `src/utils/heartbeat.js:10` (`IDLE_LIMIT_MS`), `armIdleTimer` chama `pause()`; `src/App.jsx` não chama logout no `idle` |
| 5 | Player isolado avisa pela ponte, no máximo a cada 5 s; a ponte confere origem, fonte, canal, documento e escopo | OK | `isolatedRuntime.js` (`ACTIVITY_REPORT_MS`), `scormIsolation.js:113-119`; `scormIsolation.test.mjs` e `scormGateway.browser.mjs` passam |
| 6 | Caixa do aviso: eventos sobre ela não contam, vídeo mudo em laço não conta, não bloqueia a tela | OK | Sonda: botão por cima do curso, curso interativo fora da caixa; vídeo mudo em laço não tira o aviso; `heartbeat.js` (`onInput`, `onPlayback`) |
| 7 | Testes citados (+9, +1, asserção no gateway) e documentação de código | OK | `heartbeat.test.mjs`, `scormIsolation.test.mjs`, `scormGateway.browser.mjs`; cabeçalho e docstrings em `heartbeat.js`, comentários nos demais |
| 8 | Fumaça de navegador | OK | `loginPage` 16, `courseCode` 10, `adminAccess` 1, `scormIsolation` 12, `scormGateway` 10 (49/49); `trackExit` 5, `appHistory` 6, `switchEvent` 1, `courseDetail` 13, `journeyScreen` 21 |
| 9 | Build aponta para a API pública | OK | Build em pasta temporária, sem `public/`: contém `https://api.iaclube.help`, sem `127.0.0.1:8000` |
| 10 | Pendência 5: publicar o player antes ou junto do LMS; `.env.production` sem origem de player | OK | Sem a mensagem `activity` o LMS não vê o curso de outra origem; `.env.production` só tem `VITE_API_URL` |
| 11 | Escopo: não mexer em `public/scorm/` nem `backend/` | OK | `git status` sem `public/scorm`; arquivos de `backend/` com data anterior ao Retorno da Fase 01 |
| 12 | Curso na mesma origem: o app escuta o documento do curso | OK | `heartbeat.js` (`scan`), com o documento do LMS sem receber o evento; quadro de outra origem é ignorado sem erro |
| 13 | Pendência 3: "cada retomada depois do aviso pode somar até 30 s a mais" | FALHA | O teto é 90 s. `heartbeat.js` envia um batimento ao sair do curso ou esconder a aba logo após a retomada, e o servidor credita 90 s (rota real em SQLite, após 20 min parado: `segundos creditados: 90`). Sonda: voltar, mover o mouse e sair na hora envia 1 batimento |
| 14 | Vídeo de outro site embutido e narração do iSpring (pendências 1 e 2) | NÃO VERIFICÁVEL | Os pacotes locais não têm mídia nem vídeo embutido. Pelo código, quadro de outra origem não é visto |
| 15 | Toque em aparelho, Firefox, Safari e navegador com janela | NÃO VERIFICÁVEL | Só Edge headless; toque simulado |

## Falhas e lacunas
- Item 13: o tempo a mais por retomada chega a 90 s, inclusive para quem volta só para sair do curso. Mesma causa da pendência 2 da Fase 02 (falta sinal de retomada no backend).
- Ressalva: vídeo de outro site (YouTube, Vimeo) assistido por mais de 10 min recebe o aviso e deixa de contar.
- Ressalva: rolagem feita pelo próprio curso, sem a pessoa, conta como atividade (medido com `scrollTop` por script). Um curso com rolagem automática não pararia; os dois pacotes testados param.

## Não verificado
- Itens 14 e 15.
- API real no navegador (o servidor do batimento não mudou nesta fase; `tests/test_study_time.py`: 14/14). VPS: ver Bloco X.
