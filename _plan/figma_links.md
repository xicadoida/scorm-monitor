| # | status | Nome | Link |
| :--- | :---: | :---: | :---: |
| 1 | 🟡 | Pop-up  Multilogin | [link](https://www.figma.com/design/V3JB5dnKtwBUv0lBTtzuXK/IA-club?node-id=1078-755&m=dev) |
| 2 | 🟡 | Login | [Link](https://www.figma.com/design/V3JB5dnKtwBUv0lBTtzuXK/IA-club?node-id=1-3&m=dev) |
| 3 | ❓ | Home | [Link](https://www.figma.com/design/V3JB5dnKtwBUv0lBTtzuXK/IA-club?node-id=42-1542&m=dev) |
| 4 | 🟠 | Todos os cursos | [Link](https://www.figma.com/design/V3JB5dnKtwBUv0lBTtzuXK/IA-club?node-id=44-1223&m=dev) |
| 5 | 🟠 | Todos as trilhas | [Link](https://www.figma.com/design/V3JB5dnKtwBUv0lBTtzuXK/IA-club?node-id=950-3172&m=dev) |
| 6 | ⏸️ | Minha jornada | [Link](https://www.figma.com/design/V3JB5dnKtwBUv0lBTtzuXK/IA-club?node-id=1001-209&m=dev) |
| 6.1 | ⏸️ | Meus Cursos | [Link](https://www.figma.com/design/V3JB5dnKtwBUv0lBTtzuXK/IA-club?node-id=44-56&m=dev) |
| 6.2 | ⏸️ | Minhas Trilhas | [Link](https://www.figma.com/design/V3JB5dnKtwBUv0lBTtzuXK/IA-club?node-id=1013-2501&m=dev) |
| 7 | 🟠 | Visão de Trilha | [Link](https://www.figma.com/design/V3JB5dnKtwBUv0lBTtzuXK/IA-club?node-id=983-1202&m=dev) |
| 7.1 | 🟠 | Visão de Trilha -> Pop-UP | [Link](https://www.figma.com/design/V3JB5dnKtwBUv0lBTtzuXK/IA-club?node-id=1010-781&m=dev) |
| | | | |
| | | Visão "em" evento | |
| 8 | 🟡 | Login | [Link](https://www.figma.com/design/V3JB5dnKtwBUv0lBTtzuXK/IA-club?node-id=1101-1875&m=dev) |
| 9 | ❓ | Home | [Link](https://www.figma.com/design/V3JB5dnKtwBUv0lBTtzuXK/IA-club?node-id=1101-1751&m=dev) |
| | | | |
| E1 | 🟡 | Header Isolado | [Link](https://www.figma.com/design/V3JB5dnKtwBUv0lBTtzuXK/IA-club?node-id=1608-303&m=dev) |
| E1 | 🟡 | Header Isolado Evento | [Link](https://www.figma.com/design/V3JB5dnKtwBUv0lBTtzuXK/IA-club?node-id=1608-735&m=dev) |

* E# - Enésimo-Extra

## Legenda do status:

- 🟡 implementado no site, com ressalvas (ver `painel.csv`);
- 🟠 em andamento (fases implementadas ou em verificação);
- 🔁 implementado, mas o dono mudou a decisão: precisa ser refeito (ver `decisao.md` do bloco e `fila.csv`);
- ⏸️ decidido e planejado em fases, mas parado: aguarda respostas do dono (ver `fila.csv`);
- 💡 protótipo pronto, aguarda a escolha do dono para virar fases;
- ❓ implementado, mas precisa de revisão (a home, itens 3 e 9, será revisada no próximo bloco);
- 🔴 ainda não implementado;
- vazio: nada feito.

## Notas de status (23/12/2026):

- **4 e 5 (Bloco 05):** estilo N2 decidido. Backend (Fases 02, 03 e 08), cartões, aba Cursos e aba Trilhas (Fases 04 a 06) implementados com ressalvas, sem upload manual do frontend. Ainda não confirmados: filtros D4 (ícones no Bloco 11) e busca B5 nas duas telas.
- **6, 6.1 e 6.2 (Bloco 10):** decisão V2 N2 e fases escritas; o backend (Fase 02) espera 6 respostas do dono.
- **7 e 7.1 (Bloco 08):** decisão V4. Fase 02 (ficha da trilha) verificada com ressalvas; Fase 03 (rota de detalhe) implementada, aguarda verificação; Fases 04 a 06 sem Retorno.
- **E1:** implementado no `Navbar` do site (Bloco 07 Fase 04) e no cabeçalho recolhível do curso (Bloco 03); o dono vê diferenças em relação aos protótipos, então a Fase 06 do Bloco 08 faz a revisão medida do cabeçalho.
- **3 e 9 (Home, Bloco 02):** o dono quer a aba Início revista para seguir o padrão visual de Cursos e Trilhas; o Bloco 09 implementa a home no estilo H3 "Destaque", escolhido na prévia (7 fases planejadas; só a Fase 06, da trilha na home, espera a rota da jornada do Bloco 10).
- **Dock do administrador (Bloco 07, estilo B8):** não tem desenho no Figma, por isso não aparece na tabela.

## Observações:

- Colocar na lógica para que a ordem dos cards de "Minhas trilhas" e "Meus cursos", sempre fique como o último acessado;