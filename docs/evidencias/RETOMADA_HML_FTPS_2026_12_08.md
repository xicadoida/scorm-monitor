# Retomada HML — compatibilidade FTPS e instalação parcial

Data local: 08/12/2026; execução da regressão terminou em 09/12/2026 00:30 UTC. Checkout `main`, HEAD `c2f4f9f8dd19e966ea41c5df1b7540835bb3efbc`, com alterações locais anteriores preservadas. Nenhum commit, push, deploy, conexão remota, migração real ou alteração de planilha nesta execução.

## Diagnóstico e implementação

O operador informou que o vsftpd 3.0.5 responde `500 Unknown command` a MLSD, após TLS/login/chroot/PASV/MKD/STOR aprovados. Esse estado remoto é **relato do operador**, não observação desta execução. O código local de `Remote.listing` dependia de `ftp.mlsd`; o helper antigo `remove_dir_ftp` usava NLST e adivinhava o tipo por tentativa de remoção. Isso não é suficiente para distinguir erro de permissão de um arquivo.

Novo [ftp_storage.py](../../backend/ftp_storage.py): MLSD preferencial, materializado por completo; fallback somente para resposta explícita e restrita de comando ausente (`500 Unknown command` ou variantes MLSD 500/502 reconhecidas). Não basta o status 500/502. LIST exige `SYST UNIX`, CWD/PWD confirmando o caminho absoluto e `LIST -a` em formato Unix estrito. Retorna tipos arquivo/diretório; rejeita links, especiais, DOS, nomes maliciosos/duplicados, linhas não reconhecidas e resultados parciais. Preserva nomes com espaços/ocultos. Restaura CWD; se a recuperação do estado da conexão falhar durante um erro, fecha a conexão. Erros 550, 530, 425, TLS, timeout e desconexão propagam, sem fallback nem lista vazia inventada.

[scorm_publication.py](../../backend/scorm_publication.py) usa o adaptador; listagem ambígua vira `RecoveryRequired`. Journal SQL, marcadores de propriedade, hashes, staging, backup, troca, rollback e recuperação permanecem implementados pelos fluxos existentes. [routes/courses.py](../../backend/routes/courses.py) delega o helper legado a `Remote.remove`; o endpoint de arquivamento/exclusão e as correções de identidade/histórico não foram revertidos.

LIST não é um protocolo universal de fatos: a [RFC 959](https://www.rfc-editor.org/rfc/rfc959) deixa seu formato dependente do servidor; MLSD é padronizado pela [RFC 3659](https://www.rfc-editor.org/rfc/rfc3659). O fallback é deliberadamente limitado ao layout reconhecido, adequado ao perfil vsftpd que será verificado no VPS. Exige listagem completa de ocultos, armazenamento confinado e ausência de links/escritores externos; não elimina essas premissas da publicação. Não se usa NLST+CWD/SIZE para inferir tipos. Se o servidor real falhar nessas condições, interromper a HML e usar FTPS com MLSD, TLS e confinamento verificáveis; não ampliar tolerância a erros para conseguir publicar.

## Provisionamento e retomada

[provisionar-hml.sh](../../ops/hml/provisionar-hml.sh) atualizado: `ssl_tlsv11=NO`, `ssl_tlsv12=YES`, `ssl_tlsv13=YES`, `seccomp_sandbox=NO` e os dois drop-ins exatos informados. Uma nova primeira instalação exige o manifesto da atualização FTP fixado no script. **Não executar esse provisionador na instalação parcial.**

[retomar-hml.sh](../../ops/hml/retomar-hml.sh), [retomar_hml.py](../../ops/hml/retomar_hml.py), [resume_files.py](../../ops/hml/resume_files.py) e biblioteca de templates [hml_shared.py](../../ops/hml/hml_shared.py) formam a retomada separada. A biblioteca exclui funções de primeira instalação/criação de contas. Procedimento, SCP e comandos do operador: [README_RETOMADA.md](../../ops/hml/README_RETOMADA.md).

Antes de modificar: verifica Ubuntu/Python, hashes da release base, payload e builds instalados, banco isolado íntegro ainda vazio/schema, segredos/configuração privados, unidades e drop-ins em disco e efetivos, listeners com processo/cgroup correspondente, DNS/TLS HML e Nginx anterior. Exige vhost HML ainda desabilitado. Não inventa recursos ausentes, não cria usuários/serviços FTPS padrão nem instala pacotes.

O apply para apenas aplicações HML, faz backup consistente SQLite e de cada arquivo substituído, instala sete arquivos Python e o smoke, verifica o inventário atualizado de 170 arquivos, inicia API/gateway e executa o smoke FTPS completo. Só depois instala/habilita o vhost HML e valida Nginx/HTTPS antes de habilitar as três unidades no boot. DNS/HTTP usam somente HML (HTTPS por loopback com SNI verificado); produção é conferida apenas por metadados do listener 8000 e hashes dos arquivos Nginx existentes.

O manifesto base `RELEASE_INFO.json` é preservado. `RELEASE_PATCH_FTPS_LIST.json` registra before/after SHA-256 de dois arquivos substituídos e cinco novos. `SHA256SUMS` é atualizado por troca atômica e seu original é guardado no backup. Bancos, credenciais e certificados não são substituídos. Rollback retira somente o vhost próprio e restaura somente arquivos ainda no hash instalado pela execução; não sobrescreve mudanças concorrentes. FTPS/drop-ins permanecem intactos. Falha de rollback impede reiniciar código misturado. SIGKILL/queda de energia/disco cheio exigem inspeção dos backups; isso não foi apresentado como transação indivisível de todo o servidor.

## Segurança das correções manuais

O usuário forneceu exatamente:

```ini
# /etc/systemd/system/iaclube-hml-ftps.service.d/90-security.conf
[Service]
NoNewPrivileges=yes
SystemCallArchitectures=native
SystemCallFilter=~@debug @module @reboot @swap @raw-io @obsolete mount umount2 pivot_root fsopen fsconfig fsmount move_mount open_tree mount_setattr
SystemCallErrorNumber=EPERM

# 91-capabilities.conf
[Service]
AmbientCapabilities=CAP_SETUID
```

São preservados e validados, sem presumir detalhes adicionais da mensagem truncada após “as capacidades”. Desativar seccomp interno remove uma política específica do daemon e amplia syscalls disponíveis. O filtro systemd por negação impede grupos selecionados, mas não replica uma allowlist por processo/etapa. CAP_SETUID ambiente é privilégio persistente concedido; `NoNewPrivileges` não o revoga. Chroot/RootDirectory, mounts limitados, loopback, TLS obrigatório e bounding set reduzem exposição, mas não tornam as compensações equivalentes ao sandbox anterior. O operador deve avaliar esse risco antes de executar o apply. API/gateway continuam sem capabilities. A revisão local não prova filtros aplicados pelo kernel do VPS; a retomada consulta propriedades efetivas e o smoke verifica namespace/chroot e rede no destino.

## Verificações e resultados

Ambiente local Python **3.12.14**, Windows; testes de integração usam exclusivamente FTP loopback, SQLite e arquivos temporários fictícios. Nenhuma instalação de vsftpd/systemd/Nginx foi executada localmente; não há prova local de FTPS/TLS real. O servidor de integração FTP recusa MLSD de propósito, exercitando o fallback via socket real. Os testes TLS do adaptador verificam propagação de exceções, sem simular aprovação de negociação TLS.

| Verificação | Resultado |
|---|---|
| Adaptador FTP | 17 aprovados |
| Publicação com MLSD recusado, falhas/rollback/recuperação | 27 aprovados |
| Integração FTP legado + SQLite e morte de processo | 4 aprovados |
| Backend completo, incluindo os 48 acima | **220 aprovados; 0 falhas, 0 erros, 0 ignorados** |
| Executor da regressão | 4 aprovados |
| Frontend unitário | 29 aprovados |
| Navegador | 39 cenários aprovados, incluindo gateway/bridge/expiração/revogação e exclusão/reutilização de nome |
| Lint | 0 erros; 7 avisos existentes |
| Build Vite | exit 0; pacote HML anterior preservado, sem novo upload frontend |
| Atualização/rollback de arquivos | 8 aprovados |
| Orquestração da retomada simulada | 5 aprovados: smoke, nginx-t, reload, HTTPS e caminho de sucesso |
| Bash | `bash -n` e `--help` aprovados para os dois scripts |
| Revisão estática | Python/smoke compilados, templates renderizados, manifesto frontend validado e pacote adulterado recusado |

Os 13 testes de retomada usam fontes/SQLite temporários reais; comandos Linux, serviços e o symlink Nginx são simulados. Não são execução Ubuntu ou homologação. Durante a preparação desses testes houve duas falhas de portabilidade Windows (`fchown` e symlink sem privilégio), referência ausente no fixture e conexões SQLite não encerradas explicitamente. Foram corrigidas: ramificações de ownership apenas POSIX, symlink simulado somente no teste, fixture completo e `closing` nas conexões da retomada. As verificações finais passaram. Permanecem avisos `utcnow` e diagnósticos Windows/Proactor nos logs completos; não foram removidos ou ocultados.

Comandos executados (cwd raiz, salvo os focados cujo cwd é `backend/`):

```powershell
git status --short
git log -1 --oneline
git diff --stat
# Sob ambiente isolado/guardas de rede do executor:
..\.venv-c001\Scripts\python.exe -X utf8 -m unittest discover -s tests -p test_ftp_storage.py -v
..\.venv-c001\Scripts\python.exe -X utf8 -m unittest discover -s tests -p test_scorm_publication_legacy.py -v
..\.venv-c001\Scripts\python.exe -X utf8 -m unittest discover -s tests -p test_scorm_ftp_legacy.py -v
# Na raiz; PATH da sessão recebe o Node já disponível no cache local:
$env:PATH='C:\Users\Usuário\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin;'+$env:PATH
& .\.venv-c001\Scripts\python.exe -X utf8 tools/run_regressions.py --playwright-core 'C:\Users\Usuário\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\node_modules\playwright-core\index.mjs' --quality --output-dir docs/evidencias/retomada-hml-ftps-2026-12-08/regressao-final
& .\.venv-c001\Scripts\python.exe -X utf8 ops/hml/preparar_retomada.py
& .\.venv-c001\Scripts\python.exe -X utf8 ops/hml/revisar_local.py --output docs/evidencias/retomada-hml-ftps-2026-12-08/revisao-final
& .\.venv-c001\Scripts\python.exe -X utf8 ops/hml/preparar_retomada.py --package
```

Comandos concretos de backend, Node/ESLint/Vite/Playwright, cwd, exit codes, hashes dos fontes e tempos estão no [RESULTADOS.json](retomada-hml-ftps-2026-12-08/regressao-final/RESULTADOS.json). Focados: [RESULTADOS.json](retomada-hml-ftps-2026-12-08/focal-01/RESULTADOS.json). Revisão: [REVISAO_ESTATICA.json](retomada-hml-ftps-2026-12-08/revisao-final/REVISAO_ESTATICA.json), [resume-unit.txt](retomada-hml-ftps-2026-12-08/revisao-final/resume-unit.txt), [resume-flow.txt](retomada-hml-ftps-2026-12-08/revisao-final/resume-flow.txt). Baselines anteriores: [BASELINE.json](retomada-hml-ftps-2026-12-08/BASELINE.json). `revisao-01` é uma revisão intermediária aprovada preservada; a final inclui a orquestração/IPv6. ShellCheck não estava disponível e não foi executado.

`git diff --check` padrão retornou 1 por quatro linhas CRLF adicionadas em `backend/routes/courses.py`; a conferência com `-c core.whitespace=blank-at-eol,blank-at-eof,space-before-tab,cr-at-eol` retornou 0. Não se normalizaram bytes dos fontes testados apenas para suprimir esse diagnóstico. Comandos, saídas e nova leitura independente dos 21 membros do pacote estão em [VERIFICACAO_ENTREGA.json](retomada-hml-ftps-2026-12-08/VERIFICACAO_ENTREGA.json).

## Entrega e recomendações

Pacote incremental, hash externo, contagem e prova de integridade: [PACOTE.json](retomada-hml-ftps-2026-12-08/PACOTE.json). O gerador usa lista de inclusão, mantém os bytes dos fontes testados e relê todos os membros do tar contra SHA-256. Não inclui `.env`, banco, credenciais, venv, node_modules, dist ou pacotes SCORM reais. Mudanças de frontend não precisam ser reenviadas por esta correção. O backend HML precisa receber o delta e reiniciar suas aplicações pelo procedimento do operador; **nada disso ocorreu aqui**.

| Tarefa | Implementação/verificação local | Recomendação e pendência |
|---|---|---|
| C0-01 | Compatibilidade FTP corrigida e regressão local aprovada | **Aguardando validação em homologação**: FTPS real e H10/H11 no destino |
| C0-02 | Gateway privado/bridge/bearer/CSP preservados; regressão aprovada | **Em andamento**: H02–H09/H12 reais e corte autorizado de cópias públicas antigas |
| C0-09 | Retomada operacional preparada; DNS/TLS/instalação parcial relatados pelo operador | **Em andamento**: executar retomada e comprovar H01/H02/H12 com equipe/curso aprovado; H11 não é requisito |
| C0-10 | Suíte local detecta falhas; regressão atual aprovada | **Mantida recomendação de Concluído** no escopo da suíte local, sem inventar aceite operacional das outras tarefas |

Restante mínimo: operador confere SHA, avalia compensações de segurança, executa `--check`/`--apply` na janela HML e guarda marker/resultado sanitizado. Depois cria conta exclusivamente HML conforme guia existente e coleta os aceites separados. Não criar conta, importar curso real ou provocar falhas de publicação sem a autorização operacional correspondente. Não há necessidade identificada de reinstalar FTPS, substituir certificados, recriar segredos, resetar banco ou repetir primeira instalação.

Arquivos desta rodada: `backend/ftp_storage.py`, os dois chamadores citados, quatro arquivos novos em `backend/tests/`; scripts, biblioteca, gerador, metadados, dois testes e guias em `ops/hml/`; este relatório e `docs/evidencias/retomada-hml-ftps-2026-12-08/`. As demais alterações que já estavam no checkout foram preservadas. O planejamento não foi reescrito.
