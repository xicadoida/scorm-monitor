# Bloco 20 · Fase 08: Tela provisória do professor e da empresa, e comentários (frontend)

Status: pendente

## Pedido
Dar tela ao professor e à empresa, permitir escrever e moderar comentários, e deixar um roteiro para o dono testar cada cargo.

## Premissas
- Decisão do dono: interface **temporária**, no visual atual, só para as funções existirem e serem testadas. Sem redesenho.
- Professor e empresa só veem nome, quantidade, frequência e progresso dos eventos deles. Professor comenta e, se liberado, lança frequência.
- A lista de comentários tem menu **"Filtrar"** no canto superior direito para professor e administrador: quem vê (todos, só administradores, públicos, ocultos), sobre (curso todo, Essentials, Hands On) e autor, com "Limpar filtros". O professor não tem a opção "Ocultos".
- Cada comentário novo começa como **administrativo**.
- **Fora desta fase:** mostrar o comentário público ao aluno no pop-up do curso. É do Bloco 10 (o pop-up e o estilo dos comentários são decididos lá; a Fase 00 do Bloco 10 cria essa tela, usando as rotas deste bloco).
- 🤖 A tela do professor e da empresa é uma página "Acompanhamento", aberta por um botão no dashboard para quem tem um desses cargos.
- 🤖 A moderação do administrador fica no detalhe do curso, na aba Cursos do painel.

## Depende de
- Fases 05, 06 e 07

## Escopo
- Pode mexer: `src/pages/RolePage.jsx` (novo, e CSS próprio se precisar), `src/components/CourseComments.jsx` (novo), `src/utils/roles.js`, `src/utils/comments.js` (novo), `src/pages/AdminPage.jsx` (só o detalhe do curso), `src/pages/Dashboard.jsx` (botão), `src/App.jsx` (rota interna), `src/utils/appHistory.js` (página interna nova), `tests/frontend/`, `_plan/Implementacao/Bloco_20/roteiro_de_teste.md` (novo).
- Não mexer: pop-up do curso, tela da trilha, cartões de curso, `backend/`, `public/`.

## O que fazer
1. **Acompanhamento:** escolher o evento (quando houver mais de um) e ver, em abas simples: Alunos (nome e quantidade), Frequência, Progresso e, só para professor, Cursos com comentários. Professor liberado muda o status de presença ali.
2. **`CourseComments`:** lista, menu Filtrar, escrever, editar, apagar (professor) e ocultar ou reexibir (administrador). Usado na página de acompanhamento e no detalhe do curso do painel. Feito para o Bloco 10 poder reaproveitar.
3. **Entrada:** botão no dashboard só para quem tem cargo de professor ou empresa; aluno comum não vê nada novo.
4. **Roteiro de teste** em linguagem simples: como o mestre concede cada cargo, por onde cada um entra, o que deve ver e o que não deve ver.

## Cobertura de testes
- `tests/frontend/`: filtro de comentários (cada critério, combinado e limpo; professor sem "Ocultos"); quem vê o botão de acompanhamento e quais abas; histórico do navegador com a página nova.
- `npm run lint` e `npm run build`.

## Handoff de deploy
Upload manual do frontend na Hostinger, só depois do backend publicado. VPS: ver Bloco X.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Professor e empresa abrem "Acompanhamento" e veem nomes, frequência e progresso só dos eventos deles, sem e-mail em nenhuma tela.
- [ ] 2. Professor escreve, edita e apaga comentários (padrão administrativo) e lança frequência só quando liberado; empresa não tem nenhum botão de escrita.
- [ ] 3. Administrador vê, filtra, oculta e reexibe comentários no detalhe do curso, e o menu Filtrar segue os três critérios.
- [ ] 4. Aluno sem cargo não vê botão nem tela nova.
- [ ] 5. Existe `roteiro_de_teste.md` cobrindo os cargos, e `node --test tests/frontend/*.test.mjs`, `npm run lint` e `npm run build` passam.
