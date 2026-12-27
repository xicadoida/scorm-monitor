# Publicação independente de HML e produção

16/12/2026. Inspeção local na branch `dev`, HEAD `a47629cf7df5a49ad521a2b1bfff54d36b512c07`. Nenhum acesso remoto, build, deploy, migração, reinício, commit ou push foi executado. A C1-04 tem alterações locais **interrompidas e ainda não validadas**: não gerar uma release a partir deste diretório de trabalho. Elas foram preservadas.

## 1. O que o repositório comprova

| Componente | Configuração prevista nos scripts; confirmar no VPS |
|---|---|
| Código HML | `/srv/iaclube-hml/release`; API e gateway usam `release/backend`. A instalação foi preparada por pacote com `RELEASE_INFO.json`/`SHA256SUMS`, sem exigir `.git`. |
| Python HML | `/srv/iaclube-hml/venv/bin/python`; usuário `iaclube-hml`. |
| Serviços HML | `iaclube-hml-api.service` → `staging_main:app`, loopback 8001; `iaclube-hml-gateway.service` → `scorm_content_app:app`, loopback 8002. |
| Dados HML | `/srv/iaclube-hml/runtime/database.sqlite`; pacotes em `runtime/files/scorm`; logos públicos em `/srv/iaclube-hml/www/event-logos`. |
| Configuração HML | `/etc/iaclube-hml/homologacao.env`, fora do código. Segredos exclusivos; e-mails desabilitados; FTPS exclusivo `127.0.0.1:2121`. |
| Frontend/player HML | Nginx serve `/srv/iaclube-hml/www/frontend-20261208-c2f4f9f8`; player privado em `runtime/releases/player-20261208-c2f4f9f8`, entregue só pelo gateway. Esses nomes são históricos, não prova da versão hoje instalada. |
| Nginx HML | `/etc/nginx/sites-available/zzzzzz-iaclube-hml.conf`; serviços usam `RootDirectory` e binds explícitos, não apenas um diretório de trabalho. |
| Produção | Frontend manual na Hostinger, `https://lms.iaclube.help`; API no VPS, `https://api.iaclube.help`. Porta 8000 informada no histórico. **Unidade, diretório, branch, SHA, banco, venv e eventual gateway atuais não estão comprovados.** |

Fontes: [AGENTS.md](../AGENTS.md), [destinos HML](../ops/hml/README.md), [templates atuais](../ops/hml/hml_shared.py), [build HML](../tools/staging_build.py) e [guia de backup](GUIA_OPERACIONAL_LMS.md).

**Conclusão:** os modelos HML separam serviços, dados e destinos, mas não provam a configuração efetivamente instalada. Não há base para afirmar que existem dois clones Git, nem que HML já roda a `dev` e produção a `main`. Branch local/remota atual não identifica um processo já iniciado ou um pacote instalado.

## 2. Consultas manuais no VPS — somente leitura

Executar em uma sessão do operador já autorizada. Não usar `systemctl status` com logs, `systemctl cat`, `nginx -T`, `env`, `printenv`, `ps ... args` ou `cat .env` para produzir evidências compartilháveis.

```bash
# Unidades prováveis e quem escuta as portas; sem exibir argumentos de processos.
systemctl list-units --all --type=service --no-pager \
  '*iaclube*' '*scorm*' '*fastapi*' '*uvicorn*' '*gunicorn*'
sudo ss -ltnp 'sport = :8000 or sport = :8001 or sport = :8002 or sport = :2121'

for unidade in iaclube-hml-api.service iaclube-hml-gateway.service; do
  systemctl show "$unidade" --no-pager \
    -p Id -p LoadState -p ActiveState -p SubState -p MainPID \
    -p User -p Group -p WorkingDirectory -p RootDirectory \
    -p FragmentPath -p DropInPaths -p EnvironmentFiles \
    -p BindReadOnlyPaths -p BindPaths -p ReadWritePaths
done

# Use o PID mostrado para 8000; não preencher com um número de exemplo.
PID_PROD='PREENCHER'
ps -p "$PID_PROD" -o pid=,unit=,user=
```

Identificada a unidade real de produção, repetir `systemctl show` com as mesmas propriedades. Se não houver unidade systemd, registrar o supervisor real; não inventar `backend.service` ou outro nome. O operador confere `ExecStart` privadamente e retorna apenas executável, módulo e porta, omitindo argumentos sensíveis.

Para cada **raiz de código confirmada**, executar como usuário com acesso de leitura ao repositório, sem adicionar `safe.directory=*`:

```bash
CODIGO='/srv/iaclube-hml/release'  # repetir depois para o caminho real de produção
readlink -e -- "$CODIGO"
stat -Lc '%d:%i %U:%G %a %n' -- "$CODIGO" "$CODIGO/backend"
findmnt --target "$CODIGO" --noheadings --output TARGET,SOURCE,FSTYPE
if test -e "$CODIGO/.git"; then
  git -C "$CODIGO" rev-parse --show-toplevel --absolute-git-dir
  git -C "$CODIGO" rev-parse --path-format=absolute --git-common-dir
  git -C "$CODIGO" symbolic-ref --quiet --short HEAD || true  # vazio = detached
  git -C "$CODIGO" rev-parse HEAD
  git -C "$CODIGO" status --short --untracked-files=all
else
  printf '%s\n' 'Sem Git neste caminho: conferir manifesto da release.'
fi
```

Diretórios canônicos iguais, bind mounts para os mesmos arquivos ou checkouts que reutilizam a mesma árvore impedem atualização independente. Worktrees podem compartilhar objetos Git; o que precisa ser distinto é a árvore servida e seus dados/configurações. Não mudar a branch de uma árvore usada pelos dois ambientes.

Se houver pacote instalado, conferir privadamente os campos de revisão/data em `RELEASE_INFO.json` e eventual manifesto incremental `RELEASE_PATCH_FTPS_LIST.json`; não imprimir o documento inteiro. Executar `sha256sum --check --strict SHA256SUMS` **na raiz correspondente**, se o manifesto existir e tiver sido conferido. SHA de origem e arquivos verificados identificam melhor uma release que o nome da pasta; arquivos extras e alterações não cobertas também precisam ser identificados. Um manifesto antigo não representa atualizações manuais posteriores.

O operador deve completar esta ficha, consultando arquivos privados localmente, sem enviá-los:

| Confirmar para HML e produção | Resultado necessário |
|---|---|
| Código, Git/manifesto, revisão e usuário | Caminhos e revisões efetivos; nenhuma árvore ativa compartilhada. |
| Banco | Engine e destino distintos. Resolver SQLite relativo contra o cwd real; comparar caminhos canônicos e device/inode, não só nomes. Para banco externo, conferir host/base/usuário e privilégios separadamente. |
| SCORM e logos | Raízes, FTPS/chroot/conta e URLs próprios; ausência de links ou mounts para produção. Usuário HML sem acesso de escrita aos recursos de produção. |
| Ambiente e segredos | Arquivos externos ao checkout; `AUTH_SECRET`, `IP_HASH_SECRET` e credenciais exclusivos. Compartilhar apenas “distintos/verificados” ou “pendente”, nunca valores ou hashes dos segredos. |
| Frontend e gateway | Root/alias do vhost, `SCORM_PLAYER_BUILD_ROOT`, `SCORM_PRIVATE_ROOT`, origens/CORS/CSP e portas efetivamente usados. Conferir privadamente só os vhosts necessários; resumir os caminhos/upstreams. |

`EnvironmentFiles` mostra fontes, não garante sozinho o ambiente final: conferir também drop-ins, configuração inline e eventual `.env` carregado pela aplicação. Não executar `source` de arquivo desconhecido para inspeção. Não abrir banco de produção para descobrir caminhos.

Compartilhar somente nomes de unidades, caminhos necessários, SHA/branch ou identificação de pacote, estado/portas e conclusões de separação. Remover credenciais de URLs, tokens, cookies, tickets, dados de alunos e logs. Com essas informações será possível fechar os campos de produção ainda pendentes.

## 3. Preparar a revisão candidata — na estação de desenvolvimento

Fluxo recomendado: `dev` produz candidatos; HML aprova um **SHA completo**; `main` recebe exatamente esse SHA aprovado. Nenhum deploy deve seguir automaticamente o topo móvel de uma branch. Publicação continua manual.

Depois de concluir, testar e versionar o trabalho autorizado, preparar uma árvore limpa da revisão candidata. Os comandos abaixo são para uma execução futura; não foram executados nesta análise:

```bash
git fetch origin
CANDIDATA='PREENCHER_SHA_COMPLETO'
git cat-file -e "$CANDIDATA^{commit}"
git merge-base --is-ancestor "$CANDIDATA" origin/dev
git worktree add --detach "../iaclube-candidata-$CANDIDATA" "$CANDIDATA"
cd "../iaclube-candidata-$CANDIDATA"
git status --porcelain  # deve estar vazio antes de preparar os artefatos
npm ci
```

Preparar pacote revisado de fontes desta árvore, com SHA da revisão e manifesto de arquivos. Excluir `.git`, `.env` privados, bancos, backups, dados pessoais, cursos reais, `node_modules`, venv e builds de outro ambiente. Não copiar a árvore atual incompleta nem reaproveitar os hashes dos pacotes históricos. Guardar os artefatos aprovados e a revisão anterior.

Build exclusivo HML, com destino novo e pai existente **fora** do checkout:

```bash
python tools/staging_build.py \
  --api-url https://api-hml.iaclube.help \
  --lms-origin https://hml.iaclube.help \
  --gateway-origin https://scorm-hml.iaclube.help \
  --output /CAMINHO/ABSOLUTO/NOVO/build-hml
```

Esse utilitário evita `.env` de produção e não copia `public/scorm`. Separar o artefato em frontend público e player privado com manifestos próprios, incluindo os chunks/CSS transitivos necessários; não copiar todo o build para o webroot. O wrapper e sua entrada JS privada ficam somente no destino servido pelo gateway. Não instalar dependências ou compilar dentro da árvore ativa do VPS.

## 4. Atualizar somente HML — futura janela autorizada

Pré-condições: ficha da seção 2 aprovada, candidato testado, pacote/manifestos verificados em diretórios novos, release anterior preservada e plano de migrações específico. Os provisionadores `provisionar-hml.sh` e `retomar-hml.sh` são de instalação/retomada histórica, com hashes e pressupostos fixos; **não são atualizadores gerais de uma HML já operacional**.

1. Bloquear publicações, jobs e outros escritores HML. Parar somente API/gateway HML para obter backup consistente de banco + pacotes, incluindo journal/ocultos + logos. FTPS pode continuar ativo somente se não houver outro escritor autorizado usando-o. Guardar configuração privada, código/build e dependências anteriores em custódia privada separada.
2. Verificar o backup conforme [GUIA_OPERACIONAL_LMS.md, seções 4–5](GUIA_OPERACIONAL_LMS.md). `tools/lms_snapshot.py` só atende SQLite e um espelho local completo; não coleta FTP remoto nem substitui backup de outro engine.
3. Instalar o código revisado **somente no caminho HML confirmado**. No layout atual, manter `/srv/iaclube-hml/release` como diretório real: os validadores rejeitam symlinks em caminhos protegidos. Com serviços parados, preservar a árvore anterior e colocar a nova nesse mesmo destino, sem misturar arquivos velhos e novos. Se já for Git, conferir árvore limpa e fixar o SHA candidato; `git pull` sozinho não fixa uma revisão aprovada. Não converter uma instalação por pacote em clone durante essa atualização.
4. Se os requirements mudarem, atualizar exclusivamente o venv HML, guardar a versão anterior recuperável e executar `python -m pip check` com esse venv. Não atualizar Python/pacotes globais para resolver dependências de HML.
5. Aplicar apenas as migrações requeridas pela revisão, com destino HML explícito e backup verificado, antes de iniciar a API. Não executar todos os `migrate_*.py`, `staging_init.py` ou `create_all`. Para a C1-02 SQLite, o comando específico está em [FECHAMENTO_C102.md](evidencias/FECHAMENTO_C102.md); a C1-04 interrompida não é uma migração aprovada para uso operacional.
6. Se houver frontend novo, instalar frontend e player em destinos HML separados, conferir os manifestos e preservar o par anterior. Atualizar somente o root do vhost HML e `SCORM_PLAYER_BUILD_ROOT`, se os destinos mudarem; preservar negações SCORM públicas, Host do gateway, cookies/CSP/no-cache e demais cabeçalhos. Não mudar banco, segredos ou FTPS para aproveitar configurações de produção.
7. Validar Nginx antes de recarregar. Se falhar, restaurar apenas o arquivo HML alterado e manter a versão anterior. Nginx é compartilhado: até um reload validado é uma ação global, necessária somente se sua configuração mudou. Não reiniciar Nginx indiscriminadamente.

Comandos de serviço, **somente durante a execução autorizada**, após as etapas aplicáveis:

```bash
set -euo pipefail
# No começo da janela, antes do backup/troca/migração:
sudo systemctl stop iaclube-hml-api.service iaclube-hml-gateway.service
# ... backup verificado, instalação e migrações específicas ...
# Somente se houve alteração da configuração Nginx:
sudo nginx -t
sudo systemctl reload nginx
# Se estavam parados, iniciar somente após finalizar a troca:
sudo systemctl start iaclube-hml-api.service iaclube-hml-gateway.service
systemctl is-active iaclube-hml-api.service iaclube-hml-gateway.service
```

Em uma atualização sem necessidade de janela/troca já concluída, o reinício explícito é `sudo systemctl restart iaclube-hml-api.service iaclube-hml-gateway.service`. Não usar glob como `iaclube*`, reboot do VPS ou reinício do FTPS. Se modificar units/drop-ins, revisar antes: `daemon-reload` só se torna necessário nesse caso; preservar os binds e restrições existentes.

### Verificação após atualização HML

```bash
systemctl is-active iaclube-hml-api.service iaclube-hml-gateway.service
curl --fail --silent --show-error --max-time 15 https://api-hml.iaclube.help/
# Esperado: {"message":"SCORM Monitor API running"}
curl --silent --show-error --max-time 15 --output /dev/null \
  --write-out '%{http_code}\n' https://hml.iaclube.help/  # 200
curl --silent --show-error --max-time 15 --output /dev/null \
  --write-out '%{http_code}\n' https://scorm-hml.iaclube.help/  # 403 anônimo
curl --silent --show-error --max-time 15 --output /dev/null \
  --write-out '%{http_code}\n' https://hml.iaclube.help/scorm/probe.html  # 404
```

Não usar `-k` ou seguir redirects sem conferir seu destino. Conferir os códigos esperados; saída do `curl` sem falha de transporte não implica aprovação de HTTP 403/404. No navegador HML: login, catálogo, abertura/retomada de um curso aprovado e persistência de progresso. Se a revisão afetar publicação, autenticação ou gateway, executar a regressão correspondente já disponível; não repetir homologações completas sem motivo. A [rotina consolidada](../ops/hml/README_ACEITE.md) cria fixtures e backup e não é uma consulta somente leitura.

Registrar: SHA/manifestos de backend, frontend e player, migrações aplicadas, horário, resultados e responsável pelo aceite. A página inicial/API funcionando não comprova todos os fluxos.

## 5. Promover a revisão aprovada para produção

Depois do aceite, usar o SHA registrado, mesmo que `dev` já tenha novos commits. Em uma árvore Git limpa de promoção, atualizar referências e conferir que `origin/main` é ancestral da revisão aprovada:

```bash
set -euo pipefail
git fetch origin
APROVADA='PREENCHER_SHA_ACEITO_NA_HML'
git merge-base --is-ancestor "$APROVADA" origin/dev
git merge-base --is-ancestor origin/main "$APROVADA"
git switch --create "promover-${APROVADA:0:12}" origin/main
git merge --ff-only "$APROVADA"
test "$(git rev-parse HEAD)" = "$APROVADA"
git push origin HEAD:main  # somente quando a promoção estiver autorizada
```

Se não houver avanço direto, parar: conciliar as alterações e homologar a revisão resultante. Não fazer merge do topo atual da `dev`, cherry-pick sem nova validação, reset ou push forçado para contornar a divergência. Atualizar `main` ainda não publica os serviços: a publicação é manual.

Produção recebe fontes do **mesmo SHA aprovado**, com configuração privada própria e build próprio. Não enviar o bundle HML: as URLs Vite estão incorporadas ao JavaScript. No checkout limpo da revisão aprovada, conferir `.env.production` com `VITE_API_URL=https://api.iaclube.help`, remover overrides `VITE_*` herdados do terminal e executar `npm ci` / `npm run build`. Conferir que o bundle não aponta para API HML, localhost ou `127.0.0.1:8000`.

Confirmar antes qual modo SCORM está efetivamente aprovado em produção: legado, player separado ou gateway privado. Não ativar C0-02 em produção implicitamente por copiar o build HML; origens, DNS/TLS, armazenamento e remoção de URLs antigas exigem seu procedimento específico.

Na janela de produção: backup pareado, cópia anterior de código/dependências/build, migrações necessárias e revisão fixada no **diretório de produção confirmado**. Depois, reiniciar somente a unidade identificada na seção 2:

```bash
: "${UNIDADE_API_PROD:?preencher unidade real confirmada; nunca uma unidade HML}"
sudo systemctl restart "$UNIDADE_API_PROD"
systemctl is-active "$UNIDADE_API_PROD"
```

Se existir gateway próprio de produção e ele tiver sido atualizado, reiniciar sua unidade real separadamente. Não criar ou presumir uma unidade só porque ela existe em HML. Os testes de produção fazem parte dessa futura publicação autorizada, não desta análise.

Frontend: guardar o `index.html` e assets anteriores; enviar os novos `dist/assets/` para `public_html/assets/` e depois `dist/index.html` para `public_html/index.html`, conforme AGENTS. Preservar SCORM, `.htaccess`, logos e demais arquivos existentes. Não enviar todo `dist/public/scorm`, fontes JSX/CSS ou apagar assets antigos durante a troca. Backend e frontend devem permanecer compatíveis durante a janela; se não forem, usar manutenção. Mudança exclusivamente de backend não exige upload de frontend; mudança exclusivamente de frontend não exige restart da API.

## 6. Voltar à versão anterior

- **Código/build, sem mudança incompatível de dados:** parar apenas os serviços do ambiente afetado; repor código e dependências anteriores nos mesmos caminhos, e o par frontend/player correspondente. Se mudou vhost, repor só sua configuração e validar `nginx -t` antes do reload. Iniciar somente os serviços daquele ambiente e repetir o smoke.
- **Frontend Hostinger:** restaurar o `index.html` anterior com seus assets ainda presentes. Não apagar os arquivos de cursos para reverter uma interface.
- **Migração ou novas escritas:** retornar código só se a compatibilidade com o schema atual tiver sido comprovada. Não apagar tabelas C1 nem executar migração reversa improvisada. Se for preciso restaurar dados, guardar primeiro o estado posterior e reconciliar escritas; restaurar backup antigo diretamente pode perder matrículas, progresso e publicações. Seguir [o guia](GUIA_OPERACIONAL_LMS.md), com autorização própria e destino isolado inicial.
- **Publicação interrompida:** preservar journal/staging/backup e seguir [SCORM_PUBLICACAO_RECUPERACAO.md](SCORM_PUBLICACAO_RECUPERACAO.md). Não excluir material para liberar o deploy.

## 7. O que falta confirmar/preparar

1. Retorno das consultas manuais: diretório/unidade/venv/engine/destinos de produção e revisão real de ambos os ambientes; se HML é pacote ou Git. Sem isso, não existe comando de atualização de produção validado.
2. Revisões e artefatos anteriores recuperáveis e registro por ambiente; configuração e dados externos ao código. Se houver compartilhamento de árvore/dados, segregá-los em outra execução autorizada antes de publicar independentemente.
3. Pacote candidato atual, divisão frontend/player e manifestos revisados. Os scripts históricos têm destinos/hashes fixos e não fornecem um atualizador genérico para qualquer revisão.
4. Concluir e validar separadamente a C1-04 antes de incluí-la em um candidato. As modificações locais desta tarefa não foram finalizadas nem aprovadas.

Não é necessário criar CI/CD, tags, novos serviços ou mudar a estrutura operacional existente para usar o fluxo por SHA. O operador completa os dados que faltam; o restante é preparação de release, aceite em HML e publicação manual independente.
