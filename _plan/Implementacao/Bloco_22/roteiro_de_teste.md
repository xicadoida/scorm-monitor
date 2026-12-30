# Bloco 22: roteiro de teste à mão da aba `Acessos e perfis`

Teste no seu computador, com um banco novo e só contas de mentira. Nada aqui publica nem toca na VPS.

## Preparo

Comandos de Linux, a partir da raiz do projeto. No Windows, as variáveis e o Python mudam: veja `docs/ARQUITETURA_EXECUCAO_LOCAL.md`.

**Terminal 1 (API).** Cria o banco `.venv-c001/roteiro.db` e sobe a API. Se a porta 8000 já estiver em uso, pare a outra API antes.

```bash
cd backend
export DATABASE_URL=sqlite:///../.venv-c001/roteiro.db
export AUTH_SECRET=roteiro-local-chave-descartavel-com-mais-de-32-caracteres
export ADMIN_EMAILS=mestre.roteiro@example.com
export EMAIL_PROVIDER=
export SCORM_FTP_HOST=127.0.0.1
export SCORM_FTP_PORT=1

../.venv-c001/bin/python - <<'EOF'
from datetime import datetime
from database import Base, engine, SessionLocal
from models import Student, Event, Course
from security import hash_password

Base.metadata.create_all(engine)
db = SessionLocal()
for codigo, nome, email in [
    ('ROT-MST', 'Mestre Roteiro', 'mestre.roteiro@example.com'),
    ('ROT-DEL', 'Delegado Teste', 'delegado.roteiro@example.com'),
    ('ROT-PES', 'Pessoa Teste', 'pessoa.roteiro@example.com'),
]:
    db.add(Student(student_code=codigo, name=nome, email=email,
                   password_hash=hash_password('senha-do-roteiro-123'), email_verified_at=datetime.utcnow()))
alfa = Event(name='Evento Alfa', slug='alfa', active=True)
beta = Event(name='Evento Beta', slug='beta', active=True)
db.add_all([alfa, beta])
db.flush()
for codigo, titulo, evento in [('A1', 'Curso Alfa Um', alfa), ('A2', 'Curso Alfa Dois', alfa), ('B1', 'Curso Beta Um', beta)]:
    db.add(Course(course_code=codigo, title=titulo, event_id=evento.id, active=True, scorm_path='roteiro'))
db.commit()
print('banco do roteiro pronto')
EOF

../.venv-c001/bin/python -m uvicorn main:app --reload
```

**Terminal 2 (site).** `npm run dev` e abra exatamente `http://localhost:5173` (com `127.0.0.1` a API recusa a origem).

| Conta | E-mail | Senha |
|---|---|---|
| Mestre | `mestre.roteiro@example.com` | `senha-do-roteiro-123` |
| Delegado (ganha o cargo no passo 2) | `delegado.roteiro@example.com` | `senha-do-roteiro-123` |
| Pessoa que recebe os cargos | `pessoa.roteiro@example.com` | `senha-do-roteiro-123` |

Para entrar com outra conta, use uma janela anônima ou saia antes. Se aparecer a escolha de ambiente, escolha a plataforma. Para recomeçar do zero, pare a API, apague `.venv-c001/roteiro.db` e rode o preparo de novo.

## 1. A aba do mestre

| Faça | Esperado |
|---|---|
| Entre como mestre, `Painel admin`, menu `Acompanhamento` > `Acessos e perfis` | De cima para baixo: filtros, números, `Perfis de cadastro` e `Últimos acessos`, as duas listas que abrem (auditoria e origens), `Conceder um cargo`, `O que cada cargo pode`, `Pessoas e cargos`. Não há mais a seção `Cargos` |

## 2. Conceder cada cargo (cartão `Conceder um cargo`)

| Faça | Esperado |
|---|---|
| Clique em `Conceder cargo` sem preencher | "Informe o e-mail ou o código da pessoa." |
| `delegado.roteiro@example.com`, `Administrador delegado` | "Administrador delegado concedido a Delegado Teste." |
| `pessoa.roteiro@example.com`, `Administrador de evento`, sem evento | "Selecione o evento do cargo." |
| Escolha `Evento Alfa` e conceda | "Administrador de evento concedido a Pessoa Teste." |
| A mesma pessoa, `Consulta` | "Consulta concedido a Pessoa Teste." |
| `Professor`, `Evento Alfa`, sem curso | "Escolha ao menos um curso para o professor." |
| Busque `um`, aperte Enter (deixe a frequência desmarcada) e conceda | "Professor concedido a Pessoa Teste." |
| `Empresa`, `Evento Alfa` | "Empresa concedido a Pessoa Teste." |
| `Consulta` de novo | "Esta pessoa já tem este cargo." |
| `ninguem@example.com`, `Consulta` | "Conta não encontrada ou desativada." |
| `mestre.roteiro@example.com`, `Consulta` | "O administrador mestre não recebe cargos." |
| Olhe `Pessoas e cargos` | `Pessoa Teste` com quatro etiquetas (administrador de evento, consulta, professor e empresa) e, em detalhes, "só vê frequência · 1 curso" |

## 3. Trocar cargo e evento (clique no nome `Pessoa Teste`)

| Faça | Esperado |
|---|---|
| No quadro `Professor · Evento Alfa`, marque `Liberado para lançar frequência`, busque `dois`, Enter, `Salvar mudança` | "Detalhes salvos." |
| No quadro `Empresa · Evento Alfa`, troque o evento para `Evento Beta` e salve | "Empresa · Evento Alfa passa a Empresa · Evento Beta." |
| No quadro `Empresa · Evento Beta`, `Mudar para` `Consulta` e salve | "Esta pessoa já tem este cargo." e nada muda |
| No quadro `Administrador de evento · Evento Alfa`, `Mudar para` `Empresa` e salve | "Administrador de evento passa a Empresa." |
| Em `Dar outro cargo`: `Administrador de evento`, `Evento Beta`, `Adicionar cargo` | "Administrador de evento concedido a Pessoa Teste." |

## 4. Revogar, cancelando e confirmando

A confirmação está sempre ligada: não existe revogar sem ela.

| Faça | Esperado |
|---|---|
| No pop-up, `Revogar` no quadro `Consulta` e depois `Cancelar` | O quadro continua |
| `Revogar` de novo e confirme | "Cargo revogado." e o quadro some |
| Feche o pop-up. Na tabela, clique no × de `Empresa · Evento Alfa` e `Cancelar` | A etiqueta continua |
| Clique no × de novo e `Revogar` | "Cargo revogado." Sobram `Professor · Evento Alfa`, `Empresa · Evento Beta` e `Administrador de evento · Evento Beta` |
| Olhe a linha `Mestre Roteiro` e clique no nome | Etiqueta "Administrador mestre · fixo" sem ×; o pop-up só mostra, sem campo nenhum |

## 5. Desligar e devolver poderes (`O que cada cargo pode`)

O número de pessoas em cada cartão só se atualiza ao reabrir a aba (troque de aba e volte).

| Faça | Esperado |
|---|---|
| `Administrador de evento`: desligue `Ver o painel` | `Criar e editar…` desliga junto; contador 4/6 |
| Ligue `Criar e editar…` | `Ver o painel` liga junto; contador 6/6 |
| `Professor`: desligue `Ver frequência e progresso` | `Lançar frequência` desliga junto; 1/3 |
| Ligue `Lançar frequência` | Os dois voltam; 3/3 |
| Tente passar do teto: clique em `Baixar o pacote SCORM` ou `Conceder e revogar cargos` de qualquer cartão | Só o cadeado "Fora do teto": não há interruptor para clicar |
| `Administrador delegado`: desligue `Comentários dos cursos` e recarregue a página | O poder continua desligado; 6/7. Deixe assim para o passo 6 |

## 6. O delegado vê só a matriz

| Faça | Esperado |
|---|---|
| Em janela anônima, entre como delegado e abra `Acessos e perfis` | Números, perfis e acessos; abaixo, só `O que cada cargo pode`, em tabela. Sem `Conceder um cargo`, sem `Pessoas e cargos`, sem interruptor |
| Na linha `Administrador delegado`, coluna `Comentários dos cursos` | "Desligado" |
| Volte ao mestre e clique em `Restaurar padrão` no cartão do delegado | Todos os poderes ligados; 7/7 |

## 7. Administrador de evento e consulta

| Faça | Esperado |
|---|---|
| Entre como `Pessoa Teste` (hoje administra o `Evento Beta`) e abra `Acessos e perfis` | Só os números, perfis e acessos. Nenhum dos três blocos e nenhuma mensagem de erro |
| Como mestre, conceda `Consulta` a `Pessoa Teste` e revogue o `Administrador de evento`. Saia e entre de novo como `Pessoa Teste` | O menu não tem `Acessos e perfis` |

## 8. Larguras

Com as ferramentas do navegador (F12, modo de dispositivo), veja a aba do mestre e a do delegado em 1280, 1024 e 500 px.

Esperado: nada em cima de nada e a página sem rolagem para o lado. Os cartões da matriz ficam em 3, 2 e 1 coluna. Em 500 px, as tabelas rolam para o lado dentro da própria caixa e o pop-up da pessoa ocupa quase a tela toda.

## O que não testar

- **Dados reais.** Não rode este roteiro contra `https://api.iaclube.help`, contra o banco de produção nem com contas de alunos de verdade: conceder, revogar e desligar poder valem na hora.
- **E-mail e publicação SCORM:** estão desligados de propósito no preparo.
- **O efeito de cada poder no resto do painel.** Desligar um poder não esconde abas nem botões; quem recusa é a API, na ação seguinte. Este roteiro confere só a aba `Acessos e perfis`. Em especial, com `Dado pessoal` desligado o delegado ainda recebe os e-mails (visto em 30/12/2026, pendência do Retorno da Fase 09).
