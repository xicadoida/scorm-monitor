# Índice da implementação

| Bloco | Fase | Título | Status | Depende de |
|---|---|---|---|---|
| 01 | [01](Bloco_01/Fase_01.md) | Backend, troca de ambiente do administrador | pendente | nada |
| 01 | [02](Bloco_01/Fase_02.md) | Frontend, seletor de ambiente para o administrador | pendente | Fase 01 |
| 01 | [03](Bloco_01/Fase_03.md) | Painel admin, atalho "Visualizar ambiente" no evento | pendente | Fase 02 |
| 02 | [01](Bloco_02/Fase_01.md) | Backend, dados da marca do evento | pendente | nada |
| 02 | [02](Bloco_02/Fase_02.md) | Backend, envio de imagens do evento (arquivo ou link) | pendente | Fase 01 |
| 02 | [03](Bloco_02/Fase_03.md) | Admin, campos de imagem com dica, arquivo ou link | pendente | Fase 02 |
| 02 | [04](Bloco_02/Fase_04.md) | Backend, lista pública de ambientes | pendente | Fase 01 |
| 02 | [05](Bloco_02/Fase_05.md) | Frontend, tela de escolha de ambiente (Figma #1) | pendente | Fase 04 |
| 02 | [06](Bloco_02/Fase_06.md) | Backend, último acesso e nota no progresso | pendente | nada |
| 02 | [07](Bloco_02/Fase_07.md) | Frontend, home do IAClube (Figma #3) | pendente | Fase 06 |
| 02 | [08](Bloco_02/Fase_08.md) | Frontend, home de evento (Figma #9) | pendente | Fases 01, 06 e 07 |
| 03 | [01](Bloco_03/Fase_01.md) | Frontend, cabeçalho recolhível do curso (componente) | pendente | Bloco 02 (recomendado) |
| 03 | [02](Bloco_03/Fase_02.md) | Frontend, ligar o cabeçalho ao curso e remover o botão cinza | pendente | Fase 01 |
| 03 | [03](Bloco_03/Fase_03.md) | Frontend, botão Voltar do navegador dentro da plataforma | pendente | Fase 02 |
| 04 | [01](Bloco_04/Fase_01.md) | Login, descrição do problema e escolha pelo protótipo | pendente | nada |
| 05 | [01](Bloco_05/Fase_01.md) | Telas 4 e 5 (cursos e trilhas), descrição do problema e escolha pelo protótipo | decidida | nada |
| 05 | [02](Bloco_05/Fase_02.md) | Backend, dados do catálogo em GET /courses/public | pendente | nada |
| 05 | [03](Bloco_05/Fase_03.md) | Backend, rota de trilhas (GET /tracks) | pendente | nada |
| 05 | [04](Bloco_05/Fase_04.md) | Frontend, cartão e grade do estilo N2 (componentes) | pendente | nada |
| 05 | [05](Bloco_05/Fase_05.md) | Frontend, aba Cursos no estilo N2 (IAClube e evento) | pendente | Fases 02 e 04 |
| 05 | [06](Bloco_05/Fase_06.md) | Frontend, nova aba Trilhas no estilo N2 (só IAClube) | pendente | Fases 03, 04 e 05 |
| 06 | [01](Bloco_06/Fase_01.md) | Acesso ao modo admin, descrição do problema e escolha pelo protótipo | pendente | nada |
| 07 | (sem fase ainda) | Visão de Trilha e pop-up do curso (Figma 7 e 7.1): prévia pronta, aguarda escolha | prévia pronta, aguarda escolha | Bloco 05 (recomendado) |

Bloco 01: administrador alterna entre a plataforma padrão e os eventos, e vê cores, logo e cursos de cada ambiente.

Bloco 02: nova porta de entrada e novas homes, a partir dos desenhos 1, 3 e 9 do Figma (`_plan/figma_links.md`). Duas variantes de layout: IAClube e evento.

Bloco 03: cabeçalho recolhível dentro do curso (Figma E1), remoção do botão cinza e botão Voltar do navegador sem sair do site. Recomendado depois do Bloco 02, que define as abas e o tema do evento.

Bloco 04: tela de login (IAClube e evento). Protótipo em `Bloco_04/modelos/login.html` com a tela atual e 4 propostas; a Fase 01 só descreve o problema e espera a escolha do dono (`Bloco_04/decisao.md`). Inclui a bolinha de ambientes e a legibilidade em qualquer cor.

Bloco 05: telas 4 (Todos os cursos) e 5 (Todas as trilhas) do Figma. Decisão do dono em `Bloco_05/decisao.md`: estilo N2 (cartão com capa), ambiente IAClube, sem filtros, paginação numerada, 8 cartões por página. Fases 02 e 03 (backend) entregam os dados; fases 04 a 06 (frontend) criam os componentes, a aba Cursos e a nova aba Trilhas (só IAClube). A visão de uma trilha (tela 7) fica para outro bloco.

Bloco 06: acesso ao modo admin (caixa "Ambiente" e botões de relatório e painel). Protótipo em `Bloco_06/modelos/modo-admin.html` com a tela atual e 6 propostas (faixa de comando, escudo na barra, botão flutuante com gaveta, aba pendurada, dock flutuante e aba pendurada com gaveta); a Fase 01 só descreve o problema e espera a escolha do dono (`Bloco_06/decisao.md`).

Bloco 07: Visão de Trilha (item 7 do Figma) e pop-up do curso (item 7.1). Protótipo em `Bloco_07/modelos/trilha.html` com 3 estilos (fiel ao Figma, Percurso, Mural), cabeçalho do N2 do Bloco 05 e ordem livre; ainda não há fase, o planejamento sai depois da escolha do dono. É o destino do botão "Acessar" do cartão de trilha do Bloco 05.

Publicação (vale para todos os blocos): nenhuma fase faz deploy. Fases de backend com migração exigem backup, execução manual da migração e reinício da API na VPS. Fases de frontend exigem gerar o build e subir `dist/assets/` e `dist/index.html` à mão.
