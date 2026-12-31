# Bloco 29 · Fase 01: Mapa da página de Início e falhas reproduzidas
Status: pendente

## Pedido
O dono quer uma revisão da lógica da página de Início: abriu os dois servidores e a tela mostrou erro 500, sem saber se o banco estava vazio ou se era outra coisa.

## Premissas
- Diagnóstico de 31/12/2026, numa cópia do banco local: `GET /students/{código}/courses` respondia 500 com `no such column: enrollments.source`. O código do Bloco 26 entrou sem `backend/migrate_add_enrollment_source.py` ter rodado no banco. O banco não estava vazio (1 aluno, 103 cursos, 54 trilhas, 2 inscrições). Na cópia, depois da migração, a rota respondeu 200. Faltavam também `email_optouts`, `email_rule_settings` e `email_send_log` (`migrate_add_email_rules.py`).
- 🤖 Esta fase só estuda e reproduz. Não muda código.
- Pontos de partida: `src/App.jsx`, `src/pages/Dashboard.jsx`, `backend/routes/`.
- Cenários: banco vazio; banco desatualizado (sem uma coluna ou tabela); aluno sem inscrição; cada pedido do Início falhando sozinho; API fora do ar.

## Entrega
`_plan/Implementacao/Bloco_29/mapa_inicio.md`: para cada pedido que o Início faz, a rota, o que a tela usa dele, o que aparece se falhar e se vier vazio. No fim, os defeitos encontrados, numerados, cada um com o passo para reproduzir e a fase que o trata (02, 03 ou nenhuma).

## Depende de
- Nada (o Bloco 28 não é pré-requisito).

## Escopo
- Pode mexer: `_plan/Implementacao/Bloco_29/mapa_inicio.md`.
- Não mexer: `public/scorm/`, `.htaccess`, `.env*`, o banco local do dono (use cópia ou banco descartável), os outros arquivos de `_plan/`. Nenhum código.

## Cobertura de testes
Reprodução com banco descartável; scripts fora do repositório.

## Checklist de verificação (critérios de aceite)
> Estes itens são a base para seguir em frente; a próxima fase só começa depois de confirmados em `Verificacao`.

- [ ] O mapa lista todos os pedidos que a página de Início faz, com arquivo e linha
- [ ] Cada cenário das premissas tem o resultado observado
- [ ] Cada defeito tem passo para reproduzir
- [ ] Nenhuma mudança de código

## Handoff
Nada a publicar.
