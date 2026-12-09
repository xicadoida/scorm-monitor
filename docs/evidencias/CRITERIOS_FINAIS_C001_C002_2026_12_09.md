# Critérios finais C0-01/C0-02 — escopo mínimo de homologação

Data: 09/12/2026. Este documento delimita os aceites restantes; **não registra nova execução na HML**. Não altera a planilha nem reabre auditoria das 23 tarefas.

## 1. Base e atualização fornecida pelo responsável

Nesta conversa, o usuário informou HML operacional e aprovação pelo operador de login administrativo, eventos, login de alunos, vinculação, acesso básico e publicação SCORM. Informou também **C0-09 concluída por aceite do responsável**, com ressalvas para testes não executados.

Confirmou posteriormente: **“Sim, o curso real abriu e foi navegado”** na HML. Reaproveitar esse positivo para C0-01 e para compatibilidade real C0-02; não pedir nova abertura manual nem outro conjunto de cursos reais. A automação de fixtures sintéticas 1.2/2004 verifica transporte e fronteiras sem acrescentar aceite pedagógico.

Registrar C0-09 como concluída **pela declaração de aceite recebida**, sem transformar esse relato em logs ou ensaios novos. Não exigir H11, negativos completos C0-02 ou aprovação pedagógica para revalidar esse aceite. Não foram recebidos detalhes adicionais que comprovem todos os cenários de isolamento ou recuperação.

Fonte do limite: [roteiro operacional](../ROTEIRO_OPERACIONAL_HOMOLOGACAO.md), linhas 110–114; [preparação integrada](PREPARACAO_HOMOLOGACAO_2026_12_08.md), linhas 174–196. Os estados antigos desses documentos precedem o relato atual.

## 2. Critérios oficiais e interpretação

| Tarefa | Critério oficial | Fonte histórica consultável |
|---|---|---|
| C0-01 | “ZIP correto funciona; casos maliciosos/inválidos são rejeitados com erro claro” | [PLANILHA_REFERENCIA.json](auditoria-v3/PLANILHA_REFERENCIA.json), linhas 31–37 |
| C0-02 | “Pacote não obtém dados de sessão nem recursos de outro curso” | Mesmo arquivo, linhas 40–46 |

A extração histórica identifica os critérios; seus status antigos não substituem o aceite atual do responsável. Não foi realizada nova leitura da planilha.

## 3. Provas que podem ser reaproveitadas

Última regressão local registrada: **220 backend**, **4 executor**, **29 frontend**, **39 cenários de navegador**, sem falhas/erros/ignorados nos testes aprovados; lint **0 erros/7 avisos** e build aprovado. Há ainda **8 testes de atualização/rollback de arquivos e 5 fluxos simulados da retomada**.

Fontes: [RESULTADOS.json](retomada-hml-ftps-2026-12-08/regressao-final/RESULTADOS.json), [contagens backend](retomada-hml-ftps-2026-12-08/regressao-final/backend-results.json), [revisão da retomada](retomada-hml-ftps-2026-12-08/revisao-final/REVISAO_ESTATICA.json) e [relatório FTPS](RETOMADA_HML_FTPS_2026_12_08.md), linhas 47–66.

Os 220 backend incluem ZIP/manifesto/API, publicação/recuperação, integração FTP que recusa MLSD e autorização do gateway. Reutilizar os casos de limites, concorrência e falhas sucessivas já aprovados se os fontes pertinentes não mudaram; não repetir toda a suíte por rotina.

Os 39 cenários incluem 10 do gateway privado e 12 do player/bridge, além de login, identidade de cursos e administração. Comprovam comportamento local, **não a configuração efetiva de TLS/proxy/cookies/arquivos na HML**. A aprovação operacional de publicação SCORM também não comprova todos os negativos de isolamento.

Antes de reaproveitar, identificar a versão instalada e eventuais diferenças impeditivas. Guardas rápidos de destino e backup são pré-condições de segurança dos novos ensaios, não repetição da auditoria de infraestrutura.

## 4. C0-01: mínimo ainda necessário

O ZIP válido/publicação e a abertura/navegação do curso real já têm aceite informado pelo operador; reaproveitar esses resultados e registrar sua origem. Não exigir nova publicação ou abertura real apenas para gerar outro PASS.

A lacuna obrigatória restante é demonstrar, pela **API da HML**, rejeição clara de ZIPs inválidos/maliciosos representativos: corrompido/truncado, manifesto ausente/inválido, launcher ausente, caminhos perigosos, arquivo/link proibido e expansão excessiva com fixture pequena. Reutilizar as regras/fixtures locais já cobertas, sem enviar arquivos gigantes ou aplicar mudança global de limites.

Confirmar que a versão válida e os vínculos permanecem intactos após rejeição. Usar somente curso/registro sintético criado ou selecionado explicitamente para o ensaio; não substituir cursos reais aprovados como preparação do teste.

**Contrato atual:** `backend/routes/courses.py:113–114` e `:146–147` podem devolver **HTTP 200 com `success=false` e `message` clara**. A rotina deve reconhecer esse contrato; não exigir 4xx para considerar a rejeição correta. HTTP 200 isoladamente também não representa sucesso de upload.

H11 é prova complementar do protocolo de publicação: os ensaios avançados complementam o aceite, conforme [preparação](PREPARACAO_HOMOLOGACAO_2026_12_08.md), linha 196, e o [relatório das correções](RELATORIO_CORRECOES_C001.md), linha 9, que distingue critério original de escopo adicional.

O roteiro operacional anterior chegou a listar H10 completo + H11 para C0-01. Esta delimitação supera essa leitura ampliada do checklist com base no critério original da planilha; não se presume que todos os relatórios históricos já classificavam H11 como opcional. O ensaio continua disponível, e uma falha real nele permanece impeditiva até ser resolvida.

Não transformar todos os tipos de falha H11 em novo requisito universal da C0-01. Se executado um ensaio de recuperação, restringi-lo à HML, com backup e escritores pertinentes suspensos, registrando mecanismo de falha e recuperação idempotente. Se não executado, registrar **NÃO EXECUTADO**. Defeito impeditivo observado deve ser corrigido; teste opcional ausente não é defeito presumido.

## 5. C0-02: fronteiras que faltam no destino real

Consolidar no mesmo ensaio automatizado de navegador/HTTP, reaproveitando código e fixtures de teste existentes:

- Abertura autorizada, persistência/retomada compatível com SCORM 1.2/2004 e origens distintas por lançamento, conforme formatos suportados e pacote(s) selecionado(s); não exigir todos os cursos/navegadores existentes.
- SCO sem acesso a bearer, armazenamento/DOM da origem LMS ou outros dados privados; cookie de conteúdo Secure/HttpOnly/host-only, sem dados LMS em URL/init do SCO.
- Arquivo/wrapper/asset conhecidos recusados sem concessão; ticket reutilizado/expirado e cookie/host trocados não entregam bytes privados.
- Curso A sem acesso aos recursos de B, inclusive com cookies válidos de ambos; observar a recusa efetiva do servidor, não somente erro CORS.
- Bridge não aceita origem/source/canal/documento/curso/sessão/operação indevidos; sessão SQL sintética não recebe valores proibidos.
- Concessão revogada/expirada recusa novas leituras e escritas; reabertura autorizada continua funcionando. Não alterar relógio ou TTL global do VPS para facilitar o ensaio.
- URLs/aliases públicos antigos **da HML** negam os bytes conhecidos, inclusive acesso direto/HEAD/Range; não tratar SPA fallback ou ausência de arquivo desconhecido como prova de proteção.

Mapeamento: H02–H09 em [PREPARACAO_HOMOLOGACAO_2026_12_08.md](PREPARACAO_HOMOLOGACAO_2026_12_08.md), linhas 175–182. H03–H09 são caminhos de prova do critério, não tarefas novas independentes ou obrigação de refazer todos os testes locais.

## 6. Produção, escopo do aceite e recomendação

A aplicação legada de produção permanece fora desta execução. Não afirmar que suas cópias públicas foram retiradas ou que sua sessão passou a estar protegida. O [roteiro](../ROTEIRO_OPERACIONAL_HOMOLOGACAO.md), linha 111, e [avanço C0-02](AVANCO_C002_2026_12_08.md), linhas 145–154, alertam contra concluir proteção global enquanto existirem rotas públicas alternativas.

O critério original não acrescenta “deploy em produção” como ensaio obrigatório da HML. Portanto, os resultados podem fundamentar **conclusão técnica da versão/release homologada**, se a fronteira completa passar, com implantação/corte de cópias de produção explicitamente separados. Não transformar essa conclusão em alegação de proteção global do LMS atualmente publicado nem exigir alteração de produção nesta rodada.

| Tarefa | Situação fundamentada agora | Condição para recomendar encerramento |
|---|---|---|
| C0-09 | Concluída por aceite declarado do responsável, preservadas as ressalvas | Não reabrir por testes C0-01/C0-02 não executados |
| C0-01 | Aguarda evidência dos negativos na HML; positivo reaproveitado do operador | Negativos obrigatórios passam com erro claro e preservação da versão válida; registrar limites/H11 sem fingir execução |
| C0-02 | Aguarda provas de fronteira/compatibilidade no destino real | Ensaios obrigatórios passam; identificar release e escopo HML, separando a produção legada |

Esta análise não aprova testes ainda não executados, não altera status oficial em planilha e não substitui o relatório final com resultados reais da rotina consolidada.
