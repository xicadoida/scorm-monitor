# Diagnóstico: contagem do evento, confirmação e entrega de e-mail

Data de referência: 24/11/2026. Base local: `main`, `f2c6bfd`, com alterações locais anteriores preservadas. Não houve deploy, commit, push, alteração de dados reais nem envio de e-mails.

## Contexto da aplicação e publicação

O backend FastAPI roda em um **VPS**, com API pública em `https://api.iaclube.help`. Alterações no backend precisam de deploy nesse VPS e restart do serviço da API. Migrações e atualização de dependências só são necessárias quando a alteração exigir; não é necessário presumir reinicialização do VPS inteiro.

O frontend React/Vite é hospedado separadamente na **Hostinger**, em `https://lms.iaclube.help`. O usuário publica manualmente: após `npm run build`, envia o conteúdo de `dist/assets/` para `public_html/assets/` e, depois, `dist/index.html` para `public_html/index.html`. Arquivos fonte JSX/CSS não são enviados separadamente. Preservar SCORM e `.htaccess` existentes.

O build de produção deve usar `VITE_API_URL=https://api.iaclube.help`, configurada em `.env.production`, sem segredos em variáveis `VITE_*`. Conferir que o bundle gerado não aponta para `127.0.0.1:8000`.

Alterar o código, gerar build ou sincronizar o Git não publica automaticamente nenhum dos ambientes. As entregas devem informar se falta deploy no VPS, upload manual do frontend ou ambos. Este contexto também está registrado em `AGENTS.md` para orientar próximas execuções.

## Conclusões e limites

| Relato | Evidência | Conclusão |
| --- | --- | --- |
| Contagem do evento incorreta | O painel consultava `student.event`, mas `/students` deixa esse campo `null` para contas com vários eventos. Além disso, contas convidadas ainda sem confirmação têm `events=[]`. | Dois defeitos de classificação confirmados no código. O número correto em produção depende do banco; não é possível deduzi-lo do total 84 ou do grupo 4. |
| Aviso de confirmar sem botão | O JS publicado exige `requires_email_verification`; a API anterior fornece somente a mensagem exibida na imagem. O campo novo ainda está entre as alterações locais. | Incompatibilidade comprovável entre as versões. É uma explicação forte para a imagem; não foi obtida a resposta autenticada daquela participante para provar qual versão da API a respondeu. |
| E-mail não chega | Há resposta pública genérica, envio por Gmail API e registro separado do resultado do envio. Testes reproduziram invalidação do link anterior em reenvio falho e limite compartilhado por IP. | Riscos confirmados localmente; não comprovam a causa do incidente individual. É necessário consultar auditoria e provedor em produção. |
| “Aluno ou curso não encontrado ou inativo” | Mensagem exclusiva da guarda `_active_student_and_course`, em `backend/routes/enrollments.py:17`. | Incidente distinto. A imagem não identifica se falhou aluno, curso ou evento. Confirmação de e-mail não é a condição dessa guarda. |

## Verificação do que está publicado

Consulta somente de leitura ao HTML, JS e cabeçalhos públicos em [publicado.json](incidente-evento-login/publicado.json):

- Frontend: `https://lms.iaclube.help`, JS `index-DGMjudW3.js`.
- O JS usa `https://api.iaclube.help`, contém a dependência da flag e ainda não contém o fallback da mensagem antiga nem `event_invitations`.
- API pública respondeu HTTP 200; `Access-Control-Allow-Origin` permite o frontend. Não havia `Access-Control-Expose-Headers` na resposta consultada. Isso é relevante para ler `Retry-After` no navegador.
- Não foram consultadas contas, listas privadas ou senhas. A inspeção do bundle não revela a versão exata do código Python em execução.

## Contagem: o que foi corrigido

`backend/routes/students.py:84` agora fornece `event_invitations`: convites administrativos ativos associados ao e-mail da conta, em consulta em lote, com normalização e deduplicação. Esse campo **não concede acesso**. A lista `events` continua contendo apenas os acessos confirmados pelas regras existentes.

`src/utils/accessSupport.js:15` une `events` e `event_invitations`, deduplicando por ID. `src/pages/AdminPage.jsx:1277` usa essa união para o grupo e informa separadamente quantas contas têm acesso confirmado. O grupo padrão considera contas sem essas associações.

Interpretação dos números:

- **Cadastrados no grupo:** contas existentes com acesso confirmado ou convite administrativo para aquele evento. Convites sem conta não entram nesse número.
- **Com acesso confirmado:** contas que satisfazem a regra existente de membership, e-mail verificado, convite e estados ativos.
- **Total geral:** cada conta uma vez; a soma dos eventos pode ser maior porque uma pessoa pode participar de mais de um.
- A listagem administrativa existente inclui contas inativas; convites de eventos arquivados também preservam a associação administrativa. Eles não entram em “acesso confirmado”. O grupo padrão é uma classificação administrativa, não uma concessão de acesso.

Essas distinções impedem afirmar que todas as 80 contas do grupo padrão deveriam ser movidas para o evento. A quantidade depende das associações realmente presentes no banco. Também não se deve comparar diretamente esse número ao total de linhas de uma planilha de convidados.

## Confirmação: o que foi corrigido

- A flag permanece disponível no backend, sem mudar a exigência de comprovação de posse do e-mail (`backend/routes/auth.py:460`).
- `requiresEmailVerification`, em `src/utils/accessSupport.js:1`, reconhece a flag **ou a mensagem específica da API anterior**. Não transforma falhas genéricas de senha em comprovação ou autorização.
- Há acesso direto e discreto a “Não recebeu a confirmação de e-mail?”, sem depender de senha ou de uma tentativa de login. O reenvio preserva `event_slug`.
- O aviso contextual é removido ao mudar o endereço; login confirmado sai da tela. Não há consulta pública nova que enumere quais contas estão confirmadas.
- A tela explica endereço, spam, uso do link mais recente e encaminhamento à organização se o envio não chegar. Não promete entrega com base apenas na resposta genérica.
- O HTTP 429 apresenta espera quando `Retry-After` está disponível. `backend/main.py:47` agora expõe esse cabeçalho via CORS; o limite em si não foi removido ou aumentado.

## Entrega de e-mail: achados ainda não corrigidos

`backend/email_service.py:40` só envia quando `EMAIL_PROVIDER=gmail_api`, remetente e credenciais estão configurados. Erros são capturados; o endpoint público mantém resposta genérica para não revelar existência/elegibilidade de contas. `backend/routes/auth.py:234` registra o resultado em `AccessEvent`, tipo `email_verification_email`.

Há três eventos diferentes a distinguir: solicitação aceita pelo endpoint, mensagem aceita pelo Gmail e mensagem recebida pela caixa de destino. Sucesso em uma etapa não comprova a próxima.

1. **Reenvio falho invalida o link anterior.** `_issue_verification_token` marca links anteriores como usados antes do envio (`auth.py:340`); a transação é confirmada antes de `_send_verification_email` (`auth.py:665`). O teste de caracterização entrega o primeiro e-mail fictício, falha o segundo e comprova que o primeiro link já não confirma. Não foi alterada a política de tokens nesta entrega: desfazer invalidações depois de uma falha pode reativar tokens consumidos em concorrência e exige correção própria com cobertura transacional.
2. **Rede compartilhada pode consumir a cota coletiva.** `_verification_rate_limited`, em `auth.py:271`, considera endereço e IP quando o proxy é confiável. O padrão é três solicitações em 900 segundos; o teste usa janela de 60 segundos para simular quatro pessoas elegíveis no mesmo IP. A quarta recebe 429 e consegue solicitar em outro IP. Isso só se aplica ao IP quando `TRUST_PROXY_HEADERS` está habilitado e há cabeçalho confiável.
3. **Falha individual de entrega continua sem causa determinada.** Não foram acessados configuração privada, auditoria real ou registros do Gmail/servidor destinatário. Credencial ausente/inválida, limite, convite inelegível, contexto errado, filtro de spam e rejeição do destinatário não devem ser apresentados como fatos do incidente.

Os dois testes de `test_email_delivery_diagnostics.py` **caracterizam problemas existentes**. Sua aprovação não significa que esses problemas foram corrigidos.

## Verificações para fechar o incidente em produção

O operador autorizado deve obter, em leitura, o ID/slug do evento e a janela aproximada do incidente, sem compartilhar tokens, senhas ou `.env`:

1. Contar separadamente convites ativos únicos, contas existentes com esses e-mails, contas com e-mail verificado e memberships confirmadas válidas. Conferir também contas/eventos inativos e convites revogados. Isso determina o número esperado, sem inferir a partir da imagem.
2. Na auditoria, distinguir `email_verification_requested` (elegibilidade), `email_verification_email` (resultado do envio), `email_verification_rate_limited` e `email_verification_attempt`. Uma resposta pública `success=true` não basta para concluir envio.
3. Para envio falho, conferir configuração/provedor sem divulgar valores de credenciais. Para envio aceito, conferir horário, destinatário e mensagem na conta remetente e no filtro/quarentena do destinatário. Não encaminhar o link secreto ao suporte.
4. Para a matrícula da primeira imagem, obter rota, status e corpo da requisição, **removendo Authorization, cookies e tokens**, e verificar existência/estado ativo do `student_code`, `course_code` e evento desse curso. Não publicar um HAR sem sanitização. A mensagem genérica cobre essas três verificações e não permite escolher uma delas sem os dados.

Exemplo de consulta agregada, com parâmetros fornecidos pelo operador, sem listar endereços ou tokens:

```sql
SELECT event_type, success, COUNT(*) AS quantidade,
       MAX(created_at) AS ultima_ocorrencia
FROM access_events
WHERE created_at >= :inicio AND created_at < :fim
  AND event_id = :evento
  AND event_type IN ('email_verification_requested', 'email_verification_email',
                     'email_verification_rate_limited', 'email_verification_attempt')
GROUP BY event_type, success;
```

Limitação da consulta: alguns bloqueios são gravados antes de resolver o evento e têm `event_id` nulo. O operador precisa conferir também esses registros na mesma janela e correlacionar internamente os principals HMAC/IP; não exportar dados pessoais. Ausência no agregado por evento não prova ausência de bloqueio.

## Validação local

Ambiente: Python 3.12.14, Node 24.22.1; SQLite descartável e envios fictícios. Nenhum teste enviou mensagens reais.

| Comando / verificação | Resultado |
| --- | --- |
| Em `backend/`, `DATABASE_URL=sqlite://`, `AUTO_CREATE_SCHEMA=false`, `PYTHONIOENCODING=utf-8`, `../.venv-c001/Scripts/python.exe -m unittest discover -s tests -v` | **119 aprovados**, zero falhas/erros/ignorados, 71,894 s. [Log](incidente-evento-login/backend-tests.txt). Inclui 6 testes de agrupamento e 2 de caracterização de entrega. |
| `node --test tests/frontend/accessSupport.test.mjs` | **4 aprovados**, zero falhas/ignorados. |
| `node tests/frontend/loginPage.browser.mjs <caminho-do-playwright-core/index.mjs> http://127.0.0.1:5175` | **6 cenários aprovados** em Edge headless instalado, sem API externa. [Log](incidente-evento-login/browser-tests.txt). |
| ESLint em LoginPage, helper e novos testes/fixture | Zero problemas após exportar o componente de fixture. |
| ESLint em AdminPage comparado ao mesmo arquivo de `HEAD` | Os mesmos 7 erros e 3 avisos já existiam: `labelStyle` indefinido e regras de hooks. Sem introdução de novas regras/mensagens. [Comparação](incidente-evento-login/lint-comparacao.txt). Não se declara lint global aprovado. |
| `npm run build` | Aprovado; API de produção confirmada no JS, `127.0.0.1:8000` ausente. |

O teste completo inicialmente detectou uma asserção antiga que exigia exatamente o payload sem a nova flag. A expectativa foi atualizada e a suíte completa reexecutada com o resultado acima. O controlador nativo de navegador estava indisponível; a validação utilizou Playwright já instalado e Edge headless. O servidor Vite de desenvolvimento não respondeu neste ambiente; foi usado um build isolado do fixture e servidor HTTP local. Não se confunde essa validação com homologação no evento.

Para reproduzir o fixture sem copiar pacotes SCORM: configurar Vite com `publicDir: false`, entrada `tests/frontend/fixtures/login.html` e saída descartável; compilar e servir a pasta em loopback. O script de navegador aceita a URL como terceiro argumento e usa respostas e logotipo fictícios. [Captura de 320 px](incidente-evento-login/login-320.png) mostra o layout com dados fictícios.

## Arquivos finais e publicação pendente

Build local: `dist/assets/index-BPO2Gw6m.js`, `dist/assets/index-DfoPoimW.css` e `dist/index.html`. A configuração pública `.env.production` continua apontando para a API correta.

As correções completas da contagem exigem **frontend e backend** atualizados; trocar só assets não acrescenta `event_invitations` à API. Arquivos Python de produção alterados nesta investigação: `backend/routes/students.py` e `backend/main.py`; `backend/routes/auth.py` já tinha a nova flag como alteração local anterior. Não há migração nova. Preservar configurações privadas e seguir o procedimento de atualização/restart da API existente, sem presumir o nome do serviço no VPS.

Matrícula e entrega real continuam aguardando evidência operacional. A política de invalidação de tokens e a cota coletiva por IP permanecem como descritas. Alterações locais anteriores, inclusive exclusões dos ZIPs de release, foram preservadas.
