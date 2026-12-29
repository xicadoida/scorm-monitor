# Retorno · Bloco 23 · Fase 20

Status: implementada

## O que foi feito
- `src/utils/roles.js`: aba nova `regras`, só para o administrador mestre e o delegado.
- `src/components/admin/adminNav.js`: grupo `Automação` com o item `Regras automáticas`, depois de `Acompanhamento`.
- `src/pages/AdminPage.jsx`: import, roteamento da aba (passa `API_URL` e `events`) e o comentário da lista de abas. CRLF mantido.
- `src/pages/admin/RegrasTab.jsx` (novo): nota, aviso de que o disparo automático não está ativo, cartão do IAClube, um cartão por evento ativo (faixa na cor secundária) e o e-mail da regra escolhida ao lado.
- `src/components/admin/RuleLayer.jsx` (novo): linhas de uma camada, com liga/desliga e selo `Texto próprio`.
- `src/components/admin/RuleEmail.jsx` (novo): selo da camada, assunto, remetente, prévia do servidor em `iframe` (`sandbox=""`), ajuda das cores e, ao editar, campos, variáveis, `Restaurar o padrão`, `Enviar teste para mim` e `Salvar`.
- `src/components/admin/emailRules.js` (novo): variáveis por camada, inserção no cursor, recusa da API junto do campo e chamadas de `/email-rules`.
- `src/components/admin/admin.css`: estilos `.adm-rule*`, texto de 15 px para cima na tela e uma coluna até 1100 px.
- Testes: `adminRegras.component.test.mjs` e `adminRegras.browser.mjs` (novos). Atualizados `roles.test.mjs`, `adminShell.test.mjs`, `adminHeader.browser.mjs` (grupo novo; o clique "fora" passou para o canto do título, porque o menu aberto agora cobre o meio dele), `adminRoles.browser.mjs` e `fixtures/admin-roles.jsx` (imitação de `/email-rules`).
- `_plan/Implementacao/Bloco_23/roteiro_de_teste.md`: seção `Regras automáticas` e linhas sobre `Automação` nos cargos e no celular.

## Documentação de código
- Cabeçalho e JSDoc em `RegrasTab.jsx`, `RuleLayer.jsx`, `RuleEmail.jsx` e `emailRules.js`; comentários de porquê em `roles.js`, `admin.css`, na fixture e nos testes. Exceções: nenhuma.

## Estruturas de dados
- Nenhuma gravada nova. A tela usa as respostas da Fase 17 (`GET /email-rules`: `platform` e `events[].rules`, cada regra com `rule`, `name`, `description`, `enabled`, `custom`, `fields`). Textos padrão, liga/desliga e montagem do e-mail continuam com origem única na API.
- Aba nova em `panelAccess().tabs`: `regras`.

## Bateria de testes

Navegador: cópias dos testes com `channel: 'chrome'` (não há Edge nesta máquina), num Vite temporário. API real: banco SQLite temporário, envio de e-mail trocado por registro em arquivo, script fora do repositório.

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | Só mestre e delegado veem `Automação` e a aba | passou | `node --test tests/frontend/*.test.mjs` → teste de `roles` "só o mestre e o delegado" passa; `adminRegras.browser.mjs` → PASS para delegado e mestre; administrador de evento, consulta e os dois acumulados sem o grupo. O painel não tem endereço por aba: a aba fora de `access.tabs` cai na primeira permitida |
| 2 | Cartão do IAClube e um por evento ativo, liga/desliga por linha, desligadas, aviso | passou | API real → camadas `Regras do IAClube`, `Arctel`, `Semana da Saúde` (o evento inativo não veio); seis `false`; faixas nas cores secundárias; ligar só a da Arctel e recarregar → só ela ligada. Aviso conferido em `adminRegras.component.test.mjs` e no navegador |
| 3 | Salvar muda só aquele evento; restaurar; variáveis da camada | passou | API real → selo `Texto próprio` Arctel 1, Saúde 0; e-mail de teste da Arctel com "Título só da Arctel", o da Saúde com "O convite continua valendo"; restaurar → padrão e sem selo; `{trilha}` recusada junto do rodapé. Variáveis por camada nos testes Node e no navegador |
| 4 | Prévia pela rota do servidor, `iframe` com `sandbox`, muda sem salvar | passou | `adminRegras.browser.mjs` → `sandbox=""`, título muda sem nenhum `PUT`; API real → a prévia mostra o título digitado antes de `Salvar` |
| 5 | Testes revisados; Node, lint e build | passou | `node --test tests/frontend/*.test.mjs` → 642 ok, 0 falhas; `npm run lint` → 0 erros, 5 avisos que já existiam; `npm run build` → ok, sem `127.0.0.1:80*` no bundle |

Fumaça extra: `adminRegras`, `adminRoles`, `adminHeader`, `adminAccess`, `adminAlunos`, `adminEventos`, `adminFrequencia`, `adminHome`, `adminTrilhas`, `adminTurmas` e `courseCode` (`.browser.mjs`) passaram no Chrome; `python -m unittest discover -s tests -p test_email_rules.py` → 30 ok (backend não foi alterado). Capturas em 1280, 1100 e 375 px sem rolagem lateral.

## Pendências / dúvidas
- Não testado: Edge e o envio de e-mail por provedor de verdade.
- Trocar de regra ou de aba sem salvar descarta o que foi digitado, sem perguntar (como no desenho). Está no roteiro.
- `Enviar teste para mim` manda o texto salvo, porque a rota não aceita rascunho; a tela avisa quando há mudança não salva.
- Pedido do plano mantido como está, mas para o dono olhar: a nota "como na prévia" diz que regras são ações que o sistema executa sozinho, logo acima do aviso de que o envio automático ainda não existe.
- Publicação: falta o envio manual de `dist/assets/` e `dist/index.html`. A tela depende das rotas da Fase 17 no ar (VPS: ver Bloco X).
