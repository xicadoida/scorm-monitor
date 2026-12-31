# Retorno · Bloco 27 · Fase 03

Status: implementada

Onda 3 (Bloco 21 e Bloco 23, fases 22 a 12): 93 linhas novas em `ressalvas.csv`: 13 `corrigida`, 11 `já resolvida`, 33 `precisa de você`, 29 `não vale corrigir` e 7 `só dá para conferir na mão`. A onda mexeu no backend (VPS: ver Bloco X) e no frontend (upload manual de `dist/assets/` e `dist/index.html`). Sem migração nem dependência nova.

## O que foi feito

- `backend/email_templates.py`: o cartão do e-mail e a logo encolhem em tela estreita; o Outlook segue com 600 px por comentário condicional.
- `backend/routes/email_rules.py`: duas primeiras gravações simultâneas da mesma regra não respondem mais 500.
- `backend/routes/events.py`: código de evento repetido é recusado também quando só muda a maiúscula de letra acentuada.
- `backend/routes/tracks.py`: `PATCH` em trilha arquivada responde 404.
- `src/components/InfoHint.jsx`: o balão da dica fica dentro da janela.
- `src/components/admin/NewCourseWindow.jsx`: o arquivo escolhido volta ao campo depois de abrir o lote e desistir.
- `src/components/admin/TrackFormWindow.jsx`: código recusado como usado deixa de ser sugerido por `Gerar código`.
- `src/pages/AdminPage.jsx` (CRLF mantido): reativar um curso relê os dados do Início.
- `src/utils/roles.js`: só o comentário de `courseFiles`.
- `backend/import_catalog_json.py` e `docs/IMPORTACAO_CATALOGO.md`: a lista de migrações exigidas inclui `migrate_add_track_editing.py`.
- `docs/CONTRATO_DADOS_CATALOGO.md`: `summary` e `description` de trilha apontam para as colunas.
- Testes: `test_email_rules.py`, `test_event_fields.py`, `test_track_admin.py`, `test_import_catalog_json.py`, `adminEventos.browser.mjs`, `adminTrilhas.browser.mjs` e `courseCode.browser.mjs`.
- `_plan/Implementacao/Bloco_27/ressalvas.csv`: linhas da onda 3.

## Documentação de código

- Docstrings e comentários de motivo nas funções e trechos alterados · exceções: métodos de teste novos, cujo nome já descreve o caso.

## Estruturas de dados

- Nenhuma tabela, coluna ou chave nova. `ressalvas.csv` segue as colunas da fase, com `Onda` = 3.

## Bateria de testes

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | Uma linha por ressalva dos blocos da onda, com `Situação` | passou | leitura dos relatórios e vereditos do Bloco 21 (fases 04 e 03) e do Bloco 23 (fases 22 a 12); CSV relido → 93 linhas na onda, 7 colunas em todas. Ressalvas repetidas entre fases foram juntadas numa linha |
| 2 | `corrigida` e `já resolvida` com evidência | passou | script que relê o CSV → nenhuma sem `Evidência` |
| 3 | `precisa de você` com recomendação | passou | mesmo script → nenhuma sem `Recomendação` |
| 4 | Testes, lint e build | passou | em `backend/`: `../.venv-c001/bin/python -m unittest discover -s tests` → `Ran 979 tests ... OK` (antes da onda: 973); `node --test tests/frontend/*.test.mjs` → 736 de 736; `npm run lint` → 0 erros, 4 avisos, como antes; `npm run build` (saída fora do repositório) → ok, com `api.iaclube.help` e sem `127.0.0.1:8000` |
| 5 | Nada fora do escopo nem correção sem ressalva | passou | `git status` comparado com o do início da fase → só os arquivos listados acima (`ressalvas.csv` e este Retorno estão em pastas ainda não rastreadas) |

Cada correção de comportamento tem teste que falhou antes dela. O teste da jornada com trilha arquivada passa com o código atual e falhou quando o filtro de arquivada foi tirado por um momento.

Navegador (Chrome, por adaptador fora do repositório, com Vite próprio na porta 5199, já encerrado): 46 arquivos `*.browser.mjs`, 44 passam antes e depois; `scormGateway` e `scormIsolation` falham nas duas rodadas por pedirem argumentos que não foram passados.

Retrabalho (veredito REPROVADO, só "Falhas e lacunas"):
- Critério 1: quatro linhas que faltavam (glossário na Fase 19, leituras do lembrete na Fase 17, mensagem do importador e item não pedido da ficha da trilha na Fase 12). A do importador foi corrigida; o teste novo falhou antes e `test_import_catalog_json.py` deu `Ran 27 tests OK` depois.
- Critério 2: evidência completada nas linhas 168, 176 e 193 do veredito. `peopleRoles.browser.mjs` no Chrome → `exit=0`; aba `Acessos e perfis` medida em 375 px (mestre: 9 cartões; delegado: 7) → nada fora do cartão, rolagem 0; leitura `mode=ro` do banco local → sem `email_send_log`. Vite próprio na porta 5247, encerrado; banco local e `dist/index.html` com o mesmo hash.

## Pendências / dúvidas

- As 33 linhas `precisa de você` da onda, com a recomendação de cada uma, estão no `ressalvas.csv`.
- O e-mail com a largura nova foi medido só no Chrome; falta abrir no Gmail, no Outlook e no celular.
- O banco local não tem as tabelas das regras de e-mail (`migrate_add_email_rules.py` não rodou nele). O banco não foi alterado.
- Visto fora das ressalvas e não alterado: em `docs/CONTRATO_DADOS_CATALOGO.md`, seção 2.2, `access`, `event` e `publication` de trilha também aparecem como `falta`.
- Edge não testado.
