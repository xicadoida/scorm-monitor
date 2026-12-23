# Bloco 08 · Fase 07: Correção do histórico ao sair e testes defasados

Status: pendente

## Pedido
1. Depois de abrir um curso a partir de uma trilha e clicar em "Sair" no cabeçalho do curso, o próximo login na mesma aba abre direto naquela trilha, mesmo com outra conta. O login tem de começar na tela inicial de sempre.
2. Pedido do dono: verificar se o banco de testes está obsoleto e acusando falha sem defeito. A re-verificação do Bloco 03 Fase 03 confirmou que alguns testes estão defasados; atualizá-los.

## Premissas
- Causa do item 1: `logout()` em `src/App.jsx` não limpa a entrada de histórico; a saída pela barra principal (`src/pages/Dashboard.jsx`) limpa. Deixar a limpeza valer para qualquer saída (inclusive sessão expirada), num ponto só, sem quebrar o botão Voltar já existente.
- Testes defasados: `tests/frontend/courseCode.browser.mjs` (procura "Inscrever" no lugar antigo das homes), `tests/frontend/scormIsolation.browser.mjs` e `tests/frontend/scormGateway.browser.mjs` (mesma causa, botão "Acessar"), e `tools/run_regressions.py` (espera 6 cenários no `loginPage`, hoje são 16).
- 🤖 Nos testes, atualizar só o caminho de clique e a contagem esperada. Nenhuma asserção sobre o produto é afrouxada ou removida. Se um teste atualizado acusar defeito real, registrar no relatório.
- A exigência de Python 3.12 do `run_regressions.py` não muda; rodar os testes de navegador direto se o script não rodar nesta máquina.
- Não usar nem parar os servidores do dono (portas 5173 e 8000).

## Depende de
- Bloco 08 Fases 04 e 05.

## Escopo
- Pode mexer: `src/App.jsx`, `src/pages/Dashboard.jsx` (só a limpeza de histórico na saída), `src/utils/appHistory.js`, `tests/frontend/`, `tools/run_regressions.py` (só a contagem).
- Não mexer: `backend/`, `public/scorm/`, demais telas.

## Cobertura de testes (obrigatória)
- Um teste que falha sem a correção: sair de dentro do curso aberto pela trilha e entrar de novo começa na tela inicial.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Sair pelo cabeçalho do curso (ou por sessão expirada) e logar de novo, com a mesma ou outra conta, abre a tela inicial, não a trilha.
- [ ] 2. O botão Voltar do navegador continua como no Bloco 03 e no Bloco 08 Fase 04.
- [ ] 3. `courseCode`, `scormIsolation` e `scormGateway` (`*.browser.mjs`) passam, sem asserção de produto removida; `run_regressions.py` espera a contagem atual do `loginPage`.
- [ ] 4. `node --test tests/frontend/*.test.mjs`, `npm run lint` e `npm run build` passam.

## Handoff de deploy
Só frontend: entra no mesmo upload manual das Fases 04 a 06.
