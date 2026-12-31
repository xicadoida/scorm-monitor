# Retorno · Bloco 27 · Fase 08

Status: implementada

## O que foi feito

Onda 8 (Blocos 07, 06 e 05): 76 linhas novas em `_plan/Implementacao/Bloco_27/ressalvas.csv` (35, 18 e 23). São 4 `corrigida`, 31 `já resolvida`, 9 `precisa de você`, 23 `não vale corrigir` e 9 `só dá para conferir na mão`.

Correções:

- `src/components/AdminDock.jsx` e `AdminDock.css`:
  - a dica de uma bolinha com nome mais largo que a tela quebra em linhas, em vez de sair pela direita;
  - na troca de ambiente feita pelo teclado, o foco volta à bolinha acionada. Com o mouse nada muda.
- `backend/routes/courses.py` (`list_public_courses`): a ferramenta em texto sai sem espaços nas pontas, como já saía em `catalog_contract.py`.
- `tests/frontend/switchEvent.browser.mjs`: bloco novo para a dica e o foco. Cobre também as duas correções antigas da dica, que não tinham teste.
- `backend/tests/test_public_courses_catalog.py`: caso do texto com espaços.

Retrabalho (só `ressalvas.csv`, nenhum código):

- linha 676: a `Evidência` cita agora os commits dos Blocos 08 e 09 e os vereditos das duas fases que não tinham sido lidas;
- linhas 168, 176, 178, 194, 196, 233 e 234 (onda 3): fim de linha passou de LF para CRLF, sem mudar o conteúdo.

## Documentação de código

- Comentários nos trechos novos de `AdminDock.jsx`, `AdminDock.css` e `switchEvent.browser.mjs` · exceções: nenhuma (nenhuma função pública nova).

## Estruturas de dados

- Nenhuma criada ou alterada. O CSV ganhou linhas no formato já usado (UTF-8 com BOM, fim de linha CRLF).

## Bateria de testes

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | Uma linha para cada ressalva, com `Situação` | passou | leitura do CSV em Python → 76 linhas da onda 8, 7 colunas, 0 sem situação; das ondas anteriores mudou só o fim de 7 linhas (retrabalho). Fontes: os vereditos e os relatórios dos três blocos, da última fase para a primeira |
| 2 | `corrigida` e `já resolvida` com evidência | passou | mesma leitura → 0 sem evidência; as 35 `corrigida` e `já resolvida` da onda 8 citam arquivo, teste, commit ou comando (linha 676 completada); `git cat-file -t` de `f5ddee0` e `74fdb21` → `commit`; os dois vereditos citados existem |
| 3 | `precisa de você` com recomendação | passou | mesma leitura → 0 sem recomendação |
| 4 | Testes do backend | passou | em `backend/`: `../.venv-c001/bin/python -m unittest discover -s tests` → 988 testes, OK (antes: 988) |
| 4 | Testes do frontend | passou | `node --test tests/frontend/*.test.mjs` → 740 de 740 (antes: 740) |
| 4 | Lint | passou | `npm run lint` → 0 erros, 4 avisos em `App.jsx` e `AdminPage.jsx`, que esta fase não tocou |
| 4 | Build | passou | `npm run build -- --outDir <scratchpad>` → concluído; aponta para `api.iaclube.help`, sem `127.0.0.1:8000`. `dist/` não foi regravado |
| 5 | Nada fora do escopo; nenhuma correção sem ressalva | passou | `git status --porcelain` e somas dos arquivos antes e depois → mudaram só `AdminDock.jsx`, `AdminDock.css`, `routes/courses.py`, os dois testes e o CSV; cada correção tem linha no CSV. O banco local foi só lido (mesma soma antes e depois) |

Falha sem a correção, conferida desfazendo uma de cada vez: o limite de largura da dica, a volta do foco, a `ref` da dica, a dica na rolagem (as quatro em `switchEvent.browser.mjs`) e o `strip()` (`test_public_courses_catalog`).

No retrabalho, as quatro baterias foram repetidas: 988 testes do backend (OK), 740 de 740 do frontend, lint com 0 erros e 4 avisos, build concluído (no scratchpad). CSV: 700 registros antes e depois, só o registro 676 com campo diferente, BOM presente e 0 linhas em LF.

Testes de navegador (fora da cobertura pedida; não repetidos no retrabalho): 44 arquivos `*.browser.mjs` rodados no Chrome, por um adaptador no scratchpad, depois das correções: todos passaram. `scormGateway` e `scormIsolation` não foram rodados.

## Pendências / dúvidas

- 9 linhas `precisa de você`, cada uma com recomendação no CSV. As de maior efeito: curso sem pacote marcado como "em breve" aparece igual aos outros; em evento, os menus Área e Perfil listam opções com contagem 0; `codex` e `chatgpt` aparecem com o mesmo nome.
- Nada foi conferido no site publicado, no Edge nem em aparelho real.
- Handoff: a onda mexeu nos dois. Frontend: upload manual de `dist/assets/` e depois `dist/index.html`. Backend: `routes/courses.py` (VPS: ver Bloco X), sem migração.
