# Bloco 21 · Fase 03: Backend, baixar o pacote SCORM publicado

Status: pendente

## Pedido
O **administrador mestre** baixa, em um `.zip`, o pacote SCORM que está no ar de um curso. Nenhum outro cargo e nenhum aluno. Só backend: o botão no painel é a Fase 04.

## Premissas
- Pedido do dono (24/12/2026): só o administrador mestre baixa e confere o pacote que está no ar.
- O `.zip` enviado **não é guardado**: `upload_course` e `replace_course_file` (`backend/routes/courses.py`) extraem em `tempfile.TemporaryDirectory()` e publicam só o conteúdo extraído. Por isso o download **remonta** o `.zip` a partir dos arquivos publicados.
- 🤖 O `.zip` remontado não é idêntico byte a byte ao enviado, e não traz o que ficava fora da pasta do `imsmanifest.xml` (o envio já descarta). O `imsmanifest.xml` fica na raiz do `.zip`.
- "Mestre" é `require_master` (`backend/auth_utils.py`), a mesma regra de enviar e trocar pacote.
- A leitura usa a mesma conexão da publicação: `open_ftp()` de `backend/scorm_publication.py` (FTP em produção, `LocalFolder` no ambiente local).
- 🤖 Rota: `GET /courses/{course_code}/package`. Sem migração e sem tabela nova.
- 🤖 A pasta do pacote é o primeiro trecho depois de `/scorm/` (ou de `/scorm/_local/`) no caminho de `course.scorm_path`, validada com `validate_course_code`. `scorm_path` vazio ou fora de `/scorm/` responde 404 **antes** de abrir o FTP.
- 🤖 Curso arquivado também pode ser baixado.
- 🤖 Registro de quem baixou: uma linha de log (`logging`), com o código da conta e o código do curso. Sem e-mail e sem tabela.
- 🤖 "Conferir" é baixar e abrir o arquivo: não há relatório nem tela de conferência.

## Depende de
- nada

## Escopo
- Pode mexer: `backend/routes/courses.py`, `backend/scorm_publication.py` (só acrescentar a leitura de arquivo em `Remote` e `LocalFolder`), testes novos em `backend/tests/`.
- Não mexer: o fluxo de publicação e recuperação (`publish_course`, `recover_publication`, `stage`), `scorm_content.py`, `models.py`, `src/`, `public/scorm/`, `.htaccess`.
- **Nunca conectar ao FTP real.** O endereço padrão de `config()` é o do servidor de produção: todo teste usa o FTP de teste (`backend/tests/publication_fixtures.py`) ou o modo local.

## O que fazer
1. `Remote`: método que grava um arquivo publicado num arquivo local (`retrbinary`). `LocalFolder`: o mesmo, por cópia.
2. Rota com `Depends(require_master)`:
   - curso inexistente: 404;
   - publicação pendente (`ScormPublication` do curso): 409;
   - pasta que não existe no destino: 404, com mensagem em português;
   - falha de conexão ou de leitura: 503, sem repetir a mensagem do servidor FTP;
   - lista os arquivos (`tree`), deixa de fora o marcador `.iaclube-publication` e qualquer nome que comece com ponto;
   - respeita `SCORM_MAX_ENTRIES` e `SCORM_MAX_EXTRACTED_BYTES` (função `limit` de `scorm_package.py`);
   - se durante a leitura surgir publicação pendente ou `course.updated_at` mudar: 409, sem entregar o arquivo;
   - devolve `FileResponse` `application/zip`, nome `{course_code}.zip`, `Cache-Control: no-store`, e apaga os temporários depois do envio (`BackgroundTask`) e também em caso de erro.

## Cobertura de testes
- Mestre baixa e o `.zip` tem os mesmos arquivos e bytes do publicado, sem o marcador.
- O `.zip` baixado passa de novo pela validação do envio (`extract_package`).
- Delegado, administrador de evento, consulta, empresa, professor e aluno: 403; sem login: 401.
- Curso inexistente, `scorm_path` fora de `/scorm/`, pasta ausente: 404. Publicação pendente: 409. Falha de FTP: 503.
- Temporários apagados depois da resposta e depois de erro.
- `backend/tests/test_role_leaks.py` chama toda rota GET, inclusive como mestre: conferir que a rota nova não abre FTP real nem responde 500 ou mais nessa varredura.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `GET /courses/{course_code}/package` entrega ao mestre um `.zip` com os mesmos arquivos e bytes da pasta publicada, sem `.iaclube-publication`, e o arquivo passa em `extract_package`.
- [ ] 2. Todo cargo que não é o mestre recebe 403, e sem login 401, com teste.
- [ ] 3. Publicação pendente ou troca durante a leitura responde 409; curso sem pacote publicado responde 404 sem abrir o FTP quando o `scorm_path` já mostra isso.
- [ ] 4. Não sobra arquivo temporário depois do envio nem depois de erro, e o download gera uma linha de log sem e-mail.
- [ ] 5. `python -m unittest discover -s tests` passa em `backend/`, sem conexão com o FTP real.

## Handoff de deploy
Publicar o backend na VPS (adiada; anotar em `_plan/Implementacao/Bloco_X/pendencias_vps.md`). Sem migração e sem dependência nova. Testar na VPS o maior curso: a remontagem lê arquivo por arquivo e o proxy pode cortar a resposta antes (ajustar o tempo limite se acontecer).
