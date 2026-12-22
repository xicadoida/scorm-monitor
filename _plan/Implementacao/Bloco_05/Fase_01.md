# Bloco 05 · Fase 01: Telas 4 e 5, descrição do problema e escolha pelo protótipo

Status: pendente

> Esta fase **não altera o site**. Ela descreve o problema por inteiro e leva o dono a escolher, no protótipo, como as telas devem ficar. O código só será planejado depois da escolha (registrada em `decisao.md`). As telas 6, 6.1, 6.2, 7 e 7.1 ficam para outros blocos.

## Pedido
Implementar duas telas do Figma (`_plan/figma_links.md`): **4 · Todos os cursos** (nó `44:1223`) e **5 · Todas as trilhas** (nó `950:3172`).

### O que o Figma mostra
- Cabeçalho comum: logo, pílulas Início, Cursos, Trilhas, Minha jornada, Conta e botão de sair; a aba da tela atual fica preenchida.
- Tela 4: título "Cursos", busca "Pesquise o curso", grade de 3 colunas com cartões azuis (nome, horas "00h", botão "Inscrever") e paginação numerada.
- Tela 5: título "Trilhas de Aprendizagem", busca "Pesquise a trilha", grade de 4 colunas com cartões de contorno azul (etiqueta T1/T2, nome, área, perfil, botão "Acessar") e paginação.

### O que o código tem hoje
- A aba "Todos os cursos" existe em `src/pages/Dashboard.jsx` (grade fluida, busca em pílula, paginação com setas). O cabeçalho atual não tem Trilhas nem Minha jornada (o menu novo é do Bloco 02).
- **Trilhas já existem no banco** (`tracks`, `track_courses` com posição, `track_profiles`, áreas e perfis; importadas pela migração C1), mas **nenhuma rota da API as expõe e o site não tem tela de trilhas**. Também não há nada que ligue o aluno a uma trilha.
- O Figma usa as cores `#0F3B6F` e `#E63616`; o tema do site usa `#152A47` e `#EF4923`.

### Pontos a decidir no protótipo
1. Estilo dos cartões (fiel ao Figma, atual, com capa ou lista).
2. Se haverá filtros por ferramenta, área e perfil (os dados já existem no banco) além da busca.
3. Paginação numerada ou "Carregar mais".
4. Quais cores valem (Figma ou tema do site).
5. Ordem dos elementos e comportamento nos ambientes de evento (item "Módulo" no lugar de "Curso"; evento mostra trilhas?).

## Premissas
- Telas 4 e 5 precisam do cabeçalho novo (Bloco 02, Fases 05 a 08, e Bloco 03). A ordem de execução será definida no planejamento.
- A rota de trilhas será nova e somente leitura; nenhuma fase altera dados de trilha.
- Texto de interface com no mínimo 15 px (preferência do dono, mesma do login).
- Nada publicado: build, upload manual do frontend e deploy da API na VPS ficam fora desta fase.

## Depende de
- Nada para a escolha de estilo. Para o código: Bloco 02 (menu) e uma rota de trilhas.

## Escopo
- Pode mexer: só `_plan/Implementacao/Bloco_05/` (README, `modelos/`, `decisao.md`).
- Não mexer: `src/`, `public/`, `backend/`, `index.html`, `public/scorm/`.

## Como abrir o protótipo
Duplo clique em `_plan/Implementacao/Bloco_05/modelos/catalogo.html`.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Li e entendi o problema (descrição acima).
- [ ] 2. Já sei qual é a decisão tomada sobre o protótipo construído: `decisao.md` existe, com estilo escolhido, ordem dos elementos, interruptores e a URL do estado.
- [ ] 3. `modelos/catalogo.html` abre sem servidor e mostra as telas 4 e 5 com a versão atual (A0), a fiel ao Figma e pelo menos 2 propostas novas.
- [ ] 4. Nenhum arquivo de `src/`, `public/` ou `backend/` foi alterado por esta fase.
