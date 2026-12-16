# C0-10 — automação de verificações do sistema

## Atualização de planejamento — 09/12/2026

**Decisão aprovada pelo responsável pelo planejamento:** a dependência C0-08 é **não bloqueante para o encerramento da C0-10**, exclusivamente quanto à automação de regressões sobre os comportamentos atualmente implementados. Com o critério técnico demonstrado e essa decisão aprovada, recomenda-se **C0-10 = Concluído**. Esta atualização prevalece sobre recomendações históricas diferentes registradas abaixo.

A aprovação pedagógica da C0-08 é independente da capacidade de executar a suíte. A [referência do plano](auditoria-v3/PLANILHA_REFERENCIA.json) continua registrando C0-08 como dependência; nenhuma alteração da referência ou da planilha é presumida. A **C0-08 permanece Em análise, sem alteração de escopo**, e as regras pedagógicas que forem aprovadas futuramente deverão receber testes de regressão específicos. A suíte atual não representa aprovação dessas regras.

**Registro preparado para a planilha oficial:** C0-10 = **Concluído** — regressão automatizada local do comportamento atualmente implementado, com detecção de falha demonstrada; C0-08 permanece Em análise e não bloqueia este encerramento por decisão aprovada pelo responsável pelo planejamento. Evidências e limitações constam abaixo. A planilha não foi alterada nesta atualização.

### Evidências reaproveitadas

Na [execução integrada documentada](retomada-hml-ftps-2026-12-08/regressao-final/RESULTADOS.json), iniciada em 08/12/2026 às 21:25 no horário de São Paulo (09/12 às 00:25 UTC), passaram **220 testes de backend, 29 testes de frontend e 39 cenários de navegador**, além dos testes do executor. A execução registrou sucesso; lint teve zero erros e sete avisos, e o build passou. A [falha deliberada](retomada-hml-ftps-2026-12-08/regressao-final/probe-falha-esperada.txt) foi detectada, com código de saída 1 e [resultado negativo registrado](retomada-hml-ftps-2026-12-08/regressao-final/probe-results.json).

São evidências **históricas**, relativas ao código e ao ambiente daquela execução; não comprovam que o checkout atual foi testado nesta atualização, nem que todas as regressões possíveis serão detectadas. Os testes usam dados e serviços locais simulados: não substituem validação de integrações reais ou aprovação pedagógica. Testes de caracterização de falhas conhecidas não demonstram que elas tenham sido corrigidas.

### Comando reproduzível antes de deploy

Na raiz do projeto, com Python 3.12 e `backend/requirements-test.txt`, dependências frontend instaladas, Microsoft Edge e Playwright Core disponíveis:

```powershell
& ./.venv-c001/Scripts/python.exe tools/run_regressions.py `
  --playwright-core "C:\caminho\playwright-core\index.mjs" `
  --quality
```

Substituir o caminho do Playwright pelo da máquina. `--quality` inclui lint e build; `--skip-browser` não constitui execução completa aprovada. Esta atualização não executou testes, acessou produção, realizou deploy ou alterou a planilha.

> **Reavaliação posterior em 08/12/2026: recomenda-se Concluído pelo critério oficial.** A execução local e a detecção de regressões estão demonstradas; C0-01/C0-08 continuam pendentes em seus próprios critérios e não são impedimento atual do executor. A fundamentação e os resultados atuais estão em [REAVALIACAO_C010_C002_2026_12_08.md](REAVALIACAO_C010_C002_2026_12_08.md). Esta recomendação supera o “Em andamento” histórico abaixo, sem alterar os resultados anteriores ou afirmar homologação/aprovação pedagógica.

> Atualização de 08/12/2026: este arquivo preserva a execução histórica de 02/12. A rotina, as contagens, o lint e a análise das dependências foram revistos em [RETOMADA_2026_12_08.md](RETOMADA_2026_12_08.md). Não usar as falhas e contagens abaixo como resultado do checkout atual.

**Data:** 02/12/2026. **Critério oficial:** “Suíte roda localmente e identifica regressões antes de deploy.”

**Status recomendado: Em andamento.** A rotina local foi implementada e demonstrou a execução conjunta e a detecção de uma falha deliberada. Porém, a homologação de C0-01 permanece pendente, a regra pedagógica de C0-08 não foi aprovada e o lint do código existente ainda reprova. Essas pendências impedem recomendar o fechamento formal sem alterar os critérios ou presumir decisões externas.

## Base e entregas

A referência de retomada de 01/12 foi fornecida pelo usuário em anexo; o arquivo correspondente não existia no checkout. A base do código é `main`, commit `c6a4ae8f2eb4ff1d53dcb45d9ef02a0a6d38f20b`. Os arquivos locais da C0-05 foram preservados. A referência indicava 119 testes backend e 4 frontend aprovados, além de 21 erros e 11 avisos no lint da seleção `src`, `tests/frontend`, `vite.config.js` e `eslint.config.js`.

Arquivos desta entrega:

- `tools/run_regressions.py`: comando único para backend, frontend, navegador e prova de detecção de falha; `--quality` acrescenta lint e build. Cada execução cria um diretório novo de evidências e retorna código de erro quando a etapa solicitada falha.
- `tools/regression_sandbox/sitecustomize.py`: restrição de sockets/DNS do Python aplicada aos subprocessos de teste.
- `backend/tests/test_learning_cycle_c010.py`: quatro cenários com API real, autenticação e SQLite descartável.
- `backend/tests/test_email_verification_c007.py`: caso positivo de reenvio com entrega bem-sucedida.
- `backend/tests/test_email_delivery_diagnostics.py`: caracterização adicional de falha no primeiro envio e bloqueio da conta pendente.
- `tests/frontend/loginPage.browser.mjs`: impede requisições de páginas a origens externas e só grava captura quando recebe caminho de saída; a imagem histórica deixou de ser sobrescrita.
- `README.md`: orientações de preparação e execução.
- `docs/evidencias/c010/`: resultados e logs de rodadas separadas; o relatório identifica abaixo as execuções finais do comando padrão e de `--quality`.

Não foram alterados endpoints, modelos, migrações, regras de nota ou dependências de runtime.

## Procedimento local

Preparar Python 3.12 em ambiente virtual, instalar `backend/requirements-test.txt` e as dependências frontend com `npm ci`. Os seis cenários de navegador exigem Microsoft Edge e o arquivo `index.mjs` de uma instalação local de Playwright Core. Isso não acrescenta dependência de produção. A partir da raiz:

```powershell
& ./.venv-c001/Scripts/python.exe tools/run_regressions.py --playwright-core "C:\caminho\playwright-core\index.mjs"
```

Se `node_modules/playwright-core/index.mjs` existir, o argumento pode ser omitido. Para incluir também lint da seleção acima e build, acrescentar `--quality`; a saída será diferente de zero enquanto o lint ou o build falhar. `--skip-browser` é explícito e registra seis cenários não executados: não equivale à execução completa.

A execução observada usou o Python do ambiente virtual criado em `tmp/venv/c010`, Node disponível no PATH e o Playwright Core já instalado no ambiente de desenvolvimento:

```powershell
& .\tmp\venv\c010\Scripts\python.exe tools\run_regressions.py `
  --playwright-core "C:\Users\moise\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\node_modules\playwright-core\index.mjs" `
  --quality --output-dir docs\evidencias\c010\execucao-entrega-quality
```

`--output-dir` exige diretório inexistente; se omitido, é criada uma pasta com timestamp UTC. Comandos efetivos, diretórios, saídas, versões, tempos, hashes dos arquivos de teste alterados e resumo por módulo estão em [RESULTADOS.json](c010/execucao-entrega-quality/RESULTADOS.json). Os logs anteriores da C0-01 não são usados nem sobrescritos.

## Isolamento

O processo de testes recebe variáveis de ambiente selecionadas, `DATABASE_URL` em diretório temporário, `AUTO_CREATE_SCHEMA=false`, `.env` desabilitado, provedor de e-mail vazio, segredos fictícios e destino FTP em loopback. Os testes que necessitam banco criam SQLite próprio e os de publicação usam arquivos fictícios, mock ou FTP local. O bloqueio Python de DNS e conexões externas é verificado antes da descoberta dos testes. O navegador usa fixture com `fetch` simulado e bloqueio de solicitações da página a outras origens; Vite fica no loopback.

Os limites de rede no Python e a interceptação do navegador são salvaguardas locais, não substituem firewall ou isolamento de infraestrutura para testes contra serviços reais. A instalação das dependências do ambiente virtual acessou o repositório de pacotes; a suíte não acessou VPS, banco real, provedor de e-mail ou FTP externo.

## Resultados da rodada final

Ambiente: Windows 11; Python 3.12.10; Node v24.11.1; npm 11.6.2; FastAPI 0.136.3; SQLAlchemy 2.0.50; httpx 0.28.1; pyftpdlib 2.1.0; Uvicorn 0.48.0; Playwright Core 1.62.1 e Edge 158.0.4370.45. `pip check` e compilação dos arquivos Python alterados passaram.

Início: **2026-12-02 18:16:01 UTC**; término: **18:17:08 UTC**; duração do comando: **66,339 s**. O comando `--quality` retornou **1**, por causa do lint. A [execução do comando padrão](c010/execucao-entrega-padrao/RESULTADOS.json), com o mesmo código e cobertura completa de navegador, retornou **0** em **59,419 s**.

| Etapa | Resultado | Duração | Evidência |
|---|---|---:|---|
| Backend `unittest` | 125 testes, 125 aprovados, 0 falhas, 0 erros, 0 ignorados | 47,193 s na suíte; 49,600 s no processo | [backend.txt](c010/execucao-entrega-quality/backend.txt), [backend-results.json](c010/execucao-entrega-quality/backend-results.json) |
| Frontend `node:test` | 4 testes, 4 aprovados, 0 falhas, 0 ignorados | 0,383 s | [frontend-unit.txt](c010/execucao-entrega-quality/frontend-unit.txt) |
| Navegador | 6 cenários, 6 aprovados, 0 falhas, 0 ignorados | 7,126 s; preparação do Vite contada separadamente no total | [frontend-browser.txt](c010/execucao-entrega-quality/frontend-browser.txt) |
| Detecção de falha | 1 falha sintética esperada, identificada; worker retornou 1 | 0,360 s | [probe-falha-esperada.txt](c010/execucao-entrega-quality/probe-falha-esperada.txt) |
| Lint selecionado | **21 erros e 11 avisos**, exit 1 | 4,939 s | [lint.json](c010/execucao-entrega-quality/lint.json) |
| Build Vite | Aprovado, exit 0; aviso de chunk > 500 kB | 2,890 s | [build.txt](c010/execucao-entrega-quality/build.txt) |

O probe é uma verificação separada e deliberadamente reprovada, não um teste de aplicação contado entre os 125. Ele mostra que o mesmo executor `unittest` identifica a falha e retorna código 1; não prova que todas as regressões possíveis serão detectadas.

### Backend por módulo

| Módulo | Executados | Aprovados |
|---|---:|---:|
| `test_auth_security` | 14 | 14 |
| `test_authorization_c007` | 11 | 11 |
| `test_email_delivery_diagnostics` | 3 | 3 |
| `test_email_verification_c007` | 10 | 10 |
| `test_integrity_c006` | 10 | 10 |
| `test_learning_cycle_c010` | 4 | 4 |
| `test_scorm_api` | 9 | 9 |
| `test_scorm_ftp_local` | 3 | 3 |
| `test_scorm_manifest` | 14 | 14 |
| `test_scorm_package` | 16 | 16 |
| `test_scorm_publication` | 25 | 25 |
| `test_student_event_groups` | 6 | 6 |
| **Total** | **125** | **125** |

O aumento sobre 119 é de quatro testes de ciclo, um teste de reenvio bem-sucedido e um teste de diagnóstico de falha no primeiro envio. Não se somam os seis cenários de navegador aos testes `node:test`; são verificações distintas.

## Cobertura acrescentada e e-mail

O ciclo positivo verifica autoinscrição, abertura de sessão, escrita de localização e `suspend_data`, nota, finalização e persistência em conexão nova. Há casos de nota 80 com aprovação, nota 79 com reprovação, revisão de curso já aprovado preservando a aprovação histórica e recusa de iniciar sessão para outra pessoa. Eles documentam o **comportamento atual**, incluindo limite configurado para o curso fictício; não aprovam um contrato pedagógico universal nem resolvem a escala e a semântica pendentes de C0-08.

O novo teste de e-mail demonstra que, **quando o reenvio tem sucesso**, o link anterior deixa de valer, o novo confirma a conta e permite login. Os três testes de `test_email_delivery_diagnostics` são diferentes: eles **passam ao reproduzir ou caracterizar situações de falha**, não comprovam sua correção:

1. Um reenvio que falha na entrega invalida o link anteriormente enviado.
2. Várias pessoas sob o mesmo IP confiável podem consumir a cota compartilhada e bloquear outra pessoa elegível.
3. Quando o primeiro envio falha, a resposta pública continua genérica e a conta permanece pendente e bloqueada; o teste não comprova recuperação ou entrega posteriores.

Esses comportamentos continuam pendentes. Se forem corrigidos, os testes de caracterização devem ser substituídos por verificações do comportamento desejado e o resultado revisado; não foram apresentados aqui como funcionalidades seguras.

## Lint, build e limites

No mesmo recorte da retomada, a distribuição segue idêntica: `App.jsx` 10 erros/4 avisos; `main.jsx` 1/0; `AdminPage.jsx` 7/3; `Dashboard.jsx` 3/4. Nenhum arquivo `src` foi alterado nesta entrega e o teste de navegador modificado não apresentou mensagens de lint. A evidência anterior disponível informa contagens por arquivo, não uma comparação integral de cada mensagem; não se afirma que as mensagens individuais foram confrontadas.

A tentativa inicial de `npm run lint` com `eslint .` percorreu o repositório inteiro e foi interrompida após consumo elevado de memória. O lint final usou explicitamente o mesmo recorte da retomada; ele **não comprova aprovação do comando geral**. O build gerou somente `dist/` local e não foi publicado.

O teste de navegador exige Playwright Core e Edge disponíveis na máquina; o comando falha com orientação se a dependência estiver ausente, salvo `--skip-browser` explícito. Não houve CI remoto. A rotina cobre as transições atuais do backend e fixtures de interface, mas não executa um curso real completo em navegador, não valida integrações externas ou homologação FTP, nem substitui decisão pedagógica sobre notas/estados.

## Dependências e recomendação

- **C0-01:** implementação e testes locais SCORM estão presentes; o aceite em homologação continua pendente. A regressão local não o substitui.
- **C0-08:** conclusão, aprovação e escala de nota precisam de contrato pedagógico aprovado. Os testes preservam a implementação atual sem impor regra nova.
- **Qualidade local:** o teste automatizado em si passa, mas `--quality` reprova pelos 21 erros preexistentes de lint. A rotina agora os expõe, sem mascará-los.

Por esses motivos, a recomendação é **C0-10 = Em andamento**, com avanço substancial e procedimento reproduzível entregue. O fechamento formal deve ser reavaliado após as dependências C0-01/C0-08 e a decisão/correção dos problemas de lint, mantendo separadas as limitações de envio de e-mail.

## Resumo para atualização da planilha

**C0-10 — Em andamento, 02/12/2026.** Criado comando local isolado para regressão backend, frontend, navegador e verificação de detecção de falha; opção de lint/build e logs novos por execução. Rodada: 125 backend, 4 frontend e 6 cenários de navegador aprovados; probe de falha detectado; build aprovado. `--quality` retorna 1 pelo lint preexistente de 21 erros/11 avisos. Quatro testes cobrem matrícula/sessão/progresso, um cobre reenvio bem-sucedido e três testes de e-mail caracterizam situações de falha. C0-01 aguarda homologação e C0-08 decisão pedagógica; sem recomendação de fechamento formal. Evidências: `docs/evidencias/FECHAMENTO_C010.md` e `docs/evidencias/c010/`.
