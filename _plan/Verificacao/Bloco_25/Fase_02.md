# Verificação · Bloco 25 · Fase 02

Veredito: APROVADO
Contagem: OK 14 · FALHA 0 · NÃO VERIFICÁVEL 0 · NÃO PEDIDO 0

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: na jornada, concluído acessado por último vai depois dos não concluídos, com 100% | OK | `Journey.jsx:175`; `journeyScreen.test.mjs` passa e falha no código antigo; no Chrome, aba Cursos: os dois com `100%` fecham a página 2 |
| 2 | Critério 2: no Início, o destaque é um não concluído quando houver | OK | `homeCourses.js:95-98`; `homeCourses.test.mjs` passa e falha no código antigo; no Chrome, com M1 (mais recente) e M2 concluídos, destaque M3 |
| 3 | Critério 3: aba Trilhas sem trilhas mostra o texto próprio | OK | `journey.js:13-17,204-207`; `journeyScreen.test.mjs` (3 cursos, 0 trilhas); no Chrome, `?empty=1` mostra os três textos pedidos, um por aba |
| 4 | Critério 4: testes, lint e build passam | OK | `node --test tests/frontend/*.test.mjs` → 722 pass, 0 fail; `npm run lint` → 0 erros, 4 avisos; `vite build` (saída fora do repositório) → ok |
| 5 | `completedLast` é pura, estável e não altera a entrada | OK | `journey.js:81-83`; teste em `journey.test.mjs` |
| 6 | Ordem aplicada antes do corte no limite, nas duas homes, sem mexer em `Dashboard.jsx` | OK | `homeCourses.js:96-97`; `Dashboard.jsx:853-855` alimenta as duas (`:1564`, `:1584`); `mergeCovers` mantém a ordem |
| 7 | Trilhas, "Outros cursos" e catálogo não mudam de ordem | OK | `git diff -- src/`: só a fila de cursos da jornada, `buildLatestAccess` e o texto de vazio |
| 8 | "Continue de onde parou" e contadores iguais | OK | `journey.js:189-195` filtra só os em andamento; teste confere destaque e números; no Chrome, o painel mostra o item em andamento |
| 9 | Escopo respeitado (backend e CSS intactos nesta fase) | OK | `git diff -- src/`: 3 arquivos permitidos; as mudanças em `backend/` são da Fase 01 (ver o veredito dela) |
| 10 | Testes de navegador atualizados para a nova ordem | OK | 4 arquivos; o diff só troca a ordem esperada (M2 e "Curso dois" estão concluídos nas fixtures); os 4 passam |
| 11 | Antes da mudança: 716 testes e 4 avisos de lint | OK | cópia do HEAD: 716 pass; 0 erros, 4 avisos |
| 12 | 19 testes de navegador das fixtures citadas, mais `journeyComponents` e `appHistory`, passam | OK | Chrome, Vite próprio na 5214 (encerrado): 35 de 37 `*.browser.mjs` passam, incluídos esses 21 |
| 13 | `dist/` gerado desta árvore, apontando para a API pública | OK | build próprio gera os mesmos nomes com hash de `dist/assets/`; `api.iaclube.help` presente, `127.0.0.1:8000` ausente |
| 14 | Documentação de código | OK | docstrings de `completedLast`, `journeyEmptyMessage` e `buildLatestAccess` batem com o código; nenhum público novo sem docstring |

## Falhas e lacunas
- Nenhuma falha.
- Documentação defasada, sem efeito no comportamento: `src/utils/homeCourses.js:114` (`splitFeatured`: "o mais recente primeiro"), arquivo que estava no escopo e que o Retorno não cita. O mesmo ocorre em `HomeIAClube.jsx:45` e `HomeEvento.jsx:31`, fora do escopo e já citados no Retorno.
- Observação (o Retorno já diz): com texto na busca, a relevância manda e um concluído pode aparecer antes de um não concluído.

## Não verificado
- Edge: não há neste Linux. Os testes de navegador rodaram no Chrome, trocando só o canal por um atalho fora do repositório.
- `scormGateway.browser.mjs` e `scormIsolation.browser.mjs` falharam por pedirem argumento ou configuração própria, que não foram dados; não cobrem o que a fase mudou.
