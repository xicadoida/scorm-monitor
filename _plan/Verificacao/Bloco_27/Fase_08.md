# Verificação · Bloco 27 · Fase 08

Veredito: APROVADO COM RESSALVAS
Contagem: OK 14 · FALHA 0 · NÃO VERIFICÁVEL 1 · NÃO PEDIDO 0

Verificação refeita depois do retrabalho; a falha anterior (`ressalvas.csv:676`) está resolvida. Ressalva única: nada foi conferido no site publicado, no Edge nem em aparelho real. Navegador: Chrome, por adaptador no rascunho, com Vite próprio (encerrado). Correções desfeitas só em cópias. `git status`, somas dos arquivos e banco local iguais antes e depois das execuções (antes de gravar este arquivo).

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: uma linha por ressalva dos Blocos 07, 06 e 05, com `Situação` | OK | vereditos e pendências dos três blocos confrontados com `ressalvas.csv:625-700`; 76 linhas (35, 18, 23), 7 colunas, `Situação` sempre das cinco (4, 31, 9, 23, 9) |
| 2 | Critério 2: `corrigida` e `já resolvida` com arquivo, teste ou comando | OK | 35 linhas citam um deles; a 676 cita `f5ddee0` e `74fdb21` (commits dos Blocos 08 e 09) e os vereditos `Bloco_08/Fase_03.md` e `Bloco_09/Fase_02.md`, ambos aprovados com ressalvas |
| 3 | Critério 3: `precisa de você` com recomendação em uma frase | OK | linhas 632, 643, 647, 659, 665, 667, 672, 690 e 691: 9 de 9 |
| 4 | Critério 4: testes, lint e build | OK | backend `Ran 988 tests ... OK`; `node --test tests/frontend/*.test.mjs` 740/740; `npm run lint` 0 erros, 4 avisos (`App.jsx`, `AdminPage.jsx`); build no rascunho ok, com `api.iaclube.help` e sem `127.0.0.1:8000` |
| 5 | Critério 5: nada fora do escopo; nenhuma correção sem ressalva | OK | mais novos que o veredito da Fase 07: `AdminDock.jsx`, `AdminDock.css`, `routes/courses.py`, os dois testes, o CSV e o Retorno; correções nas linhas 625-627 e 697. O trecho de `duration_hours` no diff é da Fase 04 |
| 6 | Dica mais larga que a tela quebra em linhas | OK | `src/components/AdminDock.jsx:47-48`, `AdminDock.css:152-165`; sem o `maxWidth`, `switchEvent.browser.mjs` falha |
| 7 | Foco volta à bolinha na troca pelo teclado; com o mouse nada muda | OK | `AdminDock.jsx` `refocusRef`; sem o `focus()`, o teste falha; troca com o mouse no Chrome: foco no `body` e nenhuma dica presa |
| 8 | O teste cobre também as duas correções antigas da dica | OK | desfeitas uma a uma em cópia (`ref` em linha e `handleScroll`), `switchEvent.browser.mjs` falha nas duas; sem mutação, passa |
| 9 | Ferramenta em texto sai sem espaços nas pontas | OK | `backend/routes/courses.py:662-663`; sem o `strip()`, `test_public_courses_catalog` falha (`['  Figma  '] != ['Figma']`) |
| 10 | 44 arquivos `*.browser.mjs` passam (sem `scormGateway` e `scormIsolation`) | OK | 44 execuções, todas com saída 0 |
| 11 | Linhas `já resolvida` conferem no código atual | OK | `lmsFont.css` (cores, `.lms-page`, `body`, `white-space: normal`), `homeCourses.js:15-21`, `theme.js:106-112`, `titleBreak.test.mjs` 14/14, `pendencias_vps.md` (linha 05); `local-dev.db` (`mode=ro`): 103 cursos sem `demo-*`, 54 trilhas com área, 265 planejados, 91 descrições |
| 12 | Medidas citadas no CSV | OK | refeitas no Chrome: cabeçalho 200 px a 500 px; faixa do dock 152 px a 360 px (2 bolinhas e 0,75 da terceira); a 561 px o nome termina em 364 e "Relatório" começa em 376; Conta sem sobra a 320 e 360 px |
| 13 | Retrabalho: só o CSV; na onda e no retrabalho, o que já havia não mudou além do declarado | OK | comparação com as cópias do CSV deixadas no rascunho da sessão: antes do retrabalho, só o registro 676 difere; antes da onda, os 624 registros são iguais e só o fim das linhas 168, 176, 178, 194, 196, 233 e 234 passou a CRLF. Hoje 700 linhas, BOM, nenhuma em LF |
| 14 | Documentação do código tocado e handoff | OK | comentários nos trechos novos de `AdminDock.jsx`, `AdminDock.css` e no teste; nenhuma função pública nova; o Retorno diz backend e frontend, sem migração |
| 15 | Site publicado, Edge e aparelho real | NÃO VERIFICÁVEL | nada publicado; sem Edge nem aparelho aqui |

## Falhas e lacunas
- Nenhuma falha em critério.
- Observação fora do veredito: a linha 657 cobre os números de linha errados do diagnóstico, mas o texto só cita o caso das "25 linhas"; o das linhas de `environmentIconSrc` (Bloco 07, Fase 00, item 8) não aparece por extenso.
- Observação fora do veredito: `Bloco_X/pendencias_vps.md` não tem linha do Bloco 27, e esta fase mudou `backend/routes/courses.py`. O arquivo está fora do escopo da fase.

## Não verificado
- Item 15.
- Publicação pendente: upload manual do frontend (`dist/assets/` e depois `dist/index.html`) e backend (VPS: ver Bloco X).
