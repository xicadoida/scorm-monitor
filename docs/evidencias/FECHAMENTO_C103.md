# C1-03 — Importador de trilhas e perfis: implementação parcial

**Status recomendado: Em andamento.** O importador foi exercitado com dados fictícios, mas a fonte nominal final aprovada ainda não foi localizada. Não é possível conferir as 14 trilhas, os 7 perfis ou seus vínculos reais sem essa fonte. Os números são informados no planejamento, não comprovados por esta execução. Não houve acesso a VPS, homologação, produção ou banco real, nem deploy, commit ou push.

## Busca e implementação

A [referência do planejamento](auditoria-v3/PLANILHA_REFERENCIA.json) menciona `trilhas.json` final; o [dicionário M1-01](M1-01_DICIONARIO_PARA_APROVACAO.md) e o [desenho C1-01](FECHAMENTO_C101.md) registram os quantitativos, sem a relação nominal completa. A busca dirigida no checkout e por nomes de arquivos no histórico Git local não encontrou as listas. Isso não exclui arquivos em outras máquinas ou fontes não consultadas.

- [backend/c1_importer.py](../../backend/c1_importer.py): importação aditiva e transacional para SQLite com prévia padrão; aceita arquivo JSON versionado e banco explícito, já existente e com a C1-02 registrada. Não utiliza `.env` nem executa migrações.
- [backend/tests/test_c1_importer.py](../../backend/tests/test_c1_importer.py): testes isolados de validação, prévia, vínculos, idempotência e preservação.

O importador confere integridade, FKs e aspectos do esquema C1, rejeita caminhos finais simbólicos e hardlinks, habilita FKs na conexão, valida a entrada integralmente e abre a aplicação com `BEGIN IMMEDIATE`. Em caso de erro durante a escrita, reverte a transação. Não cria ou atualiza cursos/alunos, não apaga registros, não concede permissões e não infere relações do texto legado `courses.tool`. A prévia abre o banco em modo somente leitura; a aplicação recalcula o plano sob a transação, portanto o resultado pode mudar se houver escritas entre as duas operações.

## Formato de entrada provisório

O contrato abaixo é **técnico e não substitui a fonte pedagógica aprovada**. É preciso adaptar e conferir a fonte quando ela for recebida. As listas podem ser omitidas quando vazias; não se exige que um arquivo contenha necessariamente todos os cadastros. Exemplo inteiramente fictício:

```json
{
  "version": 1,
  "tools": [{"code": "tool-teste", "name": "Ferramenta fictícia"}],
  "tracks": [{"code": "track-teste", "name": "Trilha fictícia"}],
  "learning_profiles": [{"code": "profile-teste", "name": "Perfil fictício"}],
  "knowledge_areas": [{"code": "area-teste", "name": "Área fictícia"}],
  "course_tools": [{"course_code": "curso-existente", "tool_code": "tool-teste"}],
  "track_courses": [{"track_code": "track-teste", "course_code": "curso-existente", "position": 1}],
  "course_areas": [{"course_code": "curso-existente", "area_code": "area-teste"}],
  "course_profiles": [{"course_code": "curso-existente", "profile_code": "profile-teste"}],
  "track_profiles": [{"track_code": "track-teste", "profile_code": "profile-teste"}],
  "student_learning_profiles": [{"student_code": "aluno-existente", "profile_code": "profile-teste"}]
}
```

Os códigos de curso e aluno do exemplo têm de existir no banco de teste para que a entrada seja aceita. As demais referências podem apontar para entidades já existentes ou declaradas no mesmo arquivo. Identificação por código é exata, sensível a maiúsculas/minúsculas e sem normalização ou correspondência por nome. Código e nome não podem ser vazios, ter espaços nas extremidades ou caracteres de controle; há limites de 100 e 255 caracteres, respectivamente. Os campos `active`, booleano opcional, e `position`, inteiro positivo opcional ou `null`, seguem o esquema aprovado. Ausência de `active` cria uma entidade ativa, mas não altera o estado da existente; ausência de `position` não modifica posição existente e cria novo vínculo sem posição. Para conferir esses valores de registros existentes, inclua-os explicitamente.

Códigos duplicados, chaves JSON repetidas, pares duplicados, posições conflitantes, campos não reconhecidos, referências desconhecidas e divergências com nomes, estados ou posições existentes são recusados sem sobrescrever dados. Uma entidade existente inativa não é reativada automaticamente. Relações explícitas com registros inativos não alteram seu estado. Não há propagação de perfil ou criação automática de vínculos por associação indireta.

## Prévia, aplicação e conferência

No diretório `backend/`, substitua os caminhos por um **banco de teste** SQLite absoluto e um JSON de teste, ambos existentes. A instalação nova deve ter registrado a versão `C1-02-001` conforme [C1-02](FECHAMENTO_C102.md). Exemplo de prévia, sem gravação lógica no banco:

```bash
python c1_importer.py --database /caminho/absoluto/teste.sqlite --input /caminho/entrada-teste.json
```

Após revisar a prévia, para aplicar **somente no banco de teste explicitamente autorizado**:

```bash
python c1_importer.py --database /caminho/absoluto/teste.sqlite --input /caminho/entrada-teste.json --apply
```

A saída JSON mostra `counts` por entidade e tabela de vínculos: `input` é o número recebido, `insert` a quantidade nova e `existing` a quantidade já existente entre os itens da entrada. **Não são totais globais do banco.** `insert_plan` identifica os itens e pares que serão inseridos; pode conter códigos de alunos, portanto trate a saída como informação restrita. Depois de aplicar, repita a prévia com o mesmo arquivo: `insert` deve ser zero em todas as categorias e `existing` igual a `input`. Isso verifica os vínculos e valores efetivamente especificados; campos opcionais omitidos não são comparados. A operação é aditiva e não remove dados ausentes da entrada.

Para uma futura carga real serão necessários fonte aprovada, revisão dos códigos e vínculos, prévia, backup verificado, destino e janela autorizados, conferência dos resultados e reexecução. Este documento não autoriza nem executa essas ações. A prévia não garante que o estado não seja alterado por outro escritor antes da aplicação. Não se deve colocar dados pessoais ou saídas de carga real em evidências públicas.

## Testes e limites

Em Windows com Python **3.12.10**, `.env` desabilitado, `DATABASE_URL=sqlite:///:memory:`, credenciais fictícias, e-mail desabilitado, guard de rede e arquivos/bancos temporários:

| Execução em `backend/` | Resultado |
|---|---|
| `python -m unittest discover -s tests -p test_c1_importer.py -v` | **11 aprovados**, 0 falhas/erros, 6,858 s. |
| `python -m unittest discover -s tests -p test_migration_c102.py -v` | **10 aprovados**, 0 falhas/erros, 29,515 s. |

O primeiro conjunto compara contagens e os seis vínculos por código, verifica reexecução, dados legados, entrada inválida, JSON com chave duplicada, schema incompleto, modo CLI e reversão com falha induzida por trigger. O segundo exercita a migração e compatibilidade da C1-02, incluindo instalação nova. Foi observado aviso de depreciação `datetime.utcnow` de SQLAlchemy/modelos, sem falha. Não foi executada a suíte completa nem um teste de carga real ou de outros engines.

**Menor pendência para encerrar:** receber as listas aprovadas e seus códigos/vínculos, prepará-las no formato ou adaptá-las sem inventar conteúdo e, em banco isolado, conferir as contagens e associações reais, além de demonstrar reexecução sem duplicação. Eventuais ambiguidades devem ser resolvidas com o responsável antes de qualquer carga. Após essa conferência, avaliar novamente o critério oficial.

**Registro sugerido para a planilha:** C1-03 = **Em andamento** — importador SQLite validado com fixtures; aguardando listas finais aprovadas e conferência dos totais/vínculos reais. A planilha não foi alterada.
