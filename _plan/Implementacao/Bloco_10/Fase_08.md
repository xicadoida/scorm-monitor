# Bloco 10 · Fase 08: Busca inteligente nas barras de pesquisa

Status: pendente (decisões do dono em 23/12/2026; a parte do catálogo pode começar já; a parte da Minha jornada depende da Fase 05)

## Pedido
Revisar todas as barras de pesquisa do site para que devolvam o que o aluno procura de forma mais inteligente. Exemplo do dono: na aba **Trilhas**, pesquisar `T4` tem que trazer a trilha **T4**. Hoje não traz, porque a busca só olha o título.

## Diagnóstico (código atual)
- `src/utils/catalogCards.js`, `filterByTitle`: compara a consulta só com o **título** do cartão, sem maiúsculas e sem acentos. O código da trilha (`code`, por exemplo `T4`) e o código do curso (`course_code`) não entram na comparação.
- Barras que existem hoje:

| Onde | Componente / arquivo | Busca hoje |
|---|---|---|
| Cursos (aba Todos os cursos, IAClube e evento) | `CatalogSearch` em `Dashboard.jsx` (~linha 851) | título |
| Trilhas (aba Todas as trilhas, só IAClube) | `CatalogSearch` em `Dashboard.jsx` (~linha 908, "Pesquise a trilha") | título |
| Minha jornada (abas Tudo, Cursos e Trilhas) | busca B5 da Fase 05 | ainda não existe |
| Painel admin (cursos, eventos, ferramentas) | `AdminPage.jsx` (~linha 1618) | placeholder diz "título, código, evento ou ferramenta": **conferir se funciona**; não foi testado |

## Premissas
Decisões do dono (dúvida 10, 23/12/2026): 10.1 A, 10.2 A e 10.3 A, com a regra especial da Minha jornada abaixo.
- **Acerto = título, código e palavras soltas.** `t4`, `T4` e `T 4` acham a mesma trilha; o código (da trilha ou do curso) conta como título; `ia ética` acha "Ética e privacidade com IA" (todas as palavras precisam aparecer, em qualquer ordem). Sem acento e sem maiúscula. Não olha o conteúdo dos cursos.
- **Ordem por relevância, só quando há busca:** código exato primeiro, depois nome que começa com a consulta, depois nome que contém. Dentro de cada grupo, a ordem atual. Sem busca, nada muda de posição.
- **Aba Trilhas do catálogo (e a de Cursos):** a busca devolve só itens daquele tipo. Na aba Trilhas, só trilhas, pelo nome e pelo código da própria trilha; ela **não** olha os cursos da trilha.
- **Minha jornada (aba Tudo):** pesquisar `T4` mostra **primeiro a trilha T4 e, logo depois, os cursos dela**; os demais acertos vêm em seguida. Nas abas Trilhas e Cursos da jornada vale a regra do catálogo (só trilhas, ou só cursos). Para isso a função de busca recebe, para cada curso, os códigos das trilhas a que ele pertence (a rota da jornada já traz a lista de cursos de cada trilha; se faltar o código da trilha no cartão do curso, a Fase 05 e a função pura da Fase 03 expõem isso, sem mudar a API).
- 🤖 **Mesma regra nas quatro barras:** a função de comparação fica num arquivo só (`src/utils/search.js`, novo), e as barras chamam essa função.
- 🤖 O par Essentials e Hands On (Fase 11) não muda a busca: os dois cursos continuam sendo dois cartões e os dois são achados pelo nome.

## Depende de
- Bloco 05 (barras de Cursos e Trilhas e `filterByTitle`).
- Fase 05 (busca B5 da Minha jornada), só para a parte da jornada.

## Escopo
- Pode mexer: `src/utils/search.js` (novo), `src/utils/catalogCards.js` (passa a usar a função nova), `src/pages/Dashboard.jsx` (só a chamada das barras de Cursos e Trilhas), `src/utils/journey.js` (quando a Fase 05 existir), testes em `tests/frontend/`.
- Pode mexer no admin só se a conferência mostrar que a busca por código não funciona.
- Não mexer: `backend/` (a busca é no navegador, sobre a lista que já chega), `Navbar.jsx`, player, protótipos.

## Cobertura de testes (obrigatória)
- Unitário (`node:test`): `t4`, `T4`, `T 4` acham a trilha T4; `ia ética` acha o curso; acento não atrapalha; consulta vazia devolve tudo; consulta sem resultado devolve lista vazia; ordem de relevância (código exato antes de "contém").
- Unitário da jornada: com a trilha T4 e dois cursos dela, `T4` devolve trilha, curso, curso, nessa ordem; na aba Trilhas devolve só a trilha.
- Interação (`*.browser.mjs`, playwright-core + Edge, API simulada): na aba Trilhas, digitar `T4` mostra a T4 como primeiro cartão; na aba Cursos, digitar o código de um curso mostra o curso; o contador e a mensagem "Nenhum ... encontrado." continuam certos.
- Regressão: `filterByTitle` continua existindo para quem já chama (ou é trocado em todos os lugares, com teste).

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`.

- [ ] 1. Na aba Trilhas, pesquisar `T4` (e `t4`, `T 4`) mostra a trilha T4 em primeiro lugar.
- [ ] 2. Na aba Cursos, pesquisar parte do nome com palavras fora de ordem e com acento achados certos.
- [ ] 3. Pesquisar pelo código de um curso acha o curso.
- [ ] 4. A comparação fica num único arquivo (`src/utils/search.js`), coberto por teste unitário.
- [ ] 5. A barra da Minha jornada usa a mesma função: na aba Tudo, `T4` mostra a trilha T4 primeiro e depois os cursos dela; nas abas Trilhas e Cursos, só o tipo da aba (quando a Fase 05 existir).
- [ ] 6. O painel admin foi conferido: a busca por código funciona ou foi corrigida, com o motivo registrado no Retorno.
- [ ] 7. Nenhuma API nova; nenhuma mudança no backend.
