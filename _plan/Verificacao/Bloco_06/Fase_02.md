# Verificação · Bloco 06 · Fase 02

Veredito: APROVADO COM RESSALVAS
Contagem: OK 14 · FALHA 0 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 0

Os 6 critérios de aceite passam, com o critério 2 na redação atual (52 trilhas). Esta verificação substitui a anterior (REPROVADO).

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | C1: 8 áreas, 56 perfis, 54 trilhas, 22 ferramentas, 336 trilha-curso, 205 trilha-perfil, 20 `demo-*` | OK | consulta `mode=ro` em `.venv-c001/local-dev.db`: 8, 56, 54, 22, 336, 205; 123 cursos (20 `demo-*`), 110 curso-ferramenta; `integrity_check` ok, `foreign_key_check` vazio |
| 2 | Conteúdo do banco igual aos JSONs | OK | comparação independente do script (nomes, área, posição, título, duração, status, vínculos): 0 faltando e 0 sobrando |
| 3 | C2: `area_id` em todos; filtros com 8 áreas e perfis; `/tracks` com 52 e `area` | OK | nulos: 0 e 0; API (cópia do banco, login pela tela): `/catalog/filters` 200 com 8 áreas e 56 perfis; `/tracks` 200 com 52, todas com `area`, sem `C4` e `E4` |
| 4 | C3: repetir não cria nem muda | OK | prévia e dois `--apply` em cópia: criar=0 e atualizar=0 nas 8 entidades |
| 5 | C3: recusa banco que não é SQLite local | OK | `postgresql://`, `mysql://` e `sqlite://host` em `DATABASE_URL`: "Carga recusada", rc=1, sem traceback; `load_catalog_json_local.py:27-28,61-68` |
| 6 | C4: backup antes da escrita; `git status` sem `.db`, `.bak` ou `.json` | OK | backup (16:29) com 0 áreas e sem `tracks.area_id`, banco gravado às 22:02; única linha mudada desde o backup é `catalog_state`; `git status` só com `_plan/`, script e teste |
| 7 | C5: suíte inteira; `models.py`, `c1_importer.py` e rotas intactos | OK | `Ran 326 tests ... OK`; testes da carga: 13 OK; `git diff --stat` desses caminhos, `src`, `public` e `*.json` vazio |
| 8 | C6: Retorno com contagens, exclusões e lista visual | OK | seções "Contagens", "Fora da carga" e "Conferência visual do dono" |
| 9 | `claude-code` grava `Claude Code`, inclusive sobre `Claude` | OK | `load_catalog_json_local.py:51,126`; 2 testes; banco com `Claude Code` |
| 10 | Navegador, Cursos: 123 cartões em 16 páginas; Jurídica 42 em 6 | OK | Edge sem janela sobre o front `localhost:5173`, API na 8010 com cópia do banco: números iguais; filtro Área com 8 áreas, Perfil com 56 em 8 grupos |
| 11 | Navegador, Trilhas: 52 cartões em 7 páginas; Jurídica 6 | OK | mesma execução: 52 em 7 páginas; 6 em 1 página; sem erro de JavaScript |
| 12 | Lista visual: demos nas páginas 1 a 3; "Revisão Claude Desktop..." na página 7 sem selo; "Outros cursos" só demo | OK | demos por página 8, 8, 4; cartão na página 7 sem "em breve"; captura do Início com 6 demos "0h" |
| 13 | Desvio: `migrate_c1_02.py` recusa o banco | OK | em cópia do banco atual: "Esquema C1 incompatível: learning_profiles", rc=1; sem tabela `c1_*` no banco |
| 14 | Cartões reais sem capa nem descrição; documentação do código tocado | OK | 103 cursos com 0 `thumbnail_url` e 0 `short_description`; docstrings e comentários no script e no teste |
| 15 | Backup idêntico ao banco imediatamente antes da escrita | NÃO VERIFICÁVEL | o estado anterior já não existe |
| 16 | Login com conta real na API do dono (porta 8000) | NÃO VERIFICÁVEL | sem senha; só conferido que `/tracks`, `/catalog/filters` e `/courses/public` respondem 401 sem sessão |

## Falhas e lacunas
- Nenhuma falha em critério de aceite.
- Ressalva: a premissa "Ordem no banco local" pede `migrate_c1_02.py`; ele não foi aplicado porque recusa o banco (item 13). O Retorno declara. Tratar antes de qualquer fase de esquema ou VPS.
- Ressalva: `--database` aceita qualquer arquivo SQLite; não rodar este script na VPS.

## Não verificado
- Itens 15 e 16.
- Produção: não consultada (fora da fase).
