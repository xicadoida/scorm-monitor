# Bloco 01 · Fase 01: Backend, troca de ambiente do administrador

Status: pendente

## Pedido
O administrador (e-mail em `ADMIN_EMAILS`) precisa poder trocar de ambiente sem sair e entrar de novo: da plataforma padrão para um evento (por exemplo, o evento `test`) e de volta. Hoje o ambiente é fixado no login, pelo `event_slug`, e vai dentro do token assinado (campo `evt`). Crie uma rota só para administrador que emite um novo token com o ambiente escolhido, e cubra com testes.

## Premissas
- O ambiente ativo da sessão vive no token (`evt`), criado por `create_access_token(student, active_event_id)` em `backend/auth_utils.py`. Reaproveitar isso é mais simples do que criar um estado novo no servidor.
- `get_current_user` já aceita administrador com qualquer `evt`, sem exigir membership de evento. Por isso um token com `evt` de um evento ativo funciona para ele em `/courses/public`, `/students/{code}/courses` e `/attendance/students/{code}`. Isso foi lido no código, não reproduzido no navegador.
- A rota nova usa `require_admin` e fica em `backend/routes/auth.py`, ao lado de `login` e `logout`. Segue o padrão do repositório (autorização na borda da rota).
- Evento inexistente, inativo ou arquivado é recusado. Escolha sem evento (`event_slug` nulo) volta ao ambiente padrão.
- A resposta tem o mesmo formato do login (`access_token`, `student` com `event` e `is_admin`), para o frontend reaproveitar o código que já trata o login.
- Registrar o evento de acesso com `record_access_event`, como o login faz.
- O novo token não invalida o anterior: a revogação continua por `auth_token_version`, que não muda aqui.

## Depende de
- nada

## Escopo
- Pode mexer: `backend/routes/auth.py`, `backend/schemas.py` (corpo da requisição), `backend/tests/` (novo arquivo `test_admin_switch_event.py`).
- Não mexer: `backend/models.py`, `backend/migrate_*.py` (sem mudança de banco), `backend/auth_utils.py` (só ler), frontend, `public/scorm/`.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Existe `POST /auth/switch-event` e, com token de administrador e um `event_slug` de evento ativo, responde `success: true` com um `access_token` cujo `evt` é o id desse evento e com `student.event` preenchido.
- [ ] 2. Com `event_slug` nulo (ou ausente), o token devolvido não tem `evt` e `student.event` é `null`.
- [ ] 3. Slug inexistente, evento inativo e evento arquivado recebem resposta de erro e nenhum token novo.
- [ ] 4. Conta que não é administrador (aluno) recebe 403 nessa rota.
- [ ] 5. Com o token novo (`evt` do evento), `GET /courses/public` de administrador devolve só cursos desse evento e o campo `event` preenchido; sem `evt`, devolve só cursos sem evento.
- [ ] 6. `python -m unittest discover -s tests -v`, em `backend/`, passa inteiro, incluindo os testes novos.
