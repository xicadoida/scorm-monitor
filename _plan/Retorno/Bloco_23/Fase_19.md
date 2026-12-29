# Retorno · Bloco 23 · Fase 19

Status: implementada

## O que foi feito
- `src/pages/AdminPage.jsx` (CRLF preservado): saiu o bloco `<style>` antigo, 16 linhas. Nada mais mudou nesta fase. `Acessos e perfis` e `Cargos` seguem no arquivo, com os mesmos estilos em linha.
- `src/components/admin/admin.css`: ganhou a seção `Base` com as regras do bloco antigo que alguma tela ainda usa, agora sob `.adm`, com o mesmo peso de seletor e os mesmos valores. Saíram só as três regras de `.admin-file-action`, sem uso em lugar nenhum. Dois ajustes de celular (até 640 px) na lista de alunos: o código não quebra mais no meio da palavra e o nome do evento não vira uma coluna de uma palavra por linha.
- `src/components/admin/AdminShell.jsx`: saiu a classe `admin-page` da raiz (fica `adm`).
- `src/pages/admin/CursosTab.jsx`: saiu a classe `admin-course-card`, sem estilo.
- `tests/frontend/adminShell.test.mjs`, `adminAlunos.browser.mjs`, `adminHeader.browser.mjs`, `adminRoles.browser.mjs`, `follow.browser.mjs`, `search.browser.mjs`: seletores trocados para as classes novas.
- `_plan/Implementacao/Bloco_23/roteiro_de_teste.md` (novo): preparo local com as migrações, contas de teste, passos por tela, o que muda em cada cargo, celular e o que vem depois (Fases 20 e 21).
- Classes `admin-` que ficam em `AdminPage.jsx`: `admin-table-wrap` e `admin-collapse`, usadas por `Acessos e perfis` e `Cargos`. A dock (`admin-dock*`) não foi tocada.
- O estouro de até 32 px em `Frequência` a 375 px (premissa) não se reproduz: era da aba anterior à Fase 08. Medido em 360 e 375 px, nada passa do contêiner.
- Sem mudança no backend. Para publicar: upload manual do frontend. VPS: ver Bloco X.

## Documentação de código
- Comentários em `admin.css` (cabeçalho, seção `Base`, ajuste de celular) e docstring de `AdminShell` · exceções: nenhuma.

## Estruturas de dados
- Nenhuma.

## Bateria de testes

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | Sem rolagem horizontal da página em 500 e 1024 px | passou | Chrome + API real em SQLite temporário (dados fictícios, nomes e e-mails longos), 4 cargos × 1280, 1024, 500 e 375 px, todas as abas e as janelas principais → nenhuma rolagem de página, nenhum bloco fora do contêiner nas telas refeitas, nenhum erro de script. Estados que não abrem são os que o cargo não tem. Em `Acessos e perfis` (fora da conferência), um bloco passa 37 px do contêiner a 375 px, sem rolar a página |
| 2 | Sem `<style>` nem classe `admin-` antiga sem uso em `AdminPage.jsx` | passou | `grep -rn "admin-page\|admin-course-card\|admin-file-action\|<style" src tests/frontend` → sobram só o `<style>` do `Dashboard.jsx` (tela do aluno) e o do `vite.svg`. Estilos computados antes e depois, 560 estados e 75 mil elementos → nenhuma propriedade diferente fora dos dois ajustes de celular; fora de `Alunos`, só muda o tamanho de caixas em `Acessos e perfis`, cuja tabela de auditoria ganha linhas a cada login da própria medição |
| 3 | Roteiro cobre as abas refeitas, os quatro cargos e o Bloco 22 | passou | Controles de cada cargo lidos na tela antes de escrever. Comandos executados em banco descartável: as 6 migrações → ok; conta criada pelo mestre → não entra; depois do comando de confirmação local → entra |
| 4 | `python -m unittest discover -s tests -v` em `backend/` | passou | `../.venv-c001/bin/python -B -m unittest discover -s tests` → 856 testes, OK |
| 5 | Testes revistos; testes, lint e build passam | passou | `node --test tests/frontend/*.test.mjs` → 632 de 632; `npm run lint` → 0 erros, 5 avisos antigos de `useEffect`; `vite build` em pasta temporária → ok, aponta para `https://api.iaclube.help`, sem `127.0.0.1` |

Fumaça extra:
- Navegador, em cópias com `channel: 'chrome'` (os arquivos fixam Edge): `adminAccess`, `adminAlunos`, `adminEventos`, `adminFrequencia`, `adminHeader`, `adminHome`, `adminRoles`, `adminTrilhas`, `adminTurmas`, `courseCode`, `switchEvent`, `appHistory`, `follow` e `search` → todos passam.
- Os servidores iniciados (5173 e 8000) foram encerrados. O banco do dono não foi aberto e nenhum e-mail saiu.

## Pendências / dúvidas
- O glossário do Bloco X não foi repassado item por item: a fase só mexe em CSS e nomes de classe, e os mesmos estados abrem antes e depois.
- Testes de navegador não rodaram no Edge; conferência de celular feita por largura de janela no Chrome, não em aparelho.
- Não corrigido (só aparência): no cartão de evento a 375 px, um código de evento longo quebra no meio da palavra.
- Sem envio de e-mail configurado, conta nova de teste não consegue entrar. O roteiro traz um comando que marca a conta como confirmada, só para banco local de teste.
