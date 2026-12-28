# Bloco 21 · Fase 01: Estudar como o administrador mestre baixa e confere o pacote SCORM

Status: dispensada (28/12/2026: o planejador respondeu o estudo ao ler o código; ver Fases 03 e 04)

## Pedido
Fase **só de estudo**, sem código. Hoje o administrador envia um pacote SCORM (arquivo `.zip`) ao LMS, mas **nunca mais o recupera**: vê que o curso existe e não consegue baixar o pacote de volta. O dono quer que **apenas o administrador mestre** (o "grão-mestre", conta de `ADMIN_EMAILS`) possa **baixar e verificar** o pacote que está no ar. Esta fase estuda como o envio, a troca e o acesso ao pacote funcionam hoje e **quais caminhos existem** para devolver o arquivo ao mestre. O resultado é um documento; a escolha do caminho vem depois, no planejamento (Fase 02).

## Premissas
- Pedido do dono (24/12/2026): fazer um estudo e uma avaliação de como resolver; a Fase 01 estuda; ao terminar, a Fase 02 planeja a solução de verdade.
- Quem baixa: **só o administrador mestre** (administrador global). Nenhum outro cargo, nenhum aluno (🤖 coerente com o cargo 1 do Bloco 20; se o Bloco 20 ainda não existir quando isto for implementado, "mestre" é quem está em `ADMIN_EMAILS`).
- Fatos lidos no código em 24/12/2026 (a fase os confere e completa, sem inventar):
  - O envio é `POST /courses/upload` (`backend/routes/courses.py`), com a troca de arquivo na rota seguinte do mesmo arquivo. O pacote é descompactado e **publicado por FTP** em `/public_html/scorm` (`backend/scorm_publication.py`: publicação recuperável com journal SQL e staging verificado por SHA-256; `backend/ftp_storage.py`; recuperação em `backend/recover_scorm_publication.py`).
  - O acesso do aluno ao conteúdo é por **concessões de lançamento** (`backend/routes/scorm_access.py`, `POST /scorm/launches`, `backend/scorm_content.py`), não por link direto.
  - `public/scorm/` do frontend é conteúdo publicado: não mexer.
  - Não se sabe, e a fase deve responder: o `.zip` original **é guardado** em algum lugar (disco da VPS, FTP, banco) ou só a versão descompactada existe?
- A fase **não decide**. O que depender do dono vira dúvida em `_plan/_duvidas/Bloco_21_baixar_pacote_scorm.md` (via skill `formatar-duvidas`).
- Segurança: nada de credencial de FTP, senha ou dado real de aluno no documento.

## Depende de
- nada

## Escopo
- Pode mexer: `_plan/Implementacao/Bloco_21/Estudo.md` (novo, o documento da fase). Só leitura de `backend/`, `src/` e da documentação do repositório.
- Não mexer: qualquer código, `public/scorm/`, `.htaccess`, `Retorno/`, `Verificacao/`. Nada de acessar o FTP real nem a VPS.

## Conteúdo do documento `Estudo.md`
1. **Como é hoje**: do clique em "enviar" até o curso no ar, e da troca de arquivo; onde cada coisa fica (arquivo, tabela do banco, pasta FTP), com arquivo e função.
2. **O pacote original existe?** Resposta objetiva: o `.zip` é guardado ou não, onde, por quanto tempo e se a troca o apaga.
3. **O que dá para baixar hoje** (se algo): rotas, permissões e o que sai.
4. **Caminhos possíveis** para o mestre baixar, cada um com prós, contras e custo: (a) guardar o `.zip` original no envio; (b) remontar o `.zip` a partir do que está no FTP; (c) baixar direto do FTP pelo painel; (d) outro que o estudo encontrar. Para cada um: o que muda no backend, no painel, no espaço usado e na segurança.
5. **Segurança**: quem pode chamar, registro de quem baixou (log), risco de vazar conteúdo pago, tamanho máximo, expiração do link.
6. **Cursos já enviados**: o que dá para recuperar de quem já está no ar (se o original não foi guardado, só a remontagem resolve).
7. **Recomendação** do estudo e as perguntas que ficam para o dono.

## Cobertura de testes
- Não se aplica: fase de documentação, sem código.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Existe `_plan/Implementacao/Bloco_21/Estudo.md` com as sete seções acima.
- [ ] 2. A seção 2 responde com certeza se o `.zip` original é guardado, citando arquivo e função que provam a resposta.
- [ ] 3. Cada afirmação sobre o código cita arquivo e função e bate com o repositório; os caminhos (a), (b) e (c) estão avaliados com prós, contras e custo.
- [ ] 4. Nenhum arquivo fora de `_plan/Implementacao/Bloco_21/` e `_plan/_duvidas/` foi alterado; o documento não traz credencial nem dado real de aluno.

## Handoff de deploy
Nada a publicar: só documento. Sem VPS e sem upload de frontend.
