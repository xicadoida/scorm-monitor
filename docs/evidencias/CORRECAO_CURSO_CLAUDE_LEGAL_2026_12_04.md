# Claude For Legal — código legado com espaço final

**Complemento posterior de 04/12:** a correção de arquivamento e da lista administrativa acrescentou mudanças no backend. Consultar [CORRECAO_ARQUIVAMENTO_CURSOS_2026_12_04.md](CORRECAO_ARQUIVAMENTO_CURSOS_2026_12_04.md) para a publicação atual nos dois ambientes. A orientação de publicação somente frontend abaixo registra a primeira etapa.

Referência: 04/12/2026; base `main/58c6244`. O operador informou curso ativo, código visível `curso_ClaudeForLegalHO`, conteúdo que nunca abriu e mensagem **“Curso não encontrado.”** ao excluir. Os arquivos locais de retomada anteriores foram preservados.

## Diagnóstico sustentado pelas evidências

A consulta pública `GET https://api.iaclube.help/catalog` devolveu para **Claude For Legal - Hands On** a URL:

```text
https://lms.iaclube.help/curso_ClaudeForLegalHO%20
```

`%20` é um espaço ao final, invisível na apresentação normal do código. [Registro da consulta](curso-claude-legal-2026-12-04/catalogo-publico.json).

O frontend interpolava códigos sem codificação nas URLs de exclusão/edição/matrícula/progresso. O parser de URL remove espaços brutos ao final da URL, antes da chamada HTTP. Exemplo reproduzido com Node 24.22.1 e em navegador:

```text
Identificador literal: "curso_ClaudeForLegalHO "
URL construída sem codificação: /courses/curso_ClaudeForLegalHO
URL correta:                   /courses/curso_ClaudeForLegalHO%20
```

Assim, a API pode procurar um código diferente do cadastrado e retornar exatamente a mensagem relatada. A mesma perda de identidade afeta a matrícula pelo Dashboard e a consulta de progresso. Isso fornece uma explicação reprodutível para a combinação de sintomas, sem tratar o curso ativo como arquivado.

**Limite de confirmação:** não foram obtidos o DTO administrativo bruto, a requisição DELETE real ou acesso ao banco de produção. O catálogo usa `catalog_url` quando preenchido e, caso contrário, gera a URL a partir de `course_code`. Portanto, a URL pública comprova o espaço no link, mas não identifica sozinha qual desses campos o contém. A reprodução com código legado e o reparo de transporte são comprovados; o estado exato do registro real não foi alterado nem consultado por credenciais administrativas.

## Correção aplicada

Uso de `encodeURIComponent` em cada segmento de identificação:

- `src/pages/AdminPage.jsx`: exclusão, ativação/desativação e edição de curso.
- `src/pages/Dashboard.jsx`: matrícula e progresso.
- `src/App.jsx`: carregamento de progresso e identificação do aluno na matrícula automática; o curso do deep link já era codificado.

O servidor continua recebendo o código literal correto depois de decodificar a URL. **Não se aplica `trim()` ao registro e não se renomeiam curso, pasta, matrículas ou sessões.** Um código sem espaço pode pertencer a outro registro; o teste usa esse registro de controle para prevenir alteração no curso errado.

Não houve alteração nas regras de autenticação/autorização, código de produção Python, migração, FTP ou ZIP. No backend atual, DELETE é **arquivamento**: retira acesso público e preserva histórico; o registro pode continuar visível como inativo no painel administrativo.

## Verificações

- Dependências frontend reinstaladas com `npm ci --no-audit --no-fund`, respeitando o lockfile da atualização recebida. O ambiente ainda tinha Vite 8.2.2, enquanto o lockfile exige 8.4.1. `package.json` e `package-lock.json` não foram alterados.
- `backend/tests/test_course_code_identity.py`: quatro testes em SQLite na memória, com tokens e contas fictícias. Comprovam seleção exata, arquivamento preservando ID/matrícula/sessão, matrícula idempotente e guardas 401/403.
- `tests/frontend/courseCode.browser.mjs` e fixture: cinco cenários de navegador para DELETE, edição, desativação, matrícula e progresso. A API fictícia normaliza a URL com o parser do navegador antes de resolver o identificador e verifica o registro de controle.
- **Código anterior:** o mesmo teste foi executado contra cópia isolada dos componentes de `HEAD`, sem modificar os fontes de trabalho. Falhou como esperado ao receber `curso_ClaudeForLegalHO` em vez de `curso_ClaudeForLegalHO `. [Falha esperada](curso-claude-legal-2026-12-04/baseline-falha-esperada.txt).
- **Código corrigido:** cinco cenários aprovados, sem erros JavaScript ou requisições externas. [Log](curso-claude-legal-2026-12-04/browser-course-code.txt).

Comandos principais:

```powershell
# backend/, usando variáveis de teste e SQLite isolado:
../.venv-c001/Scripts/python.exe -m unittest discover -s tests -p test_course_code_identity.py -v
# raiz; Playwright Core e Edge já instalados, servidor apenas em loopback:
node tests/frontend/courseCode.browser.mjs CAMINHO/playwright-core/index.mjs http://127.0.0.1:5175
# regressão existente, com ambiente sintético e bloqueio de rede externa Python:
.venv-c001/Scripts/python.exe tools/run_regressions.py --quality --playwright-core CAMINHO/playwright-core/index.mjs --output-dir DIRETORIO_NOVO
```

Os ensaios não excluíram ou matricularam pessoas em produção. As consultas remotas foram somente leituras públicas, sem autenticação. A consulta a um manifesto no caminho convencional sem espaço retornou 404; como não é o `scorm_path` real obtido do registro, isso **não comprova ausência ou corrupção do pacote**.

### Regressão geral: resultados e limitações

O runner existente também foi executado, preservando as saídas das tentativas. **Não houve execução única da suíte inteira com todos os testes aprovados.** [Resumo estruturado](curso-claude-legal-2026-12-04/resumo-validacao.json).

| Verificação | Resultado |
| --- | --- |
| Primeira execução backend | 134 casos: 132 aprovados, 1 falha e 1 erro, zero ignorados. Os dois problemas ficaram em C0-09: comparação do caminho do banco e inicialização da API local. [Log](curso-claude-legal-2026-12-04/regressao/backend.txt). |
| Segunda execução backend | 134 casos: 129 aprovados e 5 falhas, zero erros/ignorados. O diretório temporário escolhido para este ensaio estava dentro do checkout; os cinco casos C0-09 foram corretamente recusados pela guarda que exige raiz fora dos fontes. [Log](curso-claude-legal-2026-12-04/regressao-validada/backend.txt). |
| Reexecução dos cinco C0-09 | Usando TEMP/TMP canônicos fora do checkout, **5 aprovados**, zero falhas/erros/ignorados, 12,031 s. Não houve mudança nos testes ou no código C0-09. [Log](curso-claude-legal-2026-12-04/c009-caminho-canonico.txt). |
| Testes backend novos da identidade | **4 aprovados** em ambas as execuções gerais; seleção exata, histórico e autorização preservados. |
| Testes unitários frontend existentes | **4 aprovados**, sem falhas/ignorados. |
| Novo teste de navegador do curso | **5 cenários aprovados**, separadamente, com servidor estático local. |
| Navegador do runner geral | Preparação do Vite falhou; os seis cenários gerais de login não foram executados nessas tentativas. Isso não é apresentado como aprovação de login. |
| Lint | **16 erros e 11 avisos existentes**. As regras/contagens dos três arquivos de produção alterados são idênticas às de `HEAD`; os arquivos novos de teste não acrescentam erro. [Comparação](curso-claude-legal-2026-12-04/lint-comparacao.json). |
| Build de produção | **Aprovado**, API `https://api.iaclube.help` conferida e `127.0.0.1:8000` ausente. JS `index-DJgSMTmF.js`, CSS `index-DfoPoimW.css` e `dist/index.html`. |

O resultado combinado por módulo mostra os testes relevantes aprovados, mas não substitui o registro das tentativas gerais reprovadas. Nenhuma falha foi ocultada nem foi removido teste para obter aprovação. Não foram implementadas correções de ambiente ou de homologação neste reparo do curso.

## Publicação e verificação operacional

A correção de runtime é exclusivamente frontend: gerar build com `.env.production` apontando para `https://api.iaclube.help`, enviar `dist/assets/` e depois `dist/index.html` manualmente à Hostinger e recarregar a página. Os testes Python novos não exigem deploy da API. Esta afirmação se refere a esta correção, sem presumir o estado de outras alterações previamente recebidas na main.

Depois da publicação, conferir que a requisição do curso usa `%20` quando esse espaço estiver no DTO administrativo e repetir a ação desejada. Se a abertura continuar vazia, verificar o `scorm_path` real e o pacote/launcher correspondente. A codificação correta não cria arquivos SCORM ausentes nem corrige o conteúdo do ZIP.

Não houve deploy, alteração do banco real, exclusão real de curso, commit ou push nesta execução.
