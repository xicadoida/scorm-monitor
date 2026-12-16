# C1-01 — Desenho e plano de migração aprovados

**Status: C1-01 = Concluído.** O responsável pelo planejamento aprovou, nesta conversa, o diagrama e o plano de migração e rollback. O critério oficial é “Diagrama e plano de migração aprovados, com rollback e dados atuais preservados”. Não há migração implementada ou executada nesta tarefa; a compatibilidade operacional e a preservação durante a execução ainda deverão ser comprovadas na C1-02. A M1-01 foi concluída por decisão do responsável, conforme o [dicionário consolidado](M1-01_DICIONARIO_PARA_APROVACAO.md).

O plano menciona 14 trilhas e 7 perfis segundo informação do responsável. Isso **não é uma lista recuperada, contagem do banco nem limite do esquema**. Nomes, identificadores, cardinalidades e detalhes das definições anteriores não foram encontrados integralmente. As cardinalidades abaixo foram **aprovadas como desenho técnico pelo responsável pelo planejamento**, não atribuídas a decisões pedagógicas anteriores não recuperadas.

## 1. Base atual a preservar

- [Course](../../backend/models.py) possui `courses.id` e `course_code` único, título, `scorm_path`, `event_id` opcional, `tool` como texto livre, carga horária, dados de catálogo, nota mínima, estado e datas. Matrículas, sessões, frequência, journal e concessões usam o **código textual** do curso; especialmente `course_sessions.course_id` guarda o código apesar do nome. Preservar IDs, códigos, valores, histórico, escopo de evento e pacotes.
- [Enrollment e CourseSession](../../backend/models.py) representam vínculo e progresso por curso. `RegistrationProfile` é cadastro PF/PJ, não perfil pedagógico; turmas e módulos de frequência também não são trilhas. Não substituir nem reinterpretar essas tabelas.
- O [catálogo](../../backend/routes/catalog.py) lê `courses.tool` e retorna o formato atual. A versão é mantida por `catalog_state`; relações novas expostas futuramente precisarão atualizar essa versão. Não alterar a resposta legada automaticamente.
- As relações legadas acima são em grande parte lógicas, por códigos e aplicação: os modelos atuais **não declaram FKs SQL para elas**. A existência de relações históricas não implica que o banco já impeça órfãos.
- [database.py](../../backend/database.py) usa SQLite relativo como fallback, ou `DATABASE_URL`; não presume outro engine em produção. A [migração de catálogo legada](../../backend/migrate_add_catalog_fields.py) abre `scorm_monitor.db` diretamente e usa PRAGMA. Não executar scripts antigos em lote nem assumir que respeitam `DATABASE_URL`. O SQLite do projeto não habilita enforcement de FK por conexão no arquivo de configuração atual.

Fontes adicionais: [referência do planejamento](auditoria-v3/PLANILHA_REFERENCIA.json), [guia de backup e operação](../GUIA_OPERACIONAL_LMS.md) e [prova local de restauração C0-05](FECHAMENTO_C005.md). O levantamento não consultou banco real, produção ou homologação.

## 2. Esquema aprovado — não implementado

O curso existente continua sendo a referência principal. As quatro entidades novas contêm, inicialmente, `id` inteiro gerado (PK), `code` texto estável de até 100 caracteres (não nulo e único), `name` texto de até 255 caracteres (não nulo) e `active` booleano não nulo (padrão verdadeiro). `code` será fornecido pela fonte de dados aprovada, **não gerado automaticamente de nomes ou dos quantitativos 14/7**. Nomes não precisam ser únicos. Os códigos propostos devem ser não vazios, não devem ser reutilizados após arquivamento e não sofrem normalização automática; a comparação de unicidade e a collation devem ter comportamento explicitamente equivalente e testado no engine suportado. O preenchimento e origem da lista são trabalhos posteriores.

```mermaid
erDiagram
    COURSES ||--o{ COURSE_TOOLS : possui
    TOOLS ||--o{ COURSE_TOOLS : relaciona
    COURSES ||--o{ TRACK_COURSES : integra
    TRACKS ||--o{ TRACK_COURSES : contem
    COURSES ||--o{ COURSE_AREAS : classificado
    KNOWLEDGE_AREAS ||--o{ COURSE_AREAS : classifica
    COURSES ||--o{ COURSE_PROFILES : direcionado
    LEARNING_PROFILES ||--o{ COURSE_PROFILES : relaciona
    TRACKS ||--o{ TRACK_PROFILES : direcionada
    LEARNING_PROFILES ||--o{ TRACK_PROFILES : relaciona
    STUDENTS ||--o{ STUDENT_LEARNING_PROFILES : seleciona
    LEARNING_PROFILES ||--o{ STUDENT_LEARNING_PROFILES : selecionado

    COURSES {
        int id PK
        string course_code UK
        string tool "texto legado mantido"
    }
    STUDENTS {
        int id PK
        string student_code UK
    }
    TOOLS {
        int id PK
        string code UK
        string name
        boolean active
    }
    TRACKS {
        int id PK
        string code UK
        string name
        boolean active
    }
    LEARNING_PROFILES {
        int id PK
        string code UK
        string name
        boolean active
    }
    KNOWLEDGE_AREAS {
        int id PK
        string code UK
        string name
        boolean active
    }
    COURSE_TOOLS {
        int course_id PK,FK
        int tool_id PK,FK
    }
    TRACK_COURSES {
        int track_id PK,FK
        int course_id PK,FK
        int position "opcional"
    }
    COURSE_AREAS {
        int course_id PK,FK
        int area_id PK,FK
    }
    COURSE_PROFILES {
        int course_id PK,FK
        int profile_id PK,FK
    }
    TRACK_PROFILES {
        int track_id PK,FK
        int profile_id PK,FK
    }
    STUDENT_LEARNING_PROFILES {
        int student_id PK,FK
        int profile_id PK,FK
    }
```

| Vínculo novo | Cardinalidade proposta | Restrições propostas |
|---|---|---|
| `course_tools` | curso 0..N ferramentas; ferramenta 0..N cursos | PK composta `(course_id, tool_id)`, FKs não nulas; duplicação do par proibida. |
| `track_courses` | trilha 0..N cursos; curso 0..N trilhas | PK `(track_id, course_id)`; `position` inteiro positivo ou nulo; uma posição não nula não se repete na mesma trilha; posições nulas não impõem ordem. |
| `course_areas` | curso 0..N áreas; área 0..N cursos | PK `(course_id, area_id)`; par único. |
| `course_profiles` | curso 0..N perfis; perfil 0..N cursos | PK `(course_id, profile_id)`; par único. |
| `track_profiles` | trilha 0..N perfis; perfil 0..N trilhas | PK `(track_id, profile_id)`; par único, sem herança automática para cursos. |
| `student_learning_profiles` | aluno 0..N perfis; perfil 0..N alunos | PK `(student_id, profile_id)`; par único. Registro de preferência/classificação, **não** concede acesso por si só. |

As PKs compostas identificam os vínculos e também impedem duplicatas; cada componente é FK não nula para a PK correspondente. Índices também serão necessários no lado inverso para consultas. Novas FKs devem impedir remoção física de um registro ainda referenciado, **sem cascata que apague cursos, alunos ou histórico**; preferir desativar e preservar vínculos. FKs e unicidade devem ser efetivas no banco suportado, com validação de não vazio, `position` e duplicidades também no servidor onde o engine não assegurá-las. SQLite deverá ativar `PRAGMA foreign_keys=ON` **em cada conexão aplicável**, com teste negativo; verificar compatibilidade dos dados legados antes de aplicá-lo. Não há presunção de que FKs antigas passem a existir.

As relações são opcionais para registros legados, por existirem como linhas em tabelas separadas. Elas não alteram matrículas, permissões, aprovação, `event_id`, curso sem relação nem identidade SCORM. Não há atribuição automática entre área, trilha e perfil, nem política de pré-requisitos inferida. O responsável aprovou os vínculos e a multiplicidade do desenho apresentado; caso fontes anteriores recuperadas apontem divergências, conciliá-las antes da implementação, sem presumir seu conteúdo.

**Catálogo e planejados:** o plano cita área, tema, níveis, duração, situação, trilhas e perfis. O desenho contempla vínculos acima; sem definições recuperadas, não cria enum ou semântica de tema/níveis. A forma de registrar cursos planejados sem pacote e torná-los inacessíveis ao player é parte de C1-04: a criação JSON `POST /courses` exige `scorm_path`, enquanto o upload gera esse caminho; as rotas existentes não garantem esse bloqueio somente por `catalog_status`. Não criar cursos fictícios com launcher inválido nem declarar que o desenho por si só cumpre C1-04. A expansão contratual de `/catalog`, incluindo `catalog_state`, pertence à C1-05.

## 3. Migração planejada — execução futura C1-02

1. **Inventário e bloqueio de escritores:** identificar explicitamente engine, banco, revisão, schema real, espaço, permissões, destino SCORM/logos e journal; parar todos os escritores de banco e publicação durante a janela. Não inferir o banco pelo diretório atual nem publicar em FTP durante a coleta/migração. Se engine/schema ou publicação pendente não forem entendidos, parar e preservar o estado.
2. **Backup pareado e verificado:** seguir o [guia operacional, seções 4–5](../GUIA_OPERACIONAL_LMS.md): snapshot consistente do banco, espelho SCORM incluindo ocultos/journal/staging e logos, revisão e configurações em custódia privada separada. Para SQLite, `tools/lms_snapshot.py backup` e `verify` exigem caminhos explícitos e confirmação humana de escritores parados. O utilitário não coleta FTP, não prova que o espelho remoto esteja completo e não serve para MySQL. Para outro engine, obter plano específico do operador/DBA. Testar restauração em destino segregado e guardar backup antes de qualquer alteração.
3. **Pré-validação:** registrar schema, contagens e comparação lógica segura de cursos, IDs/códigos, `tool`, eventos, matrículas, sessões, frequência, catálogo e journal, além dos hashes de arquivos. Identificar duplicidades/órfãos legados com consultas somente leitura e impedir a migração quando afetarem as novas FKs; não consertar ou excluir dados automaticamente. Tratar a ausência dos nomes/listas como ausência de dados de carga, não como permissão para inventá-los.
4. **Expandir sem reescrever:** a C1-02 criará apenas as tabelas e os índices/constraints novos aprovados, com controle de versão e verificação explícita do destino, inclusive em banco novo. Preservará todas as colunas existentes e seus valores, sem exclusão de `courses.tool`, atualização em massa ou alteração do `course_code`. Não executará importação C1-03. Scripts devem recusar engine/schema não suportado e estado parcial incompatível; idempotência e comportamento após falha serão comprovados, não presumidos. DDL e transações diferem entre engines; exigir estratégia específica testada para cada um.
5. **Ferramenta legada:** conservar `courses.tool` byte/valor lógico original, incluindo `NULL`, vazio e variantes. A C1-03 poderá levantar correspondências em relatório privado e utilizar somente mapeamento explícito aprovado e não ambíguo; não deduplicar por nome, substituir ou inferir vínculo silenciosamente. Até a transição estar implementada e validada, `/catalog` continua usando o texto antigo. Antes de liberar escrita pelas duas representações, definir fonte de verdade e sincronização transacional testada; em divergência, bloquear/reconciliar em vez de sobrescrever silenciosamente.
6. **Validar antes de abrir:** comparar estado e histórico anteriores, integridade física e lógica, FKs novas, anti-joins dos vínculos legados, contagens e hashes; conferir `/catalog`, login, matrículas e progresso em ambiente separado. Em caso de falha, manter escritores bloqueados, preservar logs/estado e seguir o rollback abaixo. Não usar `create_all` como migração de um banco existente.

## 4. Rollback e preservação de dados

**Via preferencial — retornar o código:** como a expansão é apenas aditiva e mantém as colunas antigas, voltar à release anterior **mantendo as tabelas C1**, desde que C1-02 tenha comprovado a compatibilidade da release antiga e que ela ignore as novas tabelas. Antes de qualquer retorno, parar escritores e preservar estado/logs. Se C1 já tiver novas escritas ou sincronização de `tool`, a equivalência dos dados legados deve ser demonstrada; se não estiver, manter a janela e reconciliar antes de liberar. Nunca apagar as tabelas C1 para “limpar” o banco.

**Restauração de backup — contingência controlada:** se o retorno de código não resolver, com escritores parados, tirar e verificar **um segundo backup pareado do estado atual** antes de qualquer restauração. Restaurar o backup pré-migração primeiro em destino isolado novo; comparar e reconciliar todas as escritas posteriores no banco e nos arquivos, inclusive novos históricos, contas, tokens e publicações. Simplesmente restaurar o snapshot anterior descartaria essas alterações: **não reabrir nem substituir a base ativa sem uma estratégia de reconciliação comprovada e autorização explícita**. Retornar conjunto coerente de código, banco, SCORM, logos e configuração; preservar journal. Seguir o guia sobre rotação de `AUTH_SECRET` ao restaurar contas, para evitar ressuscitar tokens revogados, e validar antes da reabertura.

Se backup, reconciliação, compatibilidade da release anterior ou destino dos arquivos não puderem ser comprovados, o rollback seguro fica **bloqueado** e o estado deve ser preservado para o operador; não prometer perda zero por apenas restaurar cópia antiga.

## 5. Verificações obrigatórias na C1-02 e carga C1-03

- **C1-02:** ensaiar upgrade em cópia representativa fictícia, reaplicação/idempotência, falha parcial e retomada controlada; validar instalação nova e schema completo com inicialização explícita. Comparar IDs, códigos, `tool`, sessões, matrículas, presença, eventos, catálogo, journal e arquivos antes/depois. Testar `NULL`, vazio, acentos e nomes parecidos, sem associação automática.
- **C1-02:** testar FKs e unicidade com dados válidos e inválidos, conexões SQLite com enforcement efetivo, anti-joins legados, colisões de `code`, nomes repetidos, ordem nula/duplicada, índices e transações no engine efetivamente suportado. Nenhuma comparação de maiúsculas, collation ou suporte a DDL em outro engine deve ser presumida.
- **C1-02:** verificar aplicação anterior com schema expandido e aplicação nova com dados antigos, endpoint de catálogo e seu formato anterior, matrícula e progresso; comprovar retorno de código e restauração em ambiente segregado. Testar também exclusão e desativação de cursos e alunos com e sem novos vínculos: FKs restritivas não podem causar perda de histórico ou falha não tratada na release utilizada para retorno. Simular escritas após migração e provar que o procedimento bloqueia restauração sem reconciliação; testar backup completo e falhas sem apagar evidências.
- **C1-03:** somente com as listas/JSON final e identificadores aprovados, implementar carga idempotente, relações e ordem, tratamento explícito de inconsistências e correspondência revisada com `tool`. C1-04/C1-05 tratam, respectivamente, planejados sem pacote e o novo contrato do catálogo.

## 6. Aprovação e encerramento

1. Aprovadas as entidades, FKs e cardinalidades do desenho, inclusive relações curso/perfil, trilha/perfil e aluno/perfil, sem herança automática de permissões e com ordem opcional por trilha.
2. Aprovada a manutenção de `courses.tool` durante a transição, com códigos estáveis fornecidos pela fonte, sem deduplicação automática, até haver mapeamento e sincronização comprovados.
3. Aprovados o plano de migração aditiva e o rollback preferencial por retorno de código sem excluir as novas tabelas, preservando dados legados; restauração de backup continua condicionada à preservação e reconciliação das escritas posteriores.

**Itens que podem seguir para C1-02/C1-03:** implementação e ensaios, detalhes por engine, identificação das fontes e carga nominal de 14/7, resolução de ambiguidades do texto legado, regras de planejados e contrato do catálogo nas tarefas correspondentes. Se as definições anteriores recuperadas contradisserem as cardinalidades aqui propostas, conciliar o desenho antes da implementação; não presumir que esta proposta as substitui.

**Conclusão:** com a aprovação do responsável pelo planejamento, **C1-01 = Concluído** no escopo de desenho e planejamento. A compatibilidade operacional, a implementação e os ensaios de migração e rollback permanecem na C1-02; nenhuma execução é presumida nesta entrega.

**Registro preparado para a planilha oficial:** C1-01 = **Concluído** — diagrama de entidades e plano de migração aditiva e rollback aprovados pelo responsável pelo planejamento; implementação e validação operacional seguem na C1-02. As listas nominais das 14 trilhas e dos 7 perfis ficam para a carga futura. A planilha não foi alterada nesta execução.
