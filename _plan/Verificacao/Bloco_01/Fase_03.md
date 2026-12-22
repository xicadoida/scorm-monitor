# Verificação · Bloco 01 · Fase 03

Veredito: APROVADO COM RESSALVAS
Contagem: OK 9 · FALHA 0 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 0

Verificação feita em contexto isolado (só `Implementacao`, `Retorno` e código).

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Evento ativo com endereço mostra "Visualizar ambiente" na lista e na edição | OK | `AdminPage.jsx` diff: `renderViewEventAction(ev)` na linha da lista (após "Editar evento") e no topo de "Configurações de ..." (usa `events.find`, evento gravado). Rodei `switchEvent.browser.mjs` (Vite :5197 + Edge): 1 botão na lista, 2 após "Editar evento", texto "alterações não salvas não aparecem" presente → `PASS` |
| 2 | Clique leva ao dashboard do evento, com cores e logo gravadas, sem nova senha | OK | Mesmo teste: com nome alterado e não salvo no formulário, o clique dá `accessToken='tok-test'`, `event.name='Evento Teste'`, `pathname='/test'`, `--lms-navy='#123456'`, seletor em `test`, 1ª imagem com `src` `data:image/gif` (logo), sem tela de login. Código: `App.jsx` `onViewEvent` chama `switchEnvironment(event.slug)` e só depois `setCurrentPage("dashboard")` |
| 3 | Evento sem endereço, inativo ou arquivado não oferece o botão e mostra o motivo | OK | `viewEventBlockReason` (`AdminPage.jsx`); teste de navegador: linhas Inativo, Sem endereço e Arquivado com 0 botões e textos "Visualizar indisponível: evento inativo / defina o endereço público para visualizar / evento arquivado" |
| 4 | Do dashboard do evento, "Painel admin" abre o painel e o seletor volta à padrão | OK | Teste de navegador, em `/test`: "Painel admin" abre "Painel Administrativo", "← Voltar ao painel" volta, seletor `''` → "Curso padrão" e `pathname='/'` |
| 5a | `npm run lint` | OK | `0 errors, 7 warnings` (4 em `App.jsx`, 3 em `AdminPage.jsx`, todos `react-hooks/exhaustive-deps`; mesmo número da Fase 02) |
| 5b | `npm run build` | OK | `built in 789ms`; `127.0.0.1:8000` ausente de `dist/assets/*.js`; `api.iaclube.help` presente em `app-*.js` |
| 5c | Diff só no escopo permitido | OK | `git status`: `public/scorm/` e `LoginPage.jsx` sem mudança; `backend/` só com arquivos da Fase 01. `git diff src/pages/AdminPage.jsx` (+67/-1): import, assinatura, 2 estados, helpers e botões da seção de eventos, sem ruído de fim de linha (linhas novas em CRLF como o arquivo). `App.jsx` só ganha `onViewEvent` nesta fase |
| 6 | Afirmação: reaproveita a troca da Fase 02, sem nova chamada à rota nem lógica de sessão; regra única de elegibilidade | OK | `onViewEvent` usa `switchEnvironment` existente (`App.jsx`); `viewEventBlockReason` usa `buildEnvironmentOptions` (`switchEvent.js`, sem alteração nesta fase) |
| 7 | Afirmação: falha da troca mostra alerta e mantém o admin no painel | OK | Teste de navegador (`failNextSwitch`): `role="alert"` "Ambiente nao encontrado", `accessToken='tok-padrao'`, `pathname='/'`, painel mantido. `node --test tests/frontend/*.test.mjs` → `pass 37, fail 0` |
| 8 | Evento `test` real do banco local e integração com API real | NÃO VERIFICÁVEL | Teste usa `fetch` fictício; API não foi subida. A rota `/auth/switch-event` (Fase 01) segue sem deploy na VPS |
| 9 | Janela em que o botão da edição usa a versão anterior do evento durante `loadData` após salvar | NÃO VERIFICÁVEL | Pendência já admitida no Retorno; ramo não exercitado por teste (a lista `events` só é lida no render, sem prova da janela) |
| 10 | Documentação de código | OK | JSDoc em `AdminPage` e `viewEventBlockReason`; comentários de "porquê" em `renderViewEventAction` e no `onViewEvent`; `viewEnvironment` sem docstring, exceção declarada no Retorno |

## Falhas e lacunas
- Nenhuma falha.
- `Dashboard.jsx` tem diff da Fase 02 (incluindo ruído de CRLF já registrado lá); não mudou por conta desta fase conforme o Retorno, mas o diff do git mistura as duas fases e não permite separar.
- Resíduo local: `dist/scorm/mat1` e `dist/scorm/teste2` ficaram como pastas vazias (o sistema recusou apagar: "Device or resource busy"). `dist/` é ignorado pelo git; `public/scorm/` intacto (sem mudança no `git status`).

## Não verificado
- Integração real (itens 8 e 9).
- Publicação: nada foi publicado. Falta deploy da Fase 01 na VPS (reinício da API, sem migração) e upload manual do frontend (`dist/assets/` e `dist/index.html`) para a Fase 03 funcionar em produção.
- Vite iniciado por mim na porta 5197 foi encerrado (porta sem LISTEN ao final).
