# Verificação · Bloco 23 · Fase 07

Veredito: APROVADO COM RESSALVAS
Contagem: OK 14 · FALHA 2 (nenhuma em critério de aceite) · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 0

Os 5 critérios de aceite passam. As ressalvas são o `Esc` numa dica "i", que descarta o formulário do evento, um caso em que a ficha de evento arquivado não mostra o selo, e o que não dá para testar aqui (Edge, API real).

Navegador: cópias dos `*.browser.mjs` no scratchpad, com `msedge` trocado por `chrome`, e um roteiro próprio, sobre um Vite na porta 5199 (5173 e 8000 estavam livres), encerrado ao fim. Só APIs fictícias das fixtures.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: criar, editar, enviar imagem, convidar, remover convite e arquivar chamam as mesmas rotas | OK | mesmos método, caminho e chaves do corpo que em `HEAD`: `AdminPage.jsx:869-933`, `EventWindow.jsx:54,63`; `adminEventos.browser.mjs` 8 PASS (`POST`/`PUT`/`DELETE /events`, `/logo`, `/icon`, `/footer-logos`, `/emails`) |
| 2 | Critério 2: a pré-visualização muda com nome e cores, sem salvar | OK | `EventFormWindow.jsx:24-47`; no Chrome, criando e editando: nome novo, topo `rgb(255,0,0)`, botão `rgb(0,255,0)`, 0 escritas |
| 3 | Critério 3: quem não é mestre não vê SVG anunciado como aceito | OK | `EventImageField.jsx:96,132,139`; no Chrome, delegado e admin de evento: sem SVG no texto, nas dicas e no `accept` dos 3 campos de arquivo; o mestre vê |
| 4 | Critério 4: administrador de evento não vê criar nem arquivar (teste) | OK | `EventosTab.jsx:34,46`, `EventWindow.jsx:156`; teste em `adminEventos.component.test.mjs` passa; no Chrome: sem `+ Novo`, `+ Criar evento`, `Arquivar evento` e `Visualizar ambiente`, com o lápis só no evento dele |
| 5 | Critério 5: testes defasados revisados, testes, lint e build | OK | `node --test tests/frontend/*.test.mjs` 581/581; `npm run lint` 0 erros, 6 avisos; build (saída no scratchpad) ok, sem `127.0.0.1:8000`; `adminEventos`, `adminRoles` (14 PASS), `adminAccess`, `courseCode`, `switchEvent`, `adminHome`, `adminHeader`, `adminAlunos`, `adminTrilhas`, `search`, `follow`, `appHistory` com saída 0 |
| 6 | Cartões com faixa nas cores do evento, números e selo `Arquivado`; formulário com pré-visualização | OK | `EventosTab.jsx:14-17,58-74`; capturas em 1280 px |
| 7 | Ficha em janela: números, convites, participantes, atividades, `Visualizar ambiente`, `Arquivar evento` com `EXCLUIR`, sem `Restaurar` | OK | `EventWindow.jsx:155-265`; o navegador recusa vazio, `excluir` e `EXCLUIR ` |
| 8 | Campos de antes no formulário, `*` só em nome e cores, `Informe o nome do evento`; sem descrição, código, calendário ou bloco de Header | OK | `EventFormWindow.jsx:169-230`, `eventRules.js:36`; sem nome, 0 escritas; glossário EVT-01 a EVT-17 conferido, nada sumiu |
| 9 | Ficha e cartão ganham o selo `Arquivado` quando o evento está arquivado | FALHA | no cartão, sim; na ficha o selo fica dentro de `covered &&` (`EventWindow.jsx:149-150`). Conta admin de evento + consulta, abrindo evento arquivado de outro: renderizado sem o selo. Premissa, não critério |
| 10 | Dica "i" dentro do formulário fecha com `Esc` sem perder o que foi digitado | FALHA | no Chrome, na edição: nome digitado, foco em `Sobre: Logo completa`, `Esc`: o formulário some e volta a ficha. Na criação, `onClose` fecha a janela (`Modal.jsx` ouve `Esc` no `document`). Declarado no Retorno |
| 11 | As escritas de evento mostram a recusa da API; saiu `linkSubmitLabel`; `+ Novo > Evento` abre `Criar evento` | OK | `AdminPage.jsx:868-933`; nenhum outro uso da propriedade em `src/`; `adminHome.browser.mjs` PASS |
| 12 | Mudanças declaradas: cores do tema como padrão, link só em `Salvar evento`, `Limpar` também na edição, arquivado só leitura, consulta sem convites nem escrita, admin + consulta só nomes | OK | `eventRules.js:21-33`; `theme.js:2-3`; o `evClear` do protótipo v2 também esvazia na edição; testes de componente e `adminRoles.browser.mjs` |
| 13 | Falha antiga da API: evento sem endereço colide com outro sem endereço | OK | `backend/routes/events.py:272-277` compara `slug == None`; `HEAD` já mandava `slug` vazio. Visto no código, não executado |
| 14 | Escopo e CSS: `backend/`, `public/` e telas do aluno não mudaram; CSS sob `.adm` | OK | `git status` sem mudança nesses caminhos; arquivos alterados depois do veredito da Fase 06 estão no escopo; `admin.css:1340-1575` todo sob `.adm` |
| 15 | Documentação de código | OK | cabeçalho nos quatro arquivos novos e docstring nos componentes e funções exportados |
| 16 | Sem rolagem lateral em 1280, 500 e 375 px | OK | `adminEventos.browser.mjs` PASS; capturas conferidas |
| 17 | Testes de navegador no Edge | NÃO VERIFICÁVEL | não há Edge nesta máquina; rodados em Chrome |
| 18 | Contra a API real, com envio real de imagem | NÃO VERIFICÁVEL | só fixtures; o envio grava em FTP ou em pasta local conforme a configuração da API, não exercitado |

## Falhas e lacunas
- `Esc` numa dica "i" do formulário de evento descarta o que foi digitado. Antes desta fase o formulário não era janela e o `Esc` só fechava a dica.
- A ficha de evento arquivado fora do alcance de escrita (conta admin de evento + consulta) não mostra `Arquivado`.
- Nenhuma falha em critério de aceite.

## Não verificado
- Edge (linha 17).
- API real e envio de imagem (linha 18).
