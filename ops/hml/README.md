# Provisionamento consolidado — IACLUBE HML / Ubuntu 24.04

`provisionar-hml.sh` é um arquivo Bash com motor Python da biblioteca padrão embutido, agora corrigido para as diretivas TLS do vsftpd 3.0.5, listagem MLSD/LIST e os dois drop-ins informados pelo operador. **Esta revisão foi preparada localmente; não foi executada no VPS.** Para a instalação parcial já existente, usar exclusivamente [README_RETOMADA.md](README_RETOMADA.md). Os testes atuais verificam os fontes revistos; dois chamadores FTP anteriores foram atualizados e cinco arquivos de implementação/testes foram acrescentados, preservando os demais fontes da release.

Uma futura primeira instalação exige os fontes com a atualização FTP revisada e `RELEASE_PATCH_FTPS_LIST.json`; o snapshot antigo sozinho será recusado antes de criar recursos. O hash esperado desse manifesto está fixado no script. Não usar o provisionador inicial como atualizador da instalação parcial.

O script serve para a **primeira instalação operacional**, depois que `staging_init.py` terminar. Não é ferramenta de atualização nem de restauração: recusa banco com alunos/cursos, configuração/unidades/pastas HML preexistentes ou instalação parcial. Não há `--force`, reset de banco ou aplicação automática de migrações. O banco novo precisa estar completo, pertencer a `iaclube-hml` e estar em runtime privado `0700`; se não estiver assim, parar para conferir como a inicialização foi feita, sem recriá-lo.

## Transferir e executar

Na estação Windows, depois de ler este documento:

```powershell
$origem = 'C:\Users\Usuário\Documents\scorm-monitor\ops\hml'
scp -P 22 "$origem\provisionar-hml.sh" "$origem\provisionar-hml.sh.sha256" "$origem\README.md" 'deploy@187.127.44.20:~/iaclube-hml-incoming/'
```

No VPS, pelo operador autorizado:

```sh
cd ~/iaclube-hml-incoming
sha256sum -c provisionar-hml.sh.sha256
bash -n provisionar-hml.sh
sudo bash provisionar-hml.sh --check
# Somente depois de CHECK aprovado e da autorização da janela HML:
sudo bash provisionar-hml.sh --apply --admin-email 'SEU_EMAIL_DE_ADMIN_HML'
```

Substituir o e-mail pelo endereço escolhido para o administrador HML. Não é solicitado nenhum segredo de produção. A senha de login desse administrador será criada depois, em prompt oculto. `--check` lê configuração/arquivos e consulta somente DNS HML; cria apenas uma pasta temporária privada de diagnóstico. Não baixa pacotes, cria contas, muda banco, configura Nginx ou inicia serviços. `--apply` é o modo que provisiona e baixa os componentes FTPS descritos abaixo.

Não executar `staging_init.py` novamente sobre `/srv/iaclube-hml/runtime`. O script exige o marcador e o SQLite já inicializados. A checagem inclui integridade/schema e confirma ausência de alunos/cursos e journal pendente. Antes de provisionar, guarda backup SQLite consistente em pasta temporária privada root; não o publica ou envia a terceiros.

## Destinos e ações do script

| Componente | Caminho/identificação |
|---|---|
| Código e Python existentes | `/srv/iaclube-hml/release` e `/srv/iaclube-hml/venv/bin/python`; Python 3.12. |
| Banco existente preservado | `/srv/iaclube-hml/runtime/database.sqlite`; nenhuma migração, recriação ou restauração automática. |
| Build de entrada | `/home/deploy/iaclube-hml-incoming/iaclube-frontend-hml-20261208-c2f4f9f8.tar.gz`, SHA-256 `cad0bccd81043a7e8bfc7bac2f11d2443fc406ab37bacef7d3d416f1e4a4036a`. |
| Frontend público, 10 arquivos | `/srv/iaclube-hml/www/frontend-20261208-c2f4f9f8` → `https://hml.iaclube.help`. |
| Player privado, 3 arquivos | `/srv/iaclube-hml/runtime/releases/player-20261208-c2f4f9f8`; somente gateway, nunca alias/root Nginx. |
| SCORM privado | `/srv/iaclube-hml/runtime/files/scorm`; FTPS enxerga `/scorm`. |
| Logos públicos HML | `/srv/iaclube-hml/www/event-logos`; bind somente no namespace FTPS para `/srv/iaclube-hml/runtime/files/event-logos`, visto pelo cliente como `/event-logos`. Não é um espelho público do SCORM. |
| Ambiente privado | `/etc/iaclube-hml/homologacao.env`, root `0600`, diretório root `0700`. Contém segredos exclusivos gerados localmente e e-mail/Gmail desligados. |
| FTPS dedicado | `127.0.0.1:2121`, passivas `127.0.0.1:30100–30110`; TLS obrigatório no controle e nos dados. |
| Serviços persistentes | `iaclube-hml-ftps.service`, `iaclube-hml-api.service` (`127.0.0.1:8001`), `iaclube-hml-gateway.service` (`127.0.0.1:8002`). |
| Smoke isolado | `iaclube-hml-smoke.service`, oneshot, não habilitado para boot. |
| Arquivos Nginx exclusivos | `/etc/nginx/sites-available/zzzzzz-iaclube-hml.conf` e symlink de mesmo nome em `sites-enabled`. Sem editar `nginx.conf` ou vhosts existentes. |
| Raiz dos namespaces | `/srv/iaclube-hml/service-root`; binds por unidade, não montagens globais do host. |

A release de fontes é ancorada pelo SHA-256 do `RELEASE_INFO.json` entregue anteriormente e pela lista de fontes desse manifesto. O build é verificado pelo hash externo, pelos 19 checksums do manifesto global e pelos manifestos de 10/3 arquivos. Somente os arquivos desses dois destinos são instalados, com nova conferência de hash após a cópia.

O script valida os nomes DNS frontend/API/base e dois hosts wildcard; exige resolução direta ao IP `187.127.44.20`, IPv6 publicado pertencente ao VPS e certificado/cadeia/chave compatíveis com todos os nomes. CDN/NAT ou outra topologia exigem revisão, não um bypass de TLS. O certificado e a chave fornecidos são apenas lidos; não se modifica o lineage do Certbot.

## FTPS e isolamento

O instalador **não executa `apt install`, `dpkg -i`, postinst nem `vsftpd.service`**. Baixa `vsftpd`, `libpam-pwdfile` e `libwrap0` dos índices APT confiáveis já configurados e extrai os `.deb` exclusivamente em `/srv/iaclube-hml/ftps/vendor`. Não adiciona repositórios, atualiza pacotes globais ou abre firewall. Se faltar pacote/biblioteca, recusa seguir; não altera as dependências aprovadas do venv.

São criados somente o grupo `iaclube-hml-files` e as contas sem shell `iaclube-hml-ftp` e `iaclube-hml-ftpd`. O login FTP é virtual: `iaclube_hml_upload`, com senha aleatória e arquivo PAM próprio, sem consultar/copiar senhas do `/etc/shadow` do host. O diretório raiz do chroot pertence a root e não é gravável; somente `/scorm` e `/event-logos` recebem uploads. Os arquivos de SCORM ficam inacessíveis por causa da raiz runtime `0700`, além do namespace/chroot. Logos são públicos apenas na origem HML, com política de resposta que bloqueia execução ativa.

API/gateway e daemon FTPS usam `RootDirectory` e binds próprios; o `/etc/shadow`, homes e webroots do host não são montados. API/gateway têm apenas release/venv de leitura e runtime HML de escrita. O FTPS recebe apenas sua área de arquivos, módulos/configuração e o certificado/chave HML. Isso limita a visão de filesystem dos processos; não é uma declaração de ausência de vulnerabilidades no SO ou bibliotecas. [Referência systemd 255](https://www.freedesktop.org/software/systemd/man/255/systemd.exec.html).

O backend usa `FTP_TLS` com `ssl.create_default_context()` e `prot_p()`. Para preservar a validação do certificado, `SCORM_FTP_HOST=api-hml.iaclube.help` resolve para `127.0.0.1` **só dentro dos namespaces HML**, via arquivo hosts privado. O `/etc/hosts` global não é alterado. [API FTP_TLS do Python](https://docs.python.org/3.12/library/ftplib.html).

**Compatibilidade explícita:** `require_ssl_reuse=NO` no vsftpd permite o cliente `FTP_TLS` atual, que não apresenta reutilização da sessão TLS nos canais de dados. Não é fallback para erro TLS: certificado/hostname e criptografia de controle/dados continuam obrigatórios; TLS 1.0/1.1, FTP ativo e listener público permanecem desativados. Perde-se essa vinculação adicional entre as sessões TLS; por isso esta configuração é exclusivamente loopback, dentro da segregação descrita. Se a política local exigir session reuse, não utilizar o script sem adaptar e validar o cliente — não mudar para FTP em claro. [Opção e seu efeito no vsftpd](https://manpages.ubuntu.com/manpages/noble/man5/vsftpd.conf.5.html). A autenticação por arquivo separado utiliza `crypt` do sistema, com hash SHA-512 de senha aleatória; [documentação do módulo PAM](https://github.com/tiwe-de/libpam-pwdfile).

## Nginx, rollback e evidências

Pré-condições: Nginx já ativo, listeners 80/443 existentes pertencentes a ele, inclusão padrão `/etc/nginx/sites-enabled/*`, nenhum vhost com esses nomes HML e nenhuma unidade HML preexistente. O novo nome deve vir depois de todos os vhosts habilitados, com listeners anteriores comprovados, para preservar os defaults; outro layout exige revisão. A porta 8000 é apenas observada por `ss`; não se faz request à API de produção nem se assume seu nome de serviço.

São acrescentados apenas vhosts HML: HTTPS com certificado existente, redirecionamento HTTP HML, proxy API 8001 e gateway 8002 com Host preservado. No frontend, `/scorm`, `/scorm/`, wrapper e entrada JS privada são negados antes do fallback React. O gateway não possui root, alias, cache ou fallback estático. Cookie/CSP/CORP/OAC/no-store são preservados, sem repassar Authorization LMS ao gateway.

Nginx e Uvicorn HML não registram acesso/query. Os vhosts HML descartam erros de requisição no Nginx para evitar vazamento de ticket; erros de configuração e os resultados do provisionador permanecem na área privada/journal das unidades HML. Não habilitar access/debug logs brutos para diagnosticar uma falha. O script usa os entrypoints reais `staging_main:app` e `scorm_content_app:app`, com cwd `backend/`, `LMS_STAGING_MODE=1` e `--no-access-log`; a importação do gateway também passa por `staging_config`.

Antes de reload, executa `nginx -t`, recusa conflitos/duplicações/redefinição de opções de listen e confere os hashes de todos os arquivos Nginx ativos anteriores. As flags comuns SSL/HTTP2 do socket wildcard compartilhado são preservadas por família IP, sem repetir default_server. Opções de socket fora desse perfil ou configurações divergentes interrompem o preflight; não se simplifica a produção para fazer HML passar.

Falha remove somente o symlink HML criado por esta execução, desde que alvo e hash não tenham sido alterados externamente. Se um reload já foi tentado, valida a configuração anterior e tenta recarregá-la. Para somente as unidades HML iniciadas por esta execução e desabilita apenas as que habilitou. **Banco, backup, segredos, contas e materiais HML são preservados**; não há limpeza recursiva ou restauração automática de banco. Se houver mudança concorrente de Nginx, não sobrescreve essa mudança e informa revisão imediata. `SIGTERM`/interrupção controlada tentam rollback; `SIGKILL`, queda de energia ou falha do kernel exigem recuperação pelo operador.

Em erro, **não repetir `--apply` nem apagar banco/marker/pastas para contornar a recusa**. Guardar o diagnóstico privado e revisar somente os recursos HML. O arquivo Nginx em `sites-available` pode ser mantido como evidência, sem symlink ativo. O script não reinicia VPS, Nginx ou FastAPI de produção; usa reload controlado do Nginx compartilhado, necessário para carregar os novos vhosts.

Para consultar resultados, sem exportar ambientes ou senhas:

```sh
sudo systemctl status iaclube-hml-api.service iaclube-hml-gateway.service iaclube-hml-ftps.service --no-pager
sudo journalctl -u iaclube-hml-smoke.service -n 40 --no-pager
sudo ss -ltnp 'sport = :8001 or sport = :8002 or sport = :2121'
```

As pastas `/tmp/iaclube-hml-provision.*` são privadas root e incluem o motor, backup HML anterior e diagnóstico de `nginx -t`; não compartilhar seu conteúdo bruto. O arquivo `/etc/iaclube-hml/PROVISIONADO.json` só é criado ao terminar com sucesso e registra que o aceite manual está pendente. Não contém segredos.

## O que o smoke automático cobre

- `staging_config` e configuração privada do gateway; namespace sem shadow/home/webroot do host; resolução FTPS privada.
- Recusa de login em claro, certificado/hostname e TLS 1.2/1.3, chroot e falta de leitura de caminhos externos.
- Bind passivo real somente em loopback; listagem tipada (MLSD preferencial, fallback LIST Unix estrito somente para comando ausente), upload/leitura binários, dotfile e subdiretório, rename e limpeza, em um diretório UUID sintético novo. Se a limpeza falhar, o caminho do probe é informado para revisão; nenhum diretório de curso é removido.
- API em 8001, gateway em 8002 e recusa de concessão anônima; HTTPS/SNI local para os hosts HML, assets públicos corretos, URLs antigas negadas e CORS permitido/negado.
- Preservação dos hashes dos arquivos Nginx anteriores e do listener em 8000. Isso não substitui monitoramento operacional nem prova ausência absoluta de qualquer efeito externo.

Não cria login, matrícula ou curso no banco. Não provoca falhas de publicação de cursos ou testa autorização de um cookie válido. TLS/HTTP são exercitados pelo loopback com SNI verdadeiro; acessibilidade externa/firewall e compatibilidade de navegador dependem da intervenção abaixo.

## Intervenção manual mínima e aceites

1. Após sucesso, criar o administrador HML autorizado no parâmetro, com senha nova no prompt oculto. O manager systemd carrega o arquivo privado; nenhum segredo entra na linha de comando:

   ```sh
   sudo systemd-run --unit=iaclube-hml-admin --pty --wait --collect --uid=iaclube-hml \
     -p EnvironmentFile=/etc/iaclube-hml/homologacao.env \
     -p WorkingDirectory=/srv/iaclube-hml/release \
     /srv/iaclube-hml/venv/bin/python tools/staging_admin.py
   ```

2. De outra máquina, abrir `https://hml.iaclube.help`, conferir HTTPS e entrar. A equipe deve publicar/testar um pacote aprovado e registrar abertura, retomada e persistência esperadas, com pacote/hash, navegador, versão e responsável. Usar contas/dados de teste; e-mail continua desligado. Se utilizar logos, validar também upload e leitura na rota HML segregada.
3. **C0-09:** H01 + H02 no escopo do pacote + upload válido pertinente de H10 + aceite H12. **Não depende de H11.**
4. **C0-02:** executar H03–H09 e compatibilidade H02: dois lançamentos/cursos, acesso direto sem cookie, acesso cruzado, mensagens forjadas, revogação, expiração, headers/cookies e URLs antigas. Resultado de login sozinho não conclui isolamento. Corte de produção continua sendo outra autorização/execução.
5. **C0-01:** H10 completo e H11 em janela exclusiva HML, com backup, escritores parados antes da recuperação e evidências de estado final. Não interromper Nginx compartilhado nem serviço de produção para simular falha. Esses ensaios avançados ficam separados do primeiro aceite C0-09.

Os cenários e resultados esperados estão no [roteiro](../../docs/ROTEIRO_OPERACIONAL_HOMOLOGACAO.md) e no [relatório integrado](../../docs/evidencias/PREPARACAO_HOMOLOGACAO_2026_12_08.md). Sucesso do provisionador não marca as tarefas como concluídas.

## Verificação local desta entrega

`bash -n` e `--help` passaram no Bash local do Git for Windows. O motor Python e o smoke gerado compilaram com Python 3.12; revisão estática examinou unidades/vhosts renderizados, validou o pacote frontend real e demonstrou recusa de pacote adulterado. A revisão atual confere os hashes da regressão completa de 220 testes backend, além de frontend/navegador. ShellCheck, systemd, Nginx e vsftpd no Ubuntu não foram executados nesta máquina; o script faz validações reais quando o operador autorizar `--apply`. O sandbox seccomp interno foi desativado por incompatibilidade relatada; filtros systemd e CAP_SETUID ambiente têm riscos próprios e não são equivalência de segurança. Ver avaliação e instruções em [README_RETOMADA.md](README_RETOMADA.md).

Evidências anteriores preservadas em `docs/evidencias/provisionamento-hml-2026-12-08/`; revisão atual em [REVISAO_ESTATICA.json](../../docs/evidencias/retomada-hml-ftps-2026-12-08/revisao-final/REVISAO_ESTATICA.json) e arquivos renderizados na mesma pasta. Nenhum serviço/painel do usuário foi acessado. Não houve commit, push, deploy, conexão ao VPS ou alteração da planilha nesta preparação.
