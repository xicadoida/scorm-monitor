# Verificação · Bloco 09 · Fase 08

Veredito: APROVADO COM RESSALVAS
Contagem: OK 14 · FALHA 1 · NÃO VERIFICÁVEL 3 · NÃO PEDIDO 1

Segunda verificação, depois do retrabalho. Os 4 critérios de aceite passam. A única FALHA está **fora** do checklist (um teste de navegador que já existia ficou desatualizado), por isso o veredito não é REPROVADO.

Como foi conferido: Edge sem janela e `playwright-core` de outro repositório local, API fictícia das fixtures. Os testes de navegador usaram o servidor Vite que já estava na 5173 (só leitura, continua ligado); para as comparações usei cópias temporárias, fora do repositório, em servidores próprios (encerrados ao fim). Build em pasta temporária, sem tocar em `dist/`.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: abrir uma trilha e voltar ao Início mostra a trilha embaixo, com selo, contagem e pilha | OK | `homeIAClube.browser.mjs`: "PASS: trilha aberta aparece embaixo, com selo, contagem e pilha"; captura em 1440 px conferida |
| 2 | Critério 2: destaque é o último curso, o de cima é o anterior | OK | `homeCourses.js:113-116`; `homeIAClube.test.mjs` "com trilha: destaque, curso anterior em cima..."; captura: "Curso um" no destaque, "Curso dois" em cima, trilha embaixo |
| 3 | Critério 3: sem trilha ou com a rota falhando, terceiro curso; no evento nenhuma trilha | OK | "PASS: sem trilha ou com as rotas falhando..."; `homeEvento.browser.mjs` "PASS: no evento nenhuma trilha aparece nem é pedida"; `Dashboard.jsx:395,411,422` |
| 4 | Critério 4: `npm run lint` e testes passam | OK | lint: 0 erros, 7 avisos, todos em `App.jsx` e `AdminPage.jsx` (não tocados); `node --test tests/frontend/*.test.mjs`: 272 passaram, 0 falhas, em 6 de 6 rodadas |
| 5 | Critério 4: sem letra abaixo de 15 px e sem rolagem horizontal de 500 a 1440 px | OK | varredura própria de 10 em 10 px, com nome de trilha curto e muito longo: nenhum problema nem vazamento no cartão |
| 6 | Cartão: selo "Trilha T1" com ícone, contagem, mini caminho, barra, pilha e "Continuar" | OK | `HomeTrackCard.jsx:30-61`; `Home.css` (`.home-stack`, `.home-track-*`, `.home-path`); captura |
| 7 | Visita registrada ao abrir pelo cartão, avançar do navegador ou recarga, com falha silenciosa | OK | `Dashboard.jsx:394-408`; sonda própria: `POST /tracks/T1/visit` na abertura, na recarga e no avançar, sem erro de página |
| 8 | Retrabalho: visita antiga não prende mais o Início no esqueleto | OK | `Dashboard.jsx:405`; "PASS: visita antiga que termina depois da nova..."; numa cópia sem a condição, o mesmo teste falha com "Início preso no esqueleto depois da visita antiga" |
| 9 | Retrabalho: os dois pedidos expiram em 5 s | OK | `Dashboard.jsx:77,398,420`; `authenticatedFetch.js` repassa o `signal`; "PASS: rotas da trilha sem resposta expiram..." |
| 10 | Sem curso e com trilha: aviso de vazio na coluna grande e trilha ao lado | OK | `HomeIAClube.jsx:82-101`; `homeIAClube.test.mjs` "trilha com um só curso inscrito ou nenhum..." |
| 11 | `splitFeatured`, `buildHomeTrack` e `HOME_PATH_LIMIT` com testes; contrato igual ao da rota | OK | `homeCourses.test.mjs`; chaves `code`, `name`, `courses_count`, `completed_courses` conferem com `get_last_track` em `backend/routes/tracks.py` |
| 12 | Build aponta para a API pública | OK | `npx vite build` em pasta temporária: OK, `api.iaclube.help` presente, 0 ocorrências de `127.0.0.1:8000` |
| 13 | Documentação do que foi tocado | OK | cabeçalho e docstring em `HomeTrackCard.jsx`; docstrings de `splitFeatured`, `buildHomeTrack` e `HomeIAClube`; comentários em `Dashboard.jsx`, `Home.css` e fixture |
| 14 | Escopo: só o permitido; `TrackDetail`, `Navbar` e catálogo intocados | OK | `git status`: desta fase, `src/components/home/`, `homeCourses.js`, `Dashboard.jsx` e `tests/frontend/`; as mudanças em `backend/` são da Fase 06 |
| 15 | Testes de navegador que já existiam continuam passando | FALHA | `courseDetail.browser.mjs:140` quebra: espera só o POST de inscrição e agora há também `POST /tracks/T1/visit`. O retorno não rodou esse teste nem o citou |
| 16 | Home inteira (inclusive "Outros cursos" e Resumo) espera a visita e a última trilha | NÃO PEDIDO | `Dashboard.jsx:515`; em rede lenta o esqueleto pode durar até cerca de 10 s a mais (5 s + 5 s) |
| 17 | Retorno: a suíte Node é intermitente (`EBUSY` no cache do Vite) | NÃO VERIFICÁVEL | não se repetiu em 6 rodadas |
| 18 | Tela contra a API real | NÃO VERIFICÁVEL | só a API fictícia, com o contrato conferido no código |
| 19 | Conferência visual do dono e publicação | NÃO VERIFICÁVEL | depende do dono e do upload manual |

## Falhas e lacunas
- **Teste desatualizado pela fase** (`tests/frontend/courseDetail.browser.mjs:140`): o produto se comporta como pedido; o acerto é no teste (desconsiderar o POST de visita nessa comparação). Numa cópia com só esse filtro, os 13 casos do arquivo passam, então não há outra quebra escondida depois dele. O `tools/run_regressions.py` não roda esse arquivo, por isso não apareceria lá.
- **Fora desta fase:** `switchEvent.browser.mjs:103` falha com "o dock cobre o rodapé do evento". Falha igual numa cópia limpa do `HEAD`, ou seja, já existia antes.

## Não verificado
- Tela contra a API real e conferência visual do dono. VPS: ver Bloco X.
