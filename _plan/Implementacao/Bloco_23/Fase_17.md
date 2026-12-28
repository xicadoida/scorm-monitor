# Bloco 23 · Fase 17: Backend: e-mails do sistema

Status: pendente

## Pedido
O dono quer o protótipo do Bloco 23 como o modo administrador do LMS, com tudo o que ele mostra funcionando. Guardar o modelo de três e-mails e enviar o lembrete quando o administrador mandar.

## Premissas
- Três modelos: lembrete de acesso (7 dias sem acesso), convite de evento (5 dias sem confirmação) e próximo curso da trilha. Campos: assunto, título, texto, texto do botão e rodapé. Variáveis: `{nome}`, `{curso}`, `{trilha}`, `{evento}`, `{dias}`.
- Ordem das partes do e-mail: logo, título, texto, botão, rodapé, numa constante (a escolha do dono na prévia pode mudá-la na Fase 20). Logo em PNG, não SVG. Texto do usuário sempre escapado no HTML.
- **Nada sai sozinho.** As três regras são gravadas como desligadas; o disparo automático depende de tarefa agendada no servidor (ver Bloco X).
- Envio manual do lembrete: primeiro devolve a quantidade de pessoas; só envia com a confirmação. `Enviar teste para mim` envia só ao e-mail de quem pediu.
- 🤖 O rodapé traz um link que funciona para não receber mais lembretes; quem saiu não entra nos envios.
- 🤖 Só mestre e delegado editam modelos e enviam. Use `backend/email_service.py`; nos testes, o envio é trocado por um falso: nenhum e-mail real sai.
- Backend FastAPI em `backend/`, rotas em `backend/routes/`, modelos em `models.py`, pedidos em `schemas.py`. Testes com `unittest`: `python -m unittest discover -s tests -v` (de dentro de `backend/`).
- Coluna ou tabela nova entra com um script `backend/migrate_*.py` que pode rodar de novo sem estragar; rodar só em banco local. Publicação no servidor: ver Bloco X.
- Permissão conferida na rota. Dado pessoal (e-mail e afins) só para administradores; empresa vê no máximo o nome.

## Depende de
- nada

## Escopo
- Pode mexer: `backend/`.
- Não mexer: `public/scorm/`, telas do aluno e a dock do administrador na tela do aluno (`src/components/AdminDock.jsx`, `AdminDock.css`, `src/utils/adminDock.js`).

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Salvar e restaurar o padrão de cada modelo funcionam (teste).
- [ ] 2. O envio sem confirmação não envia nada; com confirmação envia só a quem está há 7 dias sem acesso e não saiu da lista (teste com envio falso).
- [ ] 3. Cargo sem permissão recebe 403; o link de saída exige um código válido (teste).
- [ ] 4. `python -m unittest discover -s tests -v` passa (rodado de dentro de `backend/`).
