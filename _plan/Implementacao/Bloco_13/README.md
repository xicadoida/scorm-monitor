# Bloco 13 · Contratos de dados do catálogo: formato único de JSON, exportação e rotas por item

**Objetivo:** os três arquivos `areas.json`, `trails.json` e `courses_merge.json` (raiz do repositório) passam a ser a **referência da estrutura** do catálogo. A API deve devolver os dados nesse mesmo estilo de JSON, e deve ter rotas para ler **cada item sozinho** e para **exportar** a lista completa, de forma rápida e previsível.

Origem: pedido do dono em 23/12/2026. Um bloco menor que os outros, mas importante: os Blocos 08, 10 e 11 consomem esses dados, e quanto mais cedo o contrato existir, menos cartão e menos rota serão refeitos.

## O que existe hoje (conferido no código em 23/12/2026)
- Cursos: `GET /courses` (admin), `GET /courses/public`; **não há** rota de um curso só.
- Trilhas: `GET /tracks` e `GET /tracks/{code}` (padrão "lista + um item" já adotado).
- Catálogo: `GET /catalog`, `GET /catalog/last-update`, `GET /catalog/filters` e `GET /environments`; **não há** rota de áreas.
- Chaves nos JSONs: áreas por `slug`, trilhas por `code`, cursos por `slug`.

## Fronteira com o Bloco 06
- **Bloco 06 = entrada:** JSON → banco (diagnóstico, carga, esquema, importador, tela de importação do admin).
- **Bloco 13 = saída:** banco → API e exportação, no formato do contrato.
As duas pontas usam o **mesmo contrato**, por isso o documento de contrato da Fase 01 vale para os dois blocos.

## Fases
1. **Fase 01 (só documento):** proposta do contrato (`docs/CONTRATO_DADOS_CATALOGO.md`), comparando os JSONs com as respostas atuais da API, com perguntas ao dono.
2. **Fase 02 (backend):** migração pequena (ordem do percurso do perfil e ferramenta sem `slug`), rotas por item, rota de áreas e exportação, conforme o contrato aprovado.

## Regras
- **Compatível, não quebra:** as respostas atuais usadas pelo site continuam como estão; o que for novo entra ao lado (rotas novas ou campos acrescentados). Mudança que quebre o site exige fase própria e aprovação do dono.
- Os valores dos JSONs podem estar defasados; só a **estrutura** vale como referência.
- Itens que só valem como exemplo e a triagem (`Bloco_triagem_limpeza`): ver `Bloco_triagem_limpeza/triagem.csv` (T01 a T04).
