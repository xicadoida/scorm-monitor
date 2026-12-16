# C1-02 — Migração incremental SQLite

**Recomendação: C1-02 = Concluído para SQLite**, com prova local isolada de banco legado, instalação nova e retorno à versão anterior. O critério é “Banco existente migra sem perda e fresh install também funciona”. Não houve acesso ou migração de banco real, VPS, produção ou homologação. A execução operacional no ambiente do usuário e a compatibilidade de outros engines não foram comprovadas.

## Implementação

- [backend/models.py](../../backend/models.py): quatro entidades `tools`, `tracks`, `learning_profiles`, `knowledge_areas` e seis tabelas de associação do [desenho aprovado C1-01](FECHAMENTO_C101.md), com PKs, FKs restritivas, pares únicos, índices inversos e validações de código, estado e posição. Não são criados registros de trilhas ou perfis.
- [backend/database.py](../../backend/database.py): ativa `PRAGMA foreign_keys=ON` a cada conexão do engine SQLite do backend. Não adiciona FKs às relações legadas nem altera seus valores.
- [backend/migrate_c1_02.py](../../backend/migrate_c1_02.py): migração SQLite aditiva `C1-02-001`, com tabela de versões própria, destino absoluto existente e confirmação explícita. Usa transação `BEGIN IMMEDIATE`, valida integridade e esquema legado e recusa estados C1 parciais/incompatíveis. Reexecução confere a estrutura e não repete alterações. Instalação nova criada por `Base.metadata.create_all` pode registrar a versão se as tabelas C1 estiverem vazias e corresponderem ao esquema esperado.
- [backend/tests/test_migration_c102.py](../../backend/tests/test_migration_c102.py): testes com SQLite descartável e dados fictícios, inclusive execução da release anterior real em diretório temporário extraído de Git.

As tabelas e colunas legadas são mantidas, inclusive `courses.tool`. Nenhuma conversão automática de ferramenta, importação de listas, alteração de frontend, player ou contrato de catálogo foi implementada. Os novos vínculos são opcionais e não concedem permissões.

## Verificações e resultados

Ambiente: Windows, Python **3.12.10**, SQLAlchemy **2.0.50**, FastAPI **0.136.3** e HTTPX **0.28.1**. Testes usando somente bancos/arquivos temporários, conta sintética, e-mail desativado, `.env` desativado e guard de rede local.

| Verificação | Resultado obtido |
|---|---|
| Testes direcionados finais | **10 aprovados**, 0 falhas/erros; `python -m unittest discover -s tests -p test_migration_c102.py -v`, executado em `backend/`. |
| Regressão backend | **229 aprovados**, 0 falhas/erros, executados pelo worker isolado de `tools/run_regressions.py`. Essa rodada incluiu a versão anterior de 9 testes C1-02; depois foi acrescentado e executado o décimo teste direcionado de arquivamento na release atual, sem alteração da implementação. |
| Base existente | Comparação das linhas de todas as tabelas legadas antes/depois, incluindo cursos, valores `tool` nulo/vazio/variantes, matrículas, sessões, evento, frequência, catálogo e journal; hash de arquivo SCORM fictício preservado. Nenhum vínculo de ferramenta foi inferido. |
| Instalação nova | `Base.metadata.create_all` em banco vazio criou estruturas legadas e C1; a migração registrou a versão, e a reexecução foi aceita. A inicialização deve registrar a versão **antes de inserir dados C1**. |
| Integridade | Foram exercitados FKs, pares únicos, códigos distintos por maiúsculas no SQLite, código vazio, posições inválidas/duplicadas e restrição de exclusão. `foreign_key_check` passou; teste separado verificou FK ativa após reconexão do engine atual. |
| Falha e reexecução | Falhas injetadas após DDL e antes do commit preservaram o estado legado; nova tentativa concluiu. Schema C1 parcial incompatível foi recusado sem modificação silenciosa. CLI recusou confirmação divergente e arquivo inexistente. |
| Retorno de código | A release real `29cbced02a58c82304176c625f2c145519508fa6` foi extraída com `git archive` e iniciada em subprocesso isolado contra a fixture migrada, com vínculos C1 existentes. Login, catálogo legado, consulta de progresso, arquivamento de curso e desativação de aluno funcionaram; vínculos C1 e histórico de sessão permaneceram. A release atual foi testada separadamente nos mesmos tipos de operações com FK ativa. |

A regressão usa os testes históricos e atuais do checkout; os 229 resultados não são uma execução de frontend nem comprovam integrações remotas. Os logs brutos desta execução não foram adicionados ao repositório. A reprodução do teste de retorno de código requer Git e o objeto da revisão `29cbced...` disponíveis localmente; clone raso que não a contenha não comprova esse cenário.

## Comando de migração — somente após autorização e backup

O executável aceita **somente um arquivo SQLite já existente**, por caminho absoluto, repetido como confirmação. Não há execução automática no startup nem neste trabalho. Em uma janela autorizada, antes de executar: parar escritores, verificar backup pareado de banco/SCORM/logos e journal conforme o [guia operacional](../GUIA_OPERACIONAL_LMS.md), confirmar o destino exato e aplicar previamente as migrações legadas necessárias. A migração recusa caminho relativo, arquivo inexistente, link simbólico final, hardlink e schema anterior incompatível; não cria um banco por engano.

Exemplo Linux, a partir de `backend/`, com caminho ilustrativo que deve ser substituído e conferido pelo operador:

```bash
PYTHON_DOTENV_DISABLED=1 DATABASE_URL='sqlite:///:memory:' \
  python migrate_c1_02.py \
  --database /caminho/absoluto/banco.sqlite \
  --confirm-target /caminho/absoluto/banco.sqlite
```

O destino da migração é o arquivo explícito; a configuração em memória acima evita que o engine criado ao importar os modelos dependa de `.env` ou de um driver externo. Sem essa configuração, `database.py` ainda lê sua configuração ao importar os modelos e cria um engine sem conectá-lo; URL inválida ou driver ausente pode impedir o início. Isso não substitui a configuração real do serviço após a migração.

Para **instalação nova**, criar primeiro o schema completo a partir de `Base.metadata` em um banco novo explicitamente configurado; executar então a migração acima para registrar a versão, antes de qualquer carga C1. Não usar `create_all` como mecanismo de upgrade de uma base já existente. Uma base C1 sem versão que já contenha dados é recusada para análise manual.

## Rollback e limites

O retorno de código validado no teste usa a release anterior, mantém as tabelas e dados C1 e exercita os fluxos de arquivamento/desativação existentes. Não elimina a necessidade de parar escritores, verificar compatibilidade e preservar o estado antes de uma operação real. **A release anterior não habilita `PRAGMA foreign_keys` por conexão**: a prova não garante que ela impeça operações SQL externas de criar órfãos. Ao retornar, não permitir escrita C1 externa e impedir exclusões físicas ou alterações não verificadas; validar/reconciliar antes de liberar qualquer operação que possa afetar vínculos. O teste não prova todos os fluxos possíveis da release antiga.

Se for necessário restaurar backup em vez de apenas voltar o código, seguir o [plano C1-01](FECHAMENTO_C101.md): parar escritores, preservar um segundo backup do estado posterior, restaurar em destino separado e reconciliar mudanças posteriores antes de qualquer troca autorizada. Restaurar diretamente a cópia antiga pode perder gravações novas; não foi demonstrada reconciliação automática.

Outras limitações: suporte de migração **somente SQLite**; MySQL/outros engines e suas collations não foram testados. O esquema/constraints esperados são conferidos estritamente; tabelas parciais ou não equivalentes exigem análise manual. A migração não valida todo vínculo lógico legado nem faz backup ou coleta FTP automaticamente. O planejamento de carga, mapeamento do texto `tool`, arquivos finais de 14 trilhas/7 perfis e sincronização dos dois formatos pertencem à C1-03 e posteriores.

**Resumo para planilha:** C1-02 = **Concluído para SQLite** — migração incremental aditiva e reexecutável, instalação nova e retorno à release anterior demonstrados em ambiente local com dados fictícios; 10 testes direcionados e regressão backend de 229 testes aprovados. Sem migração real; escopo MySQL e restauração operacional não comprovados.
