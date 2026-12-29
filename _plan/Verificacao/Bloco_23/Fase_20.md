# Verificação · Bloco 23 · Fase 20

Veredito: APROVADO COM RESSALVAS
Contagem: OK 12 · FALHA 0 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 0

Ambiente: Linux, Google Chrome (cópias dos testes com `channel: 'chrome'`). Além da fixture, a tela foi conferida contra a API real, com banco SQLite temporário, envio de e-mail trocado por registro em arquivo e Vite próprio (portas 8765 e 5198, encerrados ao final). Ressalva principal: a prévia do e-mail fica cortada na largura (ver "Falhas e lacunas").

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: só mestre e delegado veem `Automação` e a aba | OK | `src/utils/roles.js` (`managesRules`, filtro de `regras`); `src/pages/AdminPage.jsx:260` troca aba não permitida pela primeira (não há endereço por aba). Teste "Regras automáticas: só o mestre e o delegado" passa. API real: administrador de evento e consulta sem o menu e 403 em GET, PUT, preview, test e DELETE; delegado e mestre abrem a tela |
| 2 | Critério 2: cartão do IAClube e um por evento ativo, liga/desliga por linha, desligadas, aviso | OK | API real com eventos `Arctel`, `Saude`, um inativo e um arquivado: camadas `Regras do IAClube`, `Arctel`, `Saude`; faixas nas cores secundárias; 6 chaves `false`; ligar o convite da Arctel e recarregar deixa só ele ligado; aviso "O disparo automático ainda não está ativo" presente |
| 3 | Critério 3: salvar muda só aquele evento; restaurar; variáveis da camada | OK | API real: selo `Texto próprio` Arctel 1, Saude 0, IAClube 0; e-mail de teste da Arctel com o título novo e o da Saude com o padrão; restaurar volta o campo, a prévia e o teste ao padrão e mantém a regra ligada. Variáveis: evento `{nome} {curso} {evento} {dias}`, IAClube `{nome} {curso} {trilha} {dias}` |
| 4 | Critério 4: prévia pela rota do servidor, `iframe` com `sandbox`, muda sem salvar | OK | `src/components/admin/RuleEmail.jsx` (`POST .../preview`, atraso de 400 ms, `sandbox=""`). API real: o título digitado aparece na prévia e a única chamada de escrita foi `POST /convite_evento/preview`; clicar no link da prévia não navega nem abre aba |
| 5 | Critério 5: testes revisados; Node, lint e build | OK | `node --test tests/frontend/*.test.mjs`: 642 ok, 0 falhas; `npm run lint`: 0 erros, 5 avisos (`App.jsx` e `AdminPage.jsx`, `exhaustive-deps`); `vite build` (saída fora do repositório): ok, sem `127.0.0.1:80*` nem `localhost:80*`, com `https://api.iaclube.help` |
| 6 | Cartão do e-mail: título, selo, assunto, remetente, editar, restaurar com confirmação, teste e salvar | OK | API real: `Convite para o evento` com selo `Arctel`, `De: Arctel via IACLUBE LMS`; IAClube com `De: IACLUBE LMS`; prévia com as cores `#112233` e `#00AA55` do evento e o link de saída; `window.confirm` em `RuleEmail.jsx` (`restore`) |
| 7 | Recusa da API junto do campo | OK | API real: `{trilha}` no evento mostra "Variável não aceita nesta regra: {trilha}." no campo, `aria-invalid=true`, e salvar não grava; `{nada}` também é recusada |
| 8 | Duas colunas viram uma até 1100 px, texto de 15 px, sem rolagem lateral na página | OK | `adminRegras.browser.mjs`: PASS em 1280, 1100 e 375; API real em 375: sobra da página 0. Ver a ressalva da rolagem dentro da prévia |
| 9 | Arquivos citados existem e o escopo foi respeitado | OK | `find -newer Verificacao/Bloco_23/Fase_19.md`: só arquivos de `src/pages`, `src/components/admin`, `src/utils/roles.js`, `tests/frontend`, roteiro e retorno; nenhum em `backend/` ou `public/`. `AdminPage.jsx` com 1176 de 1176 linhas em CRLF |
| 10 | Documentação de código | OK | Cabeçalho e JSDoc em `RegrasTab.jsx`, `RuleLayer.jsx`, `RuleEmail.jsx` e `emailRules.js`; CSS novo todo escopado em `.adm` |
| 11 | Fumaça declarada: testes de navegador e `test_email_rules.py` | OK | `adminAccess`, `adminAlunos`, `adminEventos`, `adminFrequencia`, `adminHeader`, `adminHome`, `adminRegras`, `adminRoles`, `adminTrilhas`, `adminTurmas` e `courseCode`: exit 0 no Chrome; `unittest -p test_email_rules.py`: 30 ok |
| 12 | Roteiro de teste atualizado | OK | `_plan/Implementacao/Bloco_23/roteiro_de_teste.md`: seção `Regras automáticas`, `Automação` por cargo e a conferência no celular |
| 13 | Testes no Edge | NÃO VERIFICÁVEL | Não há Edge nesta máquina; os `*.browser.mjs` fixam `msedge` |
| 14 | E-mail de teste chegando por provedor de verdade | NÃO VERIFICÁVEL | O envio foi substituído por registro em arquivo para não mandar e-mail real |

## Falhas e lacunas
- Nenhuma falha nos critérios de aceite.
- **Prévia cortada na largura.** O e-mail do servidor tem tabela de 600 px que não encolhe (`backend/email_templates.py`, `render`, `width="600"` com `max-width:100%`), e o `iframe` é mais estreito. Largura do conteúdo/do quadro medida: 624/606 px em 1920, 624/526 em 1280, 624/562 em 700, 624/362 em 500 e 624/237 em 375; em 900 e 1100 cabe. Em 1280 some a margem direita e linhas longas podem cortar; em 375 o título e o texto aparecem cortados ("Vamos continuar", "Faz 7 dias que você não en"), só legíveis rolando dentro da prévia. A causa está no modelo da Fase 17 (pode afetar também o e-mail aberto no celular, não testado em cliente de e-mail); a tela desta fase não compensa.
- O teste de navegador não pega o corte porque a fixture `tests/frontend/fixtures/admin-roles.jsx` devolve um HTML simplificado, sem a tabela de 600 px.

## Não verificado
- Edge.
- Entrega de e-mail por provedor real e aparência em clientes de e-mail.
