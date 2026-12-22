# Bloco 03 · Fase 03: Frontend, botão Voltar do navegador dentro da plataforma

Status: pendente

## Pedido
Hoje a plataforma não registra histórico do navegador: ao apertar Voltar dentro de um curso, a pessoa pode sair do site (por exemplo, voltar para o Google). Faça o botão Voltar do navegador levar à tela anterior **da plataforma**: do curso para a lista de cursos, e do painel admin ou do relatório para a tela de cursos.

## Premissas
- O app muda de tela só por estado (`currentPage`) e nunca cria entradas no histórico; só usa `replaceState` em dois pontos (limpar `?curso=` e tokens da URL). A arquitetura continua assim: **sem biblioteca de rotas e sem trocar o endereço de cada tela.** A solução é mínima: ao entrar numa tela interna, registrar uma entrada de histórico no **mesmo endereço**, e tratar o evento `popstate`.
- Telas internas que ganham a entrada: curso (`player`), painel admin (`admin`) e relatório (`report`). Dashboard, login e cadastro não criam entradas.
- Ao entrar numa tela interna: `history.pushState({ lms: "<tela>" }, "")`. Ao receber `popstate` estando numa tela interna: voltar ao dashboard, pelo mesmo caminho do cabeçalho (`currentPage` = "dashboard"), sem recarregar a página.
- **Sair da tela pela interface** (cabeçalho, botão Voltar do painel) também precisa deixar o histórico em ordem: se a tela foi aberta por `pushState` e a pessoa sai pelo app, chamar `history.back()` uma vez (ou trocar a entrada por `replaceState`), para o primeiro Voltar do navegador seguinte não parecer "não fazer nada". Escolher a técnica mais simples que passe nos testes abaixo.
- **Avançar:** se a pessoa avança até uma entrada antiga de curso/painel/relatório sem aquela tela estar aberta, o app **não** reabre o curso nem trava: permanece no dashboard.
- **Recarregar** numa tela interna não preserva a tela, como hoje (endereço igual ao do dashboard). Não é para mudar.
- **Dentro do pacote SCORM:** navegações dentro do iframe também entram no histórico do navegador, então o primeiro Voltar pode andar para trás dentro do próprio curso antes de voltar à plataforma. É comportamento do navegador e do pacote, e **fica como está**; registrar no Retorno como "comportamento conhecido".
- Esta fase **não** troca endereço (`/<slug>` do evento continua igual) e **não** impede sair do site pelo Voltar quando a pessoa já está na tela inicial da plataforma.
- A decisão ("o que fazer neste popstate") vai numa função pura em `src/utils/appHistory.js`, testada por Node. O comportamento de verdade é conferido no navegador pelo dono; se houver Edge e Playwright, acrescentar um teste de navegador no padrão de `tests/frontend/*.browser.mjs`, com API fictícia, senão registrar como "não verificável" e o motivo.

## Depende de
- Fase 02 (a navegação do player e as chaves de aba).

## Escopo
- Pode mexer: `src/App.jsx` (efeito de histórico e as chamadas de entrada/saída das telas internas), `src/utils/appHistory.js` (novo), `tests/frontend/appHistory.test.mjs` (novo) e, se o ambiente permitir, `tests/frontend/appHistory.browser.mjs` (novo).
- Não mexer: `backend/`, `src/scorm/`, `public/scorm/`, `src/pages/` (exceto se a chamada de "voltar" do painel exigir), os `replaceState` já existentes de limpeza de URL.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Abrir um curso cria uma entrada de histórico no mesmo endereço; `popstate` dentro do curso leva ao dashboard sem recarregar a página. Coberto por teste da função pura e, quando possível, por teste de navegador.
- [ ] 2. O mesmo vale para o painel admin e o relatório; dashboard, login e cadastro não criam entradas.
- [ ] 3. Sair do curso pelo cabeçalho e depois apertar Voltar não reabre o curso nem deixa um "Voltar que não faz nada": o histórico fica coerente. Coberto por teste da função pura.
- [ ] 4. Avançar para uma entrada antiga de curso, painel ou relatório não abre a tela e não trava a navegação.
- [ ] 5. Os `replaceState` existentes (`?curso=` e tokens) continuam funcionando, e o endereço de evento (`/<slug>`) não muda.
- [ ] 6. `npm run lint`, `npm run build` e `node --test tests/frontend/*.test.mjs` passam. A regressão `tools/run_regressions.py` passa se o ambiente tiver Edge e Playwright; senão fica registrada como não verificável, com o motivo.
