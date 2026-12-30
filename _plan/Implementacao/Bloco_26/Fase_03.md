# Bloco 26 · Fase 03: Cancelar inscrição no pop-up do curso (frontend)

Status: pendente

## Pedido
No pop-up do curso, o aluno cancela a inscrição quando é permitido, confirma num segundo pop-up, e as telas se atualizam.

## Premissas
- Decisões do dono (29/12/2026): a opção fica no pop-up do curso; não aparece em curso concluído, de evento ou atribuído; no par, cada versão tem a sua. Ela aparece só com `can_unenroll` verdadeiro na lista de cursos do aluno.
- Desenho de referência (decisão do dono, 30/12/2026): `_plan/Implementacao/Bloco_26/modelos/popup_cancelar_inscricao.html#tnab-E3-ipskox` (só leitura). O menu "Protótipo" e os dados fictícios não vão para o site.

### A opção no pop-up do curso
- Etiqueta "Cancelar inscrição" com ícone de X em círculo, na linha das etiquetas da versão (tipo e horas), encostada à direita. Fundo branco, contorno de 1,5 px e letra em `--lms-navy`, 15 px, peso 600; no hover, contorno e letra em `colors.orangeHover`.
- A linha existe mesmo quando o curso não tem tipo nem horas. "Ir para o curso" não muda.

### O segundo pop-up
- Por cima do pop-up do curso, fundo azul translúcido, cartão branco de 440 px e cantos de 24 px, texto centralizado.
- De cima para baixo: ícone de alerta (triângulo num círculo claro); "Tem certeza que quer cancelar a sua inscrição?"; o nome do curso (com a versão, no par) em `--lms-orange`; "Todo o seu progresso e o tempo de estudo neste curso serão apagados e não voltam."; os botões.
- Botões um embaixo do outro, largura total, cantos de 12 px, também no celular. Em cima "Manter inscrição": fundo branco, borda e letra em `--lms-navy` (recebe o foco). Embaixo "Cancelar inscrição": fundo `--lms-orange`, letra branca.
- 🤖 `Esc`, o X e o clique fora fecham **só** a confirmação. Enquanto a chamada roda, o botão diz "Cancelando…", os dois ficam travados e a confirmação não fecha.
- Depois de cancelar: a confirmação fecha, o pop-up do curso continua aberto, a versão volta ao estado sem inscrição, e lista de cursos, progresso, jornada e tempo de estudo são recarregados.

## Depende de
- Fase 02

## Escopo
- Pode mexer: `src/components/CourseDetailModal.jsx` e `.css`, `src/components/CourseDetailPopup.jsx`, `src/components/Modal.jsx` e `.css`, um componente novo para a confirmação, `src/pages/TrackDetail.jsx` e `src/pages/Dashboard.jsx` (chamada e recarga), `src/utils/`, `tests/frontend/`.
- Não mexer: `backend/`, player SCORM, painel admin.

## O que fazer
1. Desenhar a etiqueta e a confirmação conforme as premissas, nos dois lugares que abrem o pop-up (trilha e `CourseDetailPopup`).
2. **Atenção ao `Modal`:** cada instância ouve `Esc` e `Tab` no `document`, então duas abertas fechariam juntas e disputariam o foco. Só a de cima pode responder. O painel admin usa o mesmo componente: não mudar o comportamento de um pop-up sozinho.
3. Chamar `DELETE /students/{student_code}/enrollments/{course_code}`. Em falha, mostrar a mensagem dentro da confirmação, com o utilitário de erros que o projeto já usa (`src/utils/serverErrors.js`, se existir).
4. Ao fechar a confirmação, devolver o foco à etiqueta; se ela sumiu, ao botão "Ir para o curso".

## Cobertura de testes
- Etiqueta só quando permitido.
- Desistir (botão, `Esc`, X, clique fora) não chama a API e mantém o pop-up do curso aberto.
- Falha da API mostra a mensagem e mantém a inscrição.
- Conferir no navegador, em 1280 e 375 px, contra a referência.

## Handoff de deploy
Upload manual do frontend, depois da Fase 02 publicada.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. A etiqueta aparece só quando `can_unenroll` é verdadeiro, nos dois lugares que abrem o pop-up (teste).
- [ ] 2. A confirmação tem os textos, a ordem e os botões das premissas; só "Cancelar inscrição" chama a API.
- [ ] 3. `Esc`, X e clique fora fecham só a confirmação, e um `Modal` sozinho continua se comportando como antes (teste).
- [ ] 4. Depois de cancelar, pop-up, Início e jornada mostram o curso sem inscrição.
- [ ] 5. `node --test tests/frontend/*.test.mjs`, `npm run lint` e `npm run build` passam.
