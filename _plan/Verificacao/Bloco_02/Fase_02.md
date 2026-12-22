# Verificação · Bloco 02 · Fase 02

Veredito: APROVADO COM RESSALVAS
Contagem: OK 13 · FALHA 0 · NÃO VERIFICÁVEL 3 · NÃO PEDIDO 0

Verificação feita em contexto isolado (só `Implementacao`, `Retorno` e código).

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | `POST /events/{id}/icon` com PNG grava `icon_url` e devolve `success`+URL; tipo inválido ou > 2 MiB recusado sem mudar o evento | OK | `routes/events.py` `upload_event_icon` (grava só depois de `_host_upload`); `python -W ignore -m unittest tests.test_event_images -v` → `test_icon_upload_saves_url_and_returns_it`, `..._rejects_invalid_type_and_keeps_event`, `..._rejects_file_above_2_mib_but_accepts_exactly_2_mib` ok (25 testes, OK) |
| 2 | `footer-logos` aceita arquivo ou `url`, adiciona no fim, devolve lista; nenhum ou os dois recusados | OK | `events.py` `add_event_footer_logo` (recusa `file is None and not link` e `file and link`; `position = max+1`); testes `..._by_file_and_by_link_are_appended_in_order`, `..._position_is_max_plus_one`, `..._requires_exactly_one_of_file_or_url` ok |
| 3 | `DELETE footer-logos/{logo_id}` remove só aquela; logo de outro evento recusada | OK | `events.py` `delete_event_footer_logo` filtra por `id` e `event_id`; testes `..._delete_removes_only_that_logo`, `..._rejects_logo_of_another_event` ok |
| 4 | Links `javascript:`, `data:`, `ftp:`, com usuário/senha, sem host, > 500 recusados em logo, ícone e apoio; http/https válidos passam | OK | `event_images.py` `validate_image_url`, função única usada por `_clean_image_link` (logo/ícone no PUT e POST) e pela logo de apoio. Sonda minha: `JAVASCRIPT:`, `vbscript:`, `file:`, `http://`, `https://ok\@evil.com` recusados; `HTTPS://`, `[::1]` aceitos. Testes `ValidateImageUrlTests` (11 ruins, 3 bons, 500 inclusive) e `test_put_rejects_bad_links_in_logo_and_icon_without_changing_event` ok |
| 5 | `PUT` aceita `icon_url` e `show_in_chooser`; chooser sem slug recusado; vazio apaga | OK | `schemas.py` (`EventCreateRequest`/`EventUpdateRequest` ganham os dois campos); `events.py` `update_event` confere slug final, recusa com `SHOW_IN_CHOOSER_NEEDS_SLUG`; `_clean_image_link` devolve `None` para vazio. Testes `..._chooser_without_slug_is_refused_and_changes_nothing`, `..._with_slug_in_same_request_is_accepted`, `test_put_empty_text_erases_logo_and_icon` ok |
| 6 | Aluno e visitante recebem 403/401 nas rotas novas | OK | Três rotas novas com `Depends(require_admin)` (`events.py`); `test_student_and_visitor_cannot_use_new_routes` ok (aluno 403, sem token 401, nada gravado) |
| 7a | Suíte completa em `backend/` passa inteira | OK | `python -W ignore -m unittest discover -s tests` → `Ran 281 tests in 150.182s / OK` (1 execução minha) |
| 7b | `POST /events/{id}/logo` mantém o formato | OK | Diff: resposta continua `{"success": True, "logo_url": ...}`; `test_logo_route_keeps_response_format` ok |
| 8 | Afirmação: `store_event_image` (grava por FTP, devolve URL, nome `evento-{id}-{tipo}-{aleatório}{ext}`) e rota da logo a usa | OK | `events.py` `store_event_image` → `build_image_filename` (`event_images.py`); `upload_event_logo` chama `_host_upload` → `store_event_image`. `StoreEventImageTests` ok |
| 9 | Afirmação: `FTP_*` lidos a cada chamada porque `staging_main.py` os troca | OK | `staging_main.py:12-18` atribui `events.FTP_*`/`events.PUBLIC_LOGO_URL`; `store_event_image` lê as constantes do módulo `events` na chamada; `test_uses_module_ftp_settings_at_call_time` ok |
| 10 | Afirmação: extensão vem do tipo, não do nome enviado; limite lê `MAX+1` bytes | OK | `event_images.py` `IMAGE_EXTENSIONS`, `validate_image_type`; `events.py` `_host_upload` `file.read(MAX_IMAGE_BYTES + 1)` |
| 11 | Afirmação: evento inexistente, inativo ou arquivado recusado nas rotas de imagem | OK | `events.py` `_get_open_event` (`active` e `archived_at is None`), usado nas 4 rotas; `test_icon_upload_rejects_empty_file_and_unknown_or_archived_event`, `test_logo_route_applies_type_size_and_event_rules` ok |
| 12 | Documentação de código | OK | Cabeçalho e docstrings em `event_images.py` (todas as funções e a exceção); `store_event_image`, `_clean_image_link`, `_get_open_event`, `_host_upload`, `add_event_footer_logo` documentados; comentários de "porquê". Exceções declaradas (rotas `upload_event_icon`, `delete_event_footer_logo`) conferem |
| 13 | Escopo respeitado: sem mudança em frontend, `public/scorm/`, `courses.py` (nesta fase), nem `models.py` | OK | `git status --short src public` vazio. `models.py`, `courses.py`, `auth.py`, `event_utils.py` aparecem modificados, mas pertencem à Fase 01 (verificada); o diff desta fase está em `events.py`, `schemas.py` e arquivos novos. Não consegui separar por commit, pois nada foi commitado |
| 14 | Instabilidade citada no Retorno: 1 de 3 execuções da suíte com 1 falha não identificada | NÃO VERIFICÁVEL | Minha única execução passou (281 OK). Uma execução não prova ausência de teste instável; a causa da falha original segue desconhecida. Vale rodar de novo antes de publicar |
| 15 | Gravação real por FTP (`ftp_upload` contra servidor, FTPS, criação de pasta) | NÃO VERIFICÁVEL | Só dublê, como o pedido manda; sem FTP real aqui. `ftp_upload` foi extraída do código antigo (mesma sequência connect/login/prot_p/mkd/storbinary/quit) mas não foi exercitada |
| 16 | Efeito em produção (deploy VPS, reinício da API) | NÃO VERIFICÁVEL | Nada publicado; backend precisa de deploy e reinício da API (sem migração nova; depende da migração da Fase 01) |

## Falhas e lacunas
- Nenhuma falha em critério de aceite.
- Ressalva de comportamento (declarada no Retorno): `logo_url` agora é validado no `PUT`/`POST /events`; valor relativo (ex.: `/logo.png`) é recusado. A fase de frontend precisa tratar isso; não conferi se há eventos reais com logo relativa.
- Ressalva de segurança herdada: tipo validado pelo `Content-Type` do cliente, sem olhar o conteúdo; SVG pode conter script e fica hospedado no domínio do LMS.
- Logo de apoio por arquivo apagada não remove o arquivo no FTP (só a linha).
- Bug anterior à fase, não corrigido: `PUT` com `slug` vazio pode colidir com outro evento sem slug na checagem de duplicidade.

## Não verificado
- FTP real, PostgreSQL e produção (ver itens 14 a 16).
