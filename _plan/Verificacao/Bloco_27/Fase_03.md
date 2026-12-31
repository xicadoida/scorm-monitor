# Verificação · Bloco 27 · Fase 03

Veredito: APROVADO COM RESSALVAS
Contagem: OK 23 · FALHA 0 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 0

Os 5 critérios passam e as duas falhas da rodada anterior foram corrigidas. Ressalvas: Edge e os leitores de e-mail (Gmail, Outlook, celular) não puderam ser testados.

Segunda verificação, depois do retrabalho. Linux; Google Chrome, com cópias dos `*.browser.mjs` (só o canal `msedge` trocado por `chrome`) e Vite próprio nas portas 5271 e 5272, encerrados. Backend rodado sem rede externa (`unshare -rn`). "Cópia" abaixo é uma cópia do projeto fora do repositório com as correções desfeitas. `git status`, `local-dev.db` e `dist/index.html` iguais antes e depois das execuções.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: uma linha para cada ressalva dos blocos da onda, com `Situação` | OK | cruzei Retorno e Verificacao do Bloco 21 (04, 03) e do Bloco 23 (22 a 12) com o CSV: as pendências e ressalvas têm linha; 93 linhas da onda, todas com `Situação` válida |
| 2 | Critério 2: `corrigida` e `já resolvida` com arquivo, teste ou comando | OK | 24 linhas, nenhuma sem `Evidência`; as três reprovadas antes (`ressalvas.csv:168`, `:176`, `:194`) agora citam teste, arquivo ou leitura do banco |
| 3 | Critério 3: `precisa de você` com recomendação em uma frase | OK | 33 linhas, lidas por script: nenhuma vazia, nenhuma com mais de uma frase |
| 4 | Critério 4: testes do backend e do frontend, lint e build | OK | backend `Ran 979 tests ... OK`; `node --test tests/frontend/*.test.mjs` 736/736; `npm run lint` 0 erros, 4 avisos; `vite build` fora do repositório ok, com `api.iaclube.help` e sem `127.0.0.1:8000` |
| 5 | Critério 5: nada fora do escopo; nenhuma correção sem ressalva | OK | mudanças da onda só em `src/`, `backend/`, `tests/`, `docs/`, o CSV e o Retorno; cada uma casa com uma linha (143, 167/168, 173, 183, 185, 197, 201, 215, 224 a 226, 233); os outros trechos do diff nesses arquivos são das ondas 1 e 2 (linhas 28 e 102) |
| 6 | CSV: 93 linhas na onda (13, 11, 33, 29 e 7), 7 colunas, BOM | OK | `csv.reader` deu as mesmas contagens; 233 linhas no total; bytes `ef bb bf` |
| 7 | Cartão do e-mail e logo encolhem; Outlook segue com 600 px | OK | `backend/email_templates.py:248,275-300`; HTML de `render` (IAClube e evento) no Chrome em 237, 362, 526, 606 e 900 px: sem sobra lateral, cartão de 213 a 600 px |
| 8 | Duas primeiras gravações simultâneas da regra não dão 500 | OK | `backend/routes/email_rules.py:159-178`; teste passa |
| 9 | Código de evento repetido recusado com letra acentuada | OK | `backend/routes/events.py:113-119`; teste passa |
| 10 | `PATCH` em trilha arquivada dá 404; jornada tem teste com arquivada | OK | `backend/routes/tracks.py:581`; testes passam; o da jornada falhou na cópia sem o filtro `archived_at` de `listable_track_filters` |
| 11 | O balão da dica fica dentro da janela | OK | `src/components/InfoHint.jsx:40-48`; `adminEventos.browser.mjs` passa; sonda em `+ Nova trilha` em 1280, 1024, 500 e 375 px sem corte |
| 12 | O arquivo escolhido volta ao campo depois de desistir do lote | OK | `src/components/admin/NewCourseWindow.jsx:111-116,185`; `courseCode.browser.mjs` passa; sonda: trocar e esvaziar o arquivo e `Limpar` seguem valendo |
| 13 | `Gerar código` não repete o código recusado | OK | `TrackFormWindow.jsx:88-89,115,172`, texto igual ao de `routes/tracks.py:55`; `adminTrilhas.browser.mjs` passa |
| 14 | Reativar curso relê o Início; CRLF mantido | OK | `src/pages/AdminPage.jsx:369-370`; `courseCode.browser.mjs` passa; 872 de 872 linhas em CRLF |
| 15 | Comentário de `courseFiles` e contrato do catálogo | OK | `src/utils/roles.js:22`; `docs/CONTRATO_DADOS_CATALOGO.md`, seção 2.2; colunas presentes no banco local |
| 16 | A recusa do importador cita `migrate_add_track_editing.py` | OK | `backend/import_catalog_json.py:596-597`; `docs/IMPORTACAO_CATALOGO.md:7`; teste passa |
| 17 | Cada correção de comportamento tem teste que falha sem ela | OK | na cópia: `IntegrityError` (e-mail), `0 != 2` (cartão), evento criado, `200 != 404`, mensagem sem a migração, balão 222 px fora em 1024, `trilha-nova` no lugar de `trilha-nova-2`, espera da releitura estourada, arquivo `undefined` |
| 18 | 46 `*.browser.mjs`, 44 passam; `scormGateway` e `scormIsolation` falham | OK | mesma contagem (`rise360Progress` precisa de mais de 90 s); as duas falhas são por argumento ou servidor próprio que não passei, e a fase não mexeu no player |
| 19 | As afirmações das linhas `já resolvida` são verdadeiras | OK | `pendencias_vps.md:27`, `courseDownload.js:33`, `git ls-files`, `af66aaf`, `roteiro_de_teste.md:29-32`, `CourseWindow.jsx:294`, `TrilhasTab.jsx:32-40`, `TrackFormWindow.jsx:209-212`, leitura `mode=ro` do banco; `Acessos e perfis` em 375 px (mestre, 9 cartões; delegado, 7) sem sobra |
| 20 | Amostra das linhas `precisa de você` confere com o código | OK | `curso_004` com dois `imsmanifest.xml`; arquivos sem `import`; `styles=` sem uso; soltos na raiz; `sessions.py:262` exige `admin_write`; `_recipients` sem filtro de administrador; `RegrasTab.jsx:70`; banco local sem `email_rule_settings`, `email_optouts` e `email_send_log` |
| 21 | Retrabalho: as quatro linhas que faltavam | OK | `ressalvas.csv:178`, `:196`, `:233`, `:234`; o que afirmam confere (`_recipients`, `test_email_rules.py:497`, `test_track_detail.py`, `TrackWindow.jsx:99,110`) |
| 22 | Documentação do que foi tocado | OK | docstring de `set_track_publication` atualizada, JSDoc de `keepInside`, comentários de porquê; nenhum público novo sem documentação; sem TODO |
| 23 | Handoff diz que mexeu no backend e no frontend | OK | Retorno, linha 5 |
| 24 | Funcionamento no Edge | NÃO VERIFICÁVEL | não há Edge nesta máquina |
| 25 | E-mail novo no Gmail, no Outlook e no celular | NÃO VERIFICÁVEL | sem leitor de e-mail; o comentário condicional do Outlook foi conferido só no HTML |

## Falhas e lacunas
Nenhuma falha. Observações que não mudam o veredito:

- `Retorno/Bloco_23/Fase_22.md`, tabela "Mantido": o campo `Ícone` de `EventFormWindow.jsx` não tem linha no CSV. Foi lido como justificativa de permanência, não como ressalva.
- `ressalvas.csv`: as linhas 168, 176, 178, 194, 196, 233 e 234 (as do retrabalho) terminam só em LF, e o resto em CRLF. A leitura não é afetada.

## Não verificado
- Edge e aparelho real.
- Gmail, Outlook e celular com o e-mail novo.
- `scormGateway` e `scormIsolation`: pedem argumentos e servidor próprios.
- O "antes da onda" do Retorno (973 testes, 44 de navegador).
