# Verificação · Bloco 02 · Fase 01

Veredito: APROVADO COM RESSALVAS
Contagem: OK 12 · FALHA 0 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 1

Verificação feita em contexto isolado (só `Implementacao`, `Retorno` e código).

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Migração duas vezes num banco temporário, sem erro, com colunas `icon_url`, `show_in_chooser` e tabela `event_footer_logos` | OK | Rodei `python migrate_add_event_branding.py` 2x com `DATABASE_URL` apontando para SQLite legado em pasta temporária (tabela `events` sem as colunas novas). 1ª: "Colunas adicionadas: icon_url, show_in_chooser / Tabela ... criada", exit 0. 2ª: "nenhuma (já existiam) / já existia", exit 0. `pragma table_info(event_footer_logos)` → `id, event_id, url, position, created_at`. `migrate_add_event_branding.py:36-45` confere colunas antes do `ALTER TABLE`; `:47-48` usa `checkfirst` |
| 2 | `show_footer` verdadeiro e sem logos recebe `/footer-ccom.png`, `/footer-nmi.png`, `/footer-unb.png` na ordem; 2ª execução não duplica; `show_footer` falso não recebe | OK | Mesmo banco: `event_footer_logos` → `[(1,'/footer-ccom.png',1),(1,'/footer-nmi.png',2),(1,'/footer-unb.png',3)]`, evento 2 (`show_footer`=0) sem linhas, 2ª execução "Eventos com logos de apoio preservadas: nenhum". Código `migrate_add_event_branding.py:50-68` (`NOT IN` das logos existentes) |
| 3 | Eventos existentes ficam com `show_in_chooser` falso e `icon_url` nulo | OK | Mesmo banco: `select id,icon_url,show_in_chooser from events` → `[(1, None, 0), (2, None, 0)]`. Default `NOT NULL DEFAULT 0/FALSE` em `migrate_add_event_branding.py:39` |
| 4a | Login com `event_slug` traz `icon_url` e `footer_logos` (vazia sem logos) | OK | `python -W ignore -m unittest tests.test_event_branding -v` → `test_login_with_event_slug_returns_icon_and_footer_logos ... ok`. Código: `auth.py` `_event_dict(event, db)` → `serialize_event(event, db)` (`auth.py:364`), chamadores passam `db` (`:374`, `:550`, `:718`, `:1003`) |
| 4b | `GET /courses/public` traz `icon_url` e `footer_logos` | OK | `test_public_courses_returns_icon_and_footer_logos ... ok`; `courses.py:276-279` passa `db`; ramo aluno usa `get_event_for_student` que passa `db` (`event_utils.py:131-134`) |
| 4c | `GET /events/slug/{slug}` traz `icon_url` e `footer_logos` | OK | `test_event_by_slug_returns_icon_and_footer_logos ... ok`; `events.py:106` |
| 4d | `GET /events` (admin) traz também `show_in_chooser`; logos ordenadas por `position` | OK | `test_admin_list_returns_branding_and_chooser_flag ... ok` (logos inseridas fora de ordem saem `/a.png`, `/b.png`); `event_utils.py:20-28` ordena por `position, id` |
| 5 | `python -m unittest discover -s tests`, em `backend/`, passa inteiro, com o teste novo | OK | `python -W ignore -m unittest discover -s tests` → `Ran 256 tests in 113.710s / OK`; `tests.test_event_branding` isolado: `Ran 8 tests / OK` |
| 6 | Afirmação: modelos corretos (`icon_url` String 500 nulo; `show_in_chooser` Boolean não nulo padrão falso; `EventFooterLogo` sem FK; `logo_url` mantido) | OK | `git diff backend/models.py`: `Event.icon_url`, `Event.show_in_chooser(default=False, nullable=False, server_default="0")`, `EventFooterLogo(id, event_id index, url 500, position, created_at)` sem `ForeignKey`; `logo_url` intacto |
| 7 | Afirmação: `_serialize_event` do admin passou a delegar a `serialize_event`, sem perder campo | OK | `git diff backend/routes/events.py`: dicionário antigo (id, name, slug, logo_url, cores, item_name, show_progress, show_footer, active, archived_at) é subconjunto do dicionário de `event_utils.py:40-56`; `created_at` segue acrescentado em `list_events` (`events.py:86`). Escopo "só o serializador" respeitado: demais mudanças são só passar `db` e mover a serialização para antes de `db.close()` em `create_event` |
| 8 | Afirmação: nenhum deploy nem migração em banco real; sem mudança fora do escopo de código | OK | `git status`: sem mudança em `src/`, `public/scorm/` nem outros `migrate_*.py`; `backend/scorm_monitor.db` não aparece como alterado. Os testes e minha migração usaram SQLite temporário |
| 9 | Afirmação: `students.py` chama `serialize_event` sem sessão e `footer_logos` sai `[]` ali | OK | `backend/routes/students.py:97` `serialize_event(invited_event)`; arquivo fora do "Pode mexer", fica como pendência declarada (lista de alunos do admin) |
| 10 | Documentação de código | OK | Cabeçalho e docstrings em `migrate_add_event_branding.py`, `load_footer_logos`, `serialize_event`, `_serialize_event`, `EventFooterLogo`; comentários de "porquê" nas colunas novas. `_event_dict` sem docstring nova (exceção declarada) |
| 11 | Migração e `server_default` em PostgreSQL (VPS) | NÃO VERIFICÁVEL | Só SQLite disponível aqui. O ramo `FALSE` (`_boolean_false_literal`) e `show_footer = :on` com `True` não foram rodados em Postgres; aplicar na VPS só depois de backup, como o pedido já prevê |
| 12 | Migração no `scorm_monitor.db` local real / efeito em produção | NÃO VERIFICÁVEL | Fora do pedido (aplicação manual, banco descartável) e não executada; nada publicado: falta aplicar a migração na VPS e reiniciar a API |
| 13 | Mudanças em `.gitignore` e `README.md` (README ganha seção "Subir o servidor local") | NÃO PEDIDO | Aparecem no `git status` e não constam no Retorno nem no "Pode mexer" da fase; parecem vir de outra atividade (já estavam no status do início da sessão), mas não dá para separar pelo git. O README apresenta o `create_all` e `migrate_add_scorm_publications.py` locais e não cita a migração nova |

## Falhas e lacunas
- Nenhuma falha em critério de aceite.
- Aviso de depreciação `datetime.utcnow()` ao rodar a migração (`migrate_add_event_branding.py:56`), no padrão do resto do código; não bloqueia.
- Resíduo: logos de apoio só aparecem na lista de alunos do admin (`students.py:97`) como `[]`, declarado pelo implementador; sem impacto previsto.
- Schemas `EventCreateRequest`/`EventUpdateRequest` e rotas de escrita ainda não aceitam os campos novos (esperado em fase posterior, confirmado no Retorno).

## Não verificado
- PostgreSQL e banco local real (itens 11 e 12).
- Publicação: nada foi publicado. Falta aplicar `migrate_add_event_branding.py` na VPS (após backup) e reiniciar a API, nessa ordem; não há mudança de frontend nesta fase.
- Arquivos temporários da minha execução ficaram só na pasta temporária da sessão; nenhum processo iniciado ficou rodando.
