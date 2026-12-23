# Bloco 06 · Fase 01: Diagnóstico de linha de base dos dados (3 JSONs × banco × importador)

Status: pendente

> Esta fase **não altera o site, o backend nem o banco**. Ela levanta **onde os dados estão hoje** e entrega um relatório que **realimenta o plano**: ao final, o planejador cria as fases seguintes do Bloco 06 e **atualiza as perguntas bloqueadas da Fase 02 do Bloco 08** (e a Fase 02 do Bloco 10, se afetada).

## Pedido
Dizer, com evidência, o que os três JSONs trazem, o que o banco e o importador de hoje comportam, o que falta e qual é o melhor caminho: **adaptar o banco aos JSONs** ou **manter o banco e converter na importação**. Desenhar também, só em texto, o contrato da futura importação pelo admin (soltar o JSON e a base se atualizar).

## Premissas
- **Só diagnóstico.** Nada de código, migração, tela ou rota. Cada achado cita arquivo e linha.
- **Sem dados reais de aluno e sem credenciais.** Para o banco, usar **uma cópia** do SQLite local, em modo somente leitura (nunca a base de produção, nunca escrever na local). Não iniciar a API nem o Vite.
- **Fontes:** `areas.json`, `trails.json`, `courses_merge.json` (raiz). Formato vistos: `areas.json` = lista de `{slug, name, logo{type,value}, summary, description, trails[códigos], profiles[{code, name, logo, summary, description, path[códigos de trilha]}]}`; `trails.json` = lista de `{code, name, summary, description, theme, competencies[], courses[slugs], planned_courses[nomes]}`; `courses_merge.json` = lista de `{slug, name, company, description, language, version, duration_minutes, chapters[{number,name}], published_at, lms_slug, lms_url, event, thumbnail_url, short_description, type, access, sessions, tools[{name,slug,status}], updated_at}`. Números já registrados pela Fase 02 do Bloco 08: `theme` preenchido em 15 de 54 trilhas; `competencies` em 54 de 54; `type` = theoretical 53, workshop 50, vazio 30; `chapters` em 105 de 133 cursos, sem minutos. Confirmar, não aceitar sem conferir.
- **Código existente a ler:** `backend/models.py` (`Course`, `Track`, `KnowledgeArea`, `LearningProfile`, `Tool`, `TrackCourse`, `CourseArea`, `CourseProfile`, `TrackProfile`, `CourseTool`), `backend/c1_importer.py` (formato em `docs/evidencias/FECHAMENTO_C103.md`; pré-visualização por padrão), `backend/catalog_utils.py`, `backend/migrate_add_track_area.py` (Bloco 05, lê `areas.json`; pode estar sem commit, de outra execução), rotas `backend/routes/catalog.py`, `courses.py`, `tracks.py`.
- Regra do projeto: mudança de esquema usa script `backend/migrate_*.py` avulso, executado à mão, com backup antes (`AGENTS.md`).

## Depende de
- Nada.

## Escopo
- Pode mexer: criar `_plan/Retorno/Bloco_06/Fase_01.md` (relatório); arquivos temporários só no scratchpad (scripts de leitura, cópia do banco).
- Não mexer: `src/`, `public/`, `backend/`, os três `.json`, qualquer banco (só cópia e só leitura), `Fase_NN.md` de qualquer bloco.

## O que o relatório deve conter (modelo fixo, tabelas)

### 1. Onde estamos
- **Mapa campo a campo** (uma tabela por arquivo): campo do JSON, tipo, exemplo, coluna/tabela de destino hoje, situação (existe / existe com outro nome / **falta** / não se aplica). Incluir as relações (área→trilhas, perfil→caminho, trilha→cursos, curso→ferramentas) e a chave de ligação de cada uma (`slug`, `lms_slug`, `code`, `course_code`).
- **Integridade dos próprios JSONs** (por script): chaves duplicadas; trilhas citadas em `areas.json` que não existem em `trails.json` e o inverso; cursos citados em `trails.json` ausentes de `courses_merge.json`; cursos sem `lms_slug`; `planned_courses` que já são cursos; nulos por campo; encoding (UTF-8).
- **Estado do banco local** (cópia, leitura): contagem de áreas, perfis, trilhas, cursos, ferramentas, eventos e vínculos; quantos dos 133 cursos já têm `course_code` igual a `slug` ou `lms_slug`; quantas trilhas já têm `area_id` (migração do Bloco 05).
- **Importador atual:** o que `c1_importer.py` aceita, se o formato dele coincide com o dos JSONs, o que a pré-visualização mostra, o que faz com o que sumiu.

### 2. Caminho recomendado
- **Adaptar o banco** × **converter na importação**, prós e contras em poucas linhas, com recomendação e a lista de colunas/tabelas novas se for o caso.
- **Contrato da importação futura** (só texto): arquivo único ou três; chave de identidade de cada entidade; idempotência; pré-visualização antes de gravar; o que fazer com o que sumiu do JSON (arquivar, nunca apagar, por causa de matrículas e frequência); relatório de erros por linha; quem pode (`require_admin`).
- **Riscos:** o que a mudança quebraria (rotas do catálogo, `catalog_utils.py`, cartões e filtros do Bloco 05, testes).

### 3. Impacto nas fases (seção obrigatória)
- **Bloco 08, Fase 02:** resposta ou recomendação para cada uma das 7 perguntas bloqueantes dela, à luz do achado; dizer o que da Fase 02 vira desnecessário, muda ou fica.
- **Bloco 08, Fase 03 e Bloco 10, Fase 02:** o que muda no que elas esperam do banco.
- **Bloco 05 (catálogo):** o que já está compatível e o que não está.
- **Fases novas deste bloco** (título e uma linha cada, sem criar `Fase_NN.md`), em ordem: **(1) carga dos JSONs no banco local para alimentar os cartões, mesmo que temporária (prioridade absoluta do dono)**, (2) esquema/migração, (3) importador, (4) tela de importação do admin (Bloco 19, em espera).
- **Perguntas ao dono** (só as necessárias, com recomendação).

## Depois do relatório (fluxo)
1. Verificador confere o relatório contra o checklist.
2. O dono lê as seções 2 e 3 e responde às perguntas.
3. O planejador (pode ler `Retorno/` e `Verificacao/` desta fase) cria as próximas fases do Bloco 06 e atualiza as perguntas bloqueadas do Bloco 08 Fase 02.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `_plan/Retorno/Bloco_06/Fase_01.md` existe com as três seções; cada achado cita arquivo e linha.
- [ ] 2. Há o mapa campo a campo dos três JSONs, os números de integridade (duplicados, referências quebradas, nulos) conferidos por script, e a contagem do banco local feita sobre uma **cópia**.
- [ ] 3. A seção 2 compara "adaptar o banco" × "converter na importação", recomenda um e descreve o contrato da importação futura.
- [ ] 4. A seção 3 responde ou recomenda para cada uma das 7 perguntas da Fase 02 do Bloco 08 e lista as fases novas do Bloco 06.
- [ ] 5. `git status` e `git diff` não mostram alteração em `src/`, `public/`, `backend/`, nos três `.json` ou em qualquer `Fase_NN.md`; nenhum banco foi escrito.

## Handoff de deploy
- Nada a publicar: fase só de leitura e relatório.
