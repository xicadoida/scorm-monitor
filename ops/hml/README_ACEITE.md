# Aceite final C0-01/C0-02 — duas etapas operacionais

C0-09 já foi aceita pelo responsável. Login/eventos/alunos/vínculo/acesso básico, publicação e abertura/navegação do curso real foram aprovados pelo operador; não se repetem esses aceites. Este pacote roda apenas as lacunas das duas tarefas na **HML**, com fixtures sintéticas. Não instala aplicação, configura serviços, migra banco ou implanta em produção.

**SSH:** guardas → pausa breve API/gateway HML → backup SQLite+SCORM verificado → retorno dos serviços → ZIPs inválidos pequenos/API HTTPS real → autorização/negação/expiração/revogação/URLs antigas. **Navegador:** uma execução automatizada sobre o frontend HML real, SCORM1.2/2004 e ataques entre os dois cursos. **SSH final:** incorporar o resultado, arquivar somente fixtures e produzir o relatório.

Não executar durante uploads/publicações paralelas HML. A pausa de backup afeta somente `iaclube-hml-api.service` e `iaclube-hml-gateway.service`; FTPS e produção continuam intactos. Erro tenta retornar essas duas unidades. Backups ficam privados; não há restauração automática de banco ou apagamento de journal. Instalação parcial antiga não deve ser reinstalada.

## 1. Transferir o pacote de testes

O tar e SHA são gerados localmente por `preparar_aceite.py --output CAMINHO_ABSOLUTO_NOVO.tar.gz`. A entrega informa o arquivo e hash concretos. Transferir ambos para `deploy@187.127.44.20:~/iaclube-hml-incoming/` com `scp -P 22`. O tar contém **somente scripts, helper, fixtures e critério**; nenhum `.env`, banco, segredo ou curso real. Não copiar seus conteúdos sobre `/srv/iaclube-hml/release`.

### Reproduzir no notebook a partir do Git

O gerador e os 13 arquivos de sua whitelist são versionados. Ele usa somente Python padrão e Git, sem consultar `tmp/`, snapshots antigos, cache do Codex, venv, npm ou serviços. Inclui `package.json` público para o helper JavaScript continuar ESM quando o tar estiver fora de um clone. As credenciais HML são lidas somente no VPS durante a futura execução, nunca usadas para montar o tar.

Em um clone existente, conferir/preservar alterações locais antes de trocar branch. No PowerShell:

```powershell
git status
git fetch origin
git switch dev
# Se a branch nao existir localmente e o Git nao criar tracking: git switch --track origin/dev
git pull --ff-only origin dev
git log -1 --oneline
py -3.12 --version
$saida = Join-Path $env:TEMP ('iaclube-aceite-' + (Get-Date -Format 'yyyyMMdd-HHmmss'))
New-Item -ItemType Directory -Path $saida | Out-Null
$pacote = Join-Path $saida 'iaclube-aceite-final-20261209.tar.gz'
py -3.12 ops/hml/preparar_aceite.py --output $pacote
Get-FileHash -Algorithm SHA256 -LiteralPath $pacote
Get-Content -LiteralPath ($pacote + '.sha256')
```

Sem clone: `git clone --branch dev https://github.com/xicadoida/scorm-monitor.git`, depois `cd scorm-monitor` e os comandos a partir de `py -3.12 --version`. O gerador recusa sobrescrever saída existente e confere todos os membros do tar. `PACOTE_TESTES.json` registra HEAD/data/hashes e `SHA256SUMS` permite verificar o conteúdo extraído.

**Reproduzir a geração não significa tar byte a byte idêntico ao R3 antigo.** HEAD/data e cabeçalho gzip mudam; a configuração de fins de linha do checkout também pode mudar bytes fora de `ops/hml`. Usar o novo SHA calculado, não copiar o hash antigo do relatório. Não é necessário implementar build determinístico para executar o aceite.

Para a etapa futura de navegador, usar Node/Edge instalados e Playwright Core **1.62.1**, versão verificada nesta entrega. `npm ci` do LMS não instala Playwright. Se não estiver disponível, instalar apenas a ferramenta fora do repositório:

```powershell
$ferramentas = Join-Path $env:LOCALAPPDATA 'iaclube-aceite-tools'
New-Item -ItemType Directory -Path $ferramentas -Force | Out-Null
npm.cmd install --prefix $ferramentas --no-save --package-lock=false playwright-core@1.62.1
$playwright = Join-Path $ferramentas 'node_modules\playwright-core\index.mjs'
Test-Path -LiteralPath $playwright
# Na etapa 3, usar --playwright-core $playwright --channel msedge
```

Isso não altera `package.json`/lock do LMS nem instala browser no VPS. Não copiar o contexto privado do computador antigo: ele é emitido pela execução HML selecionada e fica fora do Git.

No VPS, pelo operador, verificar SHA informado antes de extrair em diretório root **novo**. Exemplo usando o nome do pacote entregue:

```bash
cd ~/iaclube-hml-incoming
sha256sum --check --strict iaclube-aceite-final-20261209.tar.gz.sha256
destino=/srv/iaclube-hml/maintenance/aceite-final-20261209
test ! -e "$destino"
sudo install -d -o root -g root -m 0700 "$destino"
sudo tar -xzf iaclube-aceite-final-20261209.tar.gz -C "$destino" --no-same-owner --no-same-permissions
sudo -i
```

## 2. Uma sessão SSH para preparar e verificar

```bash
set -euo pipefail
umask 077
cd /srv/iaclube-hml/maintenance/aceite-final-20261209/iaclube-aceite-final
sha256sum --check --strict SHA256SUMS
bash ops/hml/aceite-hml.sh --check
ID=$(openssl rand -hex 16)
RUN_DIR="/srv/iaclube-hml/runtime/aceites/$ID"
bash ops/hml/aceite-hml.sh --run --run-id "$ID"
# Guardar ID e RUN_DIR desta execucao; nao escolher outra pasta aleatoriamente.
```

O script usa o ambiente privado existente, valida destinos HML, marcador, vhost/upstreams/serviços antes de importar o banco. Não exige banco vazio. Usa a assinatura HML para autorizar as operações do administrador HML já existente, **sem alterar sua conta/senha e sem repetir login aprovado**; token administrativo fica apenas na memória. Cria conta sintética `@tests.invalid` e dois cursos com código aleatório exclusivo. Nenhum e-mail é enviado. Seeds, SQL, arquivos e concessões pertencem apenas a essa execução.

Negativos C0-01: corrompido, manifesto ausente/inválido, ZIP Slip, tamanho declarado malicioso acima do limite de extração, link, arquivo proibido e launcher ausente. São sondas pequenas; não se enviam ZIPs gigantes. Rejeição válida pode ser HTTP200+`success=false`+mensagem clara. Versão anterior/ID devem permanecer intactos. A matriz local completa anterior é reaproveitada; H11 não é novo requisito.

O ensaio complementar de recuperação, se desejado na janela HML, deve ser selecionado **na mesma chamada de run** com `--with-recovery`. Não rodar uma segunda execução completa apenas para marcá-lo. Ele usa FTPS real, somente o curso A sintético, interrompe **seu próprio worker**, testa rollback/recuperação idempotente e restaura os bytes da fixture. Não mata a API, gateway ou processo de produção. Falha observada não é ocultada por ser teste opcional.

Se run falhar, guardar `RESULTADOS.json`/`RELATORIO.md`, não repetir às cegas nem restaurar o banco sobre dados novos. Há `execution-error` sanitizado. As fixtures/backup são preservados; `--finish --run-dir "$RUN_DIR"` sem browser arquiva só a fixture quando não existe journal pendente e mantém C0-02 pendente. Journal pendente exige recuperação dirigida a esse curso; nunca limpar registros nem executar recuperação global.

Após run aprovado, liberar **somente o contexto da conta sintética**, não `.env` ou backup, para o usuário de transferência:

```bash
install -o deploy -g deploy -m 0600 "$RUN_DIR/context.private.json" "/home/deploy/iaclube-hml-incoming/aceite-context-$ID.private.json"
printf 'ID para a etapa de navegador: %s\n' "$ID"
```

## 3. Um comando de navegador no notebook

Obter o contexto em pasta privada **fora do repositório**. O ID é o impresso na sessão anterior; o caminho do Playwright deve existir no computador. O Edge/Chrome compatível deve estar instalado. Não instalar browser no VPS apenas para esta etapa.

```powershell
$idExecucao = 'ID_IMPRESSO_NO_VPS'
$pastaPrivada = Join-Path $env:TEMP ('iaclube-aceite-' + $idExecucao)
New-Item -ItemType Directory -Path $pastaPrivada
scp -P 22 "deploy@187.127.44.20:~/iaclube-hml-incoming/aceite-context-$idExecucao.private.json" "$pastaPrivada\context.private.json"
node ops/hml/aceite_browser.mjs --config "$pastaPrivada\context.private.json" --output "$pastaPrivada\BROWSER.json" --playwright-core 'CAMINHO_REAL\playwright-core\index.mjs' --channel msedge
scp -P 22 "$pastaPrivada\BROWSER.json" "deploy@187.127.44.20:~/iaclube-hml-incoming/aceite-browser-$idExecucao.json"
```

Usar os scripts desta entrega (checkout local ou tar verificado), que incluem o helper `src/utils/scormIsolation.js`. Não ligar `--fixture-local` na HML: é somente para nossos testes loopback e seu resultado **não é aceito como homologação**. O script não grava senha/token/cookie/ticket em evidências, HAR ou screenshots. Há oito cenários B01–B08: SCORM1.2/2004, origens exclusivas, sessão/cookies, acesso cruzado efetivamente negado pelo servidor, bridge indevida, ticket/revogação e bearer restrito à API. Falta de dependência/browser ou cenário não executado gera FAIL/NOT_RUN.

## 4. Finalizar na mesma sessão SSH

```bash
cd /srv/iaclube-hml/maintenance/aceite-final-20261209/iaclube-aceite-final
bash ops/hml/aceite-hml.sh --finish --run-dir "$RUN_DIR" \
  --browser-result "/home/deploy/iaclube-hml-incoming/aceite-browser-$ID.json"
```

O finish só aceita resultado HML do mesmo run/contexto com os oito IDs exatos; não aceita booleano global isolado ou prova LOCAL_FIXTURE. Arquiva seus dois cursos, desativa a conta sintética, encerra suas sessões e revoga suas concessões. Preserva códigos/IDs, histórico, pacotes e todos os outros usuários/cursos. Não apaga arquivos de cursos nem altera credenciais reais.

Compartilhar apenas `$RUN_DIR/RESULTADOS.json` e `RELATORIO.md`, após revisão: não anexar `context.private.json`, backup, .env, banco, cookies ou logs brutos. Remover as cópias privadas da conta sintética da pasta de transferência/notebook após o finish e conforme a política do operador; os acessos já estarão revogados. Nenhuma dessas remoções é feita sobre backup/curso real automaticamente.

## Recomendações permitidas

- **C0-09:** Concluído pelo aceite informado pelo responsável, sem exigir H11 ou reabrir cadastro/login/eventos.
- **C0-01:** recomendar Concluído quando os negativos obrigatórios, preservação e backup passarem, somados ao positivo real já aprovado. H11 não executado não bloqueia; falha real encontrada bloqueia até correção.
- **C0-02:** recomendar conclusão técnica **da release HML identificada pelos hashes do resultado** apenas com HTTP e B01–B08 completos aprovados. Isso não declara produção protegida nem comprova retirada de cópias públicas de produção, que não são consultadas nesta rodada. Manter essa ressalva de implantação no aceite; não criar um novo deploy em produção como requisito oculto desta rotina.

Sem resultados do VPS/browser HML, testes preparados/localmente aprovados continuam distintos de homologação e nenhuma tarefa pendente ganha PASS automático.

H11 é opcional porque o critério original da planilha trata do ZIP correto e da rejeição clara de pacotes inválidos/maliciosos. Recuperação foi um complemento técnico; o checklist antigo ampliado não altera esse critério. A [continuidade](../../docs/evidencias/CONTINUIDADE_2026_12_09.md#por-que-h11-é-opcional) registra as fontes e essa diferença de interpretação. Não executar H11 não o aprova e não oculta eventual falha observada.
