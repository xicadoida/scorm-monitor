# Bloco 22 · Fase 09: Montagem da tela, remoção da seção provisória, celular e roteiro de teste (frontend)

Status: pendente

## Pedido
Fechar o painel de permissões na ordem que o dono escolheu, tirar a seção `Cargos` provisória do Bloco 20 e deixar a aba **Acessos e perfis** conferida em cada cargo e em cada largura.

## Premissas
- Visual escolhido pelo dono (28/12/2026), prévia `_plan/Implementacao/Bloco_22/modelos/painel_permissoes_admin.html#cab-E1-m-cmk-g1-x2-u1`:
  - **Ordem dos blocos, de cima para baixo:** 1º **Conceder um cargo** (Fase 07), 2º **O que cada cargo pode** (Fase 06), 3º **Pessoas e cargos** (Fase 08).
  - **Quem olha:** o mestre vê os três blocos. O **delegado** vê só a matriz em tabela (Fase 06); os blocos Conceder e Pessoas e cargos ficam escondidos.
  - **Interruptor "manter KPIs, perfis e últimos acessos de hoje": ligado.** Ou seja: o que a aba **Acessos e perfis** já mostra (os números de cadastros, logins e pessoas que acessaram; "Perfis de cadastro"; "Últimos acessos"; filtros e auditoria, conforme a Fase 09 do Bloco 23) fica **por cima**, e os três blocos de permissões vêm **abaixo**.
  - Pedir confirmação antes de revogar e mostrar o mestre fixo: **ligados** (Fase 08).
  - Estilos não escolhidos (G2 a G5, X1, X3, X4, E2 a E4, U2 a U4, pop-up de conceder cargo) **não entram**.
- Administrador de evento, consulta, professor e empresa não veem nenhum dos três blocos (a aba `Acessos e perfis` não aparece para consulta; para administrador de evento segue como `panelAccess` de `src/utils/roles.js` decide). Quem manda é `panelAccess`; a API já recusa o resto.
- A seção `Cargos` provisória (tabela e formulário do Bloco 20, Fase 07, hoje em `AdminPage.jsx` ou, depois da Fase 09 do Bloco 23, em `src/pages/admin/AcessosTab.jsx`) é **substituída** pelos três blocos novos e removida, com o CSS e o código que só ela usava.
- Nada do que o painel fazia some: conceder, alterar frequência e cursos, revogar e ver a lista continuam possíveis, agora pelos blocos novos.
- O menu flutuante "Protótipo" **não** vai para o site.
- Não publica nada: build e testes locais.

## Depende de
- Fases 06, 07 e 08 deste bloco; Fase 09 do Bloco 23

## Escopo
- Pode mexer: `src/pages/admin/AcessosTab.jsx`, `src/pages/AdminPage.jsx` (só para remover o que a seção provisória usava), `src/components/admin/` (ajustes de espaçamento ou escopo CSS dos componentes das Fases 06 a 08), `tests/frontend/`, `_plan/Implementacao/Bloco_22/roteiro_de_teste.md` (novo).
- Não mexer: `backend/`, `public/`, telas do aluno, `src/utils/roles.js` (só leitura).

## O que fazer
1. Montar a ordem Conceder, Matriz, Pessoas e cargos abaixo dos blocos de KPIs, perfis e últimos acessos; mestre vê tudo, delegado só a matriz.
2. Remover a seção `Cargos` provisória e o que ficou sem uso (estados, funções, CSS, testes que só a cobriam passam a cobrir os blocos novos).
3. **Revisar testes defasados antes de entregar**, inclusive os `*.browser.mjs` do painel (`adminRoles`, `adminAccess`, `courseCode`): atualizar `adminRoles.browser.mjs` para os blocos novos (conceder, revogar, alterar pela tela nova).
4. Conferir em 1280, 1024 e 500 px a aba inteira para o mestre e para o delegado, e uma vez com `Acessos e perfis` aberta por um administrador de evento.
5. Escrever `_plan/Implementacao/Bloco_22/roteiro_de_teste.md`: passo a passo para o dono testar à mão (conceder cada cargo, trocar cargo e evento no pop-up, revogar com e sem confirmação, desligar e devolver poderes na matriz, tentar passar do teto, ver o delegado só com a matriz), com o resultado esperado em cada passo e o que **não** testar (dados reais).

## Cobertura de testes
- `adminRoles.browser.mjs` atualizado, mais os `*.browser.mjs` novos das Fases 06 a 08, todos passando.
- Teste de navegador da ordem e da visibilidade: mestre vê os três blocos na ordem e os KPIs por cima; delegado vê só a matriz; consulta não vê a aba.
- `node --test tests/frontend/*.test.mjs` (arquivo a arquivo se o cache do Vite der EBUSY), `npm run lint` e `npm run build`.

## Handoff de deploy
Upload manual do frontend na Hostinger (`dist/assets/` e depois `dist/index.html`), só depois do backend das Fases 01 a 05 publicado e da migração da Fase 03 rodada. VPS: ver Bloco X.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Para o mestre, a aba mostra, de cima para baixo: KPIs, perfis e últimos acessos; Conceder um cargo; O que cada cargo pode; Pessoas e cargos.
- [ ] 2. O delegado vê só a matriz em tabela abaixo dos KPIs; consulta não abre a aba.
- [ ] 3. A seção `Cargos` provisória não existe mais, e conceder, alterar e revogar funcionam pelos blocos novos (`adminRoles.browser.mjs` atualizado e passando).
- [ ] 4. A aba fecha em 1280, 1024 e 500 px sem sobreposição nem tela quebrada por 403.
- [ ] 5. `roteiro_de_teste.md` existe; `node --test tests/frontend/*.test.mjs`, os `*.browser.mjs` do painel, `npm run lint` e `npm run build` passam.
