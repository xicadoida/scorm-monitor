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
| 09 | Ainda não implementado: a Fase 06 pede `migrate_add_track_visits.py` e publicação |
| 14 | Ainda não implementado: a Fase 01 pede `migrate_add_session_active_seconds.py` e publicação |
| 10 | Ainda não implementado: a Fase 02 (rota da jornada) vai pedir publicação |
| 13 | Ainda não implementado: a Fase 02 (rotas por item e exportação) vai pedir publicação |

Ordem das migrações: C1-02 (só se ainda não rodou; repetida, ela recusa o banco), depois `migrate_add_track_area.py`, depois `migrate_add_trilha_ficha.py`, e só então reiniciar a API.

## A confirmar antes

- **Que banco a VPS usa (SQLite ou MySQL).** As migrações novas só funcionam em SQLite. Era a dúvida 18 do Bloco 08.
- **Dados das trilhas.** A carga local (`load_catalog_json_local.py`) não é para produção; lá a ficha fica vazia até haver importação.

## Frontend

O upload manual do frontend é na Hostinger, não na VPS. Mas as telas de trilha e os filtros dependem das rotas novas: publicar o frontend antes destes itens deixa essas telas com erro.
