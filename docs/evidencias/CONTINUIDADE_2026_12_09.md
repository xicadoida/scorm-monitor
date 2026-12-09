# Continuidade do LMS IACLUBE — troca de computador

Registro preparado na passagem de 08 para 09/12/2026. Branch **`dev`**, criada de `main` em `c2f4f9f8dd19e966ea41c5df1b7540835bb3efbc`: não existia localmente nem no GitHub na consulta inicial. Não fazer merge com `main`. Este registro é o ponto de entrada atual; relatórios anteriores são históricos.

Referências: [retomada FTPS](RETOMADA_HML_FTPS_2026_12_08.md), [guia da instalação parcial](../../ops/hml/README_RETOMADA.md), [roteiro operacional](../ROTEIRO_OPERACIONAL_HOMOLOGACAO.md) e [preparação HML](PREPARACAO_HOMOLOGACAO_2026_12_08.md).

## Estado local e recomendações

Preservar a correção de arquivamento/exclusão e catálogo público: título pode ser reutilizado com código novo; matrículas, sessões, histórico, IDs e códigos antigos permanecem preservados. Não voltar a reutilizar identificadores.

| Tarefa | Implementação/verificação local | Recomendação e pendência operacional |
|---|---|---|
| C0-01 | ZIP compartilhado, limites, staging/backup/rollback/journal e recuperação; adaptador FTP compatível com ausência explícita de MLSD | **Aguardando validação em homologação**: FTPS real e H10 completo/H11 em janela autorizada |
| C0-02 | Bearer restrito à API, gateway privado, concessões por sessão/curso, origem por lançamento, bridge restrita, CSP e revogação/expiração | **Em andamento**: H02 e H03–H09/H12 reais; corte autorizado das cópias públicas antigas. O isolamento permanece desativado por padrão em produção |
| C0-09 | Ferramentas segregadas, build dedicado, templates e retomada parcial com backup/smoke/Nginx/rollback preparados | **Em andamento**: execução operacional e equipe comprovar H01/H02/H12 com pacote aprovado; H11 não é requisito para C0-09 |
| C0-10 | Suíte local e detecção de falha demonstradas | Mantida recomendação **Concluído** no critério da suíte local; não equivale a homologação das demais tarefas |

Nenhum aceite pedagógico C0-08/M1-01, restauração operacional do VPS, migração real ou mudança de planilha é comprovado por este envio Git.

## Último relato do operador sobre o VPS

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

## Verificação de deploy e envio Git

Consulta remota confirmou ausência inicial de `dev`; GitHub API mostrou 0 workflows, 0 ambientes e nenhuma deployment registrada. Não havia hooks Git locais ativos. A primeira consulta de webhooks retornou 401; a consulta posterior autenticada pela conta `xicadoida` retornou **HTTP 200 e lista vazia**, resolvendo essa lacuna. **O operador confirmou: “A publicação é manual, sem automação”.** Essas verificações permitem enviar `dev` sem disparar deploy conhecido; nenhum acesso VPS/Hostinger foi realizado.

O primeiro dry-run não interativo do push falhou sem nome de usuário (`could not read Username ... terminal prompts disabled`). O Gerenciador de Credenciais confirmou a conta `xicadoida` já cadastrada. Com `git -c credential.username=xicadoida push --dry-run origin dev`, o dry-run foi **aprovado**, sem novo login manual. A consulta GitHub autenticada está em `continuidade-2026-12-09/GITHUB_DEPLOY_CHECK.json`. Não há bloqueio de autenticação pendente identificado. O envio definitivo e a igualdade do hash remoto devem ser conferidos ao final; o dry-run sozinho não publica a branch.

Produção: backend exige futuro deploy autorizado no VPS e restart da API; frontend exige upload manual de `dist/assets/` e depois `dist/index.html` na Hostinger. Preservar SCORM/.htaccess. Commit/push não publicam ambientes. Não houve deploy, merge, operação VPS ou mudança de planilha nesta preparação.

## Retomar no notebook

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

Falta de navegador/dependência deve reprovar a suíte; `--skip-browser` não significa regressão completa. Não iniciar a API ou migrações com banco/env real para contornar falhas. Próximo passo operacional: responsável confere o pacote e `retomar-hml.sh --check`, executa apply somente na janela autorizada e coleta os aceites separados C0-09, C0-02 e C0-01.
