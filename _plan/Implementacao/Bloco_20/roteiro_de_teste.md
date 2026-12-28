# Bloco 20 · Roteiro para testar cada cargo

Este roteiro vale onde o backend do Bloco 20 já estiver rodando (no computador ou publicado; VPS: ver Bloco X). As telas de professor e empresa são provisórias.

## Antes de começar

1. **Um evento de teste**, ativo e com endereço público (ex.: `teste`). Nas instruções abaixo, o endereço dele é `lms.iaclube.help/teste`.
2. **Ao menos um curso** desse evento, ativo e publicado. Só você (mestre) envia o arquivo SCORM: nenhum cargo faz isso.
3. **Um módulo de frequência** do evento, com uma ou mais partes (aba Frequência do painel).
4. **Um ou dois alunos participantes**: na aba Eventos, **Editar evento**, coloque o e-mail em "E-mails convidados" e **Adicionar convidados**. Depois a pessoa se cadastra em `lms.iaclube.help/teste` e confirma o e-mail.
5. **Uma conta para cada cargo**, já cadastrada e com e-mail confirmado. Cargo só pode ser dado a conta que já existe.

Dica: para ficar na sua conta e testar outra ao mesmo tempo, use um **navegador diferente** (ou outro perfil do navegador). Janelas anônimas abertas juntas dividem a mesma sessão. No computador, o endereço local é `http://localhost:5173` no lugar de `lms.iaclube.help`.

## Como o mestre concede um cargo

1. Entre com a sua conta e abra **Painel admin**, pela barra no pé da tela.
2. Aba **Acessos e perfis**, seção **Cargos** (no fim da página).
3. Preencha **E-mail ou código da pessoa** e escolha o **Cargo**.
4. Administrador de evento, professor e empresa pedem o **Evento do cargo**. Administrador delegado e consulta valem na plataforma inteira.
5. Só no professor: marque **Lança frequência** se ele puder lançar, e os cursos dele (nenhum marcado = todos os do evento).
6. **Conceder cargo**.

Para mudar a frequência ou os cursos do professor, use **Editar** na lista. Para tirar um cargo, **Revogar**: a API recusa na hora.

**Quem acabou de receber um cargo precisa sair e entrar de novo** para a barra ou o botão aparecer.

## Aluno (sem cargo)

- **Entra por:** `lms.iaclube.help/teste`.
- **Deve ver:** o de sempre.
- **Não deve ver:** o botão **Acompanhamento** nem a barra de administrador.

## Professor

- **Entra por:** `lms.iaclube.help/teste`.
- **Abre:** botão **Acompanhamento**, no alto do **Início**.
- **Deve ver:**
  - **Alunos:** nomes e quantidade, só do evento dele;
  - **Frequência:** presença de cada aluno e o percentual;
  - **Progresso:** situação de cada aluno em cada curso que ele acompanha;
  - **Cursos:** só os cursos dele, com os comentários.
- **Teste nos comentários:**
  1. Escreva um: ele nasce como **Só administradores**.
  2. **Editar**: mude o texto, o assunto (Curso todo, Essentials, Hands On) e quem vê.
  3. **Apagar** um comentário seu.
  4. **Filtrar** (canto superior direito): quem vê, sobre e autor; depois **Limpar filtros**. Não há a opção "Ocultos".
- **Não deve ver:** e-mail de ninguém, alunos de outro evento, botão de ocultar, barra de administrador.
- **Comentário público ainda não aparece para o aluno:** essa tela é do Bloco 10.

### Professor com frequência liberada

- Na aba **Frequência**, escolha a situação de um aluno. Recarregue a página, abra de novo e confira se ficou gravado.
- Só dá para lançar em módulo do próprio evento. Módulo "Disponível para todos" e parte arquivada ficam só para leitura.
- Sem a liberação, a aba mostra as mesmas informações, sem nenhuma lista para escolher.

## Empresa

- **Entra por:** `lms.iaclube.help/teste`.
- **Abre:** botão **Acompanhamento**.
- **Deve ver:** **Alunos**, **Frequência** e **Progresso** do evento dela.
- **Não deve ver:** a aba Cursos, comentários, e-mails, nem qualquer botão ou campo que grave algo.

## Administrador de evento

- **Entra por:** `lms.iaclube.help/teste`.
- **Abre:** **Painel admin**, pela barra no pé da tela.
- **Deve ver:** as abas do painel, só com o que é do evento dele. No detalhe de um curso (aba Cursos), os comentários, com **Filtrar**, **Ocultar** e **Reexibir**. Ele continua editando, publicando, ocultando e arquivando cursos do evento.
- **Na aba Cursos, no lugar do formulário "Cadastrar curso" e do botão "Trocar SCORM":** o texto "Só o administrador mestre envia ou troca arquivo de curso."
- **Teste nas imagens do evento** (aba Eventos, **Editar evento**): um arquivo SVG é recusado com "Só o administrador mestre envia imagem SVG"; PNG, JPG, WEBP e ICO são aceitos.
- **Teste na aba Acessos e perfis:** quem se cadastrou pelo endereço do evento entra na contagem de inscrições.
- **Não deve ver:** outros eventos, troca de ambiente, cadastro, renomeação, senha ou exclusão de contas, criação ou arquivamento de evento, curso público, módulo "Disponível para todos" e a seção Cargos.

## Administrador delegado

- **Entra por:** `lms.iaclube.help` ou pelo endereço de um evento.
- **Deve ver:** o mesmo que você, inclusive a troca de ambiente e a moderação de comentários, **menos o envio de arquivo**: na aba Cursos aparece "Só o administrador mestre envia ou troca arquivo de curso." no lugar do formulário "Cadastrar curso" e do botão "Trocar SCORM". Imagem SVG de evento também é recusada.
- **Não deve ver:** a seção **Cargos**. A sua conta de mestre é protegida contra ele.

## Consulta

- **Entra por:** `lms.iaclube.help`.
- **Abre:** **Painel admin**.
- **Deve ver:** o painel só para leitura (o que grava aparece desligado). Na aba **Frequência**, em **Presença por aluno**, escolha um evento: aparece a presença de cada participante, sem nada para alterar. Na aba Cursos, o texto "Só o administrador mestre envia ou troca arquivo de curso."
- **Não deve ver:** a aba Acessos e perfis, e-mails, o relatório de presença, troca de ambiente e comentários.

## Moderação de comentários (mestre)

1. Peça ao professor um comentário.
2. **Painel admin**, aba **Cursos**, clique no curso: os comentários ficam no fim da janela.
3. **Ocultar**: o comentário ganha o selo "Oculto" e some para o professor.
4. **Filtrar**, "Quem vê: Ocultos": só os ocultos aparecem.
5. **Reexibir**: volta para o professor.

## Quem acumula cargos

- Professor ou empresa que também é administrador ou consulta vê **as duas** entradas: a barra e o botão. No Acompanhamento aparecem só os eventos em que a pessoa é professora ou empresa.
- Com mais de um evento, aparece a lista **Evento** no alto do Acompanhamento.
- Administrador de evento que também é consulta: na aba **Alunos**, os eventos que ele não administra mostram os participantes só com código e nome, sem botões.
