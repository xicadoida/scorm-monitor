# Retomada da instalação parcial HML

Usar **retomar-hml.sh**, com os arquivos deste pacote juntos. Não executar `provisionar-hml.sh` nessa instalação. Não rodar `staging_init.py`, recriar banco/segredos ou copiar `.env` de produção.

Este pacote é incremental sobre a release `c2f4f9f8dd19e966ea41c5df1b7540835bb3efbc` já entregue e o build frontend de hash `cad0bccd81043a7e8bfc7bac2f11d2443fc406ab37bacef7d3d416f1e4a4036a`. Não contém banco, venv, credenciais nem cursos. Não substitui o frontend instalado. É específico para o estado informado: API/gateway/FTPS ativos, banco HML vazio e Nginx HML ainda desabilitado.

## Transferência e execução pelo operador

Na estação Windows, os caminhos absolutos e SHA externo estão em `docs/evidencias/retomada-hml-ftps-2026-12-08/PACOTE.json`. Transferir o `.tar.gz` e seu `.tar.gz.sha256` juntos:

```powershell
$pasta = 'C:\Users\Usuário\Documents\scorm-monitor\tmp\fechamento-aud01\releases\retomada-hml-ftps-20261208'
scp -P 22 "$pasta\iaclube-hml-retomada-ftps-20261208.tar.gz" "$pasta\iaclube-hml-retomada-ftps-20261208.tar.gz.sha256" 'deploy@187.127.44.20:~/iaclube-hml-incoming/'
```

No VPS, somente pelo operador autorizado, depois de conferir o SHA-256 também contra a mensagem de entrega:

```bash
set -euo pipefail
cd ~/iaclube-hml-incoming
sha256sum --check --strict iaclube-hml-retomada-ftps-20261208.tar.gz.sha256
destino=/srv/iaclube-hml/maintenance/retomada-ftps-20261208
# Recusar destino já existente: nenhuma extração sobre instalação anterior.
test ! -e "$destino"
sudo install -d -o root -g root -m 0700 "$destino"
sudo tar --extract --gzip --file iaclube-hml-retomada-ftps-20261208.tar.gz --directory "$destino" --no-same-owner --no-same-permissions
```

A pasta é privada de root; para verificar/executar sem mudar suas permissões, continuar:

```bash
sudo -i
set -euo pipefail
cd /srv/iaclube-hml/maintenance/retomada-ftps-20261208/iaclube-hml-retomada-ftps-20261208
sha256sum --check --strict SHA256SUMS
bash -n retomar-hml.sh
bash retomar-hml.sh --check
# CHECK aprovado, janela HML autorizada e compensações de segurança avaliadas:
bash retomar-hml.sh --apply
```

`--check` verifica arquivos, banco somente leitura, DNS HML, certificado e configurações efetivas; não instala, inicia, para ou recarrega serviços. Cria/usa apenas um lock exclusivo em `/run/lock`. Nenhuma senha ou ambiente é impresso. Exige pacote e ancestrais root sem escrita de grupo/outros; se a estrutura de propriedade divergir, revisar a causa sem aplicar `chown` recursivo.

`--apply` para somente API/gateway/smoke HML, guarda backup SQLite consistente e dos arquivos alterados em `/var/tmp/iaclube-hml-resume-*` privado, instala sete arquivos Python revisados, manifesto incremental e smoke atualizado. Confere o SHA-256 de **170 arquivos** da release. `RELEASE_INFO.json` original é preservado; `RELEASE_PATCH_FTPS_LIST.json` descreve os hashes substituídos/adicionados e `SHA256SUMS` passa a representar a release atual. Backup e journal da publicação não são apagados. Não há migração ou restauração automática de banco.

O FTPS permanece ativo, sem editar `vsftpd.conf`, seus dois drop-ins, senha/PAM, usuário, certificado ou chave. Aplicações reiniciam no namespace/usuário HML e validam `staging_config`. O smoke completo faz TLS/hostname e `PROT P`, recusa login claro, confere chroot e bind passivo loopback, MKD, STOR, listagem tipada de arquivo oculto e diretório, RETR com comparação dos bytes, rename, DELE e RMD. **MLSD é tentado; somente erro explícito de comando ausente permite LIST Unix estrito.** Não omitir a listagem nem tornar erro 550 um sucesso.

Só após esse smoke, o script habilita o vhost HML próprio, executa `nginx -t`, recusa conflitos de nomes/protocolos, preserva defaults/HTTP2 anteriores e recarrega Nginx. Testa HTTPS/SNI em loopback com certificado verificado: frontend/assets, API, CORS, gateway anônimo e URLs públicas antigas negadas. Não há requisição HTTP a produção; apenas confere metadados do listener 8000 e hashes dos arquivos Nginx anteriores. Finalmente habilita as três unidades HML no boot e grava `/etc/iaclube-hml/RETOMADA_FTPS_LIST_OK.json` com `manual_acceptance_pending=true`.

## Falhas e interrupção segura

Erro antes do apply: não altera a instalação. Erro durante apply: retira somente o link HML criado por esta execução, valida/recarrega a configuração anterior quando necessário e restaura somente arquivos cujo hash ainda corresponde ao instalado por ela. Reinicia o código anterior apenas se a restauração foi completa. Não sobrescreve mudanças de terceiros. Não modifica o banco, segredos, certificados, FTPS ou configurações de produção. Preserva os backups e registra `BACKUP.json`/`ROLLBACK.json` privados. Não compartilhar o backup SQLite ou `.env`.

SIGTERM/Ctrl+C tentam executar esse rollback; SIGKILL, queda de energia, disco cheio ou edição concorrente podem exigir intervenção. Em `ROLLBACK INCOMPLETO`, manter HML suspensa e revisar o diretório informado. Não executar o provisionador inicial para corrigir isso. Um novo `--check` aceita cada arquivo na versão base ou no hash revisado, permitindo retomar após rollback completo; estado com vhost habilitado, marcador de sucesso, dados/cursos/journal ou arquivos desconhecidos exige revisão operacional.

Se `--check` recusar unidade ou configuração: ele não sobrescreve a diferença. Conferir localmente somente a unidade HML e os dois drop-ins, comparando com o modelo; não enviar `systemctl cat`, ambiente ou arquivos inteiros. Para diagnóstico mínimo:

```bash
systemctl show iaclube-hml-ftps.service -p ActiveState -p NoNewPrivileges -p AmbientCapabilities -p SystemCallArchitectures -p SystemCallFilter -p SystemCallErrorNumber -p DropInPaths
systemctl show iaclube-hml-smoke.service -p Result -p ExecMainStatus
systemctl is-active iaclube-hml-ftps.service iaclube-hml-api.service iaclube-hml-gateway.service
```

Journal é consultado **localmente**, somente da unidade HML; revisar antes de compartilhar. Retirar senhas, Authorization, cookies, tickets/queries, e-mails e dados pessoais. Não usar `nginx -T`, dumps ou logs de produção como evidência.

## Segurança e aceites restantes

Compatibilidade vsftpd 3.0.5: `ssl_tlsv1=NO`, `ssl_tlsv11=NO`, `ssl_tlsv12=YES`, `ssl_tlsv13=YES`. `seccomp_sandbox=NO` evita o SIGSYS relatado no VPS; o filtro systemd de negação e `AmbientCapabilities=CAP_SETUID` são **compensações de alcance diferente**. A negação por grupos deixa muitas syscalls disponíveis; a capacidade ambiente permanece no processo e pode sobreviver a execuções permitidas. `NoNewPrivileges` não remove uma capacidade já concedida. RootDirectory, mounts restritos, TLS obrigatório, loopback, chroot, capabilities limitadas e acesso privado aos arquivos reduzem exposição; não provam equivalência ao sandbox interno. Requer avaliação explícita do operador antes do `--apply`. Não se ampliaram capacidades da API/gateway.

LIST não tem formato universal. O fallback exige `SYST UNIX`, CWD/PWD exatos, listagem completa de ocultos e layout Unix reconhecido; rejeita links, tipos especiais, nomes ambíguos/duplicados e formatos desconhecidos. Permissão, TLS, conexão e listas parciais continuam falhando. A árvore deve continuar sem escritores externos/links e confinada; não usar fallback para fazer um servidor com layout incompatível funcionar. Se o servidor não satisfizer esses requisitos, manter HML bloqueada e escolher FTPS com MLSD RFC 3659, TLS e confinamento verificáveis.

Aceites manuais após sucesso automático (cenários do roteiro e da preparação):

- **C0-09:** H01/H02/H12, upload válido de H10 quando usado: criar administrador somente HML com a rotina já documentada no README original, pacote previamente aprovado e conta sintética; comprovar que a equipe consegue abrir e testar o curso. Não exige H11.
- **C0-02:** H02–H09/H12: dois cursos e sessões, negar acesso cruzado/sem concessão, bridge indevida, revogação e expiração; verificar cookies Secure/HttpOnly/host-only, origem individual, CSP e URLs antigas. Guardar resultado do servidor além do erro CORS. O corte das cópias antigas na produção continua fora deste procedimento.
- **C0-01:** H10 completo e H11 em janela HML autorizada: substituição mantendo IDs/vínculos, rejeição de ZIPs, falhas controladas e recuperação idempotente com banco e arquivos coerentes. Não provocar falhas em produção.

Registrar manifesto/hash, cenário, esperado/obtido, UTC, navegador e responsável; não anexar tokens, HAR bruto ou dados reais. Smoke PASS não conclui essas três tarefas. Recomendação mantida: C0-09/C0-02 **Em andamento**; C0-01 **Aguardando validação em homologação**. Nenhum deploy ou operação remota ocorreu na preparação local deste pacote.
