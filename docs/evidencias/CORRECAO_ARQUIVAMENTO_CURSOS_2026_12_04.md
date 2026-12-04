# Cursos arquivados, mensagem de exclusão e novo cadastro

04/12/2026. Complemento ao [diagnóstico do Claude For Legal](CORRECAO_CURSO_CLAUDE_LEGAL_2026_12_04.md). Não houve deploy, commit, push, exclusão física ou alteração de dados em produção.

## Evidências e causa da confusão

O usuário publicou o build anterior e continuou recebendo “Curso não encontrado”, com o registro visível ao administrador. A leitura pública confirmou o JS `index-DJgSMTmF.js` publicado. O catálogo ativo retornou 100 cursos; **Claude For Legal - Hands On não constava mais**, enquanto Essentials continuava listado. Isso é compatível com o arquivamento já realizado; não se consultou o DTO administrativo ou banco real para afirmar o valor exato do registro.

O código explica o comportamento: `/courses` lista ativos e arquivados; DELETE tratava um curso existente com `active=False` como inexistente. Repetir o arquivamento reproduzia a mensagem. A interface ainda chamava essa operação de exclusão irreversível e listava arquivados normalmente.

O **título não é único**. `Course.course_code` é a chave única, e `publish_course` não aceita cadastro novo com código já reservado, inclusive por curso arquivado. A pasta FTP também tem guarda contra sobrescrita. Não se deve apagar histórico ou renomear identificadores para liberar um novo upload. O mesmo título pode ser usado com um código novo.

## Alterações

### Backend — `backend/routes/courses.py`

- DELETE de curso já arquivado retorna `success=true`, `already_archived=true` e mensagem explícita, sem alterar data de arquivamento ou histórico.
- Curso realmente inexistente continua retornando insucesso. A proteção de autenticação, administrador e journal permanece.
- PUT permite reativação **explícita** com `active=true`, antes impedida pela guarda genérica. Evento inativo continua impedindo reativação; regras de vínculos e edição de metadados são preservadas.
- Sem exclusão física, operação FTP, mudança em código/ID, schema ou dependências.

### Frontend — `src/pages/AdminPage.jsx`

- Lista de cursos mostra ativos por padrão; **Mostrar arquivados** permite consultar o histórico.
- Ação passa a chamar **Arquivar**, com confirmação e mensagem coerentes. Em curso inativo, aparece **Já arquivado**, desabilitado.
- PUT/DELETE verificam HTTP e resultado JSON; erro não é apresentado como sucesso e não fecha a edição.
- Novo cadastro explica que o título pode se repetir; **Gerar novo código** sugere um identificador disponível, considerando também os arquivados e o limite de 100 caracteres.
- Validação local orienta sobre códigos inválidos/reservados; não substitui as guardas de publicação no servidor.
- A codificação de identificadores da etapa anterior permanece, sem `trim` de dados legados.

## Verificação

Python 3.12.14, Node 24.22.1 e Vite 8.4.1; bancos, usuários, arquivos e servidor de teste fictícios/locais.

| Verificação atual | Resultado |
| --- | --- |
| `test_course_code_identity`, `test_integrity_c006`, `test_authorization_c007`, `test_scorm_api` | **38 testes aprovados**, zero falhas/erros/ignorados. Inclui oito específicos de identidade, arquivamento repetido, timestamp, reativação e autorização. [Log](curso-claude-legal-2026-12-04/arquivamento/backend.txt). |
| `courseCode.browser.mjs` | **8 cenários aprovados**: identidade nas operações anteriores, filtro de arquivados, histórico preservado e geração de código novo para título repetido. [Log](curso-claude-legal-2026-12-04/arquivamento/browser.txt). |
| Build de produção | Aprovado; API `https://api.iaclube.help` conferida, sem fallback `127.0.0.1:8000`. JS **`index-Dy4DryYN.js`**, CSS `index-DfoPoimW.css`, `dist/index.html`. [Verificação](curso-claude-legal-2026-12-04/arquivamento/build-verificado.json). |
| Lint | Mantém problemas anteriores; não se declara lint global aprovado. [Resultado](curso-claude-legal-2026-12-04/arquivamento/lint.json). |

Os 38 testes são a regressão relacionada a esta etapa, não uma execução integral de todo o backend. As tentativas gerais e limitações da etapa anterior continuam registradas no diagnóstico original.

## O que publicar

**Agora são necessários os dois ambientes**:

1. **VPS:** atualizar `backend/routes/courses.py` e reiniciar o serviço da API conforme a operação existente. Não há migração nova nem necessidade de reiniciar o VPS inteiro.
2. **Hostinger:** enviar os novos arquivos de `dist/assets/`, depois `dist/index.html`, preservando SCORM e `.htaccess`; recarregar com Ctrl+F5.

Depois, o arquivado deixa de aparecer na lista administrativa padrão. Para cadastrar novamente o conteúdo, manter o título desejado e usar **Gerar novo código**; o identificador histórico permanece reservado. Este reparo não comprova nem altera os arquivos SCORM do curso antigo.
