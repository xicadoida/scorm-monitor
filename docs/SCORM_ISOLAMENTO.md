# Player SCORM em origem separada — preparação C0-02

> Avanço posterior: [SCORM_GATEWAY_PRIVADO.md](SCORM_GATEWAY_PRIVADO.md) acrescenta origem por lançamento e autorização real de arquivos. O modo estático deste documento permanece compatível, mas não é o modo que atende à proteção entre cursos. Ver [AVANCO_C002_2026_12_08.md](evidencias/AVANCO_C002_2026_12_08.md) para as evidências e pendências atuais.

Esta entrega acrescenta um modo **opcional** de execução em outra origem e uma ponte local de runtime. Não é deploy nem conclusão da C0-02. Sem configuração, o LMS mantém o modo legado; nele, pacote e LMS podem continuar na mesma origem e a sessão permanece exposta a JavaScript do pacote.

Mesmo com o modo opcional ativo, **todos os cursos em uma única origem B continuam compartilhando origem**. O mecanismo não implementa origem por curso/lançamento, autorização de entrega de arquivos ou retirada das cópias antigas. Esses pontos impedem declarar atendido o critério completo de impedir acesso à sessão e aos recursos de outro curso.

## Componentes e fluxo

- **A:** origem da interface LMS; conserva login, Bearer, chamadas autenticadas e vínculo com a sessão do servidor.
- **B:** origem exclusiva de conteúdo, diferente de A e da API. Hospeda `scorm-player.html`, seus `assets/` e os arquivos de cursos em `/scorm/`.
- `src/utils/scormIsolation.js` resolve o endereço do lançamento e conecta a ponte. Configuração inválida não retorna silenciosamente ao player legado.
- `src/scorm/isolatedRuntime.js` prepara as APIs síncronas SCORM 1.2/2004 em B antes de abrir o conteúdo. O curso e seus frames podem encontrar essas APIs locais, sem tentar chamadas síncronas entre A e B.
- `src/App.jsx` mantém as operações da sessão do servidor em A. O modo isolado usa o wrapper de B; o modo legado conserva a integração anterior.
- `src/utils/authenticatedFetch.js` restringe a inclusão automática do Bearer à origem e ao caminho base da API, por URL parseada. Um prefixo textual de host não é autorização.

O protocolo `iaclube-scorm-v1` faz `hello` → `ready` → `init`, identifica o documento do wrapper e cria um canal novo pelo LMS. O pai confere origem, `event.source`, documento, canal, versão, método e campos permitidos. Uma nova inicialização invalida a anterior, inclusive se o identificador do documento for repetido durante uma resposta assíncrona.

O `init` contém o destino validado e somente `suspend_data`/`lesson_location` para retomada; não acrescenta Bearer, e-mail, código do aluno ou ID da sessão. Esses dois campos são estado opaco do próprio curso e podem conter dados pessoais que o curso tenha armazenado. Não se promete ausência absoluta de dados pessoais no CMI.

Somente operações SCORM conhecidas são encaminhadas. Mensagens não selecionam URL da API, usuário, outro curso ou outra sessão. Não existe RPC genérico de `fetch`, execução de código ou leitura do armazenamento do LMS. Isso não torna confiáveis as notas declaradas por um SCO; validação pedagógica permanece no escopo C0-08.

A abertura isolada aguarda uma sessão HTTP válida e o snapshot de progresso daquela abertura. Respostas atrasadas são descartadas por geração/cancelamento; reabrir o mesmo curso refaz a leitura. Não se usa o snapshot compartilhado de outro curso para inicializar o SCO. Falha de sessão ou progresso interrompe a inicialização em vez de apresentar um curso aparentemente funcional sem destino para seus updates.

O retorno síncrono de `Commit`/`Finish`/`Terminate` confirma a operação no runtime local; a comunicação e as atualizações HTTP são assíncronas. Não é ACK de persistência no servidor. O encerramento legado também tem limites anteriores: a chamada SCORM não finaliza por si só o registro HTTP, e `sendBeacon` de saída não leva o bearer exigido pelo endpoint. Esta entrega não reescreve a fila de gravação/encerramento nem declara entrega garantida ao fechar a aba. A regressão mínima de ciclo backend testa o endpoint de finalização com autenticação; não equivale a esse fluxo de saída do navegador.

## Configuração e artefatos

Variáveis públicas de build, com origens **sem caminho**, query, fragmento ou credenciais:

```dotenv
# Exemplos fictícios: substituir por destinos de homologação autorizados.
VITE_SCORM_PLAYER_ORIGIN=https://scorm-homologacao.example.invalid
VITE_SCORM_LMS_ORIGIN=https://lms-homologacao.example.invalid
```

`VITE_SCORM_PLAYER_ORIGIN` seleciona B no LMS. `VITE_SCORM_LMS_ORIGIN` fixa A no wrapper; ambos precisam corresponder ao mesmo par de ambientes. HTTPS é exigido fora dos endereços loopback aceitos para testes locais. Nunca colocar tokens, senhas ou chaves em `VITE_*`.

Antes de `npm run build`, confirmar também a API do ambiente. Em produção, o valor esperado continua sendo `VITE_API_URL=https://api.iaclube.help`; homologação precisa de sua API segregada explicitamente definida. Variáveis do terminal/arquivos locais podem sobrescrever `.env.production`. O build não provisiona DNS, TLS, servidor ou diretórios.

O build com `VITE_SCORM_PLAYER_ORIGIN` preenchido inclui no `index.html` uma política `frame-src` limitada a B, **sem `'self'`**, antes dos scripts. Sem essa variável, não se insere essa restrição e o modo legado continua disponível. A política deve ser conferida no HTML gerado; ela não configura cabeçalhos dos arquivos remotos.

Distribuição planejada, somente após autorização:

| Destino | Arquivos |
|---|---|
| A, interface LMS | `dist/assets/`, depois `dist/index.html`, conforme o procedimento da Hostinger |
| B, wrapper | `dist/scorm-player.html` e os arquivos necessários de `dist/assets/`, mantendo nomes e caminhos do build |
| B, cursos | Espelho autorizado dos pacotes sob `/scorm/`, com caminhos relativos e nomes preservados |

Não enviar fontes JSX/JS separadamente. Não copiar indiscriminadamente toda a pasta `dist/` nem converter a raiz B numa segunda instalação da interface LMS. Em B, arquivos SCORM ausentes devem retornar erro real, sem cair no fallback React. Não modificar pacotes ou o `.htaccess` de produção como efeito colateral do build.

Um endereço legado `https://A/scorm/curso%20/scormdriver/indexAPI.html` é mapeado para o mesmo caminho, query e fragmento em B. Endereços já em B também são aceitos; lançamentos isolados externos a A/B ou fora de `/scorm/` são recusados. O espaço codificado e os identificadores antigos são preservados. Esse mapeamento **não copia arquivos nem atualiza banco ou FTP**.

`PUBLIC_APP_URL` continua apontando para A, por ser a interface e o destino dos links públicos/e-mails. Em uma futura publicação autorizada, o operador precisa conferir `SCORM_PUBLIC_BASE_URL`, `SCORM_FTP_*`, credenciais e raiz de armazenamento do ambiente; trocar uma URL não move os arquivos. Preservar journals e a configuração correspondente antes de alterar destinos de publicação. Não ensaiar com os defaults de produção.

As validações atuais da preparação C0-09 também precisam ser respeitadas: `staging_config.py` exige a URL SCORM sob a origem configurada de homologação. Não desativar esse guard para forçar uma nova topologia; revisar a integração da origem B numa entrega autorizada ou manter o mapeamento de caminhos com a cópia segregada comprovada. A configuração ilustrativa não prova que C0-09 esteja disponibilizada.

## Cabeçalhos são parte da fronteira

No modo isolado, o iframe externo usa sandbox com scripts, mesma origem, formulários e downloads, sem permitir navegação do topo ou popups que escapem do sandbox. `allow-same-origin` é necessário para os frames legados encontrarem a API síncrona em B. **Essa combinação não pode ser tratada como isolamento quando o documento volta a executar em A.**

Há dois ataques diferentes a bloquear:

1. **Abaixo de B:** um pacote tenta abrir sua cópia antiga de A em outro iframe. Todos os documentos HTML de A, inclusive `/scorm/`, precisam responder com `Content-Security-Policy: frame-ancestors 'self'`. A cadeia de ancestrais inclui B e deve ser recusada. Cabeçalho apenas no `index.html` não protege os HTML dos cursos.
2. **No lugar de B:** o wrapper/frame externo é navegado para um HTML malicioso hospedado em A. Depois da navegação, seus ancestrais seriam somente A. Por isso a página LMS no modo isolado precisa permitir `frame-src` **somente B**, não `frame-src 'self' B`. O meta gerado ajuda nessa restrição; um cabeçalho equivalente é mais robusto.

Em B, aplicar a **todos os HTML**, inclusive os pacotes, uma política de ancestrais permitindo somente A e B e `frame-src 'self'`. Os frames internos B → B continuam funcionando sob A. A política do wrapper não é herdada automaticamente pelos documentos que ele incorpora.

`scorm-player.html` tem meta CSP restrita para o próprio wrapper. `frame-ancestors` não funciona em meta e precisa de cabeçalho HTTP. Tampouco se deve supor que a meta CSP do LMS ou do wrapper protege respostas HTML diferentes. Políticas múltiplas são aplicadas em conjunto: uma não relaxa a outra; políticas antigas incompatíveis podem bloquear a execução.

O [exemplo Apache](infra/scorm-isolation-apache.conf.example) separa os virtual hosts e as políticas. É material para revisão pelo operador, não configuração instalada ou sintaxe validada no servidor real. Não aplicar a política B à raiz A nem adicionar uma CSP global de scripts restritiva aos cursos sem teste: pacotes legados podem usar scripts inline/eval, frames ou recursos externos. A política de frames ilustrada também exige teste para cursos que incorporam serviços externos; não liberar A/API por conveniência.

Se as cópias antigas de A continuarem executáveis diretamente, um usuário ainda pode abri-las fora do player isolado. Mesmo com os bloqueios de iframe, isso não resolve a exposição anterior. A migração deve negar/remover essas entregas executáveis ou substituí-las por um encaminhamento controlado, sem perder os arquivos e o histórico. Não se executou essa migração nesta entrega.

## O que ainda falta à C0-02

- Separar cursos/lançamentos em origens distintas ou oferecer uma fronteira equivalente comprovada. Diretórios diferentes, cookies com `Path` ou CORS não criam essa separação.
- Autorizar a entrega de arquivos por usuário/curso/lançamento, inclusive tentativas de URLs antigas. Um catálogo público não é uma autorização de leitura do armazenamento.
- Conferir cabeçalhos reais, hospedagem, DNS/TLS e restrições de armazenamento em A/B. Exemplos e testes loopback não provam implantação externa.
- Demonstrar compatibilidade dos cursos reais e da comunicação 1.2/2004 no destino segregado, além de ataques entre cursos e à sessão.

Nenhum desses itens é considerado atendido só por preencher as variáveis ou gerar o build. Uma origem B compartilhada reduz a superfície em relação ao LMS, com os cabeçalhos corretos, mas continua permitindo que um curso leia recursos de outro em B.

## Conferência operacional autorizada

1. Registrar A, B, API, revisão, responsáveis e ambiente; usar dados fictícios e e-mail desligado nos ensaios. Não expor `.env`, banco ou credenciais em logs.
2. Conferir valores públicos do build e arquivos efetivamente entregues nos dois destinos. Validar conteúdo e cabeçalhos das respostas, não só o HTML fonte local.
3. Conferir A `frame-ancestors 'self'` em **todos** os HTML e A `frame-src B` no modo isolado; conferir B ancestrais A/B e frames internos próprios. Usar modo de imposição, não apenas `Report-Only`, para provar recusa.
4. Verificar duplicidade de CSP/X-Frame-Options no servidor e proxy. Não remover políticas existentes sem análise. Testar respostas normais, fallback, erro e redirecionamento.
5. Manter Bearer somente nos pedidos autenticados de A à API. B não deve ser adicionado ao CORS protegido por conveniência; não permitir origem `null` nem wildcard com credenciais. O catálogo público já tem contrato próprio.
6. Evitar cookies de sessão com `Domain` compartilhado entre LMS e conteúdo. Quando cookies forem usados, preferir `HostOnly` e não confundir `Path`/`SameSite` com isolamento de JavaScript ou de cursos. O fluxo atual usa cabeçalho Bearer, que não deve chegar ao SCO.
7. Testar retomada, inicialização, escrita, commit e término síncronos de 1.2/2004, frames aninhados e dados legados; provar que a troca de curso descarta mensagens da execução anterior.
8. Com pacote hostil fictício, tentar ler DOM/armazenamento/fetch de A, forjar origem/fonte/canal/documento, navegar o wrapper para cópia A e incorporar essa cópia abaixo de B. Conferir recusas no navegador e a ausência de Bearer fora da API.
9. Testar leitura de recursos de um segundo curso. Se ambos estiverem no mesmo B com arquivos públicos, registrar o resultado como limitação, sem concluir C0-02.

Testes unitários da resolução/ponte: `node --test tests/frontend/scormIsolation.test.mjs`. O executor integrado deve registrar separadamente cenários de navegador e seus cabeçalhos fictícios. Aprovação local, commit ou push não publica os dois ambientes e não demonstra persistência/configuração do destino. Esta documentação não autoriza deploy.
