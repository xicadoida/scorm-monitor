# Bloco 13 · Fase 01: Contrato de dados do catálogo (proposta em documento)

Status: pendente

## Pedido
Escrever o **documento de contrato** do catálogo: para cursos, trilhas e áreas, a estrutura de JSON de referência (a dos três arquivos da raiz), como cada campo aparece hoje na API e o que a API precisa para seguir o contrato (rotas por item, exportação). O documento é uma **proposta**; as escolhas que mudam o resultado para o dono vão como perguntas. **Esta fase não altera código.**

## Premissas
- **Referência de estrutura (decisão do dono, 23/12/2026):** os arquivos `areas.json`, `trails.json` e `courses_merge.json` da raiz refletem a estrutura de dados organizacional que o dono quer; os valores podem estar velhos. Chaves vistas: áreas (`slug`, `name`, `logo`, `summary`, `description`, ...); trilhas (`code`, `name`, `summary`, `description`, `theme`, `access`, `event`, `publication`, `competencies`, `courses`, `planned_courses`); cursos (`slug`, `name`, `company`, `description`, `language`, `version`, `duration_minutes`, `chapters`, `published_at`, `lms_slug`, `lms_url`, `event`, `thumbnail_url`, `short_description`, `type`, `access`, `sessions`, `tools`, `publication`, `updated_at`).
- **Compatível por padrão (resolvido pelo planejador; fácil de reverter):** o contrato se aplica às rotas novas e aos campos acrescentados; as respostas que o site usa hoje não mudam de forma.
- Fronteira com o Bloco 06 (entrada × saída): ver `README.md` deste bloco. O contrato é um só para os dois.
- Documentação técnica fica em `docs/` (regra do repositório). Nomes de campo e de chave seguem a convenção já usada nos JSONs e na API: mesmo conceito, mesmo nome em todo lugar; chave estável (`slug` para curso e área, `code` para trilha); sem campo derivado gravado como dado.

## Decisões do dono já tomadas (22/12/2026)
O contrato segue estas decisões; elas **não** voltam como pergunta.
- `access`, em curso e trilha: `open`, `closed`, `paid`. `closed` quer dizer só "fechado", sem dizer o motivo. O `access` da trilha **não é herdado** pelo curso.
- `publication`, em curso e trilha: `pending` (na tela, "Aguardando publicação"), `published`, `hidden`. O valor é sempre explícito; vazio não vale como publicado. Não existe `maintenance`, `draft` nem `archived` nesta chave.
- `event`, em curso e trilha (na trilha pode ser nulo): o que tem evento só aparece dentro do evento. Quem decide isso é `event`, não `access`.
- Fechado ou pago sem evento aparece como vitrine, sem dar acesso. Pagamento é assunto do futuro.
- Identidade do curso: a aplicação é a fonte de verdade. O código é gerado do título, com número no final se repetir (`claude-chat-essentials-2`), e não muda depois. `lms_slug` e `lms_url` que vêm dos JSONs são ignorados.
- Curso citado em trilha e ainda sem cadastro: basta o nome em `planned_courses`.
- A importação manda nos textos descritivos e nunca sobrescreve campo de sistema (`active`, `event_id`, `color_primary`, `passing_score`, SCORM, código e link).

## Depende de
- Bloco 06 Fase 01 (relatório JSONs × banco × importador), já feita. Ler também as rotas em `backend/routes/courses.py`, `tracks.py` e `catalog.py`.
- Nenhuma decisão aberta do dono.

## Escopo
- Pode mexer: criar `docs/CONTRATO_DADOS_CATALOGO.md`; criar `_plan/Retorno/Bloco_13/Fase_01.md` (resumo e perguntas).
- Não mexer: `src/`, `backend/`, `public/`, bancos, os três JSONs da raiz, `Fase_NN.md` de qualquer bloco.

## O que o documento deve conter
1. **Recursos e chaves:** cursos, trilhas e áreas, a chave de cada um, e as relações (curso ↔ trilha, trilha ↔ área e perfil, curso ↔ evento).
2. **Estrutura de cada recurso**, campo a campo: nome, tipo, obrigatório ou não, valores controlados (por exemplo `access`, `publication`, `type`), com exemplo curto fictício.
3. **Tabela JSON × API hoje:** para cada campo do JSON, se a API já devolve (em qual rota), com outro nome ou não devolve.
4. **Rotas propostas:** lista (já existente ou nova), item por chave, e exportação (todos os recursos num arquivo), com quem pode chamar (público, aluno, admin) e o que cada uma devolve. Regra: autorização na borda da rota.
5. **Versão do contrato** e como evoluir sem quebrar (campo novo é opcional).
6. **Perguntas ao dono**, cada uma com recomendação (por exemplo: a exportação inclui o que é só de admin? o caminho de `logo`/`thumbnail_url` fica relativo ou absoluto? campos de acesso e publicação aparecem para o aluno?).

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `docs/CONTRATO_DADOS_CATALOGO.md` existe e descreve cursos, trilhas e áreas com chave, campos, tipos, valores controlados e relações.
- [ ] 2. A tabela JSON × API cobre todos os campos dos três JSONs e cada linha cita a rota e o arquivo (`backend/routes/...`) conferidos.
- [ ] 3. A proposta de rotas lista, para cada recurso, lista, item e exportação, com autorização e sem alterar respostas usadas pelo site hoje.
- [ ] 4. As perguntas ao dono têm recomendação, e o relatório `_plan/Retorno/Bloco_13/Fase_01.md` resume o documento.
- [ ] 5. `git status` não mostra alteração em `src/`, `backend/`, `public/`, bancos ou nos três JSONs.

## Handoff de deploy
- Nada a publicar: só documento. Sem deploy VPS, sem upload do frontend, sem migração.
