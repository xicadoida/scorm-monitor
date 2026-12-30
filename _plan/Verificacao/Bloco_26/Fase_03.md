# Verificação · Bloco 26 · Fase 03

Veredito: APROVADO COM RESSALVAS
Contagem: OK 11 · FALHA 0 · NÃO VERIFICÁVEL 1 · NÃO PEDIDO 2

Ressalvas em uma linha: cancelar na "Minha jornada" volta filtro, busca e página ao padrão; nada foi conferido no Edge.

Navegador desta verificação: Google Chrome, Vite próprio na porta 5199 e API fictícia da fixture (encerrados).

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: etiqueta só com `can_unenroll`, nos dois lugares | OK | `CourseDetailModal.jsx:118` e `:127`; repasse em `Dashboard.jsx:1655` e `:1669`, `TrackDetail.jsx:329`; casos `etiqueta: ...` passam; `unenroll.browser.mjs` PASS na trilha, no Início e na jornada |
| 2 | Critério 2: textos, ordem e botões; só "Cancelar inscrição" chama a API | OK | `CourseUnenrollConfirm.jsx:56-71`; caso `confirmação: textos, ordem...` passa; navegador: Manter, Esc, X e clique fora sem nenhum `DELETE` |
| 3 | Critério 3: Esc, X e clique fora fecham só a confirmação; `Modal` sozinho como antes | OK | `Modal.jsx:46-50` (só o de cima responde); `unenroll.browser.mjs` PASS; casos `Modal sem as opções novas...` e `pilha: ...` passam; testes das janelas do admin passam; nas janelas em lote conferidas os `AdminWindow` se alternam, não se empilham |
| 4 | Critério 4: depois de cancelar, pop-up, Início e jornada sem inscrição | OK | `Dashboard.jsx:932-944`, `:1627`; navegador PASS nos três; sonda própria: aba "Cursos" também, e com a recarga da lista falhando depois do `DELETE` o pop-up fica sem a etiqueta |
| 5 | Critério 5: testes, lint e build | OK | `node --test tests/frontend/*.test.mjs` 734/734; `npm run lint` 0 erros e 4 avisos em `App.jsx` e `AdminPage.jsx`; `npx vite build` (o mesmo de `npm run build`, com saída fora do repositório) ok, sem `127.0.0.1:8000`; `dist/` também sem |
| 6 | Desenho contra a referência, em 1280 e 375 px | OK | capturas próprias do protótipo `#tnab-E3-ipskox` e da aplicação: disposição, cartão de 440 px, botões empilhados, ícone e cores batem; etiqueta 15px/600, fundo branco, hover em `orangeHover` |
| 7 | Falha da API mostra a mensagem e mantém a inscrição; "Cancelando…" trava tudo | OK | `CourseUnenrollConfirm.jsx:34-44`, `:53`; `unenroll.browser.mjs` PASS |
| 8 | Testes de navegador já existentes continuam passando | OK | 30 rodados (pop-up do curso, par, comentários, trilha, jornada, Início, catálogo, admin, erros), todos com código 0; os que fixam `msedge` rodaram em cópia temporária com `chrome` |
| 9 | Contrato com a API real (o Retorno dizia não testado) | OK | `uvicorn` local com SQLite temporário: `can_unenroll` true, `requestUnenroll` devolve `""`, o curso some da lista e o 2º pedido devolve "Você não tem inscrição ativa neste curso."; preflight de `DELETE` 200; `test_unenroll.py` 9 OK |
| 10 | Documentação do código tocado | OK | cabeçalhos em `CourseUnenrollConfirm.jsx`, `modalStack.js`, `unenroll.js`; JSDoc das props novas em `Modal.jsx`, `CourseDetailModal.jsx` e `TrackDetail.jsx` |
| 11 | Escopo: não mexer em `backend/`, player SCORM e admin | OK | os arquivos desta fase no `git status` estão dentro do "Pode mexer"; as mudanças em `backend/` são das Fases 01 e 02; nenhum arquivo do player ou do admin alterado |
| 12 | Etiqueta também some quando o progresso diz `completed` | NÃO PEDIDO | `CourseDetailModal.jsx:118`; declarado no Retorno e coerente com "não aparece em curso concluído" |
| 13 | A "Minha jornada" é remontada ao cancelar, e filtro, busca e página voltam ao padrão | NÃO PEDIDO | `Dashboard.jsx:1627` (`key={unenrollCount}`), estado em `Journey.jsx:136-139`; declarado no Retorno |
| 14 | Funcionamento no Edge | NÃO VERIFICÁVEL | Edge não instalado nesta máquina |

## Falhas e lacunas
- Nenhuma falha.
- Lacuna menor, declarada no Retorno: se a rede cair depois de a API já ter cancelado, a nova tentativa mostra "Você não tem inscrição ativa neste curso." e não recarrega as listas.

## Não verificado
- Edge: não instalado.
- Publicação (upload manual do frontend, depois da Fase 02 publicada): fora do alcance desta verificação.
