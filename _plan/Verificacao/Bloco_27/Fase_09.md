# Verificação · Bloco 27 · Fase 09

Veredito: APROVADO COM RESSALVAS
Contagem: OK 16 · FALHA 0 · NÃO VERIFICÁVEL 3 · NÃO PEDIDO 0

Os cinco critérios passam. Ressalvas: a recomendação de `ressalvas.csv:741` cita um arquivo que não existe mais; nada foi conferido no site publicado, no Edge, no Safari nem em aparelho real. Navegador: Chrome, por adaptador no rascunho. Testes de navegador, correções desfeitas e App com API rodaram em cópia do projeto, com servidores próprios (encerrados). `git status` e `git diff` iguais antes e depois das execuções (antes de gravar este arquivo).

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: uma linha por ressalva dos Blocos 04, 03, 02 e 01, com `Situação` | OK | `ressalvas.csv:701-788`: 88 linhas (17, 20, 41, 10), 7 colunas, nenhuma sem `Situação` (9, 24, 16, 25, 14); os 64 IDs `B0n-Pnn` do relatório aparecem; itens não OK dos vereditos e pendências dos Retornos confrontados (ver observação abaixo) |
| 2 | Critério 2: `corrigida` e `já resolvida` com arquivo, teste ou comando | OK | as 33 linhas têm evidência; os testes citados passaram e as amostras de código conferem (`Dashboard.jsx:888`, `events.py:334`, `appHistory.js:101`, `switchEvent.js`) |
| 3 | Critério 3: `precisa de você` com recomendação em uma frase | OK | 16 de 16, cada uma uma frase começando por "Recomendo" |
| 4 | Critério 4: testes, lint e build | OK | backend `Ran 990 tests ... OK`; `node --test tests/frontend/*.test.mjs` 740/740, duas vezes; `npm run lint` 0 erros, 4 avisos (`App.jsx`, `AdminPage.jsx`); build no rascunho ok, com `api.iaclube.help` e 0 ocorrências de `127.0.0.1:8000` |
| 5 | Critério 5: nada fora do escopo; nenhuma correção sem ressalva | OK | mais novos que o veredito da Fase 08: `App.jsx`, `Dashboard.jsx`, `sessions.py`, `event_images.py`, 6 testes/fixtures, o CSV e o Retorno; `public/`, migrações e `tools/` sem diff; correções nas linhas de `App.jsx` (lista), `Dashboard.jsx` (progresso), `sessions.py` e `event_images.py` têm linha no CSV |
| 6 | Resposta atrasada de cursos não substitui a lista nova | OK | `src/App.jsx` `coursesRequestRef`; em cópia, sem a guarda, `switchEvent.browser.mjs` falha ("curso do ambiente anterior na lista") |
| 7 | Progresso: erro não vale, falha de um curso não apaga os outros, atrasado é descartado | OK | `src/pages/Dashboard.jsx:461-478`; desfeitas uma a uma (`response.ok`, `try` por curso, checagem da lista), o teste falha nas três |
| 8 | Sessão sem data não derruba `get_progress` | OK | `backend/routes/sessions.py` `recency`; sem `datetime.min`, `test_progress_fields` falha com `TypeError` |
| 9 | Conexão FTP fechada quando o envio falha | OK | `backend/event_images.py` `ftp_upload`; sem `ftp.close()`, `test_event_images` falha |
| 10 | Correções só de teste cobrem o que dizem | OK | sem a checagem de `archived_at` (`auth.py:556`), o caso `arquivado-ativo` recebe 200 e falha; sem o `lmsFont.css` na fixture, `loginPage.browser.mjs` falha (`Times New Roman`) |
| 11 | App e API rodando juntos (linhas `já resolvida` que citam sonda fora do repositório) | OK | sonda própria, API e banco descartáveis: troca Alpha/Beta com logo e cor, F5 em `/beta`, admin em `/alpha` com sessão de outro ambiente cai no login, bolinha até o IAClube sem recarregar, cor editada, login sem lista de ambientes, links de Nova senha e de Confirmar e-mail; sem erro de página. Visão do aluno não refeita |
| 12 | Os 47 arquivos `*.browser.mjs` passam | OK | 47 com sucesso no Chrome: `loginPage` 16, `courseCode` 17, `switchEvent` 6, `playerHeader` 4, `scormIsolation` 12, `scormGateway` 10 |
| 13 | `run_regressions.browser_suite` acusa `courseCode` por esperar 10 cenários | OK | `tools/run_regressions.py` `BROWSER_CASES`; na cópia: `courseCode` `failed` com 17 PASS, os outros quatro `passed` |
| 14 | Documentação do código tocado e handoff | OK | comentários de "porquê" nos quatro trechos e cabeçalho em `playerHeader.browser.mjs`; o Retorno diz frontend e backend, sem migração |
| 15 | Passagens do Retorno: Bloco 10 apagado e copiado em `Bloco_03/Bloco_10/`; mensagem sem acentos | OK | `git status`; `backend/routes/auth.py:985` |
| 16 | `dist/` não regravado | OK | `dist/` com data de antes dos arquivos desta fase; o build desta verificação foi para o rascunho |
| 17 | "Linhas anteriores iguais byte a byte" e "antes: 988" | NÃO VERIFICÁVEL | o CSV não é versionado e não guardei cópia anterior; hoje há BOM e as 788 linhas físicas terminam em CRLF; 988 é o número do veredito da Fase 08 |
| 18 | Linhas 758 (e a do banco de demonstração): estado do banco local | NÃO VERIFICÁVEL | não há arquivo `.db` no projeto nesta máquina; a evidência remete a veredito antigo do Bloco 03 |
| 19 | Site publicado, Edge, Safari e aparelho real | NÃO VERIFICÁVEL | nada publicado; sem Edge nem aparelho aqui |

## Falhas e lacunas
- Nenhuma falha em critério.
- `ressalvas.csv:741` (`só dá para conferir na mão`): manda enviar `icon-iaclube.png`, que não existe mais. O código usa `/icon-iaclube.svg` (`src/utils/environmentChooser.js:7`, `public/icon-iaclube.svg`). Antes do upload, ler `.svg`; `logo-iaclube.svg` também vai para a raiz.
- `ressalvas.csv:749`: a lista de arquivos com `#152A47` fixo é parcial; há também em `EnvironmentChooser.css`, `LoginPage.css`, `RolePage.css` e `RegisterPage.jsx`. A decisão pedida ao dono não muda.
- Sem linha própria: o item 10 do veredito `Bloco_02/Fase_03` (upload, logos de apoio e PUT/POST do painel contra a API real). As linhas do FTP real e da janela do evento cobrem só parte.
- `_plan/Implementacao/Bloco_X/pendencias_vps.md`: esta fase mudou o backend; conferir se o Bloco 27 precisa de linha lá (fora do escopo da fase).

## Não verificado
- Site publicado, Edge, Safari e aparelho real.
- Conteúdo anterior do CSV byte a byte e a contagem de testes de antes da fase.
- Banco local citado nas linhas de evidência antiga.
