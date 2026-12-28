# Bloco 20 · Fase 01: Descrever o problema dos cargos e do acesso delegado

Status: dispensada

> **Dispensada em 27/12/2026** (🤖, dúvida 17): as dúvidas já foram respondidas e o mapa de rotas e de dados pessoais está dentro das Fases 02 a 08. Não implementar nem verificar; o bloco começa pela [Fase 02](Fase_02.md).

## Pedido
Fase **só de descrição**, sem código. Reunir em um documento claro o problema dos cargos: o que o administrador faz hoje, o que falta e o que o dono quer. O documento serve de base para as dúvidas do bloco e para as fases de código que virão depois.

## Premissas
- Pedido do dono (24/12/2026): poder criar outros administradores e delegar acesso; ter os cargos de administrador, professor, empresa e aluno de forma clara; a lógica vem antes do novo design do painel; qualquer tela agora é ad hoc, com o visual atual.
- Fatos lidos no código em 24/12/2026 (a fase os confere e completa, sem inventar):
  - **Administrador** é uma lista de e-mails na variável de ambiente `ADMIN_EMAILS` (`is_admin_email` em `backend/auth_utils.py`). Não há tabela de cargos nem tela para conceder acesso; mudar quem é administrador exige mexer na configuração do servidor.
  - O token do administrador pode assumir qualquer ambiente (plataforma ou evento) e a checagem de administrador (`require_admin`) está espalhada por 9 arquivos de rotas (attendance, classes, courses, enrollments, events, insights, students, tracks, auth).
  - A aba "Acessos e perfis" do painel (`AdminPage.jsx`, `renderAcessosTab`) mostra o **perfil de cadastro** (`pf` pessoa física, `pj` pessoa jurídica, `not_informed`, de `RegistrationProfile`) e o log de acessos. Isso **não é cargo**: é um dado de inscrição.
  - Existem turmas (`ClassGroup`, `ClassStudent`), frequência (`attendance`), eventos com convidados (`EventEmail`) e vínculo confirmado (`EventMembership`). Não há conceito de professor nem de empresa.
  - O banco já tem `StudentLearningProfile` (perfil de aprendizagem), que é outro assunto (Bloco 17).
- A fase não decide nada: o que depende do dono vira dúvida em `_plan/_duvidas/Bloco_20_cargos_e_acessos.md`.

## Depende de
- nada

## Escopo
- Pode mexer: `_plan/Implementacao/Bloco_20/Problema.md` (novo, o documento da fase). Só leitura de `backend/` e `src/`.
- Não mexer: qualquer código, `Retorno/`, `Verificacao/`, as dúvidas já fechadas de outros blocos.

## Conteúdo do documento `Problema.md`
1. **Hoje**: quem é administrador, como se vira administrador, o que cada rota exige, o que o painel mostra em "Acessos e perfis" (com arquivos e linhas).
2. **O que falta**, em frases do dono: criar administradores, delegar, cargos professor, empresa e aluno.
3. **Mapa de rotas** em uma tabela: rota, quem acessa hoje (administrador, o próprio aluno, qualquer logado), para a dúvida de "o que cada cargo pode".
4. **Vocabulário**: cargo (o que a pessoa é na plataforma), perfil de cadastro (pf/pj), perfil de aprendizagem (Bloco 17) e membro de evento; para não misturar.
5. **Riscos conhecidos** (por exemplo: o administrador atual não pode perder acesso; delegação é sensível à segurança).
6. **Dados pessoais por rota** (regra do dono, 24/12/2026: dado pessoal é só dos administradores; os outros cargos veem no máximo nome, quantidade de alunos, frequência e progresso). Uma tabela com os campos pessoais que cada rota de administrador devolve hoje (e-mail, IP anonimizado, tipo de pessoa, convites), para saber o que precisará de versão filtrada.

## Cobertura de testes
- Não se aplica: fase de documentação, sem código.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Existe `_plan/Implementacao/Bloco_20/Problema.md` com as seis seções acima.
- [ ] 2. A tabela de rotas lista todas as rotas que usam `require_admin` e confere com `grep require_admin backend/routes/`.
- [ ] 3. Cada afirmação sobre o código cita arquivo e função e bate com o que está no repositório.
- [ ] 4. Nenhum arquivo fora de `_plan/Implementacao/Bloco_20/` foi alterado.

## Handoff de deploy
Nada a publicar: só documento. Sem VPS e sem upload de frontend.
