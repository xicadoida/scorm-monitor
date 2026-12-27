# C1-04 — Cadastro de cursos em lote

16/12/2026. Base `dev`, `a47629cf7df5a49ad521a2b1bfff54d36b512c07`, com alterações locais preservadas. Implementação e verificações exclusivamente locais; não houve acesso a VPS/HML/produção, migração real, carga editorial definitiva, deploy, commit ou push.

**Recomendação formal: Em andamento.** O critério oficial exige contagens, vínculos e visibilidade conforme o dicionário e os arquivos aprovados. Os testes sintéticos não substituem essa conferência. C1-01/C1-02/C1-03 não foram reabertas.

**Atualização documental e revisão pré-merge:** os resultados abaixo foram conferidos nos artefatos existentes, sem executar testes novos. Somente este relatório foi editado. A leitura Git usou referências locais, sem fetch ou qualquer operação de publicação/alteração de branches. As evidências de 16/12 permanecem preservadas; esta atualização não registra execução nova nem homologação.

## Implementação

- [c1_importer.py](../../backend/c1_importer.py) continua sendo a entrada única C1, com JSON `version: 1`, prévia padrão somente leitura e escrita somente por `--apply`. A chave opcional `courses` utiliza [c1_course_import.py](../../backend/c1_course_import.py); documentos C1-03 sem essa chave conservam o formato anterior.
- O lote inteiro é validado antes da escrita. Cursos, entidades e vínculos são aplicados na mesma transação SQLite `BEGIN IMMEDIATE`, com FKs habilitadas e rollback integral em caso de falha. Não há migração implícita, leitura de `.env`, publicação FTP ou escolha implícita de banco pelo importador.
- Novos códigos obedecem à validação SCORM; códigos de registros existentes são tratados literalmente, sem normalizar espaços, acentos, caixa, nomes ou URLs. Códigos duplicados, referências inválidas, estados conflitantes, cursos arquivados/inativos e códigos com journal de publicação são recusados. Journal `committed` ainda aguardando limpeza também bloqueia edição; o importador nunca o remove.
- Novos cursos são `publication_state=planned`, `scorm_path=NULL`, `catalog_status=coming_soon`, sem arquivos fictícios. Não há promoção para publicado pela carga. Títulos podem repetir; não são usados como identidade.
- Atualizações exigem `update` e `expected` com as mesmas chaves. Campo omitido é preservado; valor divergente do esperado bloqueia o lote. Se o valor desejado já estiver gravado, a reexecução é um no-op. Não há reativação, alteração de código/ID, evento, nota, caminho SCORM ou estado de publicação pela atualização editorial.
- Ferramentas, trilhas, áreas e perfis usam as quatro entidades e relações C1 existentes, por códigos explícitos. Podem já estar cadastrados ou ser declarados no mesmo lote. `courses.tool` só muda se sua alteração for explicitamente autorizada com `expected`; não é convertido automaticamente em `course_tools` nem sobrescrito por seus vínculos. As associações não concedem permissões.
- A resposta conserva `counts` e `insert_plan` da C1-03; com `courses`, acrescenta contagem de atualizações, `update_plan` e `course_state` antes/depois. Os `counts` medem o lote; `course_state` resume o banco. Prévia não reserva o plano: o apply recalcula tudo sob transação.

## Publicação, visibilidade e bloqueio

[models.py](../../backend/models.py) e [migrate_c1_04.py](../../backend/migrate_c1_04.py) acrescentam somente duas colunas: `publication_state` (`planned`/`published`) e `catalog_visible` (booleano), com constraints e registro separado `C1-04-001`. A migração requer C1-02, banco existente absoluto e confirmação do destino; não altera valores de colunas anteriores, cursos, matrículas, sessões, vínculos ou arquivos. Instalação nova registra o esquema equivalente; reexecução confere o estado. Falhas durante DDL revertem a transação.

Legados recebem `published` e visibilidade verdadeira por compatibilidade. Isso **não revalida a existência/integridade de cada pacote antigo**. A C1-02 recebeu apenas o ajuste necessário para não exigir antecipadamente colunas da expansão posterior C1-04, mantendo possível aplicar C1-02 → C1-04.

[course_availability.py](../../backend/course_availability.py) centraliza a condição operacional: curso ativo, estado `published`, caminho não vazio e rótulo diferente de `coming_soon`. Essa condição é usada nas matrículas administrativas e do aluno, sessões e regras de escopo reutilizadas pelo gateway. Matrícula/sessão antiga não libera um planejado; o gateway revalida a condição ao autorizar arquivos, sem alterar os controles de identidade/evento da C0-07 ou da C0-02.

| Situação | Descoberta | Matrícula / execução |
|---|---|---|
| Planejado visível | `/catalog` como `coming_soon`; Todos os Cursos como “Em breve” | Negadas no servidor; botões/handlers bloqueados. |
| Planejado oculto | Ausente dos catálogos públicos | Negadas, inclusive com matrícula antiga ou link direto. |
| Publicado visível | Comportamento anterior | Mantém autenticação, matrícula e escopo de evento. |
| Publicado oculto | Ausente da descoberta pública | Matrícula existente mantém acesso; ocultação não é revogação de autorização. |
| Arquivado/inativo | Ausente das listagens públicas | Continua bloqueado; histórico preservado. |

O JSON externo `/catalog` conserva as nove chaves anteriores por curso. As rotas internas `/courses/public` e `/students/{code}/courses` acrescentam estado/visibilidade/`executable`; o Dashboard mantém compatibilidade com payloads legados. App bloqueia abertura de planejados também ao resolver link direto. O teste de navegador C1-04 usa o Dashboard real com API simulada; não é uma nova homologação remota nem uma prova integral do link direto do App.

Criar por `POST /courses` agora cadastra um planejado, mesmo se um cliente legado enviar um caminho. Esse caminho não comprova publicação e não concede execução. `PUT /courses/{code}` não aceita `publication_state` ou `scorm_path`; alterar apenas `active`, rótulo ou visibilidade não publica o curso.

A publicação posterior usa a rota existente `POST /courses/{course_code}/replace-file`: valida ZIP/manifesto, staging, hashes, swap e journal da C0-01. Somente no commit durável do publicador são alterados caminho, estado para `published` e rótulo do planejado para `active`, preservando identidade e vínculos. Visibilidade oculta é preservada. A primeira publicação recusa pasta FTP já existente para não substituir arquivos órfãos; falhas preservam o planejado e a recuperação existente. Não foi implementado o fluxo editorial completo da C1-09.

## Arquivo de entrada

Exemplo autossuficiente e inteiramente fictício: [c104-cursos-ficticios.json](../exemplos/c104-cursos-ficticios.json). Ele cria dois planejados (um visível, outro oculto), quatro entidades de teste e seus vínculos. Não representa cursos, trilhas ou perfis reais.

Entrada mínima:

```json
{
  "version": 1,
  "courses": [{
    "course_code": "exemplo-planejado",
    "create": {"title": "Exemplo fictício", "catalog_visible": true}
  }]
}
```

Campos de `create`: `title` obrigatório; `catalog_visible` (padrão verdadeiro), `catalog_status` (somente `coming_soon`), `event_id` (nulo ou evento ativo), `tool`, `duration_hours`, `catalog_url`, `thumbnail_url`, `short_description`. Não aceita caminho, estado de publicação, nota ou IDs. Ausência de metadados cria valores nulos; um `create` repetido exige correspondência exata e nunca sobrescreve registro existente. Após publicar ou editar o curso, um lote antigo de criação conflitante deve ser conciliado, não reaplicado à força.

Campos de `update`: `title`, `tool`, `duration_hours`, `catalog_url`, `thumbnail_url`, `short_description`, `catalog_visible`, `catalog_status`, com `expected` obrigatório por campo. Planejado mantém `coming_soon` na carga. Exemplo:

```json
{
  "version": 1,
  "courses": [{
    "course_code": "exemplo-planejado",
    "expected": {"title": "Exemplo fictício"},
    "update": {"title": "Exemplo fictício revisado"}
  }]
}
```

Os seis tipos de vínculo C1-03 permanecem disponíveis; o arquivo de exemplo demonstra `course_tools`, `track_courses` (posição opcional), `course_areas`, `course_profiles` e `track_profiles`. Não há associações inferidas por nome. `catalog_url` é endereço editorial, não localização de pacote.

## Reprodução somente com banco descartável

Na raiz, com o venv/dependências existentes. Este exemplo não usa o banco configurado na aplicação. Não trocar os caminhos temporários por um banco real:

```powershell
$raiz = (Get-Location).Path
$python = Join-Path $raiz '.venv-c001/Scripts/python.exe'
$env:PYTHON_DOTENV_DISABLED = '1'
$env:DATABASE_URL = 'sqlite:///:memory:'
$pastaTeste = Join-Path ([IO.Path]::GetTempPath()) ('iaclube-c104-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $pastaTeste | Out-Null
$bancoTeste = Join-Path $pastaTeste 'ficticio.sqlite'
Push-Location backend
try {
  & $python -c "import sys; from pathlib import Path; from sqlalchemy import create_engine; from database import Base; import models; p=Path(sys.argv[1]); assert p.is_absolute() and not p.exists(); e=create_engine('sqlite:///'+p.as_posix()); Base.metadata.create_all(e); e.dispose()" $bancoTeste
  if ($LASTEXITCODE) { throw 'Falha ao criar banco fictício' }
  & $python migrate_c1_02.py --database $bancoTeste --confirm-target $bancoTeste
  if ($LASTEXITCODE) { throw 'Falha C1-02' }
  & $python migrate_c1_04.py --database $bancoTeste --confirm-target $bancoTeste
  if ($LASTEXITCODE) { throw 'Falha C1-04' }
  & $python c1_importer.py --database $bancoTeste --input ../docs/exemplos/c104-cursos-ficticios.json
  if ($LASTEXITCODE) { throw 'Prévia recusada' }
  & $python c1_importer.py --database $bancoTeste --input ../docs/exemplos/c104-cursos-ficticios.json --apply
  if ($LASTEXITCODE) { throw 'Carga fictícia recusada' }
  & $python c1_importer.py --database $bancoTeste --input ../docs/exemplos/c104-cursos-ficticios.json
  if ($LASTEXITCODE) { throw 'Conferência recusada' }
} finally { Pop-Location }
```

Na última prévia: `insert=0` e `update=0` em cursos, e nenhuma inserção nas entidades/vínculos já carregados. O exemplo cria somente um banco novo e não inicia serviços. As variáveis de teste valem para este terminal; não usá-lo para iniciar um ambiente operacional sem configurar o ambiente próprio.

## Verificações e evidências

Ambiente local: Python 3.12.14, Node 24.22.1, Microsoft Edge e Playwright Core já disponíveis. O executor usa banco temporário, e-mail desabilitado, configuração fictícia e bloqueio de rede Python fora de loopback. Não foi preciso instalar dependências nem executar a API operacional.

As rodadas encerradas têm escopos e resultados independentes. Não somar seus testes nem transformar a repetição de um módulo em aprovação da suíte backend inteira:

| Verificação | Resultado / evidência |
|---|---|
| Primeira rodada focada | 25 testes de importação/acesso + 9 de migração aprovados. [Logs](c104/20261216-focal-01/RESULTADOS.json); antecede dois testes adicionais de integração/colisão FTP. |
| Rodada backend ampla — `20261216-backend-02` | **277 testes executados: 276 aprovados, 0 falhas de asserção, 1 erro, 0 ignorados; `successful=false`.** [Resumo do worker](c104/20261216-backend-02/backend-results.json), [comando/exit code/hashes](c104/20261216-backend-02/RESULTADOS.json) e [log completo](c104/20261216-backend-02/backend.txt). O erro foi no teste de execução da release anterior: a chamada `git archive` terminou com código 128. Esta rodada não está aprovada. |
| Subconjuntos C1-04 dentro da rodada ampla | Importador: 16 aprovados; acesso/publicação: 11 aprovados; migração C1-04: 9 aprovados, sem falhas/erros/ignorados nesses módulos. São subconjuntos dos 277, não uma rodada a acrescentar ao total. [Contagens por módulo](c104/20261216-backend-02/backend-results.json). |
| Repetição direcionada — `20261216-migracao-final` | **10 testes executados e aprovados**, encerramento `OK`, `exit_code=0`. O comando limita a descoberta a `test_migration_c102.py`. [RESULTADOS.json](c104/20261216-migracao-final/RESULTADOS.json) e [migration-c102.txt](c104/20261216-migracao-final/migration-c102.txt). Na **linha 11** do log, `test_previous_release_executes_archive_and_deactivate_with_new_links` está `ok`; linhas 15 e 17 registram `Ran 10 tests` e `OK`. Confirma esse teste e o módulo reexecutado; não é execução da suíte completa. |
| Frontend unitário | 35 aprovados, 0 falhas/ignorados. [Log](c104/20261216-regressao-01/frontend-unit.txt). |
| Navegador local | 44 cenários aprovados, 0 falhas/ignorados: login 6, identidade 10, planejados 5, administração 1, isolamento 12 e gateway 10. [Resultados](c104/20261216-regressao-01/RESULTADOS.json). Não somar os cenários repetidos como cobertura nova. |
| Fixture corrigido | Cinco cenários C1-04 repetidos e aprovados após exportar o componente para atender ao lint; build dos fixtures aprovado. [Resultados finais frontend](c104/20261216-frontend-final/RESULTADOS.json). |
| Lint final | 0 erros e 7 avisos anteriores. A primeira rodada teve um erro `react-refresh/only-export-components` no novo fixture, corrigido com `export default`; a falha permanece [registrada](c104/20261216-qualidade-01/RESULTADOS.json). |
| Build de aplicação/player | Aprovado em diretório temporário externo, com origens `*.tests.invalid`, CSP privada conferida e sem copiar `public/scorm`. [Resultado e hashes](c104/20261216-qualidade-01/RESULTADOS.json). Não é um build para publicar. |
| Executor | Quatro testes aprovados e falha deliberada detectada corretamente. [Log](c104/20261216-regressao-01/runner-unit.txt). |

A primeira execução ampla, em [20261216-regressao-01](c104/20261216-regressao-01/RESULTADOS.json), teve **timeout do backend aos 300 segundos**; seu resultado global é corretamente `successful=false`, apesar de todas as verificações frontend terem passado. O [log do timeout](c104/20261216-regressao-01/backend.txt) permanece preservado. Não se considera essa rodada aprovada.

A rodada backend seguinte, `20261216-backend-02`, concluiu os 277 testes com limite de 900 segundos, mas terminou com o erro descrito na tabela. Depois, o ajuste local de `backend/tests/test_migration_c102.py` restringiu a exceção `safe.directory` ao caminho exato do checkout e à própria chamada Git, sem configuração global; a repetição direcionada passou os dez testes. **Não há, nesses artefatos, uma execução integral posterior aprovada após o ajuste.** Os resultados amplos não foram reescritos, e a repetição não os substitui retroativamente.

Para reproduzir a rotina completa na raiz, fornecendo o caminho local de `node.exe` no PATH e Playwright Core instalado:

```powershell
$python = (Resolve-Path .venv-c001/Scripts/python.exe).Path
$nodeBin = Join-Path $env:USERPROFILE '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin'
$playwright = Join-Path $env:USERPROFILE '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs'
$env:PATH = $nodeBin + ';' + $env:PATH
$saida = Join-Path ([IO.Path]::GetTempPath()) ('c104-regressao-' + [guid]::NewGuid().ToString('N'))
& $python tools/run_regressions.py --playwright-core $playwright --output-dir $saida
if ($LASTEXITCODE) { throw 'Verificar logs da regressão' }
node node_modules/eslint/bin/eslint.js .
if ($LASTEXITCODE) { throw 'Lint recusado' }
```

Os caminhos de Node/Playwright acima são os encontrados nesta estação; em outro computador, substituir pelos executáveis existentes. O executor mantém seu limite padrão de 300 segundos; em estação lenta ele pode não concluir o backend. Não aumentar a contagem de aprovados ou omitir uma falha por esse motivo.

Reprodução da repetição backend com 900 segundos, log no terminal e o mesmo ambiente/guard versionado (na raiz, com `$python` definido acima):

```powershell
$resultadoBackend = Join-Path ([IO.Path]::GetTempPath()) ('c104-backend-' + [guid]::NewGuid().ToString('N') + '.json')
@'
import subprocess, sys, tempfile
from pathlib import Path
from tools.run_regressions import safe_env
root = Path.cwd()
target = Path(sys.argv[1])
if target.exists():
    raise SystemExit('Saída já existe; escolha outro destino')
with tempfile.TemporaryDirectory(prefix='c104-backend-') as temporary:
    command = [sys.executable, str(root/'tools/run_regressions.py'), '--worker-backend', str(target)]
    result = subprocess.run(command, cwd=root/'backend', env=safe_env(Path(temporary).resolve()), timeout=900)
    raise SystemExit(result.returncode)
'@ | & $python - $resultadoBackend
if ($LASTEXITCODE) { throw 'Backend recusado; conferir a saída' }
```

Com os mesmos guard/configuração temporária do executor, os comandos focados executados em `backend/` foram `python -B -m unittest discover -s tests -p 'test_c104*.py' -v` e `python -B -m unittest discover -s tests -p test_migration_c104.py -v`. Comandos completos, cwd, versões e hashes constam dos JSON de evidências. Não executar os comandos sem preparar a configuração isolada conforme a rotina.

## Arquivos desta entrega

| Grupo | Arquivos |
|---|---|
| Importação | `backend/c1_importer.py`, `backend/c1_course_import.py`. |
| Esquema | `backend/models.py`, `backend/migrate_c1_04.py`, ajuste compatível em `backend/migrate_c1_02.py`. |
| Disponibilidade | `backend/course_availability.py`, `backend/event_utils.py`, `backend/schemas.py`; rotas `courses`, `catalog`, `enrollments`, `sessions`; `backend/scorm_publication.py`. |
| Interface | `src/App.jsx`, `src/pages/Dashboard.jsx`, `src/utils/courseAvailability.js`. |
| Testes | `backend/tests/test_c104_importer.py`, `test_c104_access.py`, `test_migration_c104.py`; ajuste local da chamada Git em `backend/tests/test_migration_c102.py`; `tests/frontend/courseAvailability.test.mjs`, `coursePlanning.browser.mjs` e fixtures `course-planning.html/.jsx`. |
| Execução | `tools/run_regressions.py` inclui os cinco novos cenários; `tools/regression_frontend_build.mjs` compila seu fixture. |
| Documentação | Este relatório, `docs/exemplos/c104-cursos-ficticios.json` e evidências em `docs/evidencias/c104/`. O procedimento de deploy anterior foi preservado. |

## Preservação e limites

- O teste de 111 cursos cria **111 registros totalmente fictícios**, compara todas as colunas/IDs anteriores, matrículas, sessões e hash de um arquivo sintético, antes/depois da carga. A migração também compara colunas legadas, vínculos e arquivo sintético, inclusive rollback com falhas induzidas. Isso testa a estratégia de preservação; não é conferência do banco operacional.
- O `cursos.json` local não foi usado como lote nem convertido. SHA-256 preservado: `c5b18513b168cce6e27bae661f75a2372db60cbe6f0955c1eb6e13b288d36bcd`. Seus 111 registros não são declaração de integridade de 111 pacotes reais; nenhum banco/cadastro real foi alterado.
- O armazenamento FTP dos novos testes HTTP/publicação é simulado com falhas controladas; o gateway entrega arquivos fictícios locais. Os ensaios não comprovam configuração TLS/FTPS ou permissões da hospedagem real. Testes de navegador usam fixtures locais e bloqueiam recursos externos.
- A migração e o importador suportam SQLite; não há alegação de suporte a migração MySQL. Não houve carga definitiva, migração real ou alteração de infraestrutura. As garantias do gateway dependem de sua ativação e da remoção de cópias públicas conforme C0-02; esta entrega não altera servidores estáticos reais.
- Em futura publicação autorizada: aplicar C1-02 e C1-04 pertinentes antes de reiniciar os serviços backend afetados no VPS. Frontend requer build próprio e envio manual na Hostinger; fontes JSX/CSS não são enviados separadamente. Seguir [o procedimento de ambientes](../PROCEDIMENTO_DEPLOY_HML_PRODUCAO.md), sem reaplicar provisionadores históricos.

## Pendência para encerramento formal

### Conferência do lote editorial aprovado

Receber o arquivo definitivo e registrar fonte, versão e responsável pela aprovação. Conferir separadamente:

1. **Códigos:** `course_code` estável, correspondência explícita com cursos existentes, códigos novos e reservados por arquivados; não deduzir identidade de título ou URL.
2. **Totais:** contagens aprovadas de cursos disponíveis, planejados e não publicados, incluindo escopos de evento pertinentes; não presumir a distribuição histórica 29/52.
3. **Estados:** classificação editorial e condição de publicação de cada item, sem fabricar caminho ou pacote SCORM para planejados.
4. **Visibilidade:** presença/ausência esperada no catálogo e indisponibilidade de execução de planejados, conforme a política aprovada.
5. **Vínculos:** códigos e pares explícitos com trilhas, perfis, ferramentas e áreas, incluindo posição na trilha quando definida e conciliação do texto legado `tool`, sem associações inferidas.

Depois: prévia do lote em SQLite isolado, conferência nominal contra a fonte aprovada e demonstração de reexecução sem duplicações. Os **111 cursos da prova de preservação eram fictícios**. Não considerar `cursos.json` como aprovação ou conferência do banco operacional. Uma carga operacional futura requer backup e autorização próprios.

### Validação técnica da revisão candidata à homologação

É uma frente distinta da conferência editorial. Identificar a revisão/pacote exatos com código, migrações, frontend e hashes das alterações locais; revisar as evidências aplicáveis e suas falhas/limites, inclusive a ausência de uma rodada backend integral posterior aprovada. O aceite deve corresponder à candidata escolhida, não apenas ao nome `dev`, ao HEAD histórico ou aos resultados de fixtures de outro conteúdo.

Uma candidata técnica pode ser avaliada com fixtures enquanto o lote real não chega, mantendo a C1-04 Em andamento e sem carga definitiva. O lote aprovado não substitui a validação técnica, e testes sintéticos não encerram a conferência editorial. Nenhuma revisão candidata foi homologada nesta atualização documental.

## Revisão pré-merge de `dev` para `main` — somente referências locais

### Branches e histórico

| Referência local | Hash observado |
|---|---|
| Branch atual / `HEAD` / `dev` | `a47629cf7df5a49ad521a2b1bfff54d36b512c07` |
| `main` | `c2f4f9f8dd19e966ea41c5df1b7540835bb3efbc` |
| Cache local `origin/dev` | `a47629cf7df5a49ad521a2b1bfff54d36b512c07` |
| Cache local `origin/main` | `c2f4f9f8dd19e966ea41c5df1b7540835bb3efbc` |

Não houve fetch nem consulta ao servidor Git: **o estado remoto atual não foi confirmado**. Igualdade com `origin/*` é igualdade com o cache disponível nesta estação.

`main...dev` tem **0 commits exclusivos de main e 4 exclusivos de dev**, nesta ordem histórica:

| Commit exclusivo de `dev` | Assunto |
|---|---|
| `8f79a590b4fb050ffe2e619b7b23f1062457ca4f` | consolida isolamento SCORM, homologacao e continuidade |
| `31eb54aac467c1f1077d65289edd35121baa231f` | registra verificacao autenticada antes do envio de dev |
| `29cbced02a58c82304176c625f2c145519508fa6` | versiona aceite HML e prepara retomada no notebook |
| `a47629cf7df5a49ad521a2b1bfff54d36b512c07` | prepara migracao e importacao C1 e atualiza evidencias |

Nessas referências, main é ancestral de dev. Isso descreve o histórico local e não autoriza merge, não comprova o estado do remoto nem integra as alterações pendentes do checkout.

### O que já está commitado e entraria no merge

O intervalo `main..dev` altera **450 arquivos** (358 em `docs/`), com 31.966 inserções e 218 remoções. O conjunto é maior que a C1-04:

| Tema versionado | Conteúdo e atenção para revisão/publicação |
|---|---|
| Isolamento SCORM / bearer | Gateway privado, grants por curso/sessão, tickets/cookies, origem individual de lançamento, bridge restrita, CSP e limitação do bearer à API. Exige migração de grants e configuração própria de armazenamento/DNS/TLS/proxy para ativação; merge não ativa hospedagem. |
| FTP e publicação C0-01 | Listagem compartilhada, MLSD preferencial e fallback Unix estrito somente para comando ausente, preservando distinção arquivo/diretório, journal, rollback e recuperação. Falhas de permissão/TLS/conexão continuam recusadas. |
| Identidade e histórico de cursos | Reforço de códigos reservados, conflitos HTTP409/concorrência e regressões de arquivamento. O arquivamento principal de `c2f4f9f` já está em main; não se trata de nova exclusão destrutiva. |
| Preparação/retomada HML | Validadores, build isolado, scripts manuais de provisionamento/retomada e templates Nginx/systemd/FTPS. As compensações para `seccomp_sandbox=NO`/`CAP_SETUID` são documentadas, sem alegação de equivalência ao sandbox anterior. Não executar provisionadores como efeito do merge. |
| Regressão C0-10 e frontend | Executor local, fixtures, testes backend/frontend/navegador, controle de rede, evidências/hashes, lint e build; ajustes de interface/hooks/paginação. Não configura CI/CD ou prova homologação. |
| Aceite consolidado e continuidade | Rotina HML, recuperação complementar, gerador de pacote com whitelist/manifesto, documentação e evidências de continuidade/verificação. H11 permanece opcional; não executado não significa aprovado, e falha observada não é descartada. |
| Base C1 | Quatro entidades, seis associações, enforcement de FKs SQLite, migração aditiva C1-02, importador C1-03 com prévia/idempotência, testes e dicionário/fechamentos no escopo documentado. O importador **commitado** só vincula cursos existentes; a criação de cursos da C1-04 está apenas no checkout. |
| Documentação e proteção de artefatos | Guias, relatórios/evidências, exemplos de infraestrutura, `.gitignore`/`.gitattributes` e README. Os artefatos históricos não provam a revisão efetivamente instalada hoje. |

`package.json`, `package-lock.json` e `backend/requirements.txt` não têm diferença commitada nesse intervalo. Isso não dispensa revisar as configurações e migrações efetivamente incluídas na candidata.

### O que só existe no checkout e precisa ser preservado

Na leitura inicial: **15 arquivos rastreados modificados, 50 não rastreados e nenhuma alteração staged**. O relatório já era não rastreado; editá-lo não o inclui automaticamente em dev. Um merge dos quatro commits atuais não transportaria a C1-04 pendente, seus logs nem este fechamento.

Arquivos rastreados modificados, todos ainda fora de commit:

- Backend: `backend/c1_importer.py`, `backend/event_utils.py`, `backend/migrate_c1_02.py`, `backend/models.py`, `backend/routes/catalog.py`, `backend/routes/courses.py`, `backend/routes/enrollments.py`, `backend/routes/sessions.py`, `backend/schemas.py`, `backend/scorm_publication.py`, `backend/tests/test_migration_c102.py`.
- Frontend: `src/App.jsx`, `src/pages/Dashboard.jsx`.
- Executor: `tools/regression_frontend_build.mjs`, `tools/run_regressions.py`.

Não rastreados a preservar/revisar, sem inclusão automática:

- Backend novo: `backend/c1_course_import.py`, `backend/course_availability.py`, `backend/migrate_c1_04.py`, `backend/tests/test_c104_access.py`, `backend/tests/test_c104_importer.py`, `backend/tests/test_migration_c104.py`.
- Frontend/testes novos: `src/utils/courseAvailability.js`, `tests/frontend/courseAvailability.test.mjs`, `tests/frontend/coursePlanning.browser.mjs`, `tests/frontend/fixtures/course-planning.html`, `tests/frontend/fixtures/course-planning.jsx`.
- Documentos/exemplo: `docs/PROCEDIMENTO_DEPLOY_HML_PRODUCAO.md`, este `docs/evidencias/FECHAMENTO_C104.md`, `docs/exemplos/c104-cursos-ficticios.json`.
- Evidências: os 35 arquivos existentes em `docs/evidencias/c104/`, nas pastas `20261216-backend-02` (3), `20261216-focal-01` (3), `20261216-frontend-final` (6), `20261216-migracao-final` (2), `20261216-qualidade-01` (4) e `20261216-regressao-01` (17), incluindo logs/JSON e a captura sintética. Não apagar falhas anteriores nem substituir seus resultados.
- `cursos.json`: preservar como arquivo local separado; não é o lote editorial aprovado nem entrada automaticamente autorizada para a release/carga.

Nenhum arquivo ignorado privado, credencial, banco ou dado de aluno deve ser incluído por consequência dessa lista. A revisão de inclusão futura deve ser explícita; não foi feito stage nesta execução.

### Automações e condições antes do merge

Nas árvores **versionadas** de main e dev, não foram encontrados workflows GitHub, pipelines GitLab/Jenkins/CircleCI/Buildkite/Azure/Bitbucket ou configurações reconhecidas de deploy automático Netlify/Vercel/cPanel/Hostinger/hooks versionados. `package.json` contém somente `dev`, `build`, `lint` e `preview`, sem lifecycle de publicação. Vite configura build/CSP; os scripts `ops/hml` são manuais. **Nenhum gatilho versionado de deploy em main foi identificado.**

Essa conclusão não consulta nem exclui webhooks, integrações de painel, hooks locais de servidor, cron ou configurações externas de GitHub/Hostinger/VPS. O relato histórico de publicação manual não comprova que a configuração externa permanece igual. Não é possível garantir nesta inspeção que alterar main não acionaria uma integração externa.

Antes de qualquer merge futuro:

1. **Definir o escopo:** promover somente os quatro commits já versionados ou também a C1-04. Preservar e revisar os 65 arquivos pendentes acima; não considerar código não commitado como parte da branch. Qualquer preparação/versionamento posterior depende de autorização própria.
2. **Confirmar referências e automações externas** em execução autorizada futura, sem pressupor que o cache `origin/*` é o remoto atual ou que nenhuma automação foi configurada fora do repositório.
3. **Fixar a candidata exata e seu aceite técnico:** revisão/pacote/hashes, evidências correspondentes e tratamento explícito da limitação da rodada ampla. A repetição direcionada não é autorização automática de merge nem aprovação integral. Nenhuma validação adicional foi executada nesta revisão.
4. **Revisar o conjunto completo por tema**, inclusive migrações de grants/C1, compatibilidade SQLite, mudança da criação JSON para planejados caso C1-04 seja incluída, configuração do gateway e ferramentas operacionais históricas. Preparar backup/retorno e procedimento separado HML/produção para implantação futura, sem confundir merge com deploy.
5. **Registrar separadamente a pendência editorial:** os códigos, totais, estados, visibilidade e vínculos reais ainda precisam de conferência para encerrar a C1-04 e autorizar uma carga definitiva. Isso não é substituído pelo aceite técnico de uma candidata com fixtures.

**Parecer desta revisão:** merge não executado nem recomendado como automaticamente pronto. A pendência editorial mantém a C1-04 Em andamento; o escopo/revisão candidata, a preservação do checkout, os limites das evidências e as confirmações externas acima precisam ser tratados antes de autorizar a promoção.

**Resumo para acompanhamento:** C1-04 permanece **Em andamento**, com implementação local e testes sintéticos registrados nesta evidência; encerramento formal depende da conferência do lote aprovado. Planilha não alterada.
