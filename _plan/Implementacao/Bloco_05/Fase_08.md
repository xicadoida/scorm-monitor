# Bloco 05 · Fase 08: Backend, dados de área e perfil para os filtros D4 e para a etiqueta do T5

Status: pendente (fase nova, criada em 22/12/2026). **Depende de respostas do dono** (ver "Perguntas em aberto"): as premissas marcadas como provisórias podem mudar.

## Pedido
Os filtros D4 (menus Área e Perfil) e a etiqueta única de área do cartão T5 precisam de dados que o backend hoje só devolve em parte. Esta fase confere o que a API devolve, corrige a regra de pertencimento e acrescenta o que falta.

## O que a API já devolve (3666aae)
- `GET /courses/public`: `areas` e `profiles` por curso (nomes, só ativos, ordenados), lidos de `course_areas` e `course_profiles`.
- `GET /tracks`: `areas` (derivadas das áreas dos cursos da trilha), `profiles` (de `track_profiles`), `courses_count`, `code`, `name`.
- Não existe no banco: **área da trilha** (`tracks` não tem área) e **área do perfil** (`learning_profiles` não tem área). No protótipo, `areas.json` define as duas relações (cada trilha em uma área; cada área com 7 perfis) e o D4 usa isso para agrupar os perfis por área e marcar a área ao escolher um perfil.

## Premissas (provisórias, dependem do dono)
- **Regra do dono:** o curso pertence às áreas e perfis **das trilhas em que aparece**. Hoje a API usa `course_areas`/`course_profiles` direto; a fase decide, com a resposta do dono, se o curso passa a derivar de `track_courses` + área/perfis da trilha (substituindo ou unindo com as tabelas atuais).
- **Área da trilha (uma só):** acrescentar o campo `area` (nome da área única da trilha) a cada item de `GET /tracks`, mantendo `areas`, `profiles`, `courses_count`, `code`, `name` (compatível). Origem provisória: nova coluna `tracks.area_id` (nulável, FK para `knowledge_areas`), preenchida a partir de `areas.json` (`trails` de cada área), com migração `backend/migrate_add_track_area.py` e ajuste em `c1_importer.py`. Alternativa sem migração: derivar do vínculo dos cursos (ambígua quando os cursos estão em várias áreas).
- **Perfil pertence a uma área:** acrescentar `area_id` (nulável) em `learning_profiles` do mesmo jeito (migração) **ou** expor o mapa em um endpoint pequeno de leitura. Provisório: endpoint `GET /catalog/filters` (autenticado como as demais rotas de leitura do aluno) que devolve `{"areas": [{"name"}], "profiles": [{"name", "area"}]}`, só ativos, ordenados por nome, uma consulta por tabela. O frontend usa isso para montar as opções do D4 e agrupar perfis por área.
- Evento: trilhas não existem em evento (continua `{"tracks": []}`). Se os filtros também valerem na aba Cursos do evento, cursos de evento não têm trilha: ficam sem área/perfil (ver pergunta 4).
- Sem escrita nas rotas; migração (se aprovada) é script único `migrate_*.py`, revisado e rodado explicitamente (AGENTS.md); nunca automática em produção.

## Depende de
- Fases 02 e 03 (código existente); resposta do dono às perguntas abaixo.

## Escopo
- Pode mexer: `backend/routes/tracks.py`, `backend/routes/courses.py` (só `list_public_courses`), `backend/catalog_utils.py`, `backend/routes/catalog.py` (rota nova de filtros) ou `backend/routes/tracks.py` conforme o desenho, `backend/models.py` e `backend/migrate_add_*.py` (só se o dono aprovar as colunas), `backend/c1_importer.py` (idem), `backend/tests/` (testes novos e ajuste de `test_public_courses_catalog.py` e `test_tracks_route.py`).
- Não mexer: `src/`, `public/`, rotas de administrador, `schemas.py` sem necessidade.

## Respostas adotadas (22/12/2026, na reexecução automática do Bloco 05)
O dono mandou executar o bloco inteiro sem parar; as perguntas abaixo ficam respondidas pelos **padrões provisórios** desta fase. O dono pode corrigir depois; mudar exige nova fase.
1. Fonte oficial: o `areas.json` da raiz (versionado), importado para o banco por **migração** (`migrate_add_track_area.py` e a coluna de área do perfil). A migração é escrita e testada, **não rodada** em nenhum banco real.
2. Uma trilha tem **uma** área (a do `areas.json`).
3. A regra "curso pertence às áreas e perfis das trilhas em que aparece" **substitui** o uso direto de `course_areas`/`course_profiles` em `GET /courses/public` quando o curso está em alguma trilha; curso **sem trilha** mantém o que já tinha nas tabelas de vínculo (nada se perde).
4. Curso sem trilha e sem vínculo: sem área e sem perfil (só aparece sem filtro). Curso de evento: igual.
5. Os filtros D4 valem também na aba Cursos de evento, com dados possivelmente vazios (menus mostram só "Todas as áreas" / "Todos os perfis").
Perfil→área: campo `area` em cada perfil de um endpoint de leitura `GET /catalog/filters` (provisório da fase), sem coluna nova em `learning_profiles` se o `areas.json` bastar para montar o mapa na importação; a escolha final de implementação é do implementador, desde que o checklist 3 seja atendido.

## Perguntas em aberto (só o dono responde)
1. Qual é a fonte oficial de "trilha → área" e "perfil → área": o `areas.json` da raiz (importar para o banco por migração) ou os vínculos já existentes no banco?
2. Uma trilha tem **uma** área (como no `areas.json`) ou pode ter várias? Se várias, qual aparece na etiqueta do T5?
3. A regra "curso pertence às áreas/perfis das trilhas em que aparece" **substitui** `course_areas`/`course_profiles` ou se **soma** a eles?
4. Cursos sem trilha (ou de evento): ficam sem área/perfil (só aparecem sem filtro) ou entram em um grupo "Sem área"?
5. Os filtros D4 valem também na aba Cursos de evento? Provisório: sim, mas com dados vazios.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Cada item de `GET /tracks` traz `area` (uma só, nome ou nulo) e continua trazendo `id`, `code`, `name`, `courses_count`, `areas`, `profiles`; os testes antigos passam e há teste novo para `area`.
- [ ] 2. `areas` e `profiles` de cada curso em `GET /courses/public` seguem a regra confirmada pelo dono (trilhas em que o curso aparece); teste com um curso em duas trilhas de áreas diferentes e outro sem trilha.
- [ ] 3. O vínculo perfil-área está disponível para o frontend (campo ou rota) e testado: só entidades ativas, ordenado por nome, uma consulta por tabela (teste de contagem de consultas com 3 e com 10 itens).
- [ ] 4. Se houver migração: script `migrate_*.py` idempotente, revisado, com teste; nenhuma tabela é alterada automaticamente em produção.
- [ ] 5. `python -m unittest discover -s tests -v` na pasta `backend/` passa e o diff não toca `src/`.

## Handoff de deploy
**Precisa de deploy do backend no VPS e reinício da API** (nome do serviço não presumido); **migração** só se o dono aprovar as colunas, rodada explicitamente antes do reinício. **Sem upload de frontend** nesta fase. Nada é publicado sem autorização.
