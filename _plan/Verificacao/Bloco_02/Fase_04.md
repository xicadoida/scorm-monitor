# Verificação · Bloco 02 · Fase 04

Veredito: APROVADO COM RESSALVAS
Contagem: OK 9 · FALHA 0 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 0

Verificação feita em contexto isolado (só `Implementacao`, `Retorno` e código).

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | `GET /environments` sem token responde 200 e o 1º item é `platform`/`IAClube` | OK | `backend/routes/catalog.py:137-156` (rota sem `Depends`/token); `test_lista_sem_token_comeca_pela_plataforma ... ok` (TestClient, 200, item exato) |
| 2 | Só entra evento ativo, com slug e `show_in_chooser`; ficam fora caixa desligada, inativo, arquivado, sem slug | OK | filtro `active`, `archived_at IS NULL`, `show_in_chooser` + slug não vazio em Python (`catalog.py:144-149`); `test_so_aparece_evento_ativo_com_slug_e_caixa_ligada ... ok` (5 casos de exclusão, incl. slug em branco) |
| 3 | Item de evento com exatamente `kind`, `name`, `slug`, `icon_url`, `color_primary` | OK | `serialize_environment_event` (`catalog.py:126-134`); `test_item_de_evento_tem_exatamente_as_chaves_publicas ... ok` (`color_secondary` e `logo_url` não vazam; sem id) |
| 4 | Ordem alfabética pelo nome | OK | `sort` por `casefold()` + id (`catalog.py:150`); `test_eventos_vem_em_ordem_alfabetica_pelo_nome ... ok` (`alfa`, `Beta`, `zeta`) |
| 5 | `python -m unittest discover -s tests`, em `backend/`, passa | OK | Rodei: `Ran 285 tests in 146.486s / OK` (exit 0). Bate com o Retorno |
| 6 | Afirmação: `main.py` não mudou; rota no router `catalog` já registrado | OK | `git diff --stat -- backend/main.py` vazio; `main.py:24,39` já inclui `catalog_router` |
| 7 | Afirmação: só adições em `catalog.py`, sem mexer em `models.py`/frontend/`public/scorm` por esta fase | OK | `git diff -- backend/routes/catalog.py`: 46 inserções, 0 remoções. `show_in_chooser` em `models.py:213` é da Fase 01; `test_environments.py` é o único arquivo novo da fase |
| 8 | Afirmação: sem cache e sem CORS curinga | OK | Rota devolve dict simples, sem `Cache-Control` nem `PUBLIC_CORS_HEADERS`. O CORS global de `main.py:44` (origens configuradas) continua valendo para o frontend |
| 9 | Documentação de código (docstrings em `serialize_environment_event` e `list_environments`, comentário de "porquê" em `PLATFORM_ENVIRONMENT`, cabeçalho do teste) | OK | `catalog.py:115-118, 127, 139-143`; `test_environments.py:1-4` |
| 10 | Execução contra a API real e o banco da VPS | NÃO VERIFICÁVEL | Sem API/VPS aqui; só TestClient com SQLite temporário. Depende de a coluna `show_in_chooser` (Fase 01) já estar aplicada no banco real |
| 11 | Produção (deploy na VPS e reinício da API) | NÃO VERIFICÁVEL | Nada publicado; falta deploy na VPS e reinício do serviço da API |

## Falhas e lacunas
- Nenhuma falha em critério de aceite.
- Menor: o teste de "arquivado" usa `active` padrão; o ramo `archived_at` preenchido com `active=True` está coberto, pois o evento tem `active` verdadeiro por padrão. Sem lacuna real.
- Menor: o teste usa `datetime.utcnow()` (aviso de depreciação do Python); sem efeito no resultado.
- Se o banco real ainda não tiver a migração da Fase 01, a rota quebra com erro 500 até a migração ser aplicada.

## Não verificado
- API real/banco da VPS (item 10) e produção (item 11). Falta deploy na VPS e reinício da API; sem migração nova nesta fase (depende da migração da Fase 01).
