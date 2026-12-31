# Verificação · Bloco 29 · Fase 02

Veredito: APROVADO COM RESSALVAS
Contagem: OK 19 · FALHA 0 · NÃO VERIFICÁVEL 1 · NÃO PEDIDO 0

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério: banco sem `enrollments.source`, log da partida e comando citam a coluna e `migrate_add_enrollment_source.py` | OK | cópia do banco local: `check_schema.py` e `uvicorn --port 8791` → `migrate_add_enrollment_source.py: falta enrollments.source` (mais as 3 tabelas de e-mail); comando `exit=1`, `GET /` 200 |
| 2 | Critério: banco em dia, comando sai com zero e a partida não avisa | OK | mesma cópia após as 2 migrações: `Banco em dia`, `exit=0`; log do uvicorn sem `WARNING` |
| 3 | Critério: a verificação não altera o banco (teste) | OK | `backend/tests/test_check_schema.py:175` passou; `sha256sum` da cópia igual antes e depois da partida, `cmp` com o original após o comando; `check_schema.py:148` (`mode=ro`) |
| 4 | Critério: testes, lint e build passam | OK | backend 1000 OK (`.venv-c001` e `python3` do sistema); `node --test` 740/740; `npm run lint` 0 erros, 4 avisos; `vite build` ok (em pasta temporária), com `api.iaclube.help` e sem `127.0.0.1:8000` |
| 5 | Verificação em módulo próprio, chamada na partida | OK | `backend/check_schema.py`; `backend/main.py:38-45` (`lifespan`) |
| 6 | Comando só de leitura, código de saída diferente de zero quando falta algo | OK | `backend/check_schema.py:192-203` (0/1/2); banco ausente não é criado e banco vazio segue com 0 byte (testes) |
| 7 | README (Linux e Windows): rodar o comando e o que fazer se faltar migração | OK | `README.md:43`, `:49-65`, `:148`, `:154-165`; passos Linux rodados em árvore descartável → `exit=0` |
| 8 | A API sobe mesmo com banco desatualizado ou ilegível | OK | `check_schema.py:180-189`; `test_unreadable_database_...` passou; partida real sobre cópia desatualizada → 200 |
| 9 | Não roda migração nem cria tabela | OK | `check_schema.py:99-113` só inspeciona; cópia inalterada após a partida |
| 10 | Nenhum nome de tabela ou coluna em resposta HTTP | OK | diff de `main.py` não mexe em rota nem em resposta; o aviso vai só para o logger `uvicorn.error` |
| 11 | `MIGRATIONS`: cada script cria o que a lista diz | OK | script próprio: para cada uma das 31 entradas, banco completo menos os itens dela, roda o script, `find_missing` vazio → 31/31 |
| 12 | O comando diz a ordem de rodar | OK | bancos criados com `models.py` de cada commit de 16/12 em diante, scripts rodados na ordem impressa → todos terminam em dia; bancos mais antigos: ver lacuna 1 |
| 13 | Cobertura: completo, sem coluna, sem tabela, vazio (10 testes) | OK | `python -m unittest tests.test_check_schema -v` → `Ran 10 tests ... OK` |
| 14 | Pendência: `migrate_c1_02.py` recusa banco anterior à C1-02 (`Tabela legada ausente: track_visits`) | OK | reproduzido com os modelos de 31/07 a 09/12 (ver lacuna 1) |
| 15 | Limite: não confere tipos, índices nem chaves; `many_areas` não é detectada | OK | `check_schema.py:99-113` só compara nomes; script fora de `MIGRATIONS` |
| 16 | README: cinco migrações ignoram `DATABASE_URL`; nove usam o `DATABASE_URL` sem argumentos | OK | `sqlite3.connect("scorm_monitor.db")` nas cinco; as nove rodaram sem argumentos sobre banco temporário |
| 17 | CRLF de `main.py` preservado | OK | 91 linhas, 91 CRLF; `git diff --stat` 11 linhas |
| 18 | O banco local do dono não foi tocado | OK | modificação em 31/12 07:47, antes dos arquivos da fase (14:15); segue sem `enrollments.source`; `sha256sum` igual antes e depois desta verificação |
| 19 | Documentação de código e escopo | OK | cabeçalhos e docstrings em `check_schema.py` e no `lifespan`; classe e métodos de teste sem docstring, como no resto da suíte; só `backend/` e `README.md` mudaram |
| 20 | README: passos PowerShell (Windows) funcionam | NÃO VERIFICÁVEL | não há PowerShell nesta máquina (o relatório também diz que não testou) |

## Falhas e lacunas
- Sem falha nos critérios de aceite.
- Lacuna 1 (defeito anterior, em migração, fora do escopo): em banco criado com os modelos de 31/07 a 09/12, não há ordem que funcione, não só a impressa: `migrate_c1_02.py` exige `track_visits`, e `migrate_add_track_visits.py` exige `tracks`, que só a C1-02 cria. Seis scripts da lista são recusados. O comando e o README mandam rodar na ordem sem avisar. Não afeta o banco local atual do dono.
- Lacuna 2: `README.md:65` manda copiar o banco para `backend/scorm_monitor.db` e não avisa que isso sobrescreve um arquivo com esse nome, se houver (neste computador não há).
- O banco local do dono continua desatualizado: o Início segue em 500 até rodar `migrate_add_enrollment_source.py` e `migrate_add_email_rules.py` (na cópia, as duas resolveram).

## Não verificado
- Passos PowerShell do README: sem PowerShell nesta máquina.
