# Bloco 29 · Fase 03: Corrigir a página de Início quando algo falha ou vem vazio
Status: pendente

## Pedido
O dono quer uma revisão da lógica da página de Início: abriu os dois servidores e a tela mostrou erro 500, sem saber se o banco estava vazio ou se era outra coisa.

## Premissas
- Diagnóstico de 31/12/2026, numa cópia do banco local: `GET /students/{código}/courses` respondia 500 com `no such column: enrollments.source`. O código do Bloco 26 entrou sem `backend/migrate_add_enrollment_source.py` ter rodado no banco. O banco não estava vazio (1 aluno, 103 cursos, 54 trilhas, 2 inscrições). Na cópia, depois da migração, a rota respondeu 200. Faltavam também `email_optouts`, `email_rule_settings` e `email_send_log` (`migrate_add_email_rules.py`).
- Parte dos defeitos de `_plan/Implementacao/Bloco_29/mapa_inicio.md` marcados para a Fase 03.
- 🤖 A falha de um pedido não derruba o que os outros já trouxeram, e não pode ser lida como lista vazia (não dizer que o aluno não tem inscrição quando a lista falhou).
- 🤖 Usar as mensagens de `src/utils/serverErrors.js` e os componentes de erro que o Bloco 24 criou. Sem redesenhar a tela.
- 🤖 O que exigir escolha de texto novo ou de aparência não se corrige: vai para Pendências do relatório.

## Entrega
Correções e testes. No relatório, uma linha por defeito do mapa.

## Depende de
- Fase 02 verificada.

## Escopo
- Pode mexer: `src/`, `tests/`, `backend/routes/` (só para defeito do mapa).
- Não mexer: `public/scorm/`, `.htaccess`, `.env*`, o banco local do dono (use cópia ou banco descartável), os outros arquivos de `_plan/`.

## Cobertura de testes
Teste de função pura ou de navegador por defeito corrigido. No fim: `python3 -m unittest discover -s tests` em `backend/` (no ambiente `.venv-c001`), `node --test tests/frontend/*.test.mjs`, `npm run lint` e `npm run build`.

## Checklist de verificação (critérios de aceite)
> Estes itens são a base para seguir em frente; a próxima fase só começa depois de confirmados em `Verificacao`.

- [ ] Cada defeito marcado para esta fase está corrigido ou tem o motivo de não estar
- [ ] Com `GET /students/{código}/courses` respondendo 500, o Início mostra o aviso de falha, oferece tentar de novo e não afirma que não há cursos
- [ ] Com banco vazio, o Início abre sem erro
- [ ] Testes, lint e build passam

## Handoff
Frontend (upload manual) e, se houver mudança em rota, backend (VPS).
