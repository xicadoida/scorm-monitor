# Gateway SCORM privado — C0-02

Implementação local, desativada por padrão. Não é configuração aplicada na Hostinger/VPS nem autorização de deploy. O modo estático descrito em `SCORM_ISOLAMENTO.md` continua disponível para compatibilidade, mas não protege arquivos de outros cursos. Para a fronteira completa de arquivos, usar o gateway privado e retirar as entregas públicas antigas após homologação autorizada.

## Fluxo e autorização efetiva

1. O LMS na origem A autentica a pessoa normalmente. O bearer permanece em A, nos pedidos à API.
2. Após carregar a retomada e criar uma sessão válida, o App pede `POST /scorm/launches` com `session_id`, bearer e Origin A. O servidor determina aluno/curso pela sessão persistida; não aceita selecionar outro curso pelo corpo da requisição.
3. A API valida dono, conta, matrícula, evento, curso e sessão, além da existência do launcher privado. Emite concessão com ID aleatório de 128 bits, prazo máximo e ticket de 256 bits, de uso único e validade de 30 segundos. Banco armazena hashes, não o ticket/cookie em claro nem o bearer.
4. O iframe abre `https://<id>.scorm-files.exemplo/bootstrap?ticket=...`. O gateway consome o ticket atomicamente, grava um cookie `__Host-scorm_access` Secure/HttpOnly/SameSite=None, sem Domain, e redireciona para `/scorm-player.html`. Nenhum código do pacote executa na URL de bootstrap. O ticket usado não abre novamente o conteúdo.
5. Wrapper, biblioteca e pacote ficam na origem exclusiva desse lançamento. SCORM 1.2/2004 e frames aninhados continuam encontrando uma API síncrona local. A bridge do LMS recebe somente operações conhecidas daquele lançamento, documento, canal e curso.
6. **Cada GET/HEAD**, inclusive scripts, CSS, imagens, mídia, wrapper e assets, verifica host, cookie, hash, expiração, revogação, versão/expiração da autenticação, época do segredo, sessão e permissões atuais. O caminho de curso precisa corresponder ao curso da concessão. Não há StaticFiles público, alias, fallback React ou seleção arbitrária de filesystem no gateway.

Integração C0-01: um journal de publicação sem decisão `committed` bloqueia novas leituras e escritas protegidas do curso. A troca FTP ocorre antes da decisão SQL; o bloqueio evita entregar uma versão ainda pendente, inclusive após interrupção. Recuperação `rolled_back` libera a versão anterior; `committed` libera a versão confirmada mesmo com limpeza pendente. Há indisponibilidade temporária, sem promessa de troca distribuída atômica ou retirada de bytes já entregues.

Para homologação segregada, usar agora o [procedimento integrado](evidencias/PREPARACAO_HOMOLOGACAO_2026_12_08.md). `tools/staging_run.py --gateway --port PORTA` valida o ambiente antes de importar o banco e escuta somente loopback. Com `LMS_STAGING_MODE=1`, a importação direta de `scorm_content_app` também passa pela validação. API e gateway usam o mesmo banco **de homologação**; storage e wrapper ficam em pastas distintas dentro da raiz marcada. O build dedicado recebe `--lms-origin` e `--gateway-origin` juntos, sem usar `.env.production`. Nada disso ativa o modo no build padrão.

O ID aleatório no host não é, sozinho, uma credencial. Saber a URL não autoriza bytes. O cookie é próprio do conteúdo e não contém identidade ou bearer do LMS. `suspend_data` e `lesson_location`, enviados para retomada, são dados opacos do próprio curso e podem conter informações que ele tenha armazenado.

Uma concessão B não abre diretório de outro curso usando o mesmo host. Outra concessão tem outro host e outro cookie. Para impedir requests entre hosts que o navegador já tenha autenticado, o gateway também exige `Sec-Fetch-Site: same-origin` para arquivos, confere Origin quando presente e envia CORP same-origin. A navegação inicial ao wrapper é exceção limitada; o documento tem CSP de ancestrais A + próprio host. Cookie/host/curso/sessão são a autorização; Fetch Metadata/CORP/CSP acrescentam fronteiras, sem substituir essa autorização. Metadados ausentes não liberam arquivos.

Respostas são privadas/no-store, sem CORS público, com nosniff, referrer no-referrer e `Origin-Agent-Cluster: ?1`. Este último impede relaxar `document.domain` para juntar origens dos lançamentos. Os headers de frames impedem incorporar outro lançamento sob um SCO. Range e HEAD permanecem disponíveis após autorização para preservar mídia e exportações normais.

## Expiração e revogação

- TTL configurável de 60 a 28.800 segundos, padrão 3.600, sempre limitado à expiração do token que autorizou a abertura.
- Logout/troca de senha que incrementem `auth_token_version`, segredo AUTH_SECRET rotacionado, conta/curso/matrícula/evento desativados e sessão encerrada são revalidados no servidor. A comparação de época derivada do segredo evita que a rotação invalide somente o bearer e deixe cookies antigos válidos.
- `POST /scorm/launches/{id}/revoke` é autenticado e restrito ao dono; a revogação é idempotente. O App descarta a bridge e solicita revogação ao sair. Se a rede falhar, o prazo e a revalidação no servidor continuam sendo limites; não se promete revogação remota enquanto não há conexão.
- Pedidos de escrita do player protegido enviam `X-Scorm-Grant`, validado contra sessão/aluno/curso e estado atual no endpoint de atualização. Uma concessão revogada não permite continuar escrevendo com um SCO já carregado. A bridge confere também escopo e prazo locais.
- Não há renovação automática. Escolher TTL compatível com a duração/retomada dos cursos, dentro da sessão LMS. Ao expirar, reabrir o curso requer nova concessão e nova origem. Nunca fazer fallback para arquivo público para contornar expiração ou cookies bloqueados.

Não é possível apagar do navegador bytes já entregues nem revogar conhecimento/cópias que o aluno já obteve. Autorização é verificada em cada nova requisição; um stream já autorizado pode terminar de transmitir. A política no-store evita cache HTTP comum, mas um SCO malicioso pode copiar seu próprio conteúdo já autorizado. Isso não concede arquivos de outro curso.

## Configuração privada do backend e gateway

Requer Python 3.12 e as dependências backend existentes; nenhuma dependência nova foi acrescentada. API e serviço de conteúdo precisam do mesmo banco de concessões, `AUTH_SECRET` e política de administradores/eventos. Configuração e banco ficam fora de ambos os diretórios de conteúdo. O processo não executa PHP/Python/HTML no servidor: entrega bytes somente após os controles.

Definir explicitamente DATABASE_URL, AUTH_SECRET e ADMIN_EMAILS no ambiente privado do serviço, conferidos com a API; não depender do SQLite relativo/default do checkout. Para um EnvironmentFile explícito, usar PYTHON_DOTENV_DISABLED=1 e AUTO_CREATE_SCHEMA=false. Não enviar esses valores à conversa nem ao build frontend. O exemplo abaixo mostra apenas o complemento SCORM, não substitui essa configuração privada.

Exemplo sem credenciais (substituir somente em ambiente autorizado):

```dotenv
SCORM_CONTENT_ENABLED=1
SCORM_CONTENT_BASE_ORIGIN=https://scorm-files.exemplo.invalid
SCORM_CONTENT_LMS_ORIGIN=https://lms.exemplo.invalid
SCORM_PRIVATE_ROOT=/srv/lms-private/scorm
SCORM_PLAYER_BUILD_ROOT=/srv/lms-content-player
SCORM_CONTENT_TTL_SECONDS=3600
```

`SCORM_PRIVATE_ROOT` deve ser diretório absoluto, fora do checkout/webroot e sem symlinks/junctions. Não pode conter configuração do servidor, bancos ou backups. Cada pacote fica em `<raiz>/<course_code>/`, com launcher e árvore preservados. O gateway rejeita códigos que tentem virar caminho e aliases físicos: por exemplo, não transforma silenciosamente o código com espaço final no outro curso sem espaço. Se o filesystem não representar o identificador literal, corrigir o espelho autorizado; não renomear chaves/histórico no banco.

`SCORM_PLAYER_BUILD_ROOT` contém `scorm-player.html` e `assets/` do build correspondente; precisa ser distinto da árvore privada de cursos. O gateway só entrega o wrapper e assets permitidos, não a página LMS nem arquivos arbitrários desse diretório. O usuário do serviço precisa ler os pacotes e acessar o banco; o publicador deve ser o único escritor dos pacotes. Impedir acessos por outro vhost, FTP anônimo, alias ou CDN.

Antes de habilitar, com backup e DATABASE_URL conferidos **privadamente** pelo operador, aplicar explicitamente a migração em backend/:

```sh
python migrate_add_scorm_content_grants.py
```

Ela cria somente `scorm_content_grants`, é idempotente e não altera alunos/cursos/matrículas/sessões existentes. Não usar `create_all` em produção. Os testes criam schemas descartáveis; nenhuma migração real foi executada nesta entrega.

O serviço de arquivos é outro processo, não uma montagem em A ou na origem da API:

```sh
# Cwd backend; porta livre escolhida pelo operador, não um nome de serviço presumido.
python -m uvicorn scorm_content_app:app --host 127.0.0.1 --port <PORTA_PRIVADA>
```

O supervisor deve manter o serviço, limitar recursos e permitir parada independente. Não expor essa porta diretamente à internet. Configuração inválida/feature desabilitada não libera arquivos. Compartilhar o banco não significa compartilhar o webroot. C0-09 deve usar banco/segredos/arquivos próprios, e-mail desligado e destinos autorizados; não desabilitar seu guard para ensaiar esta topologia.

`SCORM_CONTENT_INSECURE_LOCAL_TEST=1` é exceção restrita a nomes `.localhost` nos testes, nunca valor de produção. Mesmo nos testes, o cookie continua Secure/HttpOnly/__Host. A aceitação especial de localhost no Edge não comprova TLS de hospedagem.

## Frontend na Hostinger e DNS/TLS no VPS

Variáveis públicas de um build protegido:

```dotenv
VITE_API_URL=https://api.exemplo.invalid
VITE_SCORM_LMS_ORIGIN=https://lms.exemplo.invalid
VITE_SCORM_GATEWAY_ORIGIN=https://scorm-files.exemplo.invalid
# VITE_SCORM_PLAYER_ORIGIN deve ficar ausente/vazio: é o modo estático antigo.
```

O Vite recusa combinar os dois modos. O build protegido inclui meta CSP com `frame-src https://*.scorm-files.exemplo.invalid`, sem 'self' e sem a origem da API. O App ainda exige que a resposta autenticada indique exatamente `<grant_id>.<base>` e o curso selecionado; um host arbitrário na resposta não é aceito. Não colocar tokens ou chaves em VITE_*.

Topologia proposta, não criada:

```text
A: lms.<domínio>                         -> frontend estático na Hostinger
API: api.<domínio>                       -> FastAPI existente no VPS
*.scorm-files.<domínio>                  -> proxy TLS no VPS -> gateway loopback
                                           |-> SQLite/banco da API (grants/permissões)
                                           |-> arquivos SCORM privados fora do webroot
```

O frontend estático continua sendo enviado manualmente: `dist/assets/` para `public_html/assets/` e, por último, `dist/index.html` para `public_html/index.html`. O wrapper/asset correspondente também é instalado em `SCORM_PLAYER_BUILD_ROOT` no VPS; **não basta subir `scorm-player.html` em um diretório público**. Não enviar `dist/scorm/` à Hostinger no cutover. O build normal pode copiar public/ localmente; só os artefatos especificados devem ser publicados.

A documentação pública da Hostinger informa suporte Python em VPS, não Web/Cloud, e wildcard SSL em VPS. Portanto esta implementação ASGI com origem dinâmica por lançamento não é resolvida apenas pelo gerenciador de arquivos da hospedagem compartilhada. Isso não exige mover o frontend estático: o gateway pode ficar no VPS existente, se recursos e segregação forem confirmados. [Suporte Python](https://www.hostinger.com/support/which-programming-languages-and-frameworks-are-supported-at-hostinger/), [SSL wildcard](https://www.hostinger.com/support/1583278-introduction-to-ssl-at-hostinger/). Consulta pública em 08/12/2026; o plano real do usuário não foi acessado.

No DNS autoritativo, configurar wildcard apontando ao VPS e certificado que cubra `*.scorm-files.<domínio>`. Não criar um site/subdomínio manual por lançamento. A Hostinger descreve wildcard A e apontamento externo via registros; se a zona não estiver nela, a mudança é no provedor autoritativo. DNS wildcard sozinho não configura certificado, proxy ou autorização. [Registros A/wildcard](https://www.hostinger.com/support/4468886-how-to-manage-a-records-at-hostinger/), [apontamento externo](https://www.hostinger.com/support/8907694-how-to-create-a-subdomain-without-a-hosting-plan-at-hostinger/).

Preferir o par A/conteúdo no mesmo site HTTPS, em origens distintas, com todos os cookies sensíveis host-only. Isso evita depender de cookies de terceiros entre domínios registráveis diferentes. Conferir cookies de SSO/CDN/outros aplicativos: nenhum cookie privado com Domain compartilhado pode ser exposto ao SCO. Se for usado outro domínio registrável, validar a política real de cookies de terceiros de todos os navegadores; não liberar arquivos por URL pública quando o navegador recusar o cookie.

## Proxy, cabeçalhos e corte das cópias públicas

- [Exemplo Nginx](infra/scorm-private-gateway.nginx.example): todos os paths vão ao gateway. Não criar alias, root, cache, try_files ou fallback React para arquivos protegidos. Preservar Host, Set-Cookie, CSP, CORP, OAC, no-store e Range; não repassar bearer nem registrar query/ticket/cookie/Authorization. Usar TLS válido e testar `nginx -t` no servidor autorizado após substituir placeholders.
- [Trecho de cutover Hostinger](infra/hostinger-private-scorm.htaccess.example): bloquear `/scorm/` antes da exceção React antiga e impor política de frames/ancestrais/OAC. Não foi aplicado a `public/.htaccess`. Confirmar suporte real às diretivas e ausência de regras posteriores que reabram acesso.
- Negar **todas** as cópias antigas, inclusive outros domínios/aliases/paths públicos. `frame-ancestors` não impede abertura direta de um HTML na origem A. Uma cópia pública permite contornar a autorização nova e pode executar com a sessão A; só criar o gateway não fecha a C0-02.
- Clientes que já executaram SCO em A precisam reabrir o LMS em contexto limpo no cutover, com sessões anteriores invalidadas e caches/service workers antigos verificados/removidos. Headers novos não retroagem a código já carregado; um service worker anterior pode responder sem ir à rede. Não se limparam dados de navegadores reais nesta execução. Registrar esse procedimento e seu resultado em homologação, sem tratar a simples publicação de um index novo como descontaminação dos clientes.
- CORS da API permanece restrito a A; não adicionar os hosts de lançamento. O gateway não deve enviar ACAO wildcard ou refletir Origin. `null` e origens de outros lançamentos são recusados para recursos.
- Não impor X-Frame-Options SAMEORIGIN ao gateway, pois A incorpora outro host. CSP permite apenas A e o próprio host na cadeia. Não enfraquecer a política com wildcard de ancestrais.

Os exemplos têm placeholders e não foram validados com Nginx/Apache reais, indisponíveis nesta máquina. Meta CSP, exemplos e build não comprovam os headers de respostas do provedor.

## Publicação privada e compatibilidade

O publicador C0-01 recuperável não foi reescrito. Em implantação autorizada, apontar FTP/FTPS para raiz privada cujo filesystem corresponda a `SCORM_PRIVATE_ROOT`, ou preparar espelho privado verificado. A configuração FTP vista pelo usuário confinado pode ter caminho diferente do caminho absoluto do gateway; documentar o mapeamento. Não usar o destino público legado por conveniência.

Antes de trocar destino: parar escritores, conferir backups/journals, resolver publicações pendentes no destino original e preservar hashes/inventários. A recuperação C0-01 confere a identidade do destino; não mudar variáveis para forçar uma recuperação em outro lugar. Copiar/verificar pacotes preservando `course_code`, hierarquia e arquivos necessários, sem reaproveitar IDs ou apagar história. Nenhuma dessas operações foi realizada aqui.

O `scorm_path` existente é usado como localizador do launcher `/scorm/<código>/<arquivo>`, sem fetch remoto. `PUBLIC_APP_URL`/catálogo continuam levando à interface A. Consumidores que abriam scorm_path diretamente precisam entrar pelo LMS e obter concessão; não manter uma URL pública alternativa para eles. Caminhos absolutos embutidos em exports para a origem A exigem revisão/homologação do pacote, não liberação genérica da origem A.

Testados localmente: APIs 1.2/2004 reais, descoberta síncrona por frames aninhados, retomada, escrita em SQL, caminhos relativos, Range/HEAD, mensagens forjadas, cookies de dois lançamentos e revogação. O protocolo preserva operações locais síncronas; Commit não é ACK de persistência no VPS. Encerramento/beacon legados e fila de escrita continuam com os limites já documentados na reavaliação anterior.

Não se executaram todos os exports reais. Cursos que dependam de requests sem cookies, metadados de navegador ausentes, frames externos, formulários, popups ou duração maior que o TTL precisam de teste e decisão antes de ativar. O modo atual permanece desativado no build padrão; nenhuma falha autoriza fallback para o modo público.

## Critério de aceite em ambiente real

Com autorização, registrar revisão/build, domínios, responsáveis e destino privado; aplicar migração e publicar um pacote fictício primeiro. Confirmar:

1. DNS/TLS de dois hosts de lançamento, processo/porta e banco corretos; nenhum alias público dos arquivos.
2. Cookies Secure/HttpOnly/host-only, ausência de bearer/identidade adicional do LMS em HTML, URL, init ou pedidos do SCO; OAC impede relaxamento de domínio.
3. Sem cookie, cookie de outro host/curso, ticket usado/expirado e concessão revogada recebem 403 **do gateway**; não apenas erro CORS.
4. Curso A não lê B com fetch, script, imagem ou frame, mesmo com os dois cookies presentes no navegador; escopo da bridge impede outra sessão/operação.
5. Logout, matrícula/evento/conta/curso revogados e expiração impedem novas requisições; reabertura cria concessão nova.
6. 1.2/2004 e os cursos reais selecionados retomam e persistem, incluindo mídia/seek, TTL e navegadores do público. Cache/CDN/proxy não contornam o gateway.
7. URLs públicas antigas, inclusive abertura direta, continuam negadas; nenhum segredo/configuração/backup é servível.

Sem esses resultados no destino real, a recomendação permanece **C0-02 Em andamento**. Rollback deve parar o player privado ou voltar a uma release privada validada; não reabrir automaticamente os arquivos públicos.
