# Continuidade do LMS IACLUBE — troca de computador

**Atualização posterior de encerramento:** o operador confirmou HML operacional, publicação e navegação do curso real, e aceitou C0-09 como Concluído. O próximo passo mínimo de C0-01/C0-02 está em [ENCERRAMENTO_C001_C002_C009_2026_12_09.md](ENCERRAMENTO_C001_C002_C009_2026_12_09.md) e `ops/hml/README_ACEITE.md`. Os estados de instalação parcial abaixo são históricos; não repetir provisionamento nem reabrir o aceite C0-09.

**Retomada no notebook em 10/12/2026:** preservar a branch `dev`. A rotina consolidada, seus cinco arquivos de fixture, o helper e o gerador `ops/hml/preparar_aceite.py` acompanham este commit. O pacote de aceite pode ser gerado novamente somente com esses arquivos versionados; o tar ignorado do PC antigo não é uma entrada. Comandos completos em [README_ACEITE.md](../../ops/hml/README_ACEITE.md#reproduzir-no-notebook-a-partir-do-git). Não houve nova homologação nesta preparação Git.

**Verificação pontual desta preparação:** os 13 inputs e o gerador foram exportados do index Git para uma pasta temporária nova. A geração produziu 15 membros com hashes conferidos; browser/helper importaram fora de um clone; saída já existente foi recusada sem sobrescrita. Nenhum snapshot/cache antigo foi usado como entrada, nem houve teste de navegador/HML ou suíte extensa. Evidência: [REPRODUCAO_NOTEBOOK.json](aceite-final-2026-12-09/REPRODUCAO_NOTEBOOK.json). Os scripts de execução continuam com os bytes anteriormente testados.

Registro preparado na passagem de 08 para 09/12/2026. Branch **`dev`**, criada de `main` em `c2f4f9f8dd19e966ea41c5df1b7540835bb3efbc`: não existia localmente nem no GitHub na consulta inicial. Não fazer merge com `main`. Este registro é o ponto de entrada atual; relatórios anteriores são históricos.

Referências: [retomada FTPS](RETOMADA_HML_FTPS_2026_12_08.md), [guia da instalação parcial](../../ops/hml/README_RETOMADA.md), [roteiro operacional](../ROTEIRO_OPERACIONAL_HOMOLOGACAO.md) e [preparação HML](PREPARACAO_HOMOLOGACAO_2026_12_08.md).

## Estado local e recomendações

Preservar a correção de arquivamento/exclusão e catálogo público: título pode ser reutilizado com código novo; matrículas, sessões, histórico, IDs e códigos antigos permanecem preservados. Não voltar a reutilizar identificadores.

| Tarefa | Implementação/verificação local | Recomendação e pendência operacional |
|---|---|---|
| C0-01 | Positivo real publicado, aberto e navegado aceito pelo operador; implementação/testes locais preservados | **Aguardando homologação final**: negativos obrigatórios, preservação e backup da rotina HML. H11 é complementar, não requisito universal |
| C0-02 | Gateway, bridge e autorizações entregues; compatibilidade real aceita pelo operador | **Em andamento**: HTTP e B01–B08 completos na HML. Aceite deve identificar a release HML; produção legada não foi protegida/atestada por esta coleta |
| C0-09 | HML operacional; login, eventos, alunos, vínculo, acesso básico, publicação e navegação aprovados | **Concluído por aceite expresso do responsável**, com as ressalvas de testes C0-01/C0-02 ainda não executados |
| C0-10 | Suíte local e detecção de falha demonstradas | Mantida recomendação **Concluído** no critério da suíte local; não equivale a homologação das demais tarefas |

Nenhum aceite pedagógico C0-08/M1-01, restauração operacional do VPS, migração real ou mudança de planilha é comprovado por este envio Git.

## Histórico da instalação parcial — superado pelo aceite operacional

O relato abaixo antecede a confirmação atual de HML operacional, administrador/eventos/alunos e curso real publicado/navegado. É preservado para rastrear as correções manuais, não como checklist de instalação ainda pendente.

**Relato recebido, sem inspeção remota nesta execução:** DNS/SSL/dependências/banco isolado e integridade aprovados; frontend/player instalados; ambiente/credenciais HML criados; API/gateway iniciam; FTPS somente `127.0.0.1:2121`; Nginx HML ainda não configurado; nenhum administrador ou curso criado. Não há resultado recebido do novo `retomar-hml.sh`, de seu marker ou de novos aceites após esse relato.

HML: `hml.iaclube.help`, `api-hml.iaclube.help`, `scorm-hml.iaclube.help` e wildcard correspondente. Usuário `iaclube-hml`; release `/srv/iaclube-hml/release`, venv `/srv/iaclube-hml/venv`, runtime `/srv/iaclube-hml/runtime`; API 8001, gateway 8002. Não usar banco/diretórios/serviços de produção ou sua porta 8000.

Correções feitas **diretamente no VPS**, agora incorporadas aos fontes/templates locais desta entrega:

1. Em `/etc/iaclube-hml/vsftpd.conf`: `ssl_tlsv1=NO`, `ssl_tlsv11=NO`, `ssl_tlsv12=YES`, `ssl_tlsv13=YES`; não usar os nomes com sublinhados anteriores. `seccomp_sandbox=NO` para o SIGSYS na syscall 54 relatado durante TLS.
2. Drop-in `/etc/systemd/system/iaclube-hml-ftps.service.d/90-security.conf`: `NoNewPrivileges=yes`, `SystemCallArchitectures=native`, `SystemCallFilter=~@debug @module @reboot @swap @raw-io @obsolete mount umount2 pivot_root fsopen fsconfig fsmount move_mount open_tree mount_setattr`, `SystemCallErrorNumber=EPERM`.
3. `91-capabilities.conf`: `AmbientCapabilities=CAP_SETUID`, que resolveu setuid EPERM segundo o operador.
4. vsftpd 3.0.5 sem MLSD: o smoke parava em `500 Unknown command` após TLS/login/chroot/PASV/MKD/STOR. `backend/ftp_storage.py` e o smoke agora tentam MLSD e usam LIST Unix estrito somente para resposta explícita de comando ausente; erros de permissão/conexão/TLS não viram sucesso. Preservam distinção arquivo/diretório e rejeitam links/formatos ambíguos.

Referências: `ops/hml/provisionar-hml.sh`, `hml_shared.py`, `retomar_hml.py`, `resume_files.py` e testes de FTP/retomada. O script separado **preserva e verifica** os drop-ins/configuração existentes e propriedades efetivas; não sobrescreve diferenças desconhecidas. Não existe outra correção remota conhecida a incorporar além das relatadas. A mensagem final sobre “as capacidades” estava truncada; não inferir resultados adicionais.

O filtro systemd por negação e CAP_SETUID ambiente **não equivalem** ao sandbox seccomp removido; NoNewPrivileges não revoga capacidade já concedida. Riscos e compensações estão no relatório FTPS. Exigem avaliação operacional antes do apply. **Não executar novamente o provisionador de primeira instalação nessa HML parcial.**

## Evidências e arquivos que não acompanham o clone

Última regressão completa: **220 backend, 4 executor, 29 frontend e 39 cenários de navegador aprovados**; lint 0 erros/7 avisos; build aprovado. Há ainda 8 testes de atualização/rollback e 5 fluxos simulados de retomada aprovados. Ver [RESULTADOS.json](retomada-hml-ftps-2026-12-08/regressao-final/RESULTADOS.json) e [REVISAO_ESTATICA.json](retomada-hml-ftps-2026-12-08/revisao-final/REVISAO_ESTATICA.json). São provas locais anteriores ao commit, com hashes e checkout sujo registrados; não reescrever datas/HEAD nem declarar execução Ubuntu/FTPS real.

Nesta preparação não houve nova implementação da aplicação; apenas revisão, proteção Git e continuidade. Revalidar no notebook. `.gitattributes` preserva os bytes dos scripts/metadados `ops/hml` e mantém Bash em LF. Git pode normalizar outros fins de linha: hashes de bytes da release e de blobs Git não são a mesma evidência.

A revisão pré-commit em `continuidade-2026-12-09/REVISAO_PRE_COMMIT.json` confirma os hashes dos fontes da regressão e a inspeção de dados sensíveis. O diff integral aponta whitespace em quatro artefatos históricos (patch, log Git e dois logs Vite com ANSI); foram preservados como dados. O restante do diff passa com reconhecimento de CRLF, sem reescrever essas evidências para eliminar avisos.

Entram fontes, fixtures sintéticos, guias, scripts e evidências revisadas. Ficam fora credenciais, `.env` privados, bancos, backups, venv, node_modules, dist e compactados de release. Modelos `backend/.env.example` e `docs/homologacao.env.example` são necessários e não contêm credenciais reais. `.env.production` já era versionado, só contém a URL pública da API e não é modificado nesta entrega; nunca colocar segredo em VITE_*.

O tar de retomada fica na máquina de origem: `tmp/fechamento-aud01/releases/retomada-hml-ftps-20261208/`, SHA-256 **`04f82825722436313fa35ba4dc1c923dea905b726f610835e8bfd1b67a044343`**. Build frontend HML anterior: SHA **`cad0bccd81043a7e8bfc7bac2f11d2443fc406ab37bacef7d3d416f1e4a4036a`**. [PACOTE.json](retomada-hml-ftps-2026-12-08/PACOTE.json) contém os caminhos originais; não existirão automaticamente no notebook.

`preparar_retomada.py` e a revisão estática dependem dos snapshots/metadados e tar frontend ignorados em `tmp/fechamento-aud01/`. **Clone/pull não recuperam esses artefatos.** Para operação HML, usar o pacote já verificado sob custódia da máquina de origem ou providenciar transferência separada autorizada. Não improvisar hashes nem apresentar pacote reconstruído como idêntico. Desenvolvimento/testes não exigem copiar bancos ou credenciais.

Essa dependência é do provisionador/retomada **antigos**, não da rotina final `preparar_aceite.py`. O novo gerador usa uma whitelist de 13 arquivos versionados e produz 15 membros com metadados/manifesto, sem consultar snapshots, cache da estação, `.env`, bancos ou backup. A geração requer apenas Git e Python 3.12; não requer instalar backend/npm nem acessar a HML. O SHA de uma nova geração pode diferir por data/HEAD/metadados gzip e fins de linha de checkout; usar o `.sha256` novo. Não reutilizar o hash R3 histórico como se o novo tar fosse o mesmo arquivo.

### Por que H11 é opcional

O critério original C0-01 é **“ZIP correto funciona; casos maliciosos/inválidos são rejeitados com erro claro”** ([referência histórica da planilha](auditoria-v3/PLANILHA_REFERENCIA.json), entrada C0-01). A publicação recuperável foi escopo técnico adicional, conforme [RELATORIO_CORRECOES_C001.md](RELATORIO_CORRECOES_C001.md), §1; [PREPARACAO_HOMOLOGACAO_2026_12_08.md](PREPARACAO_HOMOLOGACAO_2026_12_08.md), §7, descreve H11 como complemento.

O checklist operacional anterior chegou a pedir literalmente H10+H11; esta delimitação corrige essa interpretação ampliada, sem reescrever o planejamento. Não se afirma que toda documentação antiga já o tratava como opcional. `--with-recovery` seleciona o ensaio complementar na própria execução HML, sempre com backup e apenas sobre a fixture. Se não selecionado, registrar **NÃO EXECUTADO**; não declarar recuperação homologada. Se executado e falhar, o defeito real impede recomendar conclusão até correção. Isso não remove os negativos ZIP obrigatórios nem os controles de C0-02.

No JSON da rotina, `recovery_selected: false` identifica que o ensaio complementar não foi selecionado; não representa PASS de H11.

## Verificação de deploy e envio Git

Consulta remota confirmou ausência inicial de `dev`; GitHub API mostrou 0 workflows, 0 ambientes e nenhuma deployment registrada. Não havia hooks Git locais ativos. A primeira consulta de webhooks retornou 401; a consulta posterior autenticada pela conta `xicadoida` retornou **HTTP 200 e lista vazia**, resolvendo essa lacuna. **O operador confirmou: “A publicação é manual, sem automação”.** Essas verificações permitem enviar `dev` sem disparar deploy conhecido; nenhum acesso VPS/Hostinger foi realizado.

O primeiro dry-run não interativo do push falhou sem nome de usuário (`could not read Username ... terminal prompts disabled`). O Gerenciador de Credenciais confirmou a conta `xicadoida` já cadastrada. Com `git -c credential.username=xicadoida push --dry-run origin dev`, o dry-run foi **aprovado**, sem novo login manual. A consulta GitHub autenticada está em `continuidade-2026-12-09/GITHUB_DEPLOY_CHECK.json`. Não há bloqueio de autenticação pendente identificado. O envio definitivo e a igualdade do hash remoto devem ser conferidos ao final; o dry-run sozinho não publica a branch.

Produção: backend exige futuro deploy autorizado no VPS e restart da API; frontend exige upload manual de `dist/assets/` e depois `dist/index.html` na Hostinger. Preservar SCORM/.htaccess. Commit/push não publicam ambientes. Não houve deploy, merge, operação VPS ou mudança de planilha nesta preparação.

## Retomar no notebook

Próxima sessão: **10/12/2026**. Os comandos abaixo somente atualizam o checkout; não iniciam serviços ou testes.

Em clone existente, conferir `git status` e preservar trabalho local antes de trocar branch; não usar reset/clean:

```powershell
git fetch origin
git switch dev
# Se dev nao existir localmente: git switch --track origin/dev
git pull --ff-only origin dev
git status --short --branch
git log -1 --oneline
```

Sem clone, **após confirmar o push**:

```powershell
git clone --branch dev https://github.com/xicadoida/scorm-monitor.git
cd scorm-monitor
```

Dependências locais novas; não copiar venv ou ambiente do VPS:

```powershell
npm ci
py -3.12 -m venv .venv-c001
& .\.venv-c001\Scripts\python.exe -m pip install -r backend/requirements.txt
& .\.venv-c001\Scripts\python.exe tools/run_regressions.py --quality
# Se necessario: --playwright-core CAMINHO_REAL_DO_PLAYWRIGHT_CORE
```

Esses comandos de regressão são referência para quando houver uma alteração que justifique executá-los; não foram repetidos nesta preparação. Para a retomada imediata, gerar o pacote conforme [README_ACEITE.md](../../ops/hml/README_ACEITE.md#reproduzir-no-notebook-a-partir-do-git) e usar `aceite-hml.sh`, não o provisionador ou `retomar-hml.sh`. A HML já está operacional. Playwright Core não faz parte de `npm ci`; a instalação externa fixada e o caminho do comando estão no guia. Falta de navegador/dependência deve reprovar o roteiro, sem usar `--fixture-local`/`--skip-browser` para declarar homologação. C0-09 permanece aceita; coletar somente os resultados finais C0-01/C0-02.
