# Pendências de VPS (todos os blocos)

**Decisão do dono (23/12/2026):** "Esses detalhes da VPS, eu quero que você marque aí em todos os blocos, que a gente não vai se preocupar com isso no momento. Bota isso aí como preocupação do bloco X."

Nos outros blocos, VPS não é pendência nem ressalva. Tudo fica registrado só aqui, para quando for a hora de publicar. A lista vem dos registros do projeto (painel, fila e changelog); **nada foi conferido na VPS**.

## Quando chegar a hora

| Bloco | O que falta na VPS |
|---|---|
| 01 | Publicar o backend da troca de ambiente do administrador (Fase 01) |
| 02 | Backup; `migrate_add_event_branding.py`; publicar o backend (Fases 01, 02, 04 e 06) |
| 05 | Backup; `migrate_add_track_area.py`; publicar o backend (Fases 02, 03 e 08); conferir o campo `unmatched` da migração |
| 08 | Backup; `migrate_add_trilha_ficha.py`; publicar o backend (Fases 02 e 03) |
| 09 | Backup; `migrate_add_track_visits.py`; publicar o backend (Fase 06) |
| 14 | Backup; `migrate_add_session_active_seconds.py`; publicar o backend (Fases 01 e 05) |
| 10 | Publicar o backend (Fase 02, rota da jornada); Fase 09 (par e horas da jornada, sem migração); Fase 12 (favoritar trilha: `migrate_add_track_favorites.py` e rotas), antes do frontend das Fases 10, 11, 12 e 13 |
| 13 | Backup; `migrate_add_contrato_catalogo.py` **antes** de publicar o código; publicar o backend (Fase 02). Depois, rodar o importador para marcar ordem do percurso e ferramentas sem `slug` |
| 15 | Backup; `migrate_add_estado_acesso.py`; publicar o backend (Fases 02 e 05). O importador `import_catalog_json.py` só roda depois disso, com backup e `--apply` |
| 17 | Backup; `migrate_add_student_preferences.py` (exige a C1-02); publicar o backend (Fase 01) antes do frontend das Fases 02 e 03 |
| 20 | Backup; `migrate_add_role_grants.py` (cria `class_groups.event_id`) e `migrate_add_course_comments.py` **antes** de publicar o código; publicar o backend (Fases 02 a 06) antes do frontend das Fases 07 e 08 |
| 12 (Fase 03) | Backup; `migrate_student_preferences_many_areas.py` (troca a chave de `student_area_preferences`; depois de `migrate_add_student_preferences.py`); publicar o backend antes do frontend das Fases 04 e 05 |
| 23 (Fase 12) | Backup; `migrate_add_track_editing.py --database <caminho absoluto> --confirm-target <o mesmo>`, antes de reiniciar a API (sem ela as rotas que leem trilhas falham) |
| 23 (Fase 16) | Backup; `migrate_add_event_fields.py` (código e descrição do evento, horas da aula), antes de reiniciar a API |
| 23 (Fase 17) | Backup; `migrate_add_email_rules.py`; variável `PUBLIC_API_URL` (ver `backend/.env.example`) |
| 23 (Fases 13 a 21) | Publicar o backend antes do frontend: as telas de trilhas, janela do curso, lote, regras de e-mail e retenção dependem de rotas novas |
| 21 (Fases 03 e 04) | Publicar o backend (rota de baixar o pacote) antes do frontend com o botão; sem migração |
| 22 (Fases 03 a 05) | Backup; `migrate_add_role_permission_removals.py --database <caminho absoluto> --confirm-target <o mesmo>` **antes** de publicar o código (sem a tabela, toda requisição autenticada responde 500); publicar o backend (Fases 01 a 05) antes do frontend das Fases 06 a 10 |
| 24 (Fase 01) | Publicar o backend (respostas de erro padronizadas, `backend/error_responses.py`); sem migração; pode ir antes ou depois do frontend do Bloco 24 |
| 25 (Fase 01) | Publicar o backend (trilhas da jornada só por favorita ou visita); sem migração; antes do frontend da Fase 02 |
| 18 (Fases 02 e 04) | Backup; `migrate_add_session_archive.py --database <caminho absoluto> --confirm-target <o mesmo>` **antes** de reiniciar a API (sem ela `POST /sessions/start` falha); publicar o backend antes do frontend das Fases 03 e 05 |
| 26 (Fases 01 e 02) | Backup; `migrate_add_enrollment_source.py` (depois da migração do Bloco 18) **antes** de reiniciar a API; publicar o backend antes do frontend da Fase 03 |
| 27 (ondas 1 a 9) | Publicar o backend (correções das ressalvas); sem migração própria; depois das migrações dos Blocos 18 e 26 |

Ordem das migrações: C1-02 (só se ainda não rodou; repetida, ela recusa o banco), depois `migrate_add_track_area.py`, depois `migrate_add_trilha_ficha.py`, `migrate_add_track_visits.py`, `migrate_add_session_active_seconds.py`, `migrate_add_estado_acesso.py`, `migrate_add_contrato_catalogo.py` e `migrate_add_student_preferences.py`, e só então reiniciar a API.

## A confirmar antes

- **Que banco a VPS usa (SQLite ou MySQL).** As migrações novas só funcionam em SQLite. Era a dúvida 18 do Bloco 08.
- **Dados das trilhas.** A carga local (`load_catalog_json_local.py`) não é para produção; lá a ficha fica vazia até haver importação.

## Frontend

O upload manual do frontend é na Hostinger, não na VPS. Mas as telas de trilha e os filtros dependem das rotas novas: publicar o frontend antes destes itens deixa essas telas com erro.
