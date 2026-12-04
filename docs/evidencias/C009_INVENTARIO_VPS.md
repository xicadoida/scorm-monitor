# C0-09 — Inventário do VPS para homologação

**Situação:** inventário remoto ainda não realizado. Nesta sessão não havia conexão SSH autorizada e disponível; nenhum comando foi executado no VPS. A conclusão da C0-09 continua condicionada à existência de ambiente segregado e ao teste de pacote pela equipe de conteúdo. Este documento prepara a coleta e não autoriza implantação.

Referência: [preparação C0-09](C009_PREPARACAO_AMBIENTE.md), guia operacional e checklist C0-09. Os itens a seguir distinguem evidência local/histórica do que precisa ser confirmado no servidor atual.

## O que já se sabe e o que não foi verificado

| Item | Informação disponível | Estado atual |
|---|---|---|
| Backend | Repositório e histórico descrevem FastAPI no VPS, exposta pela API do LMS. Em 18/11/2026, o usuário mostrou `fastapi.service` executando Gunicorn/Uvicorn em `127.0.0.1:8000`. | Unidade, usuário, porta, proxy e revisão ativos precisam ser confirmados. O registro antigo não prova o estado atual. |
| Frontend | AGENTS.md descreve implantação do frontend separada na Hostinger, usando `public_html`. | Confirmar hospedagem atual, acesso ao painel e possibilidade de webroot/subdomínio próprio. |
| Banco | O histórico mostrou um arquivo candidato `/home/deploy/app/backend/scorm_monitor.db`; o código possui fallback SQLite relativo ao diretório de trabalho. | A mera existência do arquivo não comprova que é o banco usado pelo processo; a configuração ativa pode apontar a outro SQLite ou MySQL. Sem consultar usuários nem revelar URL. |
| SCORM e logos | O código contém destinos FTP e URLs legados; a publicação SCORM suporta parâmetros próprios e a entrada de homologação substitui os destinos de logo. | Host, localização física, capacidade de confinamento e configuração efetiva da produção não foram confirmados. Podem estar fora do VPS. |
| Sistema e recursos | Há registros históricos de Linux/Python 3.12 e systemd, sem medições atuais. | Distribuição/versão, RAM, CPU, disco, uso em carga, limites e espaço para cópias são desconhecidos. |
| Proxy, TLS, FTP e containers | São previstos componentes de proxy/HTTPS e FTP/FTPS na arquitetura; o repositório não prova quais estão ativos. | Implementação do proxy, gerenciamento do certificado, servidor FTP e disponibilidade de containers são desconhecidos. |

## Comandos somente de leitura para coleta manual

Conecte-se ao VPS normalmente, sem compartilhar usuário de acesso ou credenciais. Rode os comandos abaixo **um por vez**, sem reiniciar serviços ou ativar debug do shell. Se um deles informar que um arquivo ou comando não existe, informe isso; não instale nada.

Antes de enviar a saída, remova IPs públicos, nomes de usuário, domínios privados e trechos sensíveis. **Em `ss`, preserve os números de porta e informe se escuta em loopback (`127.0.0.1`/`::1`), em todas as interfaces ou em outra interface**; pode substituir os IPs por essas descrições. Em caminhos, pode substituir o usuário por `<usuario>`, mantendo a estrutura para comparar destinos. Não envie conteúdo de `.env`, credenciais, tokens, chaves, logs de requisições, banco, dumps ou dados de alunos. Não execute `env`, `printenv`, `cat .env`, `systemctl cat`, `systemctl show -p Environment` nem listagem de argumentos completos de processos.

### Sistema e capacidade inicial

```sh
cat /etc/os-release
free -h
df -h / "$HOME/app"
```

Esses comandos mostram sistema, RAM/swap e espaço livre dos sistemas de arquivos indicados. Se `$HOME/app` não existir ou não for a release real, informe o resultado e o ponto de montagem correto sem fornecer dados privados. Uma leitura pontual não prova que há recursos suficientes sob uso simultâneo; também será necessário medir consumo em horários de uso e reservar margem para extração temporária de ZIPs, publicações, logs e backups.

### Serviços, processo e portas

```sh
systemctl show fastapi.service -p LoadState -p ActiveState -p SubState -p User -p WorkingDirectory
systemctl list-units --type=service --state=running --no-pager --no-legend | grep -Ei 'fastapi|nginx|apache|httpd|caddy|traefik|mysql|maria|postgres|ftp|docker|containerd|gunicorn'
ss -ltn
```

A primeira linha consulta apenas propriedades selecionadas da unidade historicamente vista, **não** seu ambiente ou comando de inicialização. Se `fastapi.service` não existir, não conclua que a API está parada: informe o supervisor/nome correto com o operador. A segunda lista somente serviços correspondentes aos nomes usuais; nomes diferentes, containers, serviços fora de systemd ou de outra máquina podem não aparecer. Em `ss`, não são solicitados parâmetros de processo; sanitizar endereços conforme acima. Os resultados não provam quais URLs ou certificados atendem cada porta.

### Ferramentas instaladas e banco candidato

```sh
for item in nginx apache2 httpd caddy certbot docker podman vsftpd proftpd pure-ftpd; do command -v "$item" >/dev/null 2>&1 && printf '%s disponível\n' "$item"; done
if [ -f "$HOME/app/backend/scorm_monitor.db" ]; then file -b "$HOME/app/backend/scorm_monitor.db"; ls -lh "$HOME/app/backend/scorm_monitor.db"; else printf 'Arquivo candidato não encontrado nesse caminho.\n'; fi
```

O primeiro comando identifica executáveis disponíveis, não comprova que estejam em uso nem que um servidor FTP aceite contas confinadas. Se `file` não existir, basta enviar o resultado de `ls` e informar isso; não instalar ferramenta. O segundo examina o **arquivo candidato conhecido**, sem abrir o banco com SQLite nem consultar tabelas. Seu nome, tipo e tamanho não estabelecem que ele seja o banco ativo. O operador deverá conferir **privadamente** a origem da configuração efetiva de `DATABASE_URL`, inclusive configurações fornecidas pelo serviço, e informar apenas: `SQLite` ou `MySQL/outro`; localização do arquivo SQLite ou nome lógico sanitizado; e se o candidato é efetivamente utilizado. Não enviar a URL nem conteúdo de arquivos de configuração.

### Informações que não são comprovadas por esses comandos

Peça ao operador ou confira no painel, sem criar contas nem alterar nada:

1. Onde ficam **fisicamente** o frontend, os SCORMs e as logos; se compartilham webroot/host/conta FTP; e quem administra cada um.
2. Qual proxy encaminha a API e onde o HTTPS é terminado/renovado (por exemplo, no VPS ou no provedor). Informar apenas produto/método e os domínios públicos necessários, não certificados ou configurações completas.
3. Se há dois subdomínios disponíveis, por exemplo `lms-hml.<domínio>` e `api-hml.<domínio>`, e se podem apontar aos locais autorizados. Os nomes são sugestões, não foram criados nem reservados.
4. Se o serviço de arquivos oferece FTPS com certificado válido, conta dedicada confinada à própria raiz, diretórios separados para SCORM e logos e suporte a arquivos ocultos, `MLSD`, gravação/leitura, renomeação de diretórios irmãos e remoção controlada. Informar sim/não/desconhecido, sem host privado, usuário ou senha. **Não testar gravação, remoção ou troca no destino de produção.**
5. Quem autoriza a homologação, quem administrará DNS/serviços e quais integrantes da equipe usarão dados e pacotes fictícios.

## Avaliação preliminar

- **Mesmo VPS:** possível em princípio para uma segunda API, mas ainda **não é possível confirmar viabilidade**. São necessários CPU/RAM/disco medidos e margem sob carga; compartilhar o host também compartilha falhas e recursos. Limites de processo, armazenamento, monitoramento e plano de parada independente deverão ser definidos.
- **Separação obrigatória:** serviço e conta de sistema próprios, porta loopback e proxy distintos, banco independente, pastas e credenciais SCORM/logos segregadas, origens/CORS e segredos próprios, arquivo de configuração privado e e-mail desabilitado ou serviço de teste autorizado. Sem dados reais em homologação.
- **FTP:** não verificado. Conta separada com outro nome ou outro caminho não comprova isolamento; o provedor precisa permitir confinamento e negar acesso à raiz de produção. O mesmo FTP pode estar na hospedagem separada, não necessariamente no VPS. A validação de permissões e de FTPS deverá ocorrer em destino de teste autorizado, nunca em produção.
- **URLs:** serão necessárias origens próprias para frontend e API, DNS/TLS e webroot de homologação. SCORM e logos devem ser servidos por essa origem a partir de armazenamento isolado, com prioridade sobre o fallback React. Um domínio novo sozinho não muda as permissões nem o destino dos arquivos.
- **Decisões pendentes:** responsável e acesso da equipe; subdomínios e plataforma de frontend; FTP/FTPS e sua administração; limites de recursos, janela e backups; envio de e-mail desligado ou serviço de teste. A implementação preparada atualmente exige e-mail desligado; com isso, confirmação de conta comum e recuperação de senha por mensagem não funcionam no ambiente de teste.

## Plano mínimo para etapa futura, sujeita a autorização

1. Coletar e revisar os resultados sanitizados acima; confirmar separação real da hospedagem, disponibilidade de recursos, DNS, HTTPS e capacidade de confinamento do FTP. Resolver qualquer incompatibilidade antes de iniciar implantação.
2. Definir locais novos, usuários e permissões restritos, processo/porta próprios e política de rede; selecionar banco SQLite novo e raízes separadas. Preparar segredos privados exclusivos e verificar backup da produção conforme procedimento operacional existente, sem copiá-lo para teste.
3. Somente com autorização específica, configurar ambiente e frontend segregados seguindo o [plano preparado](C009_PREPARACAO_AMBIENTE.md), sem modificar o serviço ou os arquivos de produção. Validar CORS, TLS e permissões antes de permitir uploads.
4. Registrar teste com pacote fictício pela equipe de conteúdo e demonstrar que a conta e o processo de homologação não conseguem acessar nem alterar a produção. Confirmar parada independente e evidências sanitizadas. Se qualquer requisito falhar, manter a homologação indisponível e não declarar conclusão.

**Resumo para planilha:** C0-09 em andamento; inventário do VPS solicitado e roteiro de coleta somente leitura preparado. Sem acesso remoto ou implantação, os recursos, proxy, banco ativo, armazenamento, confinamento FTPS e aceite da equipe permanecem não verificados. Nenhum commit, push, deploy ou alteração de planilha foi realizado nesta etapa.
