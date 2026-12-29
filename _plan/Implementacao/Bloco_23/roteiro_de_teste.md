# Bloco 23 · Roteiro de teste do painel novo

Para o dono conferir no próprio computador. Marque o que funcionar; o que não bater com o texto, anote com a tela e o cargo.

## 1. Antes de começar

**Atenção:** o endereço de envio de arquivos que vem no código é o do site no ar. Para testar sem tocar nele, deixe `SCORM_FTP_HOST=127.0.0.1` e **sem** `FTP_PASSWORD`. Assim cursos e imagens ficam só no seu computador.

1. Use um banco local, nunca o do site. Faça uma cópia dele antes.
2. Em `backend/.env` (ou no terminal), confira: `DATABASE_URL` apontando para o banco local, `AUTH_SECRET`, `ADMIN_EMAILS` com o e-mail da sua conta de mestre, `SCORM_FTP_HOST=127.0.0.1` e `PUBLIC_API_URL=http://127.0.0.1:8000`.
3. Rode as migrações, na raiz do projeto, trocando o caminho pelo caminho completo do seu banco (nas duas vezes o mesmo). Rodar de novo não estraga nada.

   ```
   python backend/migrate_add_track_editing.py --database /caminho/banco.db --confirm-target /caminho/banco.db
   python backend/migrate_add_event_fields.py --database /caminho/banco.db --confirm-target /caminho/banco.db
   python backend/migrate_add_email_rules.py --database /caminho/banco.db --confirm-target /caminho/banco.db
   ```

   Se o banco é anterior aos cargos, rode antes, do mesmo jeito: `migrate_add_role_grants.py`, `migrate_add_role_permission_removals.py` e `migrate_add_course_comments.py`.
4. Suba a API, de dentro de `backend/`, com o Python do projeto (`.venv-c001`): `python -m uvicorn main:app --reload`.
5. Em outro terminal, na raiz: `npm run dev`. Abra `http://localhost:5173`.

### Contas de teste

Você precisa de quatro contas: mestre, administrador delegado, administrador de evento e consulta.

1. Entre com o mestre, abra `Painel admin`, crie um evento, um curso desse evento, uma trilha e três alunos (`+ Novo aluno`). Para cada um, abra a ficha e use `Redefinir senha`.
2. Em `Acompanhamento` > `Acessos e perfis`, seção `Cargos`, dê um cargo a cada conta: `Administrador delegado`, `Administrador de evento` (no evento criado) e `Consulta`.
3. Conta nova só entra depois de confirmar o e-mail. Sem o envio de e-mail configurado no computador, use contas que já entravam ou, **só no banco local de teste**, marque a conta como confirmada (troque o caminho e o e-mail):

   ```
   python -c "import sqlite3, datetime; c = sqlite3.connect('/caminho/banco.db'); c.execute('update students set email_verified_at = ? where email = ?', (str(datetime.datetime.utcnow()), 'conta@exemplo.invalid')); c.commit()"
   ```

## 2. Mestre, tela por tela

A barra tem `Início`, `Pessoas` (Alunos, Turmas e matrículas, Eventos, Frequência), `Conteúdo` (Cursos, Trilhas) e `Acompanhamento` (Acessos e perfis) e `Automação` (Regras automáticas). Nada abre em gaveta lateral: tudo abre em janela.

### Início

- [ ] `+ Novo` oferece Aluno, Curso, Trilha e Evento, e cada um abre o formulário certo.
- [ ] Os números de cursos, alunos e trilhas batem com as listas.
- [ ] `Precisa de atenção hoje`: com conta sem evento, criada há mais de 7 dias, que nunca entrou, aparece a linha e o botão `Enviar lembrete`. Ele pergunta a quantidade; **Cancelar não envia**. Sem e-mail configurado, o envio aparece como falha.
- [ ] Curso sem trilha aparece com `Vincular`, que abre o curso na parte de trilhas. Depois de vincular, a linha sai.
- [ ] A lupa acha aluno, curso e trilha e leva à aba certa.

### Alunos

- [ ] Os filtros por evento mudam a lista e a contagem.
- [ ] `Abrir ficha`: editar nome, matricular em curso, vincular e remover evento, redefinir senha.
- [ ] `Excluir aluno` só confirma depois de digitar `EXCLUIR`.
- [ ] `+ Novo aluno`: um pelo formulário; vários por `Adicionar em lote` (colar o JSON, conferir página por página, enviar).

### Turmas e matrículas

- [ ] `+ Nova turma` cria.
- [ ] Na janela da turma: adicionar alunos selecionados e matricular a turma num curso (a segunda vez diz que já existiam).

### Eventos

- [ ] `+ Criar evento`: nome, código (`Gerar código`), cores e descrição; a pré-visualização acompanha.
- [ ] Na ficha: adicionar e remover convite; ver participantes confirmados e atividades substitutivas.
- [ ] Lápis: editar, enviar logo e ícone, logos de apoio.
- [ ] `Visualizar ambiente` troca para o evento.
- [ ] `Arquivar evento` só confirma depois de digitar `EXCLUIR`.

### Frequência

- [ ] Abra um evento: calendário, aulas, `+ Novo módulo`, `+ Nova aula` (com horas).
- [ ] `Lançar frequência` por um dia do calendário e pelo botão do topo; marque presente, falta e justificada; reabra e confira.
- [ ] `Gerar relatório` e `Exportar CSV`.

### Cursos

- [ ] A busca e `Mostrar arquivados` filtram os cartões.
- [ ] Na janela do curso: ver como administrador e como aluno, lápis para editar, `Trocar SCORM`, vincular a trilha, comentários.
- [ ] `Desativar` e `Arquivar curso` (digitando `EXCLUIR`).
- [ ] `+ Novo curso` com um pacote `.zip`; e `Adicionar em lote`, que cria cursos sem arquivo, pendentes.

### Trilhas

- [ ] Filtros de área e de perfil.
- [ ] Na ficha: `Publicar` / `Ocultar trilha`, `Ver curso`, lápis para editar (cursos e ordem), `Apagar trilha` (digitando `EXCLUIR`).
- [ ] `+ Nova trilha` e `Adicionar em lote`.

### Regras automáticas

Em `Automação` > `Regras automáticas`. Para ver os cartões de evento, o evento precisa estar ativo.

- [ ] Há o cartão `Regras do IAClube` e, abaixo, um por evento ativo, com a faixa de cima na cor secundária dele. As regras nascem desligadas.
- [ ] O aviso de que o disparo automático ainda não está ativo aparece no alto. Ligar uma regra não envia nada, e continua ligada depois de recarregar a página.
- [ ] Ligar uma regra num evento não muda a mesma regra nos outros.
- [ ] Clicar numa regra mostra o e-mail ao lado, com o assunto, o remetente e as cores do evento (a do IAClube é a da marca).
- [ ] `Editar texto`: o e-mail ao lado muda pouco depois de parar de digitar, ainda sem salvar. As variáveis entram onde está o cursor; no IAClube não há `{evento}`, e no evento não há `{trilha}`.
- [ ] Escrever `{trilha}` num texto de evento mostra a recusa junto do campo, e `Salvar` não grava.
- [ ] `Salvar` num evento: só a linha dele ganha o selo `Texto próprio`, e o mesmo e-mail nos outros eventos continua como era.
- [ ] `Enviar teste para mim` manda o texto **salvo**. Sem o envio de e-mail configurado no computador, aparece que o teste não foi enviado.
- [ ] `Restaurar o padrão` pede confirmação, volta ao texto padrão e tira o selo.
- [ ] Trocar de regra sem salvar descarta o que foi digitado.

### Voltar e sair

- [ ] O botão redondo com o olho, no canto, abre `Visão do aluno` e volta à tela do aluno sem deslogar.
- [ ] O ícone de sair, na barra, desloga.

### Acessos e perfis

**Continua como antes** (visual antigo), até o Bloco 22 refazer a aba e a seção `Cargos`.

- [ ] Os filtros atualizam os números e as tabelas; conceder, editar e revogar cargo funcionam.

## 3. O que muda em cada cargo

Entre com cada conta e confira.

### Administrador delegado

- [ ] Mesmas abas do mestre, com `Automação`.
- [ ] Não cria curso nem troca arquivo de curso, não envia imagem SVG e não vê a seção `Cargos`.

### Administrador de evento

- [ ] Não tem a aba `Trilhas`, o grupo `Automação`, o `+ Novo` do Início nem o lembrete.
- [ ] Vê só o seu evento, com os alunos e cursos dele.
- [ ] Na ficha do aluno, matricula em curso do evento e mexe no vínculo; não vê a lista de cursos dele, não renomeia, não redefine senha, não exclui.
- [ ] Edita os dados do curso do evento, mas não envia arquivo.
- [ ] Cria turma do evento e lança frequência.
- [ ] No evento: edita e convida; não cria, não arquiva e não troca de ambiente.

### Consulta

- [ ] Não tem a aba `Acessos e perfis` nem o grupo `Automação`.
- [ ] Vê as telas, mas o que grava aparece desligado ou não aparece.
- [ ] Não vê e-mail nem tipo de pessoa dos alunos.
- [ ] Em Frequência, o botão é `Ver presença`.

Contas de professor e de empresa sozinhas não abrem este painel.

## 4. No celular

Deixe a janela do navegador com uns 375 px (ou abra pelo celular) e passe pelas telas e janelas.

- [ ] A página não anda de lado. Tabela larga rola dentro do próprio quadro.
- [ ] Em `Regras automáticas`, as duas colunas viram uma (já a partir de 1100 px): as regras em cima e o e-mail embaixo.
- [ ] A barra quebra em linhas, os menus não saem da tela e o botão do olho não impede o uso.
- [ ] `Acessos e perfis` fica de fora desta conferência: ainda passa um pouco da largura.

## 5. Já sabido

- Para administrador de evento e consulta, o Início não mostra a linha de quem nunca acessou.
- Na consulta, o Início pode não listar curso sem trilha, ou avisar que não carregou os cursos das trilhas.

## 6. Ainda não está neste roteiro

A retenção por capítulo (Fase 21) vem depois, com os seus passos.
