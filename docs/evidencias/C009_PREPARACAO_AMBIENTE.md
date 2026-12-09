# C0-09 — Preparação de homologação isolada

**Aceite posterior em 09/12/2026: C0-09 Concluído por declaração expressa do responsável nesta conversa.** HML operacional; publicação e abertura/navegação de curso real aprovadas. Os textos “Em andamento” abaixo são históricos. Testes finais C0-01/C0-02 permanecem separados, conforme [encerramento consolidado](ENCERRAMENTO_C001_C002_C009_2026_12_09.md); H11 não é requisito adicional para reabrir C0-09.

**Integração privada atualizada em 08/12/2026:** seguir [PREPARACAO_HOMOLOGACAO_2026_12_08.md](PREPARACAO_HOMOLOGACAO_2026_12_08.md) para o próximo passo C0-09/C0-02/C0-01. A topologia estática abaixo é histórica e não atende ao isolamento entre cursos: no modo privado, `/scorm/` na origem LMS deve ser negado, os bytes passam pelo gateway por lançamento e FTP mapeia armazenamento privado. O novo relatório contém os guardas dos dois serviços, build dedicado, migrações após backup e protocolo de aceite. Não houve ativação remota.

**Status recomendado: em andamento.** A configuração e a prova local não constituem implantação nem aceite da equipe de conteúdo. Critério oficial pendente: a equipe testar um pacote no ambiente segregado sem afetar produção.

## Contexto e arquitetura

Revisão de referência `c6a4ae8f2eb4ff1d53dcb45d9ef02a0a6d38f20b` com alterações locais prévias C0-05/C0-10 preservadas e alterações locais desta entrega. Foram consultados o AGENTS.md, o guia operacional, o checklist C0-09 e o fechamento C0-10. O arquivo `RETOMADA_2026_12_01.md` não estava presente neste checkout; foi consultado o texto que o usuário forneceu em anexo. Não se fez inventário remoto nesta execução.

O repositório descreve API FastAPI no VPS e frontend hospedado separadamente na Hostinger. O histórico menciona systemd/Gunicorn e SQLite, mas a configuração atualmente ativa, proxy, FTP, permissões e disponibilidade de recursos ainda precisam ser confirmados pelo operador. Hospedar a nova API no mesmo VPS é tecnicamente possível **se** houver recursos e segregação apropriados; isso não cria automaticamente hospedagem web ou conta FTP isoladas.

Proposta:

```text
Equipe -> HTTPS: frontend HML separado -> HTTPS: proxy -> API HML em loopback/porta própria
                    |                                    |-> SQLite HML em pasta privada
                    |                                    |-> FTPS: conta HML restrita
                    +-> /scorm e /event-logos HML <--------- raiz HML independente
```

- Outro serviço/processo, conta de sistema e checkout/release; sem permissão de leitura ou escrita na produção. Proxy HTTPS e firewall devem permitir à API apenas o destino de arquivos autorizado e impedir acesso à API de produção/serviços externos, conforme a infraestrutura. Isolamento de usuário, permissões e rede deve ser comprovado pelo operador; variáveis isoladas não o substituem.
- SQLite novo e exclusivo, segredos `AUTH_SECRET` e `IP_HASH_SECRET` gerados separadamente, `ADMIN_EMAILS` e credenciais de contas de teste distintos. Nunca copiar dados pessoais nem o banco real.
- Frontend e API com origens próprias. A conta de FTP/FTPS deve ser **exclusiva e confinada** a um diretório próprio, sem acesso à produção; as raízes SCORM e de logos devem ser pastas irmãs independentes. FTPS com validação do certificado é obrigatório fora de loopback. Verificar suporte ao protocolo e às operações descritas no checklist.
- O proxy/webserver deve servir os arquivos dessa raiz exclusivamente na origem de homologação, com precedência para `/scorm/` e `/event-logos/` sobre o fallback React. O build preparado não inclui `.htaccess`, nem SCORM ou logos de eventos. Nunca reutilizar um webroot de produção.
- E-mail está desligado e credenciais Gmail são recusadas. A recuperação de senha e a confirmação de e-mail de contas comuns não funcionarão nesse modo; a ferramenta cria somente administradores autorizados, para a prova de conteúdo. Um fluxo de e-mail de teste isolado é uma decisão operacional futura, não foi implementado aqui.
- Autenticação adicional no proxy é recomendada para restringir a homologação à equipe. Não expor dados, SCORM privados ou logs por padrão. Autenticação do proxy para `/scorm/` deve ser testada com os recursos e iframes do pacote, sem abrir produção.

### Caminhos legados e limites da proteção

`scorm_publication.py` possuía valores FTP/URL de produção como fallback; o inicializador de homologação exige todas as variáveis SCORM antes de carregar o app. `routes/events.py` tinha host, usuário, diretório e URL de logos de produção fixos: `staging_main` os substitui integralmente antes da API ficar disponível, inclusive porta e FTPS. Os auxiliares FTP legados em `routes/courses.py` não são chamados pelas rotas atuais de upload/arquivamento; mantêm valores antigos e não devem ser executados manualmente em homologação. `PUBLIC_APP_URL` também é obrigatório para links de autenticação/catálogo. O frontend normal tem URL padrão local e `.env.production`; o build dedicado ignora arquivos `.env` e exige URL da API de teste.

As recusas no código detectam, entre outros, os nomes/IP de produção conhecidos, mas **não identificam todos os aliases DNS, túneis, montagens, links simbólicos em outros sistemas ou permissões excessivas**. Não demonstram que a conta FTP está confinada; checar com o operador e aplicar restrições no servidor. Pacotes ou campos de URL podem conter referências externas: usar conteúdo fictício/revisado e controlar a rede. C0-02, incluindo isolamento de conteúdo SCORM por origem, permanece uma questão separada; este trabalho não a conclui.

## Arquivos preparados

| Arquivo | Finalidade |
|---|---|
| `backend/staging_config.py`, `backend/staging_main.py` | Ponto de entrada e validação obrigatória antes de importar banco/rotas; configura logo e CORS isolados. `main:app` é recusado quando o modo de homologação estiver ligado. |
| `backend/main.py`, `backend/routes/events.py` | CORS exclusivo no modo de homologação; logo suporta porta e FTPS nesse modo. Configuração normal permanece como antes. |
| `tools/staging_init.py` | Cria diretório novo, marcador e SQLite com schema atual; recusa destino existente e checkout. Não migra banco existente. |
| `tools/staging_admin.py` | Cria uma conta administrativa nova autorizada por `ADMIN_EMAILS`, solicitando senha sem exibição; não modifica conta existente. |
| `tools/staging_run.py` | Inicializa a API validada apenas em `127.0.0.1` e porta explícita; Ctrl+C encerra o processo. |
| `tools/staging_build.py`, `vite.config.js` | Build com API explícita e saída nova fora do checkout; ignora `.env`, SCORM e logos de eventos, copiando somente assets genéricos permitidos. |
| `docs/homologacao.env.example` | Lista sem segredos de configurações obrigatórias. |
| `backend/tests/test_staging_c009.py`, `backend/tests/staging_c009_worker.py` | Prova e recusas em processos/arquivos e servidores locais fictícios. |

Não houve migração, deploy, conexão remota, commit, push, cópia de dados reais ou alteração da planilha. Não há novas dependências de execução: o teste usa `pyftpdlib`, já previsto nas dependências de teste.

## Prova local e reprodução

Windows, Python 3.12.10, FastAPI 0.136.3, SQLite, Uvicorn 0.48.0 e pyftpdlib 2.1.0. Os testes criam diretórios temporários novos, banco e contas fictícios e FTP/HTTP em `127.0.0.1`. No teste de integração, a API inicia por processo independente em outra porta; em seguida são exercitados login administrativo, CORS permitido/negado, upload SCORM com manifesto, journal/marcador, leitura HTTP do launcher, upload e leitura da logo. Um arquivo sentinela externo aos destinos é conferido antes/depois. Há recusas para banco/destinos inválidos, falta de parâmetros, remetente habilitado, produção conhecida, sobreposição de pastas, destino existente e entrada `main:app` indevida.

```powershell
cd backend
& ../tmp/venv/c010/Scripts/python.exe -m unittest discover -s tests -p test_staging_c009.py -v
```

O caminho do Python acima é o usado nesta máquina; em outras, substituir pelo executável do venv com `requirements-test.txt` instalado. O executor C0-10 também roda esses testes e desabilita rede não-loopback nos processos Python. Ele não é firewall para processos arbitrários, nem a sentinela prova que todos os arquivos externos de um host estão protegidos.

Foi feito também build isolado com `tools/staging_build.py`, URL local fictícia `http://127.0.0.1:19000` e destino temporário novo: build bem-sucedido, URL da API encontrada no bundle e nenhuma pasta SCORM copiada. A saída foi local e não publicada. O teste de HTTP/FTP usou TestClient para as operações de upload e um servidor Uvicorn real para verificar inicialização/HTTP; não substitui teste de navegador/pacote pela equipe no destino real.

Os cinco testes específicos C0-09 passaram. A regressão completa registrou 130 testes backend, quatro testes frontend e seis cenários de navegador aprovados, além da detecção da falha sintética esperada; os logs e contagens estão em [regressao-validada](c009/regressao-validada/RESULTADOS.json). A verificação localizada `node node_modules/eslint/bin/eslint.js vite.config.js` passou. O build teve apenas o aviso já conhecido de tamanho do bundle; o lint completo não foi reexecutado nesta rodada e o fechamento C0-10 registra problemas preexistentes.

## Implantação controlada futura — não executada

Somente após a infraestrutura identificar, isolar e autorizar destinos:

1. Criar usuário de serviço e release **separados**, raiz privada nova em pai existente e conta FTPS confinada a outra raiz de testes. Configurar DNS/TLS/origens e proxy separados. Verificar que usuário da aplicação, FTP e webserver não alcançam produção; comprovar antes de efetuar upload. Definir backup e espaço próprios e limitar CPU/memória para não derrubar o VPS compartilhado. Obter supervisão e janela de teste.
2. Criar arquivo privado fora do repositório a partir de `docs/homologacao.env.example`, com permissões restritas. Preencher todas as entradas: `LMS_STAGING_ROOT` é caminho absoluto novo, `DATABASE_URL` deve ser exatamente `sqlite:///` seguido pelo caminho absoluto `<raiz>/database.sqlite` (no Linux resulta `sqlite:////...`); URLs públicas de SCORM/logos são, respectivamente, `<origem-frontend>/scorm` e `<origem-frontend>/event-logos`. As pastas FTP devem ser absolutas dentro da conta confinada e distintas, sem `..`. Escolher porta livre para API, diferente da utilizada por produção. Chaves longas, distintas e novas ficam somente no arquivo privado; não enviar valores nesta conversa.
3. Com Python do venv e cwd na raiz da release, criar uma única vez o banco **novo**:

   ```sh
   python tools/staging_init.py --root "$LMS_STAGING_ROOT"
   ```

   O comando requer o caminho em ambiente, recusa pasta preexistente e não atualiza bancos existentes. Não direcioná-lo à produção nem copiar seu banco. Em produção e para upgrades posteriores, continuar usando as migrações explícitas aplicáveis após backup, não `create_all`.
4. Carregar as variáveis do arquivo privado no ambiente do processo sem imprimi-las. Em shell Linux confiável, sem `set -x`, pode-se usar `set -a; . /CAMINHO/PRIVADO/DO-ARQUIVO; set +a`, substituindo o caminho; restringir acesso ao arquivo e não registrar o ambiente. Com a mesma configuração, executar `python tools/staging_admin.py` como o usuário de homologação para cada admin explicitamente listado; definir senhas novas no prompt oculto. Administração de usuários comuns e testes de e-mail continuam limitados enquanto e-mail estiver desligado.
5. Para ensaio interativo: `python tools/staging_run.py --port PORTA_HOMOLOGACAO`. O comando escuta somente loopback e encerra com Ctrl+C. Para operação persistente, o operador configura unidade **própria** no supervisor existente, usuário/working directory/arquivo privado exclusivos, executando esse comando; status, start e stop devem afetar somente essa unidade. Não reiniciar o VPS ou serviço de produção. O proxy deve encaminhar apenas para essa porta. Validar também que a porta não pertence a outro serviço antes de iniciar.
6. Preparar artefato para um diretório **novo, absoluto e fora do checkout**, com pai já existente: `python tools/staging_build.py --api-url https://API-HOMOLOGACAO --output /CAMINHO/NOVO/FRONTEND`. Os nomes são marcadores a substituir, não destinos reais. O diretório é criado privado; conceder ao webserver apenas a leitura estritamente necessária conforme as permissões do sistema. Subir somente mediante autorização para o webroot de homologação; configurar fallback React e exceções de arquivos no servidor próprio. Não misturar esse artefato com o webroot da produção. Conferir a origem da API no bundle e no navegador.
7. Usando conta e pacote fictícios, verificar restrições de acesso/FTP, HTTPS, CORS, banco, upload, abertura do launcher e logo, mantendo produção inacessível para a conta de homologação. Registrar revisão, ações, evidências sanitizadas e aceite da equipe. Para desligar, parar apenas a unidade própria; preservar dados e logs até definição de retenção. Não usar procedimentos de limpeza recursiva ou recuperação de produção.

Estas instruções dependem da configuração real do VPS e do servidor de arquivos: não são uma autorização nem confirmação de que as pastas, DNS, FTPS ou supervisor existam. Em erro de validação, não contornar os guardas; corrigir a configuração e investigar sem imprimir segredos.

## Informações que o operador precisa fornecer

Sem senhas, chaves, `.env`, tokens ou dados de alunos:

1. Sistema operacional e versões; memória/disco disponíveis e limites para o novo serviço.
2. Serviços e usuários atuais, portas, proxy reverso, HTTPS e como o frontend está hospedado; confirmação de quem administra DNS.
3. Subdomínios disponíveis para frontend/API de homologação e se há webroot separado com suporte a fallback React e caminhos estáticos.
4. Engine e localização do banco de produção (somente identificação, sem URL com credenciais) e se há permissão para criar SQLite novo em raiz distinta.
5. Localização atual dos pacotes/logos e se o FTP/FTPS existente permite usuário dedicado, confinamento comprovável, certificado válido, arquivos ocultos e as operações de publicação/renomeação exigidas; se o armazenamento é ou não no VPS.
6. Responsável operacional e pessoas da equipe de conteúdo que testarão pacotes fictícios; disponibilidade de acesso restrito e janela autorizada.

## Restante para conclusão e resumo para planilha

**C0-09 = Em andamento — preparação técnica e prova local concluídas.** Restam confirmar infraestrutura e segregação efetiva, ativar serviços/URLs/credenciais separados mediante autorização, verificar permissões reais e permitir que a equipe de conteúdo publique e teste um pacote sem afetar produção, registrando o resultado. O checklist C0-09 oferece cenários adicionais úteis ao aceite de C0-01; não são automaticamente novos critérios obrigatórios da C0-09. Não há evidência de implantação, aceitação da equipe ou viabilidade concreta de FTPS no VPS neste momento.
