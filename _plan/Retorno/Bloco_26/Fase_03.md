# Retorno · Bloco 26 · Fase 03

Status: implementada

## O que foi feito
- `src/components/CourseDetailModal.jsx` e `.css`: etiqueta "Cancelar inscrição" na linha do tipo e das horas (a linha existe mesmo sem os dois), por versão, só com `can_unenroll === true`; abre a confirmação por cima; ao fechá-la, o foco volta à etiqueta ou, se ela sumiu, ao "Ir para o curso".
- `src/components/CourseUnenrollConfirm.jsx` e `.css` (novos): segundo pop-up, conforme a referência `tnab-E3-ipskox`.
- `src/components/Modal.jsx` e `.css`: com dois pop-ups, só o de cima responde a Esc e Tab; a rolagem do fundo só volta quando o último sai (sem isso, o Voltar do navegador com a confirmação aberta a deixaria travada). Opções novas `className`, `role`, `describedBy` e `closeDisabled`. Sem elas, o pop-up sai como antes.
- `src/utils/modalStack.js` (novo): pilha dos pop-ups. `src/utils/unenroll.js` (novo): o `DELETE`, com as mensagens de `serverErrors.js`.
- `src/pages/Dashboard.jsx`: `unenrollCourse` recarrega a lista de cursos, descarta o progresso do curso e pede de novo jornada, última trilha e tempo de estudo.
- `src/pages/TrackDetail.jsx`: repassa `onUnenroll`. `src/components/CourseDetailPopup.jsx`: só o cabeçalho (o repasse já existia pelos demais `props`).
- `tests/frontend/unenroll.test.mjs` e `unenroll.browser.mjs` (novos); `fixtures/course-detail.jsx` ganhou o modo `?cancelar=1`.

Decisão além do texto da fase: a etiqueta também some quando o progresso do curso diz `completed`. A lista de cursos (de onde vem `can_unenroll`) não é pedida de novo na volta do player, e sem isso um curso recém-concluído ainda ofereceria o cancelamento.

## Documentação de código
- Cabeçalhos e docstrings nos arquivos novos e nos trechos alterados de `CourseDetailModal.jsx`, `Modal.jsx`, `TrackDetail.jsx`, `CourseDetailPopup.jsx` e `Dashboard.jsx` · exceções: nenhuma.

## Bateria de testes (um item por linha do checklist)

Navegador: Chrome no Linux, com o `playwright-core` já presente na máquina (cache de outra ferramenta, nada foi instalado no projeto), Vite próprio na porta 5199 (encerrado) e API fictícia da fixture.

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | Etiqueta só com `can_unenroll`, nos dois lugares | passou | `node --test tests/frontend/*.test.mjs` (casos `etiqueta: ...` para `CourseDetailModal` e `CourseDetailPopup`) → ok; `BROWSER_CHANNEL=chrome node tests/frontend/unenroll.browser.mjs <playwright> http://127.0.0.1:5199` → trilha e par: PASS |
| 2 | Textos, ordem, botões; só "Cancelar inscrição" chama a API | passou | caso `confirmação: textos, ordem, botões e nome acessível` → ok; navegador: "Manter", Esc, X e clique fora com zero `DELETE`; "Cancelar inscrição" com um `DELETE` por clique → PASS |
| 3 | Esc, X e clique fora fecham só a confirmação; `Modal` sozinho como antes | passou | `unenroll.browser.mjs` → PASS; casos `Modal sem as opções novas sai como antes` e `pilha: ...` → ok; 25 testes de navegador já existentes (pop-up do curso, comentários, janelas do admin, jornada, Início, trilha) → todos saíram com código 0 no Chrome |
| 4 | Depois de cancelar, pop-up, Início e jornada sem inscrição | passou | `unenroll.browser.mjs` → PASS na trilha, no Início (curso sai do destaque; `study-time` e `last-track` pedidos de novo) e na jornada (nova chamada; cartão some; pop-up aberto) |
| 5 | Testes, lint e build | passou | `node --test tests/frontend/*.test.mjs` → 734/734; `npm run lint` → 0 erros, 4 avisos que já existiam; `npm run build` → ok; `dist/` sem `127.0.0.1:8000` |

Cobertura "no navegador, em 1280 e 375 px, contra a referência": capturas da confirmação e do pop-up comparadas com o protótipo nas duas larguras; batem em disposição, medidas e cores.

Falha de API (mensagem dentro da confirmação, inscrição mantida) e "Cancelando…" com tudo travado: `unenroll.browser.mjs` → PASS.

## Pendências / dúvidas
- Não testado contra a API real: o `DELETE` foi exercido só com a fixture.
- Não testado em Edge. Os testes de navegador antigos fixam `msedge`; rodaram em cópias temporárias, fora do repositório, com o canal trocado para `chrome`.
- Na "Minha jornada", depois de cancelar, a tela é remontada: filtro, busca e página voltam ao padrão. Manter exigiria mexer em `src/pages/Journey.jsx`, fora do escopo.
- Se a rede cair depois de a API já ter cancelado, a nova tentativa mostra "Você não tem inscrição ativa neste curso." e as listas só se acertam ao recarregar a página.
- A lista de cursos não é recarregada na volta do player (anterior a esta fase). A etiqueta está coberta pela decisão acima; outros usos de `can_unenroll` teriam o mesmo atraso.
- Publicação: upload manual do frontend, depois da Fase 02 publicada. Commit ou build local não publicam.
