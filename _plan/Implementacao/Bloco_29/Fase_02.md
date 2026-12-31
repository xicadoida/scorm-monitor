# Bloco 29 · Fase 02: Backend: avisar quando o banco está desatualizado
Status: pendente

## Pedido
O dono quer uma revisão da lógica da página de Início: abriu os dois servidores e a tela mostrou erro 500, sem saber se o banco estava vazio ou se era outra coisa.

## Premissas
- Diagnóstico de 31/12/2026, numa cópia do banco local: `GET /students/{código}/courses` respondia 500 com `no such column: enrollments.source`. O código do Bloco 26 entrou sem `backend/migrate_add_enrollment_source.py` ter rodado no banco. O banco não estava vazio (1 aluno, 103 cursos, 54 trilhas, 2 inscrições). Na cópia, depois da migração, a rota respondeu 200. Faltavam também `email_optouts`, `email_rule_settings` e `email_send_log` (`migrate_add_email_rules.py`).
- 🤖 A API confere na partida se o banco tem as tabelas e colunas dos modelos e escreve no log o que falta e qual `migrate_*.py` rodar. Não roda migração sozinha nem cria tabela: criação automática de esquema é desligada por decisão do projeto.
- 🤖 A API continua subindo mesmo com o banco desatualizado; só avisa.
- 🤖 O mesmo teste vira um comando só de leitura, para rodar antes de publicar.
- 🤖 Nenhum nome de tabela ou coluna aparece na resposta HTTP.

## Entrega
- Verificação de esquema em um módulo próprio do backend, chamada na partida.
- Comando `backend/check_schema.py`, só leitura, que sai com código diferente de zero quando falta algo.
- README: no passo de subir localmente (Linux e Windows), rodar o comando e o que fazer se faltar migração.

## Depende de
- Fase 01 verificada.

## Escopo
- Pode mexer: `backend/` (fora as migrações), `README.md`.
- Não mexer: `public/scorm/`, `.htaccess`, `.env*`, o banco local do dono (use cópia ou banco descartável), os outros arquivos de `_plan/`.

## Cobertura de testes
Testes com banco completo, sem uma coluna, sem uma tabela e vazio. No fim: `python3 -m unittest discover -s tests` em `backend/` (no ambiente `.venv-c001`), `node --test tests/frontend/*.test.mjs`, `npm run lint` e `npm run build`.

## Checklist de verificação (critérios de aceite)
> Estes itens são a base para seguir em frente; a próxima fase só começa depois de confirmados em `Verificacao`.

- [ ] Com um banco sem `enrollments.source`, o log da partida e o comando citam a coluna e `migrate_add_enrollment_source.py`
- [ ] Com o banco em dia, o comando sai com código zero e a partida não avisa nada
- [ ] O banco não é alterado pela verificação (teste)
- [ ] Testes, lint e build passam

## Handoff
Backend (VPS). Sem migração.
