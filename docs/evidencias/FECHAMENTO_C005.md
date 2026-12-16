# Fechamento C0-05 — prova de restauração do LMS

**Data:** 02/12/2026. **Critério oficial:** “Relatório de restauração com verificações e duração.”

**Recomendação: C0-05 = Concluída**, para o critério oficial, com base na restauração e execução funcional de uma instância representativa e isolada. Esta conclusão não afirma que um backup do VPS tenha sido restaurado ou que o tempo de recuperação operacional de produção esteja comprovado.

## Conferência documental em 09/12/2026

O critério registrado em [PLANILHA_REFERENCIA.json](auditoria-v3/PLANILHA_REFERENCIA.json) é “Relatório de restauração com verificações e duração”. A prova de 02/12, seus [resultados](c005/RESULTADOS.json), o [roteiro](c005/validar.py) e a [conferência anterior de 08/12](retomada-2026-12-08/c005-conferencia.json) atendem a esse critério. Nesta conferência, foram confirmados os 23 controles de vínculo sem inconsistências, 18 tabelas, resultados funcionais e hashes do roteiro normalizado e do utilitário. Não houve nova restauração nem acesso ao VPS.

Mantém-se **C0-05 = Concluída** para o escopo do critério oficial. A prova é local, isolada e sintética: não valida backup ou restauração operacional de produção, FTP real, reconciliação remota do journal, sessão SCORM completa no navegador ou RTO de produção. As referências abaixo a arquivos ainda não commitados ou inexistentes descrevem o checkout da execução de 02/12, não necessariamente o checkout atual.

## Revisão e evidências

- Aplicação e utilitário: commit `c6a4ae8f2eb4ff1d53dcb45d9ef02a0a6d38f20b`; checkout inicialmente limpo. A prova e este relatório são arquivos novos ainda não commitados e não alteram o código da aplicação.
- Procedimento reproduzível: [c005/validar.py](c005/validar.py).
- Resultados da execução concluída: [c005/RESULTADOS.json](c005/RESULTADOS.json), com horários UTC, durações, contagens, hash lógico, hashes dos arquivos e respostas funcionais fictícias.
- SHA-256 do roteiro executado: `96f80f056e2d9d242b59727e4f5215ea9f23ffc0f84252fc419047c36afaee78`. SHA-256 de `tools/lms_snapshot.py`: `04f06c6dd6e9e1e92b9503cf7c708b1a6b1da252298ec0f78793d8a4d04c8912`.
- Ambiente: Windows 11, Python 3.12.10, SQLite 3.49.1, FastAPI 0.136.3, SQLAlchemy 2.0.50, HTTPX 0.28.1 e Uvicorn 0.48.0. `pip check`: sem dependências quebradas.
- O arquivo solicitado `docs/evidencias/RETOMADA_2026_12_01.md` **não existe neste checkout**. Foram lidos o guia operacional, o fechamento C0-04 e o utilitário atuais; os 119 testes backend e 4 frontend citados no pedido não foram reexecutados nem atribuídos a esta prova.

## Origem fictícia e isolamento

O roteiro criou uma origem em diretório temporário novo com o schema completo definido pelos modelos atuais da aplicação, utilizando `Base.metadata.create_all` **apenas no banco fictício vazio**. Criou três contas fictícias (`.invalid`), dois cursos, duas matrículas, três sessões, um evento com convite e vínculo confirmado, perfil, turma, módulo, parte, frequência manual, catálogo e auditoria. Um curso tem aprovação com nota 90 e posterior sessão de revisão; sua conclusão histórica, posição e `suspend_data` foram mantidos na comparação.

O espelho contém dois pacotes SCORM 1.2 sintéticos com manifestos validados pelo validador da aplicação, launcher HTML e arquivo JavaScript, uma logo, e um staging oculto com marcador `.iaclube-publication`. O banco contém uma intenção SCORM `pending` relacionada ao curso existente. O objetivo foi comprovar a preservação do journal e dos arquivos necessários, não executar a reconciliação FTP.

Cada processo da aplicação recebeu `DATABASE_URL` absoluto apontando para a origem ou para `restaurado/database.sqlite`, com uma verificação de igualdade antes de iniciar. O roteiro descartou credenciais herdadas, desabilitou `.env` e envio de e-mail, definiu chaves e destinos fictícios e bloqueou conexões e resolução DNS fora do loopback. A origem foi fechada antes da coleta; nenhum escritor atuou durante o backup. A API restaurada foi iniciada em processo próprio com Uvicorn ligado a `127.0.0.1` e encerrada ao final. O servidor estático montado pelo roteiro reproduz a leitura local de `/scorm` e `/logos` apenas para esta prova.

## Comandos e procedimento executados

A preparação ocorreu em ambiente virtual local com Python 3.12.10. As dependências necessárias foram instaladas com as versões previstas em `backend/requirements.txt`, mais `httpx==0.28.1` de `requirements-test.txt`. Os comandos finais foram executados a partir da raiz do projeto:

```powershell
.\tmp\c005-venv\Scripts\python.exe -m pip check
.\tmp\c005-venv\Scripts\python.exe -m py_compile docs\evidencias\c005\validar.py tools\lms_snapshot.py
.\tmp\c005-venv\Scripts\python.exe docs\evidencias\c005\validar.py --output docs\evidencias\c005\RESULTADOS.json
```

Para reproduzir em outra máquina, preparar um novo ambiente virtual Python 3.12, instalar `backend/requirements-test.txt` e executar o roteiro sem `--output`, ou apontar `--output` para um **arquivo novo**. O roteiro cria origens e destinos próprios em uma pasta temporária, que remove ao concluir. Internamente, com caminhos absolutos temporários distintos e a revisão acima, executou:

```text
python tools/lms_snapshot.py backup --database <origem.sqlite> --scorm <origem/scorm> --logos <origem/logos> --output <backup> --revision <commit> --writers-stopped
python tools/lms_snapshot.py verify --source <backup>
python tools/lms_snapshot.py restore --source <backup> --destination <restaurado>
```

Em seguida, carregou a aplicação em processos separados para comparar as mesmas consultas da origem e da restauração; depois iniciou o backend restaurado em HTTP local e verificou login, progresso e launcher. Os caminhos entre sinais `<...>` são criados automaticamente pelo roteiro, não são caminhos de produção.

## Duração observada

Horários de 02/12/2026, UTC; para São Paulo, subtrair três horas. `perf_counter` mediu os comandos completos, incluindo a inicialização do Python. O comando `backup` também executa a verificação interna; `restore` verifica a origem e a cópia restaurada.

| Operação | Início UTC | Término UTC | Duração |
|---|---|---|---:|
| Backup | 17:50:13.160911 | 17:50:13.375341 | 0,2147 s |
| Verificação adicional do snapshot | 17:50:13.375341 | 17:50:13.493554 | 0,1177 s |
| Restauração para destino novo | 17:50:13.493554 | 17:50:13.659547 | 0,1661 s |

São medições de uma fixture local pequena, não estimativa de RTO nem duração de uma restauração completa no VPS. Inicialização da aplicação e verificações funcionais ocorreram após o intervalo registrado de restauração.

## Verificações e resultados

| Verificação | Resultado esperado e obtido |
|---|---|
| Backup e `verify` | Sucesso, integridade `ok`, 10 arquivos verificados no snapshot, incluindo banco, oito arquivos SCORM/staging e uma logo. |
| Restaurar | Destino novo, sucesso e `integrity=ok`; origem preservada, comprovada pelo SHA-256 do arquivo SQLite antes e após todo o ensaio. |
| Banco | `PRAGMA integrity_check=ok` e `foreign_key_check` sem violações; comparação do dump lógico completo do schema e registros antes de executar a API restaurada teve o mesmo SHA-256: `8a72815f96e237e1c4a52e2bbceb804d1cbc43850a526421b0250e4bf608eb24`. SQLite backup pode produzir bytes físicos diferentes; a comparação lógica é deliberada. |
| Tabelas e contagens | Iguais antes/depois: 18 tabelas de aplicação; 3 alunos, 2 cursos, 2 matrículas, 3 sessões, 1 evento, 1 vínculo confirmado, 1 frequência e 1 journal. A lista completa está no JSON. |
| Referências | 23 consultas explícitas de vínculos de matrícula, sessão, curso, evento, convite, participante, perfil, turma, frequência, partes, auditoria e journal retornaram zero órfãos ou inconsistências no conjunto fictício. |
| Arquivos | Inventários de nomes e SHA-256 iguais para origem e restauração; os dois manifestos, launchers e scripts, logo, staging oculto e marcador foram preservados. Os hashes individuais estão no JSON. |
| Aplicação | Login do aluno de evento e do aluno padrão, lista de cursos, frequência e consulta administrativa das três sessões funcionaram. Outra pessoa tentando acessar progresso recebeu 403. As respostas funcionais da origem e da restauração foram iguais. |
| Progresso | O aluno de evento recuperou duas sessões, conclusão `true`, última posição `pagina-3` e `suspend_data=progresso-revisao`; o relatório administrativo recuperou a sessão aprovada com nota 90. |
| HTTP local | Processo Uvicorn restaurado retornou 200 para `/`, permitiu login e entregou progresso e launcher SCORM com HTTP 200. |

As verificações de banco e hashes ocorreram antes de os logins da API restaurada gravarem seus próprios eventos de auditoria. O roteiro comparou novamente o hash físico da origem depois de todos os testes.

## Falhas encontradas e correções

Durante a preparação, a primeira execução do roteiro não conseguiu obter a revisão Git em subprocesso com ambiente sanitizado; a consulta da revisão foi deslocada para o processo principal, sem alterar configuração global do Git. A inicialização seguinte identificou `tzdata` ausente no ambiente virtual mínimo Windows; foi instalada a versão 2025.2, já declarada pelo projeto. O primeiro bloqueio total de sockets também impediu o socket interno do event loop Windows; o isolamento foi ajustado para aceitar apenas endereços de loopback numéricos, bloqueando DNS/conexões externas. O roteiro final foi reexecutado integralmente com sucesso. Nenhuma funcionalidade do LMS ou do utilitário precisou de correção.

## Limitações

- A prova usa SQLite e dados sintéticos; não valida a coleta FTP real, o backup operacional, MySQL, credenciais, infraestrutura da Hostinger, capacidade de armazenamento nem restauração de produção.
- O journal e o staging foram preservados; a reconciliação de uma publicação pendente com servidor FTP real não foi executada.
- O launcher e seus arquivos foram servidos e os manifestos validados, mas não foi executada no navegador uma sessão SCORM completa, nem foram testados todos os pacotes, a interface frontend ou os fluxos pedagógicos.
- `foreign_key_check` cobre somente FKs declaradas; os 23 controles lógicos descritos complementam a verificação para a fixture, sem provar ausência de todas as inconsistências em qualquer banco.
- O utilitário não coleta segredos ou configuração de infraestrutura, não cifra nem autentica o manifesto. O guia C0-04 continua necessário para custódia, backup pareado de arquivos e restauração operacional.

## Resumo para atualização da planilha

**C0-05 — Concluída em 02/12/2026.** Instância fictícia do LMS restaurada em destino isolado com SQLite, pacotes SCORM, logo, matrículas, sessões, evento, frequência e journal. Backup 0,2147 s; verificação 0,1177 s; restauração 0,1661 s. Integridade, 23 controles de vínculos, contagens, dump lógico e hashes dos arquivos conferidos; backend restaurado iniciado em HTTP local e progresso aprovado recuperado. Evidências em `docs/evidencias/FECHAMENTO_C005.md` e `docs/evidencias/c005/`. Não é teste de restauração do VPS nem medição de RTO de produção.
