# Bloco 17 · Prioridade de visualização por área e perfis preferidos (problema anotado)

**Estado:** planejado em 24/12/2026, com 3 fases (abaixo). Abordagem definida pelo dono: a área e o perfil do aluno entram como filtros **já marcados** no catálogo. Decisões em `_plan/_duvidas/Bloco_17_prioridade_de_visualizacao.md`.

Origem: pedido do dono em 23/12/2026, ao prototipar a aba Conta (Bloco 12). O aluno do IAClube poderá escolher, no Perfil da Conta, uma **área padrão** e **perfis padrão**. A prévia do Bloco 12 já desenha essa escolha (ver `Bloco_12/README.md`); este bloco trata do que a escolha **faz** no resto da plataforma.

## Fases do bloco (estado em 24/12/2026)

| Fase | O que entrega | Depende de | Deploy |
|---|---|---|---|
| [01](Fase_01.md) | Backend: tabela `StudentAreaPreference`, perfil em `StudentLearningProfile`, rotas `GET` e `PUT /students/{código}/preferences` | nada | migração e VPS (adiada) |
| [02](Fase_02.md) | Aba Conta: seção com os menus Área e Perfil, salvar e limpar | Fase 01 | só frontend |
| [03](Fase_03.md) | Abas Cursos e Trilhas abrem com os filtros marcados, em pastilhas com × | Fases 01 e 02 | só frontend |

O layout da aba Conta é escolhido no Bloco 12; a Fase 02 entra na aba atual e só muda de lugar depois. Sem preferência, o catálogo abre como hoje.


## O problema
O aluno marca a área e os perfis que quer ver **primeiro**; o restante ele "sempre vê em segundo grau de prioridade". Falta definir, para a plataforma inteira:
- o que significa "ver primeiro" e "segundo grau de prioridade" (ordem? destaque? filtro?);
- em quais telas a escolha vale;
- como a escolha convive com as ordens e filtros que já existem (ordem por inscrição e andamento no catálogo, filtros D4 de Área e Perfil, "Outros cursos" da home, Minha jornada);
- onde a escolha é guardada e como se relaciona com o perfil de aprendizagem que o banco já prevê;
- o que acontece com quem não escolheu nada.

## O que já existe (fatos, sem proposta)
- Áreas e perfis vêm de `areas.json` (8 áreas, 56 perfis) e estão no banco (`KnowledgeArea`, `LearningProfile`, `TrackProfile`, `CourseArea`, `CourseProfile`).
- O banco já tem a tabela `StudentLearningProfile` (aluno × perfil de aprendizagem); hoje nenhuma tela a preenche.
- O catálogo ordena os cursos por prioridade fixa: não inscritos, em andamento, concluídos (`getPublicPriority` em `Dashboard.jsx`); os filtros D4 Área e Perfil existem e filtram, não ordenam.
- Evento não tem Área nem Perfil: a escolha só vale no IAClube.

## Fora deste bloco
- O desenho da escolha na aba Conta é do Bloco 12 (prévia). A gravação da escolha (rota e tabela) depende da decisão da dúvida 5.
