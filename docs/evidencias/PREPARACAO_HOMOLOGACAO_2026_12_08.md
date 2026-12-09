# Preparação integrada da homologação — 08/12/2026

**Próximo passo preparado localmente; ambiente externo ainda não liberado para ativação.** A integração C0-09/C0-02/C0-01 foi exercitada com banco, pacotes e credenciais fictícios. Não há evidência de que os serviços, permissões, DNS/TLS ou destinos reais de homologação estejam disponíveis e segregados. Nenhuma operação remota, acesso à produção, deploy, migração real, commit, push ou alteração de planilha foi realizado.

| Tarefa | Implementação e verificação local | Homologação/critério oficial | Recomendação |
|---|---|---|---|
| C0-02 | Gateway privado por lançamento, autorização de arquivos e bridge preservados; integração com journal e guardas de homologação acrescentada. | Impedir que um pacote obtenha sessão LMS ou recursos de outros cursos: falta demonstrar a fronteira completa na hospedagem e bloquear entregas públicas antigas, com compatibilidade real. | **Em andamento** |
| C0-09 | Ferramentas de inicialização, API, gateway e build segregados; fluxo combinado local aprovado. | Equipe testar pacote em ambiente separado sem afetar produção: ambiente remoto, segregação efetiva e aceite da equipe não comprovados. | **Em andamento** |
| C0-01 | Validação ZIP/XML e publicação recuperável preservadas; upload/substituição/recuperação integrados ao gateway privado. | Falta aceite no servidor segregado, incluindo transporte, permissões, falhas e recuperação reais. | **Aguardando validação em homologação** |

As recomendações não alteram status oficiais. Não foi reaberta a auditoria de 23 tarefas. A C0-05 não foi reexecutada nem tratada como restauração operacional do VPS; a conclusão local da rotina C0-10 não significa aprovação dos cursos ou da infraestrutura.

## 1. Base consultada e preservação

Branch `main`, HEAD **`c2f4f9f8dd19e966ea41c5df1b7540835bb3efbc`** (`corrige arquivamento e identificacao de cursos`). O checkout já continha alterações sem commit e arquivos novos: o HEAD sozinho não representa o código testado. Foram lidos AGENTS.md, status/log/diff, [avanço C0-02](AVANCO_C002_2026_12_08.md), [preparação C0-09](C009_PREPARACAO_AMBIENTE.md), checklist C0-09, guias de gateway/publicação/backup e fontes/testes envolvidos.

**Caminho real localizado:** `docs/evidencias/C009_PREPARACAO_AMBIENTE.md`. Sua topologia anterior servia `/scorm/` publicamente em A; isso continua sendo descrição histórica, não instrução para ativar o gateway privado. Foi acrescentado um aviso apontando para este procedimento integrado.

[INSPECAO.json](preparacao-homologacao-2026-12-08/INSPECAO.json) registra status e 591 hashes iniciais; [diff inicial](preparacao-homologacao-2026-12-08/diff-inicial.patch) preserva o contexto. Não se modificaram o bearer, player/bridge/CSP anteriores, arquivamento e identidade dos cursos, pacotes de `public/scorm/` ou `.htaccess` efetivo. A conferência de preservação e fontes testados está em [VERIFICACAO_FINAL.json](preparacao-homologacao-2026-12-08/VERIFICACAO_FINAL.json).

## 2. Integrações corrigidas nesta execução

1. **Guardas C0-09 nos dois processos.** `scorm_content_app.py` agora valida homologação antes de importar banco/modelos quando `LMS_STAGING_MODE=1`. Antes, somente a API tinha essa barreira. `tools/staging_run.py --gateway --port PORTA` seleciona explicitamente o gateway, exige habilitação e escuta somente `127.0.0.1`; sem `--gateway`, inicia a API segregada.
2. **Configuração privada coerente.** `backend/staging_config.py` exige, no modo privado, origens HTTPS com hosts exclusivos para LMS/API/gateway, LMS coincidente com a origem autorizada, base wildcard sem IP literal, TTL válido e ausência da exceção HTTP de fixture. `SCORM_PRIVATE_ROOT` e `SCORM_PLAYER_BUILD_ROOT` devem existir, ser distintos e estar dentro da raiz marcada de homologação. Raiz, ancestrais e pastas não podem ser symlinks/junctions. Banco deve ser exatamente o SQLite isolado; destinos conhecidos de produção, inclusive nomes com ponto final, são recusados. Guardas anteriores de e-mail, segredos, FTP e logos permanecem.
3. **Build dedicado privado.** `tools/staging_build.py` aceita `--lms-origin` + `--gateway-origin` juntos, além de API e saída novas explícitas. Recusa mistura com destinos conhecidos de produção e hosts não exclusivos antes de construir. Descarta variáveis VITE herdadas, ignora `.env` do checkout e `public/`, copia somente a lista de branding genérico. O modo padrão continua sem gateway. A opção explícita `--direct-vite` permite usar Node/Vite locais sem npm **somente** quando o script de build no package.json é exatamente `vite build`, evitando pular outros passos futuros.
4. **Journal C0-01 respeitado pelo gateway.** `authorize_grant()` bloqueia leituras e escritas protegidas se existir publicação sem decisão `committed`. Antes, um cookie já emitido poderia alcançar o novo diretório entre o rename FTP e a decisão SQL, inclusive após interrupção. Após rollback, volta a liberar a versão anterior; após commit confirmado, a versão nova permanece acessível enquanto se termina a limpeza. Não se mudou o protocolo de publicação/rollback nem se promete transação distribuída, disponibilidade contínua ou remoção de bytes já entregues. Publicar/substituir requer janela sem alunos ativos: um player que receba a recusa temporária pode precisar ser reaberto após recuperação, sem retomada automática dessa tela de erro.
5. **Configuração, testes e rastreabilidade.** Exemplo de ambiente atualizado sem valores privados; novos testes combinados e negativos; executor inclui ferramentas `staging_*.py` nos hashes dos fontes testados. Foram preservados os testes e correções anteriores de cursos, bearer e gateway.

O modo privado exige as tabelas **scorm_publications e scorm_content_grants**. O banco novo de `staging_init.py` já nasce com o schema atual; banco existente requer revisão e migrações selecionadas após backup. Não usar `create_all` como upgrade.

## 3. Prova combinada fictícia

`backend/tests/test_staging_c009.py` chama o novo `staging_scorm_worker.py` em processo com ambiente restrito, raiz temporária fora do checkout e FTP real em loopback. A conta FTP fictícia tem `/scorm` mapeado exatamente para `SCORM_PRIVATE_ROOT`, com logos em pasta irmã. O servidor HTTP estático antigo da fixture aponta para outra árvore e não consegue servir esses bytes. API e gateway são ASGI reais via TestClient; não houve DNS/TLS real nessa prova.

| Fluxo observado | Resultado local |
|---|---|
| Banco sintético sem as duas tabelas novas → backup SQLite → migrações selecionadas duas vezes | Contas fictícias preservadas; tabelas criadas, reexecução sem duplicação. É prova de upgrade controlado, não migração de banco real. |
| Login administrativo → ZIP 1.2 e 2004 → staging/verificação/rename FTP → Course/journal | Pacotes publicados na raiz privada, marcadores presentes, journal finalizado. |
| Matrícula → sessão → concessão → bootstrap → arquivo privado | Bytes corretos somente após cookie válido; ticket reutilizado negado. |
| Cookie A tenta caminho B, host base sem lançamento e acesso direto sem cookie | 403 do gateway, sem conteúdo B. API e servidor estático local respondem 404 nas URLs antigas testadas. |
| Substituição válida; ZIP corrompido e sem manifesto | Substituição visível; inválidos recusados sem substituir a versão válida. |
| Interrupção simulada **após rename FTP real**, antes do commit SQL | Journal pending e backup preservados; gateway nega bytes e atualização da sessão. SystemExit injetado representa a parada do escritor, não falha remota real. |
| Recuperação em outro interpretador, novas conexões SQL/FTP, mesmo alvo | `rolled_back`, depois `nothing_pending`; bytes anteriores novamente legíveis; ID, matrícula e sessão histórica/nota preservados. |
| Revogação e expiração controlada no banco fictício | Novas leituras negadas; reabertura em origem diferente. |
| Sentinela fora da raiz | SHA-256 inalterado. Isso não comprova permissões sobre todos os arquivos de um host. |

Há também teste focado de leitura/escrita durante publicação pending e liberação em committed, recusas de configuração perigosa e importação do gateway antes do banco. Os cenários de navegador existentes usam APIs 1.2/2004 reais, retomada, frames aninhados, SQL/gateway, cookie B já presente, operações forjadas da bridge, logout, revogação e expiração. Eles permanecem na regressão completa; não foram substituídos por mocks de autorização.

**Limite da prova de URL antiga:** ausência de arquivo na fixture/404 local não prova a regra Hostinger aplicada, a inexistência de aliases nem invalidação de cache/service worker. Isso exige os testes HML abaixo. Da mesma forma, FTP loopback não prova FTPS, certificado, confinement ou rename do servidor real.

## 4. Verificações e logs desta execução

Ambiente existente: Python **3.12.14**, Node **24.22.1**, Vite **8.4.1**, FastAPI **0.136.3**, SQLAlchemy **2.0.50**, HTTPX **0.28.1**, pyftpdlib **2.1.0**, Uvicorn **0.48.0**, Edge/Playwright Core locais. Nenhuma instalação/download foi necessário. A rede Python dos testes fica limitada a loopback pelo guard do executor; isso não equivale a firewall da máquina ou do VPS.

Comandos na raiz, com saída nova por tentativa:

```powershell
$env:PATH = 'C:\Users\Usuário\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin;' + $env:PATH
& .\.venv-c001\Scripts\python.exe -X utf8 docs/evidencias/preparacao-homologacao-2026-12-08/validar.py focal --output docs/evidencias/preparacao-homologacao-2026-12-08/focal-02
& .\.venv-c001\Scripts\python.exe -X utf8 docs/evidencias/preparacao-homologacao-2026-12-08/validar.py build --output docs/evidencias/preparacao-homologacao-2026-12-08/build-hml-02
& .\.venv-c001\Scripts\python.exe -X utf8 tools/run_regressions.py --playwright-core 'C:\Users\Usuário\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\node_modules\playwright-core\index.mjs' --quality --output-dir docs/evidencias/preparacao-homologacao-2026-12-08/regressao-final
```

Os caminhos do runtime são desta máquina. Usar Python 3.12/Node/dependências de teste equivalentes em outra estação. O executor grava comandos efetivos, cwd, versões, status Git e hashes; reproduzir sempre em pasta de saída nova. Alterar PATH acima afeta somente o processo da verificação.

| Etapa | Resultado | Evidência |
|---|---|---|
| Focados C0-09 e gateway | **9 + 24 aprovados**, zero falhas/erros/ignorados; exit 0 | [focal-02](preparacao-homologacao-2026-12-08/focal-02/RESULTADOS.json), [fluxo combinado](preparacao-homologacao-2026-12-08/focal-02/test_staging_c009.txt) |
| Build privado de homologação | Exit 0; API/LMS/gateway fictícios, CSP wildcard, wrapper e hashes verificados, sem pacotes públicos/.htaccess | [build](preparacao-homologacao-2026-12-08/build-hml-02/build-privado.txt), [checks](preparacao-homologacao-2026-12-08/build-hml-02/build-verificado.json) |
| Backend completo | **172 aprovados**, 0 falhas/erros/ignorados; 105,498 s | [backend.txt](preparacao-homologacao-2026-12-08/regressao-final/backend.txt), [por módulo](preparacao-homologacao-2026-12-08/regressao-final/backend-results.json) |
| Executor | **4 aprovados**, 0 falhas/erros/ignorados | [runner-unit.txt](preparacao-homologacao-2026-12-08/regressao-final/runner-unit.txt) |
| Frontend unitário | **29 aprovados**, 0 falhas/ignorados | [frontend-unit.txt](preparacao-homologacao-2026-12-08/regressao-final/frontend-unit.txt) |
| Navegador | **39 aprovados**, 0 falhas/ignorados: 6 login + 10 cursos + 1 admin + 12 isolamento anterior + 10 gateway | [RESULTADOS.json](preparacao-homologacao-2026-12-08/regressao-final/RESULTADOS.json), [gateway](preparacao-homologacao-2026-12-08/regressao-final/browser-scormGateway.txt) |
| Probe deliberado do executor | Falha sintética detectada, worker exit 1, fora dos totais de aprovação | [probe-results.json](preparacao-homologacao-2026-12-08/regressao-final/probe-results.json) |
| Lint geral | **0 erros, 7 avisos**, exit 0 | [lint.json](preparacao-homologacao-2026-12-08/regressao-final/lint.json) |
| Build padrão | Exit 0; API de produção configurada/presente, API local ausente; nenhum upload | [build.txt](preparacao-homologacao-2026-12-08/regressao-final/build.txt), hashes no resultado consolidado |

Regressão completa **exit 0**, de **20:13:42 a 20:16:07 UTC** (**17:13:42–17:16:07 de São Paulo**), duração **144,656 s**. Os 33 focados estão incluídos nos 172 backend, não são somados novamente. Aumento sobre a rodada anterior: quatro testes C0-09 e um de journal no gateway. Os testes novos não foram contados por cada assert/subTest.

Os logs preservam avisos `datetime.utcnow` e um callback Windows Proactor `ConnectionResetError [WinError 10054]` no encerramento de conexão loopback da fixture; [fixture-gateway.txt](preparacao-homologacao-2026-12-08/regressao-final/fixture-gateway.txt). Não se apresentam logs como livres de avisos: asserts/subprocessos obrigatórios passaram. Diagnósticos de e-mail caracterizam problemas conhecidos, não comprovam correção de entrega; o modo estático antigo continua registrando seu limite de arquivos públicos. Não há nova certificação de e-mail, semântica pedagógica ou servidor Linux real.

O build privado usa `https://api.hml.tests.invalid`, `https://lms.hml.tests.invalid` e `https://content.hml.tests.invalid` **apenas como valores fictícios de compilação**, sem resolução ou conexão. A saída temporária fora do checkout foi removida ao encerrar o teste; evidências/hashes foram guardados. Não é um artefato pronto para upload real. O build padrão também é apenas local, com gateway desativado, e não prepara a homologação automaticamente.

Tentativas anteriores preservadas: [focal-01](preparacao-homologacao-2026-12-08/focal-01/RESULTADOS.json) falhou no teste novo por usar `score` em vez de `score_raw` na fixture CourseSession, corrigido antes da rodada aprovada; [build-hml](preparacao-homologacao-2026-12-08/build-hml/RESULTADOS.json) falhou por `npm.cmd` ausente, resolvido pela opção explícita de Vite local. Não se apresentam essas tentativas como aprovadas.

## 5. Topologia e pré-requisitos externos — preencher antes de autorizar ativação

Exemplo lógico, **nenhum host abaixo foi criado**:

```text
Equipe -> A_HML: frontend estático segregado
             -> API_HML: proxy TLS -> processo API HML em 127.0.0.1:PORTA_API_HML
             -> <grant>.BASE_CONTEUDO_HML: proxy wildcard TLS
                     -> gateway HML em 127.0.0.1:PORTA_GATEWAY_HML
                          -> mesmo SQLite HML/permissões/concessões
                          -> SCORM_PRIVATE_ROOT (fora de qualquer webroot)
                          -> SCORM_PLAYER_BUILD_ROOT (wrapper/assets separados)
API HML -> FTPS exclusivo e confinado -> /scorm -> exatamente SCORM_PRIVATE_ROOT
                                     -> /event-logos -> pasta irmã segregada
```

O frontend de produção continua na Hostinger e o backend de produção no VPS. O frontend **HML** precisa de webroot/origem próprios, na Hostinger se o plano/configuração suportarem as regras exigidas, ou em outro destino estático segregado autorizado. Não se presume criação de site, suporte a proxy, montagem entre Hostinger/VPS, wildcard TLS ou capacidade disponível. Gateway ASGI e proxy wildcard exigem ambiente capaz de executar os serviços e autorizar todos os arquivos; somente upload de assets na Hostinger não os cria.

| Inventário necessário, sem segredos nos relatórios | Evidência exigida do operador |
|---|---|
| Responsável, equipe de conteúdo, autorização, janela e lista de pacotes aprovados | Identificação de quem autoriza e quem aceita; escopo limitado à HML. |
| DNS autoritativo; A_HML, API_HML, BASE_CONTEUDO_HML; registros A/AAAA/CNAME/wildcard e certificados | Hosts exatos e roteamento confirmado. Nenhum deve ser alias involuntário do serviço/site de produção. |
| SO, recursos/quota, usuários/grupos, portas, unidades/supervisor e proxy reais | Serviços HML distintos, portas livres confirmadas, limites de recurso e processo que pode ser parado sem parar produção. Não assumir `fastapi.service` nem reiniciar o VPS. |
| Caminhos absolutos de release, raiz HML, SQLite, storage, wrapper, logos, webroot e backup | Caminhos canônicos e permissões/montagens conferidos; nenhum symlink/junction, bind mount ou alias para produção. Guarda de string não prova isso. |
| Conta/destino FTPS HML, chroot e mapeamento remoto → filesystem do gateway | Provar que a conta não consegue listar/ler/escrever fora da área HML; certificado e operações MLSD/MKD/STOR/RETR/RNFR/RNTO/DELE/RMD suportados. Não compartilhar credenciais de produção. |
| Configuração de serviço/rede e e-mail | Arquivo privado, segredos novos, conta de teste, e-mail/OAuth desligados, acesso de rede mínimo. Não enviar valores de chaves/credenciais. |
| Webserver Hostinger/VPS e inventário de cópias antigas | Capacidade de aplicar headers/negações e destino de cada URL pública antiga, incluindo HTTP, HTTPS, aliases e IP/vhost padrão. |

**Decisão atual: ainda não é possível afirmar que ativar o ambiente real seja seguro.** Os guardas recusam erros conhecidos e defaults perigosos; não descobrem todos os aliases DNS, compartilhamentos de volumes, permissões, jobs, listeners ou contas de sistema. Não foi feito inventário remoto. Não contornar uma recusa com hostname alternativo: identificar e comprovar o serviço segregado primeiro. Se o VPS for compartilhado, a segregação de usuário/arquivos/rede e limites de recursos deve ser demonstrada pelo operador.

## 6. Checklist operacional Hostinger/VPS — somente execução futura autorizada

### A. Segregação antes de iniciar qualquer serviço ou upload

- [ ] Registrar a matriz acima com destinos HML e identificar referências de produção apenas para exclusão. Confirmar webroots, contas, portas, tarefas agendadas, backups e volumes separados.
- [ ] Usuário HML sem permissão de ler/escrever banco, credenciais, cursos ou releases de produção. API/gateway leem o banco HML; gateway precisa gravar o consumo do ticket. Nenhum serviço deve servir esse banco ou os arquivos de ambiente.
- [ ] Configurar conta FTPS exclusiva, raiz confinada e mapeamento inequívoco. Não usar FTP em claro fora de loopback. Restringir rede dos serviços HML conforme destinos necessários; guardas Python dos testes não protegem um serviço implantado.
- [ ] Criar arquivo privado a partir de `docs/homologacao.env.example`, fora de checkout/webroots, sem imprimir/exportar segredos em logs. `LMS_STAGING_MODE=1`, `PYTHON_DOTENV_DISABLED=1`, `AUTO_CREATE_SCHEMA=false`, e-mail/Gmail vazios, AUTH/IP secretos longos, distintos entre si e da produção, admins exclusivamente de teste.
- [ ] Planejar backup pareado HML, retenção e retorno à última release privada validada. Não usar dados pessoais nem copiar banco real. Não iniciar falhas de teste enquanto houver dúvida sobre um destino.

### B. Banco, artefato e migrações após backup

1. Com release e Python exclusivos, criar **uma única vez uma raiz nova**, com pai existente e fora do checkout: `python tools/staging_init.py --root CAMINHO_ABSOLUTO_NOVO_HML`. Recusa destino existente e não copia usuários/cursos. Para upgrade, não executar esse inicializador sobre a pasta antiga.
2. Preparar pastas privadas distintas dentro dessa raiz, por exemplo `RAIZ_HML/files/scorm`, `RAIZ_HML/files/event-logos` e um pai `RAIZ_HML/releases`. Esses caminhos são exemplos a preencher, não diretórios existentes. O FTP pode enxergar `/scorm` enquanto o gateway enxerga o caminho absoluto; provar a correspondência por sentinela/hash **somente na HML**. Não apontar um servidor estático para `files/` inteiro.
3. Gerar um build **novo**, sem arquivo de ambiente de produção. Com valores HML confirmados, o comando é:

   ```sh
   python tools/staging_build.py --api-url https://API_HML --lms-origin https://A_HML --gateway-origin https://BASE_CONTEUDO_HML --output /RAIZ_HML/releases/ARTEFATO_NOVO
   ```

   Substituir todos os marcadores antes de executar. Requer Node/npm e dependências locais; `--direct-vite` é alternativa explícita quando npm faltar e o script continuar exatamente `vite build`. Conferir API/origens no bundle, frame-src wildcard, wrapper e hashes. Não publicar um build incompleto. Definir SCORM_PLAYER_BUILD_ROOT para esse artefato existente; SCORM_PRIVATE_ROOT para a pasta dos pacotes, nunca para o artefato.
4. Carregar o ambiente privado no supervisor/processo correto. `LMS_STAGING_API_ORIGIN` deve coincidir com a URL da API do build; SCORM_CONTENT_LMS_ORIGIN e PUBLIC_APP_URL com A_HML; SCORM_CONTENT_BASE_ORIGIN com a base do gateway. Ativar `SCORM_CONTENT_ENABLED=1` **somente na configuração HML**; exceção HTTP de fixture deve ficar 0. API/gateway compartilham o mesmo banco/segredo **HML**. DATABASE_URL deve ser exatamente `sqlite:///` + caminho absoluto `RAIZ_HML/database.sqlite` (Linux: quatro barras antes do caminho).
5. Parar escritores HML antes de backup/migrações. No primeiro banco recém-criado, schema já é atual; registrar a conferência. Em banco HML existente, revisar schema e scripts aplicáveis, obter snapshot pareado, verificar integridade e guardar saída/revisão. Com caminhos privados confirmados, usar o [guia C0-04](../GUIA_OPERACIONAL_LMS.md) e `tools/lms_snapshot.py backup ... --writers-stopped`, seguido de `verify --source ...`; incluir SQLite, SCORM/dotfiles/journals e logos quando usados. A flag é declaração humana, não prova automática de manutenção. Snapshot fora dos diretórios servidos e nunca anexado aos logs públicos.
6. Para baseline **compatível já revisada** sem as duas tabelas, comandos guardados em `backend/`, com as variáveis HML carregadas:

   ```sh
   python -c "from staging_config import validate; validate(); from database import engine; from migrate_add_scorm_publications import migrate; migrate(engine)"
   python -c "from staging_config import validate; validate(); from database import engine; from migrate_add_scorm_content_grants import migrate; migrate(engine)"
   ```

   Conferir tabelas/índices, contagens e integridade depois. Outros `migrate_*.py` dependem do schema encontrado: não executar todos, nem abrir um DB legado implícito. Erro exige manter manutenção, preservar backup e investigar. O teste local de duas tabelas não certifica qualquer baseline externo.
7. Criar apenas administradores autorizados de teste via `python tools/staging_admin.py` (senha no prompt oculto); registrar sucesso sem senha/token. E-mail desligado impede o fluxo normal de confirmação de contas comuns. A primeira prova pode usar admins sintéticos; para provar matrícula/perfis de aluno, aprovar fixture de contas verificadas exclusivamente no banco HML ou implementar envio de teste isolado. Não alterar contas reais nem contornar confirmação em produção.

### C. Serviços, DNS, TLS, proxy e publicação dos arquivos

- [ ] Inicializar API com `python tools/staging_run.py --port PORTA_API_HML`; gateway com `python tools/staging_run.py --gateway --port PORTA_GATEWAY_HML`. Portas não privilegiadas, diferentes e confirmadas livres, ambas em loopback. Unidades persistentes/supervisor e usuário são definidos pelo operador, sem reutilizar unidade de produção.
- [ ] DNS de A_HML/API_HML e wildcard `*.BASE_CONTEUDO_HML` para o proxy correto. Certificado válido para os hosts usados; certificado da base sem wildcard não cobre `<grant>.BASE`. Conferir também IPv6/AAAA, redirects e vhost padrão. Não cadastrar manualmente um host por lançamento.
- [ ] Proxy de conteúdo: **todos** os caminhos, GET/HEAD/Range e assets passam pelo gateway; preservar Host e TLS encaminhado apenas de proxy confiável. Nenhum `root/alias/try_files`, fallback React, cache/CDN ou bypass estático. Listener direto do gateway indisponível externamente. Usar o [exemplo Nginx](../infra/scorm-private-gateway.nginx.example) apenas após preencher hosts/portas/certificados e validar sintaxe no destino; não foi executado `nginx -t` aqui.
- [ ] Não encaminhar Authorization LMS ao gateway. Não registrar query de bootstrap/ticket, Cookie, Set-Cookie, Authorization ou corpos privados em proxy, app, debug ou APM. Logs de acesso podem usar método/path/status e correlação sanitizada. Conferir tratamento de erro/redirect para não vazar query.
- [ ] Frontend HML: copiar assets do artefato para **webroot HML**, depois index por último. Wrapper e seus assets correspondentes ficam em SCORM_PLAYER_BUILD_ROOT, entregues somente pelo gateway; não basta subir `scorm-player.html` publicamente. Não enviar pastas SCORM, .env, banco ou backup. Publicação manual Hostinger de produção permanece fora desta execução.
- [ ] Logos: o código exige `LMS_LOGO_PUBLIC_BASE_URL=A_HML/event-logos` e FTP em pasta irmã. Se arquivos estiverem no VPS e A_HML na Hostinger, essa rota precisa de solução isolada comprovada; não presumir proxy, sincronização ou filesystem compartilhado. Pode-se limitar a primeira prova aos cursos sem operar upload de logos; para testar logos, resolver e validar essa rota antes, sem expor a raiz SCORM. Não é motivo para reabrir arquivos SCORM públicos.
- [ ] `SCORM_PUBLIC_BASE_URL=A_HML/scorm` continua no banco como **localizador legado do launcher**, não uma URL pública autorizada. O player extrai o caminho e pede concessão; não faz fetch dessa URL em A. Consumidor que abria o campo diretamente precisa entrar pelo LMS, sem exceção pública para compatibilidade.

### D. Cookies, CSP, autorização e URLs antigas

- [ ] API CORS somente A_HML, nunca wildcard, `null` ou família de conteúdo. A origem API não entra em frame-src. O bearer permanece no documento LMS; pacote não recebe token, ID de sessão LMS, e-mail nem dados de outros cursos no init.
- [ ] A_HML: frame-src somente família wildcard de conteúdo, sem 'self'/API; frame-ancestors self, OAC `?1`, no-referrer. Gateway: preservar CSP de ancestrais A_HML + próprio host, frame-src self, CORP same-origin, OAC `?1`, nosniff e private/no-store. Não aplicar X-Frame-Options SAMEORIGIN ao gateway. Verificar **headers efetivos** de 200/206/303/403/404, não só meta HTML.
- [ ] Cookie `__Host-scorm_access`: Secure, HttpOnly, SameSite=None, Path=/, sem Domain e sem reescrita pelo proxy; somente no host daquele lançamento. Cookies sensíveis de SSO/API/outros aplicativos não podem ter Domain que inclua a origem de conteúdo. Preferir A/conteúdo no mesmo site HTTPS e origens distintas; validar políticas de cookies dos navegadores reais. Ausência de cookie/Fetch Metadata deve falhar fechada, sem fallback público.
- [ ] Negar `/scorm/` **antes** de exceções/fallback React, usando o [trecho futuro Hostinger](../infra/hostinger-private-scorm.htaccess.example) revisado pelo operador. Inventariar e negar também aliases/cópias em outros paths/hosts, origem do storage, IP/vhost padrão, caches e URLs HTTP. Nenhum 200/206/304 contendo bytes ou fallback React em lugar de recusa.
- [ ] Em HML, criar uma cópia pública **fictícia** antes do teste da negação para distinguir 403/404 efetivo de arquivo simplesmente inexistente. Demonstrar ausência de marcador após regra aplicada, sem abrir qualquer URL de produção nesta etapa.
- [ ] Considerar abas/código/cache/service workers antigos de A_HML: invalidar sessões HML anteriores e provar reabertura em contexto limpo, sem worker que devolva cópia antiga. Headers novos não revogam código já carregado nem bytes já recebidos. Futuro corte de produção exige autorização própria e inventário correspondente; não fazer esse corte como parte da HML.

## 7. Roteiro de aceite pela equipe — após configurar e autorizar HML

Executar primeiro com pacotes fictícios marcados. Depois selecionar exports **reais previamente aprovados**, com permissão de uso na HML, SHA-256, versão SCORM e launcher registrados, sem dados de alunos. Confirmar quem aprova a seleção: esta execução não concedeu aprovação pedagógica C0-08/M1-01. Usar dois cursos A/B distintos, duas contas de teste quando aplicável e novos IDs/códigos sem reutilizar histórico.

| ID | Ação no ambiente segregado | Resultado e evidência exatos |
|---|---|---|
| H01 | Conferir destinos antes de publicar, validar guardas e rede/permissões; iniciar somente unidades HML | Revisão+diff/hashes da release, usuários/unidades/portas e caminhos canônicos; validação exit 0; documento do confinamento e estado de produção confirmado pelo operador responsável, sem acesso a ela nesta rodada. |
| H02 | Abrir 1.2 e 2004 aprovados, navegação, frames, mídia/seek, salvar, sair e retomar | Capturas UI, navegador/versão, pacote/hash, status HTTP 200/206 autorizados; valores esperados/observados no banco **HML** para retomada/nota/conclusão conforme regra já aprovada. Commit local não é prova de ACK de persistência. |
| H03 | Abrir duas vezes o mesmo curso e abrir B | Três concessões/origens distintas, cookie host-only; nenhuma credencial LMS em URL, documentos, init, armazenamento ou requests do SCO. Registrar conclusão da inspeção, sem copiar credenciais. |
| H04 | Sem login/cookie, abrir arquivo conhecido, wrapper e asset; tentar ticket expirado/reutilizado, cookie/host trocados | 403 do gateway, corpo sem marcador privado. Ticket tem 30 s e uso único; autorização não decorre do hostname aleatório. |
| H05 | Com cookies A/B já emitidos, SCO A tenta diretório B no host A, fetch com credenciais, script/no-cors, imagem e frame no host B | Servidor recusa sem bytes privados/execução de script. Correlacionar status no proxy/gateway, não aceitar apenas mensagem CORS do navegador. Não registrar cookies/tickets. |
| H06 | Forjar mensagens com origem, source, canal, documento, launch_id, curso, sessão/header ou método/argumentos errados | Bridge rejeita; SQL HML não recebe valor proibido; X-Scorm-Grant de B não altera sessão A. Guardar dados sintéticos antes/depois e cenário, sem copiar token. |
| H07 | Sair/retornar; revogar concessão; logout/troca de senha; revogar matrícula/conta/evento/curso da fixture | Novas leituras e escritas protegidas recusadas; reabertura autorizada recebe nova origem. Não modificar usuários/cursos reais para provocar falha. |
| H08 | Prazo reduzido autorizado na HML (mín. 60 s), aguardar expiração; testar também expiração do token | Leitura e update com concessão expirada recusados; retomada funciona após login/reabertura. Depois restaurar TTL HML documentado. Não alterar relógio do VPS compartilhado. |
| H09 | Acessar todos os paths/hosts antigos HML, com/sem autenticação, após implantação de negações | 403/404 sem marcador do pacote, inclusive cache/Range/HEAD/abertura direta; navegador não recebe SCO em origem A. Listar cada URL sanitizada, método, status e hash/corpo verificado, além da configuração efetiva. |
| H10 | Upload/substituição válidos; ZIP corrompido, sem/manifesto inválido, traversal e limites de extração com fixtures controladas | API/UI recusa inválidos antes de trocar versão válida; bytes, IDs, matrícula/sessões/histórico antigos preservados. Upload válido finaliza journal e hash privado corresponde. |
| H11 | Falhas autorizadas de staging/swap/commit/resposta e reinício; falhas sucessivas de restauração/limpeza; pasta anterior ausente; concorrência do mesmo código | Logs sanitizados antes/depois, journal pending/committed, hashes e estados finais coerentes; backup preservado em falha desconhecida. Durante pending, gateway recusa. Recuperação offline idempotente; nunca forçar destino nem apagar journal para desbloquear. Falhas devem atingir só processo/conexão HML. |
| H12 | Aceite técnico e de conteúdo e desligamento controlado | Responsáveis/data, matriz por cenário PASS/FAIL/PENDENTE, incidentes e limitações; parar apenas HML se necessário e preservar evidências/backups. Nenhum PASS inferido por ausência de relato. |

Para H11, seguir [publicação e recuperação](../SCORM_PUBLICACAO_RECUPERACAO.md): parar **todos** os escritores HML (API/jobs/FTP externo), preservar journal/staging/backup, conferir destino original e backup. Consultar antes de aplicar, no cwd `backend/`, com ambiente HML validado:

```sh
python -c "from staging_config import validate; validate(); import runpy; runpy.run_path('recover_scorm_publication.py', run_name='__main__')" --course CODIGO_HML
# Somente apos autorizacao e conferencia, repetir acrescentando --apply.
```

O target_key vincula a operação a host/porta/usuário/raiz/transporte originais. Não alterar essas variáveis para recuperar um journal em outro storage. Erro preserva manutenção e materiais para inspeção. Rollback de implantação usa conjunto coerente de release/configuração/banco/pacotes privados; não reabre URLs públicas como atalho.

As falhas avançadas H11 complementam o aceite C0-01. A C0-09 pode ser avaliada pelo seu critério próprio de disponibilização segregada e teste da equipe, sem exigir artificialmente toda a matriz de falhas C0-01. A C0-02 exige provar a fronteira de sessão/arquivos e compatibilidade na topologia escolhida. Resultados são registrados separadamente por tarefa.

## 8. Evidências a coletar e decisão do próximo ciclo

Criar pasta de evidências HML **nova**, identificada por execução/data/release, com:

- Inventário sanitizado de destinos/usuários/unidades/portas/caminhos e autorização/janela; comprovação de segregação de produção, confinamento FTP e restrições de rede/volume.
- Revisão + diff/hashes dos fontes sem commit quando aplicável, hash do artefato, origens públicas HML, configuração efetiva de proxy/headers/negações sem segredos, validade DNS/TLS e hosts de dois lançamentos.
- Registro do backup verificado antes das migrações, comandos/exit/contagens/integridade antes/depois e scripts selecionados. Guardar snapshots/configuração sensível em custódia privada, não em Git.
- Identificação/hash dos pacotes aprovados, contas/códigos sintéticos, cenário H01–H12, esperado/obtido, horário UTC e local, navegador/versão, capturas e logs HTTP/SQL/FTP sanitizados. Não anexar HAR bruto: pode conter bearer, cookies, tickets e dados privados; produzir extrato sem esses campos.
- Estado final de journals e diretórios, recuperação/repetição, hashes e preservação dos vínculos; aceite técnico e da equipe, com falhas e cenários pendentes explícitos. Nunca incluir chaves, .env, banco, cookies, tickets ou tokens no repositório/relatório.

**Ações locais concluídas:** guardas API/gateway integrados, build privado dedicado, publicação pendente bloqueada, ensaio combinado fictício, regressão e documentação operacional. **Pendências externas:** destinos/recursos/contas/portas/volumes, DNS/TLS/proxy, FTPS e mapeamento privado, bloqueio de todos os caminhos antigos, autorização de implantação segregada e equipe/pacotes/browsers reais. Não há dado no checkout que substitua essas confirmações.

Próximo ciclo: operador preencher inventário e comprovar segregação; somente depois autorizar implantação **HML**, aplicar sequência backup/schema/artefato/serviços/regras e coletar H01–H12 conforme cada tarefa. Falha relevante mantém a tarefa correspondente aberta. O aceite não autoriza produção automaticamente.

Para aplicar futuramente serão necessários serviços/deploy e reinício **HML** no VPS e publicação manual do frontend no destino HML, mais DNS/TLS/arquivos/headers. Produção só em outra execução autorizada: backend exige deploy/restart do serviço correto no VPS; frontend exige upload manual Hostinger. Nada disso foi feito nesta execução.

## 9. Arquivos desta execução

Atualizados: `backend/staging_config.py`, `backend/scorm_content_app.py`, `backend/scorm_content.py`, `backend/tests/test_staging_c009.py`, `backend/tests/test_scorm_content.py`, `tools/staging_build.py`, `tools/staging_run.py`, `tools/run_regressions.py`, `docs/homologacao.env.example`, `docs/SCORM_GATEWAY_PRIVADO.md`, `docs/evidencias/C009_PREPARACAO_AMBIENTE.md`.

Criados: `backend/tests/staging_scorm_worker.py`, este relatório e `docs/evidencias/preparacao-homologacao-2026-12-08/` (scripts de reprodução, inspeção, logs, hashes e resultados). As demais modificações locais anteriores foram preservadas. Não há migração nova nesta rodada nem mudança no contrato do publicador FTP; apenas a autorização protegida passa a respeitar seu journal existente.

**Resumo de recomendação:** C0-02 **Em andamento**, C0-09 **Em andamento**, C0-01 **Aguardando validação em homologação**. Preparação/testes locais não equivalem a ativação, homologação, aceite pedagógico ou conclusão dos critérios externos.
