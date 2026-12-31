# Verificação · Bloco 27 · Fase 05

Veredito: APROVADO
Contagem: OK 17 · FALHA 0 · NÃO VERIFICÁVEL 1 · NÃO PEDIDO 0

Verificação isolada (30/12/2026), depois do retrabalho. Os cinco critérios foram confirmados; a falha anterior (duas linhas sem prova) está resolvida. O único não verificável é a contagem de testes de antes da onda, que não é critério. Navegador: Chrome, por invólucro no rascunho; dois servidores Vite próprios (5287 e 5288), encerrados ao fim.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: uma linha por ressalva dos Blocos 12 e 20, com `Situação` | OK | `ressalvas.csv` com BOM, 383 linhas de 7 colunas, 70 da onda 5 (25 do 12, 45 do 20): 5, 23, 19, 19 e 4 por situação; cruzado com os 13 vereditos e as pendências dos Retornos dos dois blocos |
| 2 | Critério 2: cada `corrigida` e `já resolvida` tem arquivo, teste ou comando na `Evidência` | OK | as 28 linhas citam arquivo, teste, comando ou rota; `ressalvas.csv:321` e `:331` agora apontam roteiros guardados, que passam |
| 3 | Critério 3: cada `precisa de você` tem recomendação em uma frase | OK | 19 linhas, todas com uma frase em `Recomendação` |
| 4 | Critério 4: testes do backend e do frontend, lint e build | OK | `unittest discover -s tests` → `Ran 985 tests` `OK`; `node --test tests/frontend/*.test.mjs` → 737 de 737; `npm run lint` → 0 erros, 4 avisos (`App.jsx`, `AdminPage.jsx`); `vite build` para pasta no rascunho → ok, com `api.iaclube.help` e sem `127.0.0.1:8000` |
| 5 | Critério 5: nada fora do escopo; nenhuma correção sem ressalva | OK | arquivos mexidos depois da Fase 04: 4 em `src/` e `backend/routes/`, 2 testes do backend, 5 do frontend (com a fixture), o CSV e o Retorno; cada um casa com uma linha da onda; `public/`, migrações e `.env*` intactos |
| 6 | Menu Perfil lista o perfil marcado de área não marcada | OK | `CatalogFilters.jsx:183` usa `offeredProfiles`; numa cópia com o componente do `HEAD`, `catalogPreference.browser.mjs` falha (`'Perfil fictício'` some) |
| 7 | `accountCard` removido, sem uso | OK | `git diff src/styles/theme.js`; `grep -rn accountCard src tests` vazio |
| 8 | `GET /sessions` e `GET /views/sessions` devolvem `ended_at`, e a coluna "Fim" o usa | OK | por HTTP em banco temporário as duas trazem a chave; `ReportPage.jsx:283`; numa cópia sem as duas linhas, `test_role_views.py` dá 3 falhas |
| 9 | Asserção da Conta de evento voltou a testar o título | OK | `accountEvent.test.mjs:100` `/Área e perfis/`, título em `Dashboard.jsx:1450` |
| 10 | Varredura de vazamento cobre a sessão de evento aberta só pelo cargo | OK | `test_role_leaks.py::test_event_session_opened_only_by_the_role_leaks_nothing` (professor e empresa), dentro dos 985 OK |
| 11 | Retrabalho: medidas guardadas em roteiro, e as asserções novas pegam defeito | OK | `catalogPreference` `5:` em 1280, 1024, 500 e 375 px; `accountAccordion` e `accountEvent` passam; com CSS quebrado numa cópia, as duas asserções novas falham (`reticencias: 'clip'`; 12 itens fora do cartão) |
| 12 | Retrabalho: linha da comparação por imagem da Conta de evento | OK | linha da onda 5, Bloco 12, Fase 01, `não vale corrigir` |
| 13 | Retrabalho não mudou código da aplicação | OK | `src/` e `backend/routes/` da onda são de 19:34 a 19:36, antes do primeiro veredito; só roteiros e fixture são de 19:49 |
| 14 | Roteiros de navegador citados passam | OK | 17 com saída 0 (os 15, mais `courseDetailCards` e `errorScreen`) |
| 15 | Afirmações das linhas `já resolvida` e `precisa de você` | OK | por HTTP: preferências `PUT`/`GET` 200, `GET /classes` sem evento, id gigante 422, consulta recebe `scorm_path`, `show_in_chooser` e `slug` 200, delegado desativa professor 200 e revoga o cargo, perfil do evento B aparece; `test_migrate_role_grants.py` sozinho 5 OK; `test_master_only_uploads.py` 5 OK; trechos citados conferem no código |
| 16 | Documentação de código do que mudou | OK | JSDoc e comentário em `CatalogFilters.jsx`, chaves em `role_views.py:297`, `_sweep` em `test_role_leaks.py`, parâmetro em `home-evento.jsx` |
| 17 | Handoff: a onda mexeu no backend e no frontend | OK | diff em `backend/routes/` e `src/`; sem migração nem dependência |
| 18 | "983 testes antes da onda" | NÃO VERIFICÁVEL | fases sem commit; só bate a conta 985 - 2 testes novos |

## Falhas e lacunas
- Nenhuma falha.
- Lacuna menor: "`scormIsolation` e `scormGateway` não rodados" (veredito do Bloco 20, Fase 07) não tem linha na onda 5; o mesmo item já está na linha da onda 1 (`ressalvas.csv:87`, `já resolvida`).
- Para o dono: a correção do "Fim" entrega uma data a mais à consulta (`/views/sessions`), e a linha que pergunta se ela deve receber essas datas segue `precisa de você`. Está declarado no CSV.

## Não verificado
- Contagem de testes anterior à onda (item 18).
- Site publicado e API da VPS: nada foi publicado.
