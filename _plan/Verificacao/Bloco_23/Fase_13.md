# Verificação · Bloco 23 · Fase 13

Veredito: APROVADO COM RESSALVAS
Contagem: OK 16 · FALHA 0 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 3

Os 4 critérios passam. Ressalvas: os campos obrigatórios valem também na edição (nos JSONs da raiz, C4 e E4 não têm curso e J6 não tem perfil: não dá nem para renomear sem completar), e o envio ao FTP real e o Edge não foram testados.

Verificação no Linux e no Chrome. Além das fixtures, o fluxo foi repetido pela tela de login contra a API real (porta 8765, SQLite sintético no scratchpad, imagens em pasta do scratchpad) com Vite na 5173; as portas estavam livres e tudo o que foi iniciado foi encerrado. Os `*.browser.mjs` rodaram em cópias com `msedge` trocado por `chrome`.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: criar, editar, reordenar e arquivar persistem ao recarregar | OK | API real, mestre e delegado: `POST /tracks` 200, `POST .../image` 200, `PUT` `{"name","courses":["C2","C1"]}` 200, `DELETE` 200; após cada `reload`, área, ordem, nome e imagem se mantêm e a trilha apagada some. `adminTrilhas.browser.mjs` PASS |
| 2 | Critério 2: consulta e admin de evento não veem `+ Nova trilha`, editar nem apagar (teste) | OK | `TrilhasTab.jsx:144,190-191`, `TrackWindow.jsx:77,86`; `adminTrilhas.component.test.mjs` 14/14; API real: consulta com 0 botões de criar, editar, apagar ou publicar; admin de evento sem o item `Trilhas`; `PermissionTests` (403/401) passa |
| 3 | Critério 3: `Apagar` só libera com `EXCLUIR` | OK | `TrackWindow.jsx:66,164`; API real: desligado com vazio, `excluir`, `EXCLUI` e `EXCLUIR ` com espaço; `Enter` com texto parcial não envia `DELETE` |
| 4 | Critério 4: testes revistos; `node --test`, lint e build passam | OK | `node --test tests/frontend/*.test.mjs` 607/607; `npm run lint` 0 erros, 5 avisos; `npm run build` (saída no scratchpad) `exit=0`, com `api.iaclube.help` e sem `127.0.0.1:8000` |
| 5 | Backend e navegador citados no relatório | OK | `unittest discover -s tests` → `Ran 775 tests`, `OK`; `test_track_admin.py` 19/19; 15 `*.browser.mjs` (admin*, course*, switchEvent) `exit=0` |
| 6 | Janela com nome, área, perfis, relação, descrição, imagem, cursos em ordem e pré-visualização; sem campo `Arquivos`; `Código` só na nova | OK | `TrackFormWindow.jsx`; capturas em 1280 e 375 px; o teste de componente confere um único `type="file"` |
| 7 | Campos obrigatórios avisam com o texto pedido e não enviam | OK | `trackRules.js:150`; `adminTrilhas.browser.mjs` confere as quatro mensagens sem nenhuma escrita |
| 8 | `PUT` leva só o que mudou e não apaga tema, competências, previstos nem curso oculto | OK | `trackRules.js:130`; API real: renomear `T1` envia só `name`; no banco continuam tema, competência, curso previsto e o curso inativo na posição 2 |
| 9 | Imagem: mesmo envio dos eventos, SVG só o mestre, grava em `tracks.image_url`; se só ela for recusada, a trilha fica e há aviso | OK | `routes/tracks.py:782`; `ImageUploadTests` (SVG, 404, 422, 502); API real: trocar só a imagem, `Remover`, e arquivo vazio gera `A trilha foi salva, mas a imagem não.` |
| 10 | A lista editável inclui trilha sem curso ativo | OK | `trackRules.js:77`; API real: `TV` aparece com `0 cursos` |
| 11 | `+ Novo` oferece `Trilha` a mestre e delegado fora de evento | OK | `adminHome.js:21`; teste de componente e `adminTrilhas.browser.mjs` |
| 12 | O Início e a busca releem as trilhas depois de gravar | OK | `AdminPage.jsx:822-848` (`saveTrack` e `archiveTrack` chamam `reloadHomeData`); só por leitura do código |
| 13 | `AdminPage.jsx` mantém CRLF; dock, `public/scorm/` e telas do aluno sem mudança | OK | 1120 de 1120 linhas com CRLF; `git status` sem `AdminDock*`, `adminDock.js`, `public/`; no backend, a fase mexe no envio da imagem |
| 14 | `EventImageField` serve à trilha sem mudar o do evento | OK | `onPickFile` é opcional e o evento segue com `onUploadFile`; `adminEventos.browser.mjs` `exit=0` |
| 15 | Sem rolagem horizontal em 1280, 500 e 375 px | OK | `adminTrilhas.browser.mjs` PASS |
| 16 | Documentação de código | OK | cabeçalho nos arquivos novos; docstring nos componentes, regras e na rota nova |
| 17 | Envio ao FTP real | NÃO VERIFICÁVEL | só a pasta local e o teste com falha simulada; o FTP padrão é o de produção |
| 18 | Edge | NÃO VERIFICÁVEL | não há Edge nesta máquina |
| 19 | Campos obrigatórios também na edição (a premissa os cita para `Nova trilha`) | NÃO PEDIDO | declarado (P1); o protótipo aplica a mesma regra nas duas. API real: trilha sem perfil ou sem área não salva nem a troca de nome |
| 20 | Lista lida de `GET /catalog/export`, não de `/catalog/export/trails` | NÃO PEDIDO | declarado; `catalog_contract.py` monta `trails` com o mesmo filtro nas duas rotas, e a janela precisa de `areas` |
| 21 | Refatorações: `PencilIcon` (janelas de curso e evento), `suggestCode` em `courseRules.js`, `Enter` no `AdminPick` | NÃO PEDIDO | declarado; os testes de navegador das janelas afetadas passam |

## Falhas e lacunas
- Nenhuma falha em critério de aceite.
- Trilhas que hoje não salvam sem completar, segundo `trails.json` e `areas.json`: `C4` e `E4` (só cursos previstos; exigiriam pôr um curso para mudar nome, descrição ou imagem) e `J6` (sem perfil). Falta o dono decidir se a edição exige os campos.
- Recriar trilha com o nome de uma apagada: o código sugerido é o da apagada, a API responde 409 (mensagem correta) e `Gerar código` repete a mesma sugestão; só digitando outro. Os códigos arquivados não chegam à tela.
- Inscritos, concluintes e barra de progresso da trilha (cartão e ficha do desenho) ficaram de fora e não achei fase que os cubra (a Fase 14 trata só do curso). `Adicionar em lote` é da Fase 15.
- O número de trilhas do Início e a busca omitem trilha sem curso ativo (P5 do Retorno).
- A recusa aparece no rodapé, que fica no fim da rolagem da janela (em 1280x900 aparece cortado até rolar). É o `Modal` compartilhado, não algo desta fase.

## Não verificado
- FTP real (linha 17) e Edge (linha 18).
