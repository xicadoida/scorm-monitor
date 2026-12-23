# Verificação · Bloco 09 · Fase 06

Veredito: APROVADO
Contagem: OK 13 · FALHA 0 · NÃO VERIFICÁVEL 0 · NÃO PEDIDO 1

Além da suíte do repositório: script próprio, fora do repositório, com `uvicorn` real na porta 8766 (encerrado ao fim) sobre uma cópia de `.venv-c001/local-dev.db` (apagada ao fim), com alunos sintéticos. O banco original e os servidores que já estavam no ar (8000 e 5173) não foram usados. Python 3.14.10 do `.venv-c001`.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: a migração roda duas vezes num SQLite sem erro | OK | linha de comando três vezes na cópia: saída 0, `["track_visits"]` e depois `[]` duas vezes; `test_last_track.py:265` |
| 2 | Critério 2: A, B e A devolvem A, B e A | OK | servidor real: `TE6`, `T5`, `TE6`; repetir a visita não cria linha (2 linhas por aluno); `tracks.py:284-292` |
| 3 | Critério 3: estudo sem visita aparece; sem nada e evento dão `{track: null}` | OK | servidor real: aluno novo `{"track": null}`; só com sessão, apareceu a trilha do curso; evento em `test_last_track.py:219` (`tracks.py:319-320`) |
| 4 | Critério 4: 403, 401 e 404 | OK | servidor real: outro aluno 403, admin 200, sem token 401 (GET e POST), trilha inexistente 404; inativa em `test_last_track.py:232` |
| 5 | Critério 5: suíte do backend | OK | `python -m unittest discover -s tests -v`: `Ran 365 tests in 242.235s`, `OK`, saída 0 |
| 6 | Tabela `track_visits`, única por aluno e trilha; migração igual ao modelo | OK | `models.py:163-173` (chave primária composta); `test_last_track.py:273` compara colunas e FK |
| 7 | Contrato de `last-track`: chaves, cursos na ordem da trilha e só os contáveis, `completed` por `passed`, data com "Z" | OK | chaves conferidas no servidor real; títulos e ordem iguais aos de `GET /tracks/{code}`; `tracks.py:355-394`; `test_last_track.py:158` (inativo, arquivado e de evento ficam fora) |
| 8 | Data é a maior entre visita e estudo; desempate por visita mais recente e, sem visita, menor código | OK | curso em T4, T5, T6 e TE2: sem visita deu `T4`; após visitar `TE2` e estudar depois, deu `TE2`; `tracks.py:366-378` |
| 9 | Upsert num comando só aguenta chamadas simultâneas | OK | 60 visitas em 12 threads: 60 respostas 200 |
| 10 | `GET /tracks` e `GET /tracks/{code}` não mudaram de formato nem de regra | OK | versão do `HEAD` contra a atual, mesmo banco: lista igual (52 trilhas) e 52 de 52 fichas iguais |
| 11 | Escopo: `src/` intocado, só os arquivos permitidos no código | OK | `git status`: `models.py`, `routes/tracks.py`, `migrate_add_track_visits.py`, `test_last_track.py`; nada em `src/` |
| 12 | 11 testes novos (7 das rotas, 4 da migração) | OK | `test_last_track.py:145-232` e `:265-292`, todos na suíte que passou |
| 13 | Documentação do que foi tocado | OK | docstrings em `TrackVisit`, nas duas rotas e na migração; cabeçalho de módulo atualizado; classes e métodos de teste sem docstring, como nos testes vizinhos |
| 14 | Filtro repetido virou a constante `COUNTABLE_COURSE`, usada também nas rotas antigas | NÃO PEDIDO | `tracks.py:34-38,84,211`; declarado no retorno e sem efeito no resultado (item 10) |

## Falhas e lacunas
- Nenhuma falha.
- Para a Fase 08: o banco local de testes ainda não tem `track_visits`; sem rodar a migração (com backup), as duas rotas novas falham nele. O retorno já avisa. Nada chama as rotas hoje.
- Há mudanças em `_plan/` (Bloco 06, 10, 15, índice, fila e dúvidas) que o retorno não cita; são documentos de planejamento, sem relação com o código desta fase, e não foram avaliadas.

## Não verificado
- Nada dentro do checklist. A tela ainda não usa as rotas (Fase 08). VPS: ver Bloco X.
