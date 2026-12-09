# Homologação IACLUBE — roteiro do operador

08/12/2026. Preparação documental; **nenhum comando remoto ou de implantação abaixo foi executado**. A execução futura requer acesso autorizado e destinos HML identificados. Não usar produção para descobrir se uma configuração funciona.

Base: `main`, HEAD `c2f4f9f8dd19e966ea41c5df1b7540835bb3efbc`, com 25 arquivos versionados modificados e fontes novos fora do Git. Conferência local nesta rodada: **125/125 hashes dos fontes registrados na regressão anterior permanecem iguais**; `git diff --check` passou. Não se repetiram testes/build. Resultados anteriores: 172 backend, 4 executor, 29 frontend e 39 navegador aprovados; lint 0 erros/7 avisos. [Evidências e cenários H01–H12](evidencias/PREPARACAO_HOMOLOGACAO_2026_12_08.md).

## 1. Ficha mínima a preencher antes de autorizar implantação

Registrar os identificadores abaixo em ficha privada; não enviar senhas, chaves ou arquivo `.env`.

| Item | Informação e comprovação necessárias |
|---|---|
| Responsabilidade | Operador, responsável pelo DNS, autorização/janela HML, equipe que testará e pacote aprovado para o primeiro teste. |
| DNS/TLS | Hosts distintos `A_HML` (frontend), `API_HML`, `BASE_CONTEUDO_HML`; zona autoritativa; A/AAAA/CNAME; wildcard `*.BASE_CONTEUDO_HML`; certificado/cadeia válidos para hosts de lançamento. DNS wildcard e certificado da base são verificações diferentes. |
| Proxy/serviços | Proxy e supervisor efetivamente usados; nomes das unidades HML, usuários/grupos, release/venv, portas próprias livres. API/gateway em loopback; encaminhamento por Host, sem entrega estática/cache no vhost de conteúdo. Não presumir systemd, Nginx ou nome de serviço. |
| Caminhos | Raiz HML nova fora do checkout; SQLite exclusivo; pastas distintas de pacotes privados e wrapper dentro da raiz; logos, backup e webroot HML separados. Documentar caminhos canônicos, montagens e ausência de aliases para produção. |
| FTPS | Serviço/host/porta próprios para HML, certificado, usuário exclusivo, chroot e mapeamento `/scorm` → `SCORM_PRIVATE_ROOT`; logos em pasta irmã. Identificar suporte a MLSD, upload, leitura, rename e limpeza. Configuração observada não prova operações reais. |
| Hostinger | Webroot HML independente do `public_html` de produção; possibilidade de aplicar negações/CSP/headers e responsável pelo upload. Se não suportar a topologia, escolher outro destino estático **HML**, sem mover produção. |
| Permissões/recursos | Usuário HML não alcança banco/credenciais/arquivos de produção; API/gateway acessam somente seus recursos; SQLite permite escrita e journal no diretório pai; FTPS confinado; capacidade/quota e limites para não disputar recursos sem controle. |
| Política de conteúdo | Inventário de URLs/cópias antigas **HML** a negar; cookies privados de outros aplicativos sem Domain abrangendo o conteúdo; conta(s) sintética(s), navegador e exports aprovados para teste. |

Se não houver recurso existente, registrar **“a criar, mediante autorização”**, sem inventar nome, endereço, permissão ou capacidade. Um hostname diferente não prova segregação do serviço, volume ou banco.

## 2. Inspeção somente leitura — pelo operador, em acesso já autorizado

Os comandos são exemplos para Linux/POSIX; usar apenas ferramentas presentes. Variáveis representam valores da ficha, nunca defaults de produção. Ausência de ferramenta/recurso deve ser registrada, sem instalar/criar nesta inspeção. Mesmo uma consulta sem escrita exige acesso autorizado; esta conversa não autoriza conexão remota.

**No VPS, metadados do host e alvos HML identificados:**

```sh
uname -srm
free -h
ss -ltn
id "$USUARIO_HML"
df -h -- "$PAI_EXISTENTE_HML"
readlink -e -- "$SCORM_PRIVATE_ROOT"
namei -l -- "$SCORM_PRIVATE_ROOT"
stat -c '%a %U:%G %n' -- "$RAIZ_HML" "$SCORM_PRIVATE_ROOT" "$SCORM_PLAYER_BUILD_ROOT" "$WEBROOT_HML"
findmnt --target "$PAI_EXISTENTE_HML" --noheadings --output TARGET,FSTYPE
# Somente se systemd existir e a unidade HML tiver sido identificada:
systemctl show "$UNIDADE_HML" -p Id -p ActiveState -p SubState -p User -p Group -p WorkingDirectory -p FragmentPath
# Somente certificado PUBLICO HML, nunca arquivo de chave privada:
openssl x509 -in "$CERTIFICADO_HML_PEM" -noout -dates -ext subjectAltName
```

**Esperado:** portas escolhidas desocupadas antes da instalação e somente loopback depois; usuário/unidade exclusivos ou ausência documentada; espaço disponível; caminhos independentes e sem links; SAN wildcard e validade adequados. `namei`/`stat` não substituem revisão de ACLs, montagens e confinamento pelo administrador. `findmnt` não prova segregação sozinho. Se disponíveis, revisar ACLs dos caminhos HML com `getfacl --absolute-names -- "$SCORM_PRIVATE_ROOT"`. Não abrir arquivos/bancos de produção para testar permissões.

No painel Hostinger e na configuração do proxy/FTPS, **somente consultar** webroot/site vinculado, suporte a regras, vhost HML, caminhos/usuário/chroot e política de logs. Anotar o resumo relevante. Não exportar configuração completa, `nginx -T`, ambiente de processos, `systemctl cat`, logs brutos ou linhas de comando que possam conter segredos. A conta FTPS e o mapeamento são conferidos na configuração; provas de escrita/rename ficam para a etapa autorizada.

**DNS e TLS por rede: somente em HML já identificada e autorizada.** Consultar DNS primeiro; se aparecer destino de produção ou ambíguo, parar antes do handshake/HTTP e pedir esclarecimento ao operador.

```sh
: "${A_HML:?preencher host sem https}" "${API_HML:?preencher host}" "${BASE_CONTEUDO_HML:?preencher base}"
SONDA=00000000000000000000000000000000
for host in "$A_HML" "$API_HML" "$SONDA.$BASE_CONTEUDO_HML"; do
  dig +noall +answer "$host" A
  dig +noall +answer "$host" AAAA
done
# Depois de conferir destino/vhost HML; não desabilitar validação TLS:
timeout 15 openssl s_client -connect "$SONDA.$BASE_CONTEUDO_HML:443" -servername "$SONDA.$BASE_CONTEUDO_HML" -verify_hostname "$SONDA.$BASE_CONTEUDO_HML" -verify_return_error </dev/null
# Se houver FTPS explícito HML identificado; sem login ou senha na linha de comando:
timeout 15 openssl s_client -starttls ftp -connect "$HOST_FTPS_HML:$PORTA_FTPS_HML" -servername "$HOST_FTPS_HML" -verify_hostname "$HOST_FTPS_HML" -verify_return_error </dev/null
```

**Esperado:** resolução para o proxy escolhido, incluindo IPv6 quando publicado; cadeia/hostname válidos, sem erro TLS. Essa sonda DNS não cria concessão nem comprova autorização de arquivos. O handshake FTPS não demonstra login, chroot, canal de dados ou rename. Repetir a conferência TLS para A_HML/API_HML conforme seus certificados; não testar endpoints de produção.

**Evidência compartilhável:** data UTC, comando, exit code e resumo “esperado/obtido”; copiar apenas portas HML, identificadores necessários, SAN/validade/resultado TLS e conclusão de permissões. Substituir usuários, IPs/caminhos internos por aliases consistentes quando a divulgação não for necessária. Revisar manualmente antes de anexar: retirar Authorization, cookies/Set-Cookie, tickets, queries, senhas, chaves, URLs com credenciais, e-mails e dados de alunos. Não enviar `.env`, dump, HAR ou configuração bruta; regex de ocultação sozinha não garante remoção completa.

## 3. Preservar a release ainda sem commit — requisito local

**`git pull`, clone do HEAD, `git archive HEAD` ou patch isolado não levam todo este checkout.** O gateway, a migração de grants, runtime/fixtures e arquivos de infraestrutura incluem fontes não versionados. Não é necessário fazer commit para preparar uma release identificável.

Antes da transferência, o responsável deve guardar **snapshot privado dos arquivos atuais**, com lista revisada de inclusão, nomes e SHA-256 dos arquivos e do pacote. Incluir fontes atuais versionados e novos necessários, configurações/exemplos sem segredos, fixtures, branding genérico usado pelo build, `package-lock.json`, requirements e o resultado/hash de fontes da regressão. Preservar bytes dos arquivos; um patch pode normalizar finais de linha. Registrar HEAD, status/diff, versões Python/Node e parâmetros públicos do build HML. Guardar eventual patch com `git diff --binary HEAD --output=ARQUIVO_NOVO.patch`, sem redirecionamento PowerShell que altere a codificação.

Inventário **somente leitura**, na estação local:

```powershell
git rev-parse HEAD
git status --short --untracked-files=all
git diff --name-status HEAD
git ls-files --others --exclude-standard
Get-FileHash -Algorithm SHA256 -LiteralPath 'package-lock.json','backend/requirements.txt'
```

Excluir credenciais/ambientes privados, bancos/dumps, venv, node_modules, dist e conteúdo de alunos. Pacotes reais aprovados têm inventário/hash e custódia separados. Não copiar todos os arquivos não versionados indiscriminadamente. Arquivo ignorado necessário deve ser explicitamente revisado; nunca copiar `.env` de produção. `requirements`/lockfiles e versões são parte da release; venv Windows não é transferido ao Linux.

Conferir a extração em pasta nova contra o manifesto antes de implantar. Os 125 hashes em [RESULTADOS.json](evidencias/preparacao-homologacao-2026-12-08/regressao-final/RESULTADOS.json) identificam os fontes testados; não são inventário completo de toda a release. Fixar também os arquivos adicionais de build/configuração. O build HML precisa ser gerado com origens reais HML explícitas; `dist/` padrão não serve para essa ativação. Snapshot de fontes reproduzível não equivale a prometer build binário idêntico entre sistemas. **Nenhum snapshot/arquivo de release foi criado nesta rodada.**

## 4. Execução operacional futura — parar em qualquer pré-condição ausente

Cada passo só começa com destino inequívoco e autorização correspondente. Não executar migração, upload, start/stop, edição de proxy/DNS/TLS ou teste de falha durante a inspeção da seção 2.

| Passo | Pré-condição e ação | Evidência / interrupção segura |
|---|---|---|
| 1. Autorizar | Ficha preenchida, segregação/capacidade confirmadas e snapshot de release fixado. Aprovar criação de recursos HML que faltarem e janela. | Operador/escopo/data e manifesto; se faltar segregação, **não iniciar serviços nem upload**. |
| 2. Instalar área HML | Criar usuários/release/venv, raiz e FTPS exclusivos conforme autorização, fora de produção. Banco novo: `python tools/staging_init.py --root "$RAIZ_HML"` (raiz ainda inexistente). Preparar storage/logos e pai do build. | Destinos canônicos, permissões e versões. Parar mantendo novas áreas privadas; não apagar ou reaproveitar pastas existentes para fazer o inicializador passar. |
| 3. Artefato/configuração | Build em saída absoluta nova, fora do checkout: `python tools/staging_build.py --api-url "https://$API_HML" --lms-origin "https://$A_HML" --gateway-origin "https://$BASE_CONTEUDO_HML" --output "$ARTEFATO_NOVO"`. Preparar ambiente privado conforme [exemplo](homologacao.env.example). | Hashes, API/CSP/origens e wrapper conferidos. Sem SCORM público; falha mantém artefato não publicado. `--direct-vite` somente nas condições descritas na preparação anterior. |
| 4. Banco e guardas | Novo banco já tem schema atual. Em upgrade HML: parar escritores HML, backup pareado verificado e só então migrações **selecionadas** de publications/grants, conforme [§6B da preparação](evidencias/PREPARACAO_HOMOLOGACAO_2026_12_08.md#b-banco-artefato-e-migrações-após-backup). Com diretórios/env prontos, em `backend/`: `python -c "from staging_config import validate; validate(); print('HML config OK')"`. | Backup/exit/integridade e contagens, sem dumps nos logs. Erro: manter manutenção HML e preservar backup/journal; não aplicar scripts em massa nem usar create_all como upgrade. |
| 5. Rotear e iniciar | Aplicar DNS/TLS/vhosts/negações **HML** e validar com ferramentas do proxy real antes de reload autorizado. API: `python tools/staging_run.py --port "$PORTA_API_HML"`; gateway: `python tools/staging_run.py --gateway --port "$PORTA_GATEWAY_HML"`. Supervisor próprio, portas loopback. Instalar assets e depois index no webroot HML; wrapper/assets correspondentes no SCORM_PLAYER_BUILD_ROOT. | Unidades/portas/headers efetivos, TLS e logs sanitizados. Falha: retirar acesso HML e parar somente unidades HML; preservar dados. Reload de proxy compartilhado requer revisão de impacto pelo operador. Não reiniciar VPS/serviço de produção. |
| 6. Testar e aceitar | Primeiro sentinela/pacote fictício: provar mapeamento FTPS privado, operações de publicação, negação de arquivo sem autorização e de URL antiga com marcador inerte. Depois equipe abre pacote aprovado, registra resultado e aceites abaixo. | Resultado por cenário, pacote/hash e conta sintética. Falha impede o aceite afetado; interromper só HML. Sem fallback para arquivos públicos e sem ensaiar falha avançada em produção. |

Configuração mínima coerente: `LMS_STAGING_MODE=1`, `PYTHON_DOTENV_DISABLED=1`, `AUTO_CREATE_SCHEMA=false`, e-mail/Gmail desligados, segredos novos HML, `SCORM_CONTENT_ENABLED=1` só na HML e exceção HTTP=0. DATABASE_URL deve corresponder exatamente a `<RAIZ_HML>/database.sqlite`; API/gateway compartilham esse banco e política HML. LMS/API/base de conteúdo devem coincidir com o build. SCORM_PRIVATE_ROOT e SCORM_PLAYER_BUILD_ROOT são pastas distintas dentro da raiz marcada. Nenhuma delas é webroot/alias público.

A origem LMS deve negar `/scorm/` e aliases antigos HML antes do fallback React. API CORS aceita somente A_HML; conteúdo usa autorização em todos os arquivos, cookie Secure/HttpOnly/host-only, CSP/CORP/OAC/no-store preservados pelo proxy. Não encaminhar bearer ao gateway nem registrar tickets. `SCORM_PUBLIC_BASE_URL=A_HML/scorm` é localizador legado no banco, não autorização pública. [Exemplos de proxy e Hostinger](SCORM_GATEWAY_PRIVADO.md#proxy-cabeçalhos-e-corte-das-cópias-públicas) precisam ser adaptados/validados no destino.

## 5. Aceites independentes — registrar PASS/FAIL/PENDENTE

| Tarefa | Mínimo de evidência operacional | Não confundir |
|---|---|---|
| **C0-09** | **H01 + H02** no escopo do pacote escolhido, **H10 somente upload válido quando usado pela equipe**, e **H12**: equipe consegue testar pacote no ambiente segregado; destino/isolamento de produção comprovados; responsável/data/resultado. | **H11 não é requisito para encerrar C0-09.** A matriz completa de negativos C0-02 e aprovação pedagógica C0-08 também não se tornam critérios adicionais desta tarefa. |
| **C0-02** | **H02** compatibilidade representativa e **H03–H09**, com **H01/H12**: origens/cookies exclusivos, ausência de dados de sessão LMS, autorização efetiva, negação entre cursos, bridge, revogação/expiração e todas as URLs antigas HML negadas. Evidência do servidor, além do erro CORS. | Ter ambiente ativo ou pacote abrindo não prova isolamento. Validação HML prepara o corte futuro; enquanto a aplicação publicada mantiver entrega pública antiga, não recomendar fechamento global do critério sem comprovação do corte autorizado. |
| **C0-01** | **H10 completo + H11**, com **H01/H02/H12** pertinentes: validação/rejeição, substituição preservando vínculos, FTPS/rename reais, falhas/recuperação idempotente e estado final SQL/arquivos coerente. Janela específica para provocar falhas só na HML. | Não exigir esses ensaios avançados para o aceite C0-09; aprovação local anterior não é homologação do FTPS/servidor. |

Cada aceite guarda revisão/manifesto, pacote/hash, navegador, cenário/esperado/obtido, horário e responsável. A aprovação de uma tarefa não aprova as outras nem autoriza produção. Estado atual mantido: **C0-09/C0-02 Em andamento; C0-01 Aguardando validação em homologação**.

## 6. Decisões externas ainda necessárias

1. **Operador/DNS:** escolher e confirmar os três hosts HML, wildcard TLS e destino estático; comprovar que não reutilizam site, conta ou rota de produção.
2. **Operador VPS/arquivos:** confirmar capacidade, usuários/unidades/portas, isolamento de volumes/permissões/rede, armazenamento privado e FTPS confinado com mapeamento comprovável; autorizar recursos faltantes e mudanças no proxy sem impacto em produção.
3. **Responsável operacional/conteúdo:** autorizar implantação HML, definir janela, custódia do backup e responsáveis; selecionar pacote(s) previamente aprovados e contas sintéticas para o aceite. E-mail de teste não é pré-requisito da primeira abertura administrativa; para cenários de aluno, aprovar contas verificadas exclusivamente HML. Logos podem ficar fora da primeira prova; se usados com frontend Hostinger/storage VPS, definir a rota isolada antes de testá-los.

Esses pontos estão **não confirmados**, não comprovadamente ausentes. Não há bloqueio local de implementação identificado nesta etapa. Congelar/transferir a release é preparação local ainda necessária; commit/push não são exigidos. Produção permanece fora do procedimento: backend exige futuro deploy/restart autorizado no VPS; frontend exige futuro upload manual autorizado na Hostinger. Nenhuma dessas ações ocorreu aqui.
