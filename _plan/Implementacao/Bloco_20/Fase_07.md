# Bloco 20 · Fase 07: Tela provisória de cargos e painel por cargo (frontend)

Status: pendente

## Pedido
Dar tela ao que o backend já faz para os administradores: o mestre concede cargos; delegado, administrador de evento e consulta usam o painel, cada um só com o que pode.

## Premissas
- Decisão do dono (24/12/2026): toda a lógica agora, com **botões e interface temporários**; o desenho final vem com o novo design do painel. **Sem redesenho:** mesmos estilos, tabelas e botões já usados em `AdminPage.jsx`.
- O backend já protege tudo (Fases 02 a 05). A tela só esconde ou desliga; nunca é a proteção.
- `student.is_admin` = mestre ou delegado; `student.is_master` = mestre; `student.roles` = cargos. Ao abrir o painel, buscar `GET /roles/me` (o que está no `localStorage` pode estar velho).
- 🤖 A concessão de cargos é uma seção "Cargos" dentro da aba **Acessos e perfis**, visível só ao mestre.
- 🤖 O que cada um vê no painel:

| Cargo | Abas | Ações |
|---|---|---|
| Mestre | todas, com a seção Cargos | todas |
| Delegado | todas, sem a seção Cargos | todas, menos as contas protegidas (a API recusa; mostrar a mensagem) |
| Administrador de evento | todas, só com dados dos eventos dele | sem cadastrar aluno, renomear, redefinir senha, excluir conta, criar ou arquivar evento; sem seletor de ambiente e sem relatório de outros eventos |
| Consulta | Alunos, Cursos, Turmas, Frequência, Eventos (**sem** Acessos e perfis) | botões de criar, editar, apagar, enviar arquivo e conceder desligados; alunos sem e-mail, tipo e convites |

- Professor e empresa não usam este painel (tela na Fase 08).

## Depende de
- Fases 03, 04 e 05

## Escopo
- Pode mexer: `src/utils/roles.js` (novo), `src/pages/AdminPage.jsx`, `src/pages/ReportPage.jsx`, `src/pages/Dashboard.jsx` (entrada do painel), `src/App.jsx` (quem abre `admin` e `report`), `tests/frontend/`.
- Não mexer: telas do aluno, `public/`, `backend/`.

## O que fazer
1. `src/utils/roles.js` (puro): dado `is_master`, `is_admin` e `roles`, responde se abre o painel, quais abas, se é só leitura e quais ações aparecem.
2. Dashboard e App: a barra de administrador aparece também para administrador de evento e consulta (sem seletor de ambiente para eles). Usar `roles.js` no lugar de `isAdmin` só onde o assunto é o painel; comportamentos de aluno com `isAdmin` continuam como estão.
3. Painel: filtrar abas e ações; carregar só o que o cargo pode (um 403 não pode deixar a tela vazia). Consulta lê alunos por `GET /views/students` e o relatório por `GET /views/sessions`.
4. Turmas: administrador de evento escolhe o evento ao criar a turma.
5. Seção **Cargos** (mestre): tabela com pessoa, cargo, evento, lança frequência, cursos; botão revogar (com confirmação); formulário de concessão (e-mail ou código, cargo, evento quando o cargo pede, chave de frequência e cursos quando é professor).

## Cobertura de testes
- `tests/frontend/roles.test.mjs`: cada linha da tabela, combinação de dois cargos e conta sem cargo.
- Testes que hoje dependem de `is_admin` no Dashboard e no painel atualizados (conferir também `*.browser.mjs`).
- `npm run lint` e `npm run build`.

## Handoff de deploy
Upload manual do frontend na Hostinger, só depois do backend publicado. VPS: ver Bloco X.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Só o mestre vê a seção Cargos, e por ela concede, edita e revoga cada um dos cinco cargos.
- [ ] 2. Delegado, administrador de evento e consulta veem as abas e ações da tabela, sem tela quebrada por 403.
- [ ] 3. Consulta não tem nenhum botão de escrita ligado nem coluna de e-mail, tipo de pessoa ou convite.
- [ ] 4. Para o mestre e para o aluno comum, o painel e o dashboard continuam como antes.
- [ ] 5. `node --test tests/frontend/*.test.mjs`, `npm run lint` e `npm run build` passam.
