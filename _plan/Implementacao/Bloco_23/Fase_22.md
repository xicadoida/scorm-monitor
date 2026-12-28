# Bloco 23 · Fase 22: Varredura de sobras e remoção

Status: pendente

## Pedido
Última fase do bloco. Durante a Fase 01 o implementador criou uma gaveta lateral (pelo texto antigo da fase), tirou captura de tela e só depois apagou. O dono quer garantia de que não ficou nada parecido: código, estilo, teste ou texto que algum plano pediu, o desenho novo não usa e nenhuma tela chama. Procurar essas sobras no front-end do painel e **remover** as que forem provadamente sem uso.

## Premissas
- Roda **depois** de todas as outras fases do bloco (a 10 e a 11 estão dispensadas). Antes disso o que parece sobra pode ainda ser usado por uma fase futura.
- Decisão do dono: **sem gaveta (painel lateral) em lugar nenhum** do modo admin. Tudo abre em janela (pop-up) centralizada. Procurar por `gaveta`, `drawer`, `dr-`, `translateX`, `position: fixed` com `right: 0`, `slide`, e por componente, estilo, teste ou texto que as sustente.
- Desenho de referência do bloco: `_plan/Implementacao/Bloco_23/modelos/painel_admin_v2.html`, estilo V4. Do v2 **não** entram: tela `Pareadores` e botões `Parear` e `Ligar`, `Permissões admin`, pílula `← Visão do aluno` solta, `Restaurar evento`, bloco `Ícone e Header da plataforma do evento` (dúvida 20), painel `Protótipo` e avisos `(simulado)`. Qualquer vestígio disso no código é sobra.
- Procurar também: componentes de `src/components/admin/` e telas de `src/pages/admin/` que ninguém importa; funções, hooks e utilitários exportados sem uso (`src/utils/`); props que nenhuma chamada passa; classes `.adm-` sem uso no JSX; variáveis CSS sem uso; estado em `AdminPage.jsx` que nenhuma tela lê; rotas de API chamadas pelo front que a tela nova abandonou; testes (`*.test.mjs`, `*.browser.mjs`, `backend/tests/`) que cobrem só código já removido; botão ou campo sem efeito; texto de aviso falso (`simulado`, `em breve`, `TODO` de fase já entregue); arquivos soltos (capturas de tela, rascunhos) criados durante as fases fora de `_plan/`.
- **Prova antes de remover.** Só apagar o que passa nas três conferências: (1) busca de texto em `src/`, `tests/` e `backend/tests/` sem nenhum uso fora do próprio arquivo; (2) `npm run lint` e `npm run build` continuam passando; (3) a tela que poderia usar o item foi aberta no navegador (ou o teste dela passa). Na dúvida, **não apagar**: anotar no relatório.
- **Não remover**, só listar no relatório para o dono decidir: colunas, tabelas, rotas, migrações e schemas do `backend/` (são dado e API pública, mesmo se a tela não chamar); a aba `Acessos e perfis` e a seção `Cargos` (do Bloco 22, ficam como estão até lá, inclusive o estilo antigo que usam); `AdminDock`; `ReportPage`; telas do aluno; `public/scorm/`; `.htaccess`.
- Se uma sobra é, na verdade, algo que o desenho novo **mostra** e a tela não tem (falta, não sobra), não implementar aqui: anotar no relatório como lacuna.
- Relatório da fase lista, em duas tabelas curtas, o que foi removido (arquivo, o que era, como foi provado sem uso) e o que foi mantido por dúvida (arquivo, por quê). Se não achou nada, dizer isso com os comandos de busca usados.
- Nenhuma API, banco ou permissão muda. Nada do que o painel faz hoje some.
- `panelAccess` de `src/utils/roles.js` continua mandando (`tabs`, `shows`, `readOnly`, `coversEvent`).
- Se 5173 e 8000 já estiverem no ar, use-os; não suba outra instância.

## Depende de
- Fases 01 a 09, 12 a 21

## Escopo
- Pode mexer: `src/pages/AdminPage.jsx`, `src/pages/admin/`, `src/components/admin/`, `src/utils/` (só o que for sobra do painel), testes do painel, arquivos soltos criados pelas fases.
- Não mexer: `backend/` (só listar), `public/scorm/`, `.htaccess`, telas do aluno (`Dashboard.jsx`, `Journey.jsx`, `TrackDetail.jsx`, `LoginPage.jsx` e componentes que só elas usam); a dock do administrador na tela do aluno (`src/components/AdminDock.jsx`, `AdminDock.css`, `src/utils/adminDock.js`); a aba `Acessos e perfis` e a seção `Cargos`.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Busca por `gaveta`, `drawer`, `translateX` e `slide` em `src/` e `tests/` não acha componente, estilo nem teste de painel lateral; nenhum painel abre de lado em nenhuma tela do modo admin (conferido abrindo ficha de aluno, de evento e janela do curso).
- [ ] 2. Busca por `Pareador`, `Parear`, `Restaurar evento`, `simulado` e `Permissões admin` em `src/` não acha nada que o código novo use.
- [ ] 3. O relatório traz as duas tabelas (removido e mantido) e, para cada remoção, a prova de que não havia uso.
- [ ] 4. Nada do backend, da aba `Acessos e perfis`, da dock do aluno nem de `public/scorm/` foi alterado (`git diff --stat` mostra só front-end do painel e testes).
- [ ] 5. Revisar testes defasados antes de entregar. `node --test tests/frontend/*.test.mjs` (arquivo a arquivo se o cache do Vite der EBUSY), `npm run lint` e `npm run build` passam, e `python -m unittest discover -s tests -v` (de dentro de `backend/`) continua passando.
