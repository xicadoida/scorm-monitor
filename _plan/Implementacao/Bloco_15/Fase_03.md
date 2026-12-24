# Bloco 15 · Fase 03: Backend, importador do catálogo (3 JSONs para o banco, com as regras do dono)

Status: pendente (planejada em 23/12/2026; liberada pelo dono em 24/12/2026)

## Pedido
Transformar a carga local temporária (Bloco 06 Fase 02) num **importador de verdade**, repetível e seguro, que lê `areas.json`, `trails.json` e `courses_merge.json` e atualiza o banco seguindo as regras que o dono decidiu. Escopo: linha de comando, sem tela. A tela do admin para soltar os JSON é do futuro (Bloco X, "requisitos futuros").

## Premissas
- **Decisões do dono, por extenso:**
  - **A aplicação manda na identidade do curso.** O importador **ignora** `lms_slug` e `lms_url` dos JSONs. O `course_code` de curso novo é **gerado a partir do título**, em minúsculas e com hífens (`claude-chat-essentials`); se já existir, ganha número no final (`claude-chat-essentials-2`); depois de criado, **nunca muda**.
  - **O JSON manda nos textos descritivos** (título, resumo, descrição, capítulos, competências, tema, tipo) e **nunca** sobrescreve campos de sistema: `active`, `event_id`, `color_primary`, `passing_score`, dados de SCORM, `publication`, `access` de curso já existente e a identidade (código e link).
  - **Curso novo entra `pending`** ("Aguardando publicação"); trilha nova também. Item que já existe **não muda** de estado.
  - **Cursos de evento** (chave de evento preenchida) e **ferramentas, áreas, perfis**: seguem o tratamento da carga local; curso de evento **fora** da carga enquanto o evento não existir no banco (parar e avisar, sem inventar evento).
  - `planned_courses` de cada trilha viram linhas de `track_planned_courses` (só título, na ordem), substituindo a lista anterior daquela trilha.
  - O campo `access` dos JSONs é gravado só em item **novo** (`open`, `closed` ou `paid`; valor desconhecido dá aviso e usa `open`). Conferência dos cursos em produção: **fora do escopo por ora**, sem data.
- **Exceção decidida pelo dono (24/12/2026), sobre ignorar `lms_slug`:** o importador pode ler o `lms_slug` **somente para reconhecer** um curso já cadastrado com esse código (39 dos 103 cursos da carga local). Ordem do casamento: 1) `source_key` = `slug`; 2) entre os sem `source_key`, `course_code` = `slug`; 3) entre os sem `source_key`, `course_code` = `lms_slug`. Se 2 e 3 apontarem cursos diferentes, não grava o item e relata o conflito. Ao casar, grava o `slug` em `source_key`; código e link não mudam. Fora disso o `lms_slug` continua ignorado.
- **Reconhecer o mesmo curso na próxima importação:** casar por `courses.source_key` = `slug` do JSON. Cursos que a carga local já criou (código provisório = `lms_slug` ou `slug`) ganham `source_key` na primeira rodada, casados por `course_code`. Sem casar por título: título parecido é caso do aviso de duplicado do futuro; aqui só **avisa** no relatório quando dois cursos têm o mesmo título.
- Base técnica: **evoluir** `backend/load_catalog_json_local.py` (que já valida os números dos JSONs, resolve `slug` → código, deriva código de ferramenta, grava `track_courses` e `track_profiles` e é idempotente) para um módulo novo `backend/import_catalog_json.py`, reaproveitando o que já funciona. Manter o script local como está (a triagem decide depois o destino dele). Se um trecho for comum, extrair para um helper pequeno em vez de duplicar.
- **Segurança, no padrão das migrações:** `--database` obrigatório, `--confirm-target`, prévia (`--dry-run`) como padrão, `--apply` grava numa transação, **backup obrigatório antes** do `--apply` (o script recusa se o arquivo de backup indicado não existir), só SQLite (como as migrações). Suporte a outra engine só depois de confirmada a engine da VPS (ver `Bloco_X/pendencias_vps.md`). Recusa banco sem as migrações das Fases 02 do Bloco 08 e 01 deste bloco. Nunca apaga linha.
- Saída em português: por entidade, quantos criou, atualizou e deixou como estava; lista de avisos (título repetido, `access` desconhecido, curso de evento sem evento, título de `planned_courses` que bate com um curso existente); código de saída diferente de zero se algo foi recusado. Chamar `touch_catalog` no fim (se existir) para invalidar o cache.
- Os JSONs atuais **já trazem** `publication`, `access` e `event` (curso e trilha) e `planned_courses`; o importador lê essas chaves existentes e **não exige nenhuma chave nova**. Se alguma faltar num arquivo futuro, não falha: usa os padrões acima e avisa quantas faltaram.

## Depende de
- Fases 01 e 02 deste bloco; Bloco 08 Fase 02 (ficha da trilha); Bloco 06 Fase 02 (carga local, base do código).

## Escopo
- Pode mexer: `backend/import_catalog_json.py` (novo), `backend/tests/test_import_catalog_json.py` (novo), helper pequeno em `backend/` se for extrair código comum, `docs/` (uma página curta de uso do comando, se `docs/` já tiver páginas de comandos), `_plan/Retorno/Bloco_15/Fase_03.md`.
- Não mexer: `src/`, `public/scorm/`, rotas, `models.py` e migrações (Fases 01 e 02), os três JSONs, `.env`, qualquer banco que não seja o indicado em `--database` pelo implementador (local, de teste), produção.

## Cobertura de testes (obrigatória, `unittest`, SQLite em memória ou temporário, JSONs pequenos de exemplo)
- Curso novo: código gerado do título; segundo curso com o mesmo título ganha `-2`; `lms_slug` do JSON não vira código; entra `pending`.
- Curso existente: texto descritivo atualizado; `active`, `event_id`, `passing_score`, `publication` e `access` intactos.
- Importar duas vezes: a segunda dá "0 criar, 0 atualizar" e não muda nenhuma contagem.
- `planned_courses` gravado na ordem e substituído sem duplicar; trilha nova `pending`; trilha antiga intacta.
- Recusas: sem `--confirm-target`, backup inexistente, banco sem as migrações, curso de evento sem evento; nada é gravado nesses casos.
- JSON sem as chaves novas: roda, usa padrões e avisa.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Numa **cópia** do banco local migrado, a prévia lista o que criaria e atualizaria sem gravar; `--apply` grava; rodar de novo dá "0 criar, 0 atualizar".
- [ ] 2. Curso novo recebe código gerado do título (com `-2` em repetição) e `pending`; nenhum `lms_slug` ou `lms_url` dos JSONs é gravado (cursos antigos que já tinham o `lms_slug` como código continuam como estão e são reconhecidos, sem duplicar).
- [ ] 3. Campos de sistema e o estado de itens existentes não mudam depois de uma importação (teste e comparação antes/depois na cópia).
- [ ] 4. O script recusa sem `--confirm-target`, sem backup e em banco sem as migrações, sem gravar nada.
- [ ] 5. `python -m unittest discover -s tests -v` (dentro de `backend/`) passa por inteiro; `models.py`, rotas e os três JSONs não foram alterados (`git diff`).

## Handoff de deploy
Backend, **só código novo**: nada a publicar por esta fase. Para rodar em produção (futuro, VPS adiada): deploy do backend, backup do banco, migrações das Fases 01 (e Bloco 08 Fase 02) já aplicadas e só então o comando com `--apply`. Registrar em `Bloco_X/pendencias_vps.md`. O implementador não roda nada fora do banco indicado.
