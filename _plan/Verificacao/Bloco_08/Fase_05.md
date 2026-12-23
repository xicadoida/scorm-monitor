# Verificação · Bloco 08 · Fase 05

Veredito: APROVADO COM RESSALVAS
Contagem: OK 16 · FALHA 0 · NÃO VERIFICÁVEL 3 · NÃO PEDIDO 1

Data: 23/12/2026. Navegador: Edge sem janela (playwright-core do cache do npx), API fictícia. Rodados os scripts do repo (Vite próprio em `127.0.0.1:5241`) e um script próprio, na pasta temporária da sessão, sobre o build de produção servido em `127.0.0.1:5242` (194 verificações, 0 falhas). Builds feitos fora do repo.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | C1: clique em curso da trilha abre o pop-up com tipo e horas lado a lado acima do nome, descrição e capítulos | OK | `src/pages/TrackDetail.jsx:120-130`, `:190-202`; `src/components/CourseDetailModal.jsx:56-79`; navegador: chips "Teórico" e "3h" com o mesmo `top`, acima do título, descrição 18px, capítulos numerados sem minutos |
| 2 | C2: X, Esc e clique no fundo fecham; foco volta ao item de origem; rolagem bloqueada e restaurada | OK | `src/components/Modal.jsx:36-77`; navegador: foco no X ao abrir (também por Enter), devolvido à pílula e ao "Acessar"; roda do mouse não move o fundo com o pop-up aberto e volta a mover depois; `overflow` volta a `""` |
| 3 | C3: "Ir para o curso" inscreve se preciso e abre; erro aparece no pop-up | OK | `CourseDetailModal.jsx:27-44`, `Dashboard.jsx:442-462`; navegador: um `POST /students/S1/enroll/C2` mesmo com duplo clique, iframe com `/scorm/c2/index.html`; matriculado abre sem POST; rede caída, 403 e 500 mostram mensagem, pop-up aberto, sem `alert`, nova tentativa abre |
| 4 | C4: dados ausentes sem rótulo órfão; 1280, 1024 e 500 px | OK | navegador nas 3 larguras (e em 320): curso vazio sem chips, subtítulo ou lista; só horas e só tipo mostram um chip; sem rolagem lateral; 40 capítulos rolam dentro do cartão |
| 5 | C5: testes do frontend, lint e build passam | OK | `node --test tests/frontend/*.test.mjs` → 212 pass, 0 fail; `npm run lint` → 0 erros, 7 avisos (`App.jsx` e `AdminPage.jsx`, não tocados); `vite build --outDir <temp>` → built |
| 6 | Modal reutilizável: `role="dialog"`, `aria-modal`, `aria-labelledby`, armadilha de Tab, rolagem interna | OK | `Modal.jsx:48-60`, `:78`; `Modal.css:19-22`; navegador: Tab e Shift+Tab não saem, inclusive durante a inscrição |
| 7 | Layout: fundo 0,5, cartão 674px raio 32, título vermelho 32/800, texto de 15px para cima | OK | estilos computados: `rgba(0,0,0,0.5)`, `674px`, `32px` (24px até 640), `rgb(230, 54, 22)`, 800; menor fonte 15px em 1280, 1024, 500 e 320 |
| 8 | Sobreposição ao cabeçalho, rodapé e dock do administrador | OK | `elementFromPoint` nos botões do dock e em uma grade da tela devolve o fundo do pop-up; pixel do dock branco lido como `(127,127,127)` |
| 9 | Funções puras `courseTypeLabel` e `formatHours` | OK | `src/utils/courseDetail.js:10-22`; `courseDetail.test.mjs` no run dos 212 |
| 10 | Testes pedidos (puras, SSR, navegador, POST e falha) | OK | `tests/frontend/courseDetail.test.mjs`; `courseDetail.browser.mjs` → 13 PASS, saída 0 |
| 11 | Regressão `appHistory.browser.mjs` e `switchEvent.browser.mjs` | OK | 6 PASS e 1 PASS, saída 0 |
| 12 | Sem chamada nova para os dados e sem estado de matrícula novo | OK | `TrackDetail.jsx:181`, `:196-197`; `Dashboard.jsx` (usa `safeCourses`, `enrollingCode`); campos batem com `backend/routes/tracks.py:236-247` |
| 13 | Fechar durante a inscrição não abre o curso | OK | `CourseDetailModal.jsx:41-43`; navegador (script do repo): PASS |
| 14 | Escopo: backend, player, `public/scorm/` e rotas de matrícula não tocados | OK | `git status`: nada em `public/` nem `App.jsx`; arquivos de `backend/` alterados até 10:04, os desta fase a partir de 10:32 (são das Fases 02 e 03) |
| 15 | Documentação de código | OK | cabeçalhos e docstrings em `Modal.jsx`, `CourseDetailModal.jsx`, `courseDetail.js`, `TrackDetail.jsx`; comentário em `Dashboard.jsx:440-441` |
| 16 | Build aponta para a API pública | OK | build novo e `dist/assets/app-B6idBl2f.js` (mesmo nome): `api.iaclube.help`, nenhum `127.0.0.1:8000` |
| 17 | Integração com a API real e SCORM real | NÃO VERIFICÁVEL | só API fictícia; sem acesso à VPS |
| 18 | Conferência visual do dono contra o protótipo | NÃO VERIFICÁVEL | depende do dono |
| 19 | Devolução do foco no Safari; bloqueio de rolagem por toque no iOS | NÃO VERIFICÁVEL | só há Edge aqui |
| 20 | Cartões que já existiam mudaram: "Inscrevendo..." dura até a lista recarregar e falha de rede vira `alert` | NÃO PEDIDO | `Dashboard.jsx:442-467`; declarado no Retorno; navegador: sucesso vira "Acessar", rede e 403 mostram o `alert` e voltam a "Inscrever" |

## Falhas e lacunas
- Nenhuma falha nos critérios de aceite.
- Fora do checklist: se a inscrição dá certo mas a recarga da lista cai por rede, o pop-up diz "Não foi possível se inscrever nesse curso." (`Dashboard.jsx:455-459`), o que não é verdade. Tentar de novo não duplica a matrícula (a rota reativa a existente).
- Fora do checklist: se a recarga responde com erro HTTP, a lista de cursos do aluno fica vazia (`src/App.jsx:408-411`, comportamento anterior à fase); o pop-up manda ir a "Meus Cursos", que aparece vazio até recarregar a página.
- Como o Retorno declara: o Voltar do navegador com o pop-up aberto sai da trilha inteira, e `courseDetail.browser.mjs` não está em `tools/run_regressions.py`.

## Não verificado
- API real na VPS, banco real e pacote SCORM real: depende do deploy das Fases 02 e 03.
- Conferência visual do dono; Safari e iOS.
- Deploy pendente: upload manual de `dist/assets/` e depois `dist/index.html` na Hostinger, junto com a Fase 04, depois do deploy da Fase 03 (e da migração da Fase 02) na VPS. Nada foi publicado.
