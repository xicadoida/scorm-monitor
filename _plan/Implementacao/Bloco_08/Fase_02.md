# Bloco 08 · Fase 02: Backend, dados da ficha da trilha e dos cursos (tema, competências, tipo, descrição e capítulos)

Status: pendente.

## Pedido
A tela V4 (Fase 04) mostra, para cada trilha, Tema, Público-alvo, Pré-requisito e Competência de saída; o pop-up 7.1 (Fase 05) mostra, para cada curso, tipo (Teórico/Prático), horas, descrição e capítulos. O banco não guarda tema, competências, tipo, descrição longa nem capítulos. Esta fase cria esses campos e os carrega no banco local.

## Premissas
- 🤖 **Esquema:** colunas anuláveis `tracks.theme`, `courses.description` (texto longo) e `courses.course_type` (`theoretical` | `workshop` | NULL). Tabelas filhas `track_competencies(track_id, position, text)` e `course_chapters(course_id, position, title)`, chave primária `(pai, position)`. Nada de `target_audience`, `prerequisite` ou minutos: não há fonte para eles.
- 🤖 **Público-alvo** são os perfis da trilha (`TrackProfile`, já carregados). Sem dado novo.
- **Migração:** novo `backend/migrate_add_trilha_ficha.py`, no mesmo padrão de `backend/migrate_add_track_area.py` (`--database`, `--confirm-target`, uma transação, idempotente, recusa caminho relativo). `AUTO_CREATE_SCHEMA` é `false`; o script é o único que altera o esquema.
- 🤖 **Carga:** estender `backend/load_catalog_json_local.py` (mesma prévia por padrão, `--apply` grava, só SQLite local). Fontes na raiz: `trails.json` (`theme`, `competencies`) e `courses_merge.json` (`type`, `description`, `chapters` com `number` e `name`). Casamento de curso igual ao do script (`lms_slug` ou, sem ele, `slug`); só cursos públicos, como hoje.
- Campo ausente na fonte fica NULL/lista vazia, sem erro, e não apaga valor já gravado. Lista presente na fonte substitui a lista gravada daquele curso ou trilha (recarregar não duplica nem deixa sobra).
- O script deve recusar, com mensagem clara, banco sem a migração desta fase (como já faz com `area_id`).
- Depois dos testes, fazer **backup** de `.venv-c001/local-dev.db` e rodar a migração e a carga (`--apply`) nele. Os modelos novos quebram a API contra um banco sem a migração, então isso é parte da entrega.

- 🤖 **Compatibilidade C1 (replanejado após o retorno parcial):** `c1_importer.py` precisa aceitar as colunas e tabelas desta fase ao validar o esquema, e `migrate_c1_02.py` não pode exigir `track_competencies` e `course_chapters` de um banco que ainda não passou pela C1-02 (ordem na VPS: C1-02, depois `migrate_add_track_area.py`, depois `migrate_add_trilha_ficha.py`). Só o mínimo na validação de esquema; o comportamento de importação não muda. Cobrir com teste o banco sem as tabelas novas.

## Escopo
- Pode mexer: `backend/models.py`, `backend/migrate_add_trilha_ficha.py` (novo), `backend/load_catalog_json_local.py`, `backend/tests/test_migrate_trilha_ficha.py` (novo), `backend/tests/test_load_catalog_json_local.py`, `.venv-c001/local-dev.db` (com backup), `backend/c1_importer.py` (só a validação de esquema), `backend/migrate_c1_02.py` (só a lista de tabelas exigidas), testes deles.
- Não mexer: `src/`, `public/scorm/`, rotas (a rota nova é da Fase 03), os `.json` da raiz.

## Cobertura de testes (obrigatória, `unittest`)
- A migração roda duas vezes sem erro nem duplicação; recusa caminho relativo.
- A carga preenche tema, competências, tipo, descrição e capítulos a partir de amostras; campo ausente fica vazio.
- Capítulos e competências saem na ordem original; carga repetida não duplica.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. A migração cria as 3 colunas e as 2 tabelas das premissas e roda duas vezes sem erro, num banco de teste.
- [ ] 2. A carga preenche os campos a partir dos JSONs; repetir a carga não cria nem atualiza linha.
- [ ] 3. `.venv-c001/local-dev.db` está migrado e carregado (tema em 15 trilhas, competências em 54, capítulos e tipo nos cursos das trilhas), com backup ao lado.
- [ ] 4. `python -m unittest discover -s tests -v` (dentro de `backend/`) passa sem falhas, incluindo os testes novos e os de C1.

## Handoff de deploy
Na VPS, o código novo exige **backup do banco e a migração antes de reiniciar a API**; sem a migração a API falha ao ler cursos e trilhas. A carga local **não vai para produção**: lá a ficha fica vazia até haver importação (Bloco 19). Sem upload de frontend.
