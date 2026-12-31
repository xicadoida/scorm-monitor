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
| 04 | [01](Bloco_04/Fase_01.md) | Login, descrição do problema e escolha pelo protótipo | decidida | nada |
| 04 | [02](Bloco_04/Fase_02.md) | Frontend, regras de cor do login (funções puras) | pendente | nada |
| 04 | [03](Bloco_04/Fase_03.md) | Frontend, tela de login no estilo E3 (IAClube e evento) | pendente | Fase 02 |
| 04 | [04](Bloco_04/Fase_04.md) | Frontend, telas próprias de Esqueci a senha e de confirmação de e-mail | pendente | Fase 03 |
| 04 | [05](Bloco_04/Fase_05.md) | Frontend, bolinha de ambientes no login | pendente | Fases 02 e 03 |
| 05 | [01](Bloco_05/Fase_01.md) | Telas 4 e 5 (cursos e trilhas), descrição do problema e escolha pelo protótipo | decidida | nada |
| 05 | [02](Bloco_05/Fase_02.md) | Backend, dados do catálogo em GET /courses/public | pendente | nada |
| 05 | [03](Bloco_05/Fase_03.md) | Backend, rota de trilhas (GET /tracks) | pendente | nada |
| 05 | [04](Bloco_05/Fase_04.md) | Frontend, cartão e grade do estilo N2 (componentes) | pendente | nada |
| 05 | [05](Bloco_05/Fase_05.md) | Frontend, aba Cursos no estilo N2 (IAClube e evento) | pendente | Fases 02 e 04 |
| 05 | [06](Bloco_05/Fase_06.md) | Frontend, nova aba Trilhas no estilo N2 (só IAClube) | pendente | Fases 03, 04 e 05 |
| 06 | [01](Bloco_06/Fase_01.md) | Diagnóstico de linha de base dos dados (3 JSONs × banco × importador) | pendente | nada |
| 06 | [02](Bloco_06/Fase_02.md) | Carga dos JSONs no banco local (para os cartões do catálogo) | pendente | Fase 01 |
| 07 | [00](Bloco_07/Fase_00.md) | Pré-fase: linha de base (inventário, protótipo × React, impacto nas fases do dock) | pendente | nada |
| 07 | [01](Bloco_07/Fase_01.md) | Acesso ao modo admin, descrição do problema e escolha pelo protótipo | decidida | nada |
| 07 | [02](Bloco_07/Fase_02.md) | Frontend, cores padrão do catálogo (botões e filtros invisíveis) | pendente | nada |
| 07 | [03](Bloco_07/Fase_03.md) | Frontend, largura máxima de 1376 px no dashboard | pendente | Fase 02 |
| 07 | [04](Bloco_07/Fase_04.md) | Frontend, cabeçalho do Figma (E1) e fundo #F2F2F2 no dashboard | pendente | Fase 03 |
| 07 | [05](Bloco_07/Fase_05.md) | Frontend, dados e regras do dock do administrador (funções puras) | pendente | Fases 02 a 04 |
| 07 | [06](Bloco_07/Fase_06.md) | Frontend, componente AdminDock (estilo B8 Dock branca) | pendente | Fase 05 |
| 07 | [07](Bloco_07/Fase_07.md) | Frontend, trocar o bloco admin do Dashboard pelo dock | pendente | Fases 05 e 06 |
| 08 | [01](Bloco_08/Fase_01.md) | Visão de Trilha e pop-up do curso, descrição do problema e escolha pelo protótipo | decidida | nada |
| 08 | [02](Bloco_08/Fase_02.md) | Backend, dados da ficha da trilha e dos cursos | pendente | nada |
| 08 | [03](Bloco_08/Fase_03.md) | Backend, rota de detalhe da trilha (GET /tracks/{code}) | pendente | Fase 02 |
| 08 | [04](Bloco_08/Fase_04.md) | Frontend, página Trilhas de Aprendizagem (V4) | pendente | Fase 03 e Bloco 05 |
| 08 | [05](Bloco_08/Fase_05.md) | Frontend, pop-up 7.1 do curso | pendente | Fases 03 e 04 |
| 08 | [06](Bloco_08/Fase_06.md) | Frontend, revisão do cabeçalho (Navbar) contra os protótipos | pendente | Bloco 07 Fases 03 e 04 |
| 08 | [07](Bloco_08/Fase_07.md) | Correção do histórico ao sair e testes defasados | pendente | Fases 04 e 05 |
| 09 | [01](Bloco_09/Fase_01.md) | Frontend, espaço acima do cabeçalho em 52 px | pendente | Bloco 07 Fases 03 e 04 |
| 09 | [02](Bloco_09/Fase_02.md) | Frontend, regras puras da home (limites, Resumo, destaque, capas, Outros módulos do evento) | pendente | nada |
| 09 | [03](Bloco_09/Fase_03.md) | Frontend, componentes da home (barra, destaque, cartão pequeno, Resumo, aviso) | pendente | Fase 02 |
| 09 | [04](Bloco_09/Fase_04.md) | Frontend, home do IAClube no estilo H3 | pendente | Fases 01 a 03 |
| 09 | [05](Bloco_09/Fase_05.md) | Frontend, home do evento no estilo H3 | pendente | Fases 01 a 04 |
| 09 | [06](Bloco_09/Fase_06.md) | Backend, registrar a visita à trilha e devolver a última | pendente | nada |
| 09 | [07](Bloco_09/Fase_07.md) | Frontend, acertos no catálogo (hover do evento, carregando e erro) | pendente | Fases 03 e 04 |
| 09 | [08](Bloco_09/Fase_08.md) | Frontend, última trilha no cartão pequeno de baixo | pendente | Fase 06 |
| 09 | [09](Bloco_09/Fase_09.md) | Frontend, cabeçalho atual do Figma (IAClube e evento) | pendente | Fase 08 |
| 10 | [00](Bloco_10/Fase_00.md) | Reavaliar e reorganizar as fases pendentes com as decisões do par e dos comentários (planejamento, sem código) | feita pelo planejador (aguarda verificação) | decisões do dono |
| 10 | [01](Bloco_10/Fase_01.md) | Minha jornada, Meus Cursos e Minhas Trilhas, descrição do problema e escolha pelo protótipo | decidida | nada |
| 10 | [02](Bloco_10/Fase_02.md) | Backend, rota da jornada do aluno | pendente | Bloco 09 Fase 06 |
| 10 | [03](Bloco_10/Fase_03.md) | Frontend, regras da jornada (funções puras) | pendente | Bloco 05 Fase 04 |
| 10 | [04](Bloco_10/Fase_04.md) | Frontend, componentes da jornada (anel, cartões N2 e T1, abas G2, D4, painel P3) | pendente | Fase 03 e Bloco 05 |
| 10 | [05](Bloco_10/Fase_05.md) | Frontend, telas Minha jornada, Meus Cursos e Minhas Trilhas | pendente | Fases 02, 03 e 04 |
| 10 | [06](Bloco_10/Fase_06.md) | Frontend, cartão da última trilha na home sem etiqueta e sem contagem (urgente: a primeira depois da Fase 05) | pendente | nada |
| 10 | [07](Bloco_10/Fase_07.md) | Frontend, ficha da trilha mais cuidada (competência de saída em tópicos) | pendente | nada |
| 10 | [08](Bloco_10/Fase_08.md) | Busca inteligente nas barras de pesquisa (T4 acha a trilha T4; na jornada, a trilha e depois os cursos dela) | pendente | Fase 05 para a jornada |
| 10 | [09](Bloco_10/Fase_09.md) | Backend, o par Essentials e Hands On conta como um (`pair_key`, números) e as horas da jornada somam todo curso concluído | pendente | Fase 02 |
| 10 | [10](Bloco_10/Fase_10.md) | Frontend, cartão de trilha da jornada com um ponto por par e no máximo 10 pontos | pendente | Fase 09 |
| 10 | [11](Bloco_10/Fase_11.md) | Frontend, tela da trilha com o par como um só e pop-up P6 lado a lado | pendente | Fase 09 |
| 10 | [12](Bloco_10/Fase_12.md) | Favoritar uma trilha (marcador F4 laranja, backend com migração e frontend) | pendente | Fases 05 e 11 |
| 10 | [13](Bloco_10/Fase_13.md) | Frontend, comentários do professor dentro do pop-up (estilo C2.1) | pendente | Fase 11 e Bloco 20 Fases 06 e 08 |
| 10 | [14](Bloco_10/Fase_14.md) | O clique no cartão abre o pop-up em todas as listas | pendente | Fases 11 e 13 |
| 11 | [01](Bloco_11/Fase_01.md) | Trazer e organizar os ícones SVG de áreas e perfis e gerar o `index.json` | pendente | nada |
| 11 | [02](Bloco_11/Fase_02.md) | Frontend, funções do índice e componente AreaProfileIcon | pendente | Fase 01 |
| 11 | [03](Bloco_11/Fase_03.md) | Frontend, ícones nos menus D4 e na etiqueta de área da trilha | pendente | Fase 02 |
| 11 | [04](Bloco_11/Fase_04.md) | Frontend, ícone do perfil nos chips Público-alvo da trilha | bloqueada | Fase 02 e Bloco 08 Fases 03 e 04 |
| 12 | [01](Bloco_12/Fase_01.md) | Aba Conta do IAClube no estilo C6 (faixa de perfil e acordeão) | pendente | Seção de preferências do Bloco 17 |
| 12 | [02](Bloco_12/Fase_02.md) | Aba Conta de evento no estilo C6, com a frequência no acordeão | pendente | Fase 01 |
| 12 | [03](Bloco_12/Fase_03.md) | Backend, guardar várias áreas e perfis preferidos (migração) | pendente | Bloco 17 Fase 01 |
| 12 | [04](Bloco_12/Fase_04.md) | Conta, escolher várias áreas e perfis | pendente | Fases 01 e 03 |
| 12 | [05](Bloco_12/Fase_05.md) | Catálogo abre com as várias áreas e perfis preferidos | pendente | Fases 03 e 04 |
| 13 | [01](Bloco_13/Fase_01.md) | Contrato de dados do catálogo (proposta em documento) | pendente | Bloco 06 Fase 01 |
| 13 | [02](Bloco_13/Fase_02.md) | Backend, rotas por item, rota de áreas e exportação do catálogo | pendente | Fase 01 e Bloco 15 (concluídos) |
| 14 | [01](Bloco_14/Fase_01.md) | Backend, batimento e tempo de estudo | pendente | nada |
| 14 | [02](Bloco_14/Fase_02.md) | Frontend, o player envia o batimento | pendente | Fase 01 |
| 14 | [03](Bloco_14/Fase_03.md) | Frontend, cartão "Horas de estudo" clicável | pendente | Fases 01 e 02 |
| 14 | [04](Bloco_14/Fase_04.md) | Parar de contar quem fica parado | pendente | Fase 02 |
| 14 | [05](Bloco_14/Fase_05.md) | Correção da retomada do curso e do tempo escondido | pendente | Fases 01, 02 e 04 |
| 14 | [06](Bloco_14/Fase_06.md) | Horas convertidas contam todo curso já concluído | pendente | Fase 01 |
| 14 | [07](Bloco_14/Fase_07.md) | A nota do curso só sobe (aprovado não é desfeito por nota baixa) | pendente | nada |
| 15 | [01](Bloco_15/Fase_01.md) | Backend, esquema do estado, do acesso e do evento da trilha (migração e modelos) | implementada e verificada | Bloco 08 Fase 02 |
| 15 | [02](Bloco_15/Fase_02.md) | Backend, regras de visibilidade e de entrada (publicação, acesso e evento) | implementada e verificada | Fase 01 |
| 15 | [03](Bloco_15/Fase_03.md) | Backend, importador do catálogo (3 JSONs para o banco, com as regras do dono) | implementada e verificada | Fases 01 e 02 |
| 15 | [04](Bloco_15/Fase_04.md) | Frontend, cartão de acesso restrito (vitrine com cadeado) | implementada e verificada | Fase 02 |
| 15 | [05](Bloco_15/Fase_05.md) | Correção: brechas de acesso e publicação | implementada e verificada | Fases 02 e 04 |
| 15 | [06](Bloco_15/Fase_06.md) | Tirar os cursos de evento do catálogo público | pendente | Fase 02 |
| 16 | [01](Bloco_16/Fase_01.md) | Frontend, regra da janela de páginas (função pura) | pendente | nada |
| 16 | [02](Bloco_16/Fase_02.md) | Frontend, componente CatalogPagination fiel ao protótipo | pendente | Fase 01 |
| 16 | [03](Bloco_16/Fase_03.md) | Frontend, trocar o passador nas abas Cursos e Trilhas e conferir contra o protótipo | pendente | Fase 02 |
| 17 | [01](Bloco_17/Fase_01.md) | Backend, guardar a área e o perfil preferidos do aluno | pendente | nada |
| 17 | [02](Bloco_17/Fase_02.md) | Aba Conta, escolher a área e o perfil preferidos | pendente | Fase 01 |
| 17 | [03](Bloco_17/Fase_03.md) | Catálogo abre com os filtros marcados | pendente | Fases 01 e 02 |
| 18 | [01](Bloco_18/Fase_01.md) | Completar a medição: quiz aprovado e curso sem quiz | pendente | nada |
| 18 | [02](Bloco_18/Fase_02.md) | Backend, zerar o progresso de um aluno num curso | pendente | nada |
| 18 | [03](Bloco_18/Fase_03.md) | Ficha do aluno, botão de zerar o progresso | pendente | Fase 02 |
| 18 | [04](Bloco_18/Fase_04.md) | Backend, percentual real do curso | pendente | Fase 01 |
| 18 | [05](Bloco_18/Fase_05.md) | Telas mostram o percentual real, e roteiro de teste | pendente | Fase 04 |
| 20 | [01](Bloco_20/Fase_01.md) | Descrever o problema dos cargos e do acesso delegado (só documento) | dispensada | n/a |
| 20 | [02](Bloco_20/Fase_02.md) | Modelo de cargos, migração e cálculo de permissões | pendente | nada |
| 20 | [03](Bloco_20/Fase_03.md) | Conceder cargos e administrador delegado (backend) | pendente | Fase 02 |
| 20 | [04](Bloco_20/Fase_04.md) | Administrador de evento (backend) | pendente | Fases 02 e 03 |
| 20 | [05](Bloco_20/Fase_05.md) | Consulta, empresa e professor (backend) | pendente | Fases 02 e 03 |
| 20 | [06](Bloco_20/Fase_06.md) | Comentários do professor (backend) | pendente | Fases 02 e 05 |
| 20 | [07](Bloco_20/Fase_07.md) | Tela provisória de cargos e painel por cargo | pendente | Fases 03 a 05 |
| 20 | [08](Bloco_20/Fase_08.md) | Tela provisória do professor e da empresa, e comentários | pendente | Fases 05 a 07 |
| 20 | [09](Bloco_20/Fase_09.md) | Envio de curso só pelo mestre e ajustes da verificação | pendente | Fases 02 a 08 |
| 21 | [01](Bloco_21/Fase_01.md) | Estudar como o administrador mestre baixa e confere o pacote SCORM (só documento) | dispensada | n/a |
| 21 | [02](Bloco_21/Fase_02.md) | Planejar a solução para baixar o pacote SCORM (planejador) | dispensada | n/a |
| 21 | [03](Bloco_21/Fase_03.md) | Backend, baixar o pacote SCORM publicado (só o mestre) | pendente | nada |
| 21 | [04](Bloco_21/Fase_04.md) | Painel, botão Baixar SCORM | pendente | Fase 03 |
| 22 | [01](Bloco_22/Fase_01.md) | Prioridade dos cargos e trava nas rotas de cargos (backend) | pendente | nada |
| 22 | [02](Bloco_22/Fase_02.md) | Mudar o cargo e o evento de uma concessão, e listar os mestres (backend) | pendente | Fase 01 |
| 22 | [03](Bloco_22/Fase_03.md) | Poderes retirados de um cargo: modelo, migração e cálculo (backend) | pendente | nada |
| 22 | [04](Bloco_22/Fase_04.md) | Rotas da matriz "o que cada cargo pode" (backend) | pendente | Fases 01 e 03 |
| 22 | [05](Bloco_22/Fase_05.md) | Ligar as rotas de administrador aos poderes (backend) | pendente | Fase 03 |
| 22 | [06](Bloco_22/Fase_06.md) | O que cada cargo pode, cartão por cargo (frontend) | pendente | Fases 04, 05 e 10, Bloco 23 inteiro |
| 22 | [07](Bloco_22/Fase_07.md) | Conceder um cargo, formulário no cartão (frontend) | pendente | Fases 02 e 10, Bloco 23 inteiro |
| 22 | [08](Bloco_22/Fase_08.md) | Pessoas e cargos, tabela e pop-up da pessoa (frontend) | pendente | Fases 02, 07 e 10, Bloco 23 inteiro |
| 22 | [09](Bloco_22/Fase_09.md) | Montagem da tela, remoção da seção provisória, celular e roteiro de teste (frontend) | pendente | Fases 06 a 08 e 10, Bloco 23 inteiro |
| 22 | [10](Bloco_22/Fase_10.md) | A aba Acessos e perfis no visual novo (frontend; roda antes da 06) | pendente | Bloco 23 inteiro |
| 23 | [00](Bloco_23/Fase_00.md) | A dock do aluno não muda (linha de base) | pendente | nada |
| 23 | [01](Bloco_23/Fase_01.md) | Base visual e barra do modo admin | pendente | nada |
| 23 | [02](Bloco_23/Fase_02.md) | Início e busca | pendente | Fase 01 |
| 23 | [03](Bloco_23/Fase_03.md) | Alunos: lista, ficha e novo aluno | pendente | Fases 01 e 02 |
| 23 | [04](Bloco_23/Fase_04.md) | Alunos em lote por JSON | pendente | Fase 03 |
| 23 | [05](Bloco_23/Fase_05.md) | Cursos: cartões, janela do curso e novo curso | pendente | Fases 01 e 02 |
| 23 | [06](Bloco_23/Fase_06.md) | Trilhas: ver, publicar e ocultar | pendente | Fases 01 e 02 |
| 23 | [07](Bloco_23/Fase_07.md) | Eventos: cartões, ficha e formulário | pendente | Fases 01 e 02 |
| 23 | [08](Bloco_23/Fase_08.md) | Frequência: eventos, calendário e lançamento | pendente | Fases 01 e 02 |
| 23 | [09](Bloco_23/Fase_09.md) | Turmas e matrículas no visual novo (Acessos e perfis ficou para o Bloco 22) | pendente | Fases 01 e 02 |
| 23 | [10](Bloco_23/Fase_10.md) | Celular, limpeza e roteiro (substituída pela 19) | dispensada | n/a |
| 23 | [11](Bloco_23/Fase_11.md) | Cantinho na versão final do design | dispensada | n/a |
| 23 | [12](Bloco_23/Fase_12.md) | Backend: criar, editar e arquivar trilha | pendente | nada |
| 23 | [13](Bloco_23/Fase_13.md) | Trilhas: criar, editar e apagar na tela | pendente | Fase 12, Fase 06 |
| 23 | [14](Bloco_23/Fase_14.md) | Janela do curso completa | pendente | Fase 05, Fase 12 |
| 23 | [15](Bloco_23/Fase_15.md) | Curso e trilha em lote por JSON | pendente | Fase 04, Fase 13, Fase 14 |
| 23 | [16](Bloco_23/Fase_16.md) | Campos novos: evento e aula | pendente | Fase 07, Fase 08 |
| 23 | [17](Bloco_23/Fase_17.md) | Backend: e-mails do sistema | pendente | nada |
| 23 | [18](Bloco_23/Fase_18.md) | Início completo: lembrete e vincular | pendente | Fase 02, Fase 14, Fase 17 |
| 23 | [19](Bloco_23/Fase_19.md) | Celular, limpeza e roteiro de teste | pendente | Fases 01 a 09 e 12 a 18 |
| 23 | [20](Bloco_23/Fase_20.md) | Tela de e-mails e regras (grupo Automação) | pendente | Fases 01 e 17 |
| 23 | [21](Bloco_23/Fase_21.md) | Retenção por capítulo | pendente | Fase 14 |
| 23 | [22](Bloco_23/Fase_22.md) | Varredura de sobras e remoção (gaveta e outros restos) | pendente | Fases 01 a 09 e 12 a 21 |
| 24 | [01](Bloco_24/Fase_01.md) | API: respostas de erro padronizadas (500 com CORS, 404, 405, 422) | pendente | nada |
| 24 | [02](Bloco_24/Fase_02.md) | Frontend: dicionário e classificação de falhas (utilitário puro) | pendente | nada |
| 24 | [03](Bloco_24/Fase_03.md) | Frontend: tela de erro, rede de segurança do app, faixa sem conexão e API fora no início | pendente | Fase 02 |
| 24 | [04](Bloco_24/Fase_04.md) | Mensagens nos fluxos de entrada (login, cadastro, senha, e-mail) | pendente | Fase 02 |
| 24 | [05](Bloco_24/Fase_05.md) | Mensagens na área do aluno | pendente | Fases 02 e 03 |
| 24 | [06](Bloco_24/Fase_06.md) | Mensagens no painel do administrador (depois do Bloco 23) | pendente | Fases 02 e 03 |
| 24 | [07](Bloco_24/Fase_07.md) | Páginas de erro do servidor de hospedagem (Hostinger) | pendente | Fases 02 e 03 |
| 24 | [08](Bloco_24/Fase_08.md) | Catálogo de erros em `docs/` e roteiro de teste | pendente | Fases 01 a 07 |
| 25 | [01](Bloco_25/Fase_01.md) | Trilhas da jornada só por favorita ou visita (backend) | pendente | nada |
| 25 | [02](Bloco_25/Fase_02.md) | Concluídos no fim da fila e textos de aba vazia (frontend) | pendente | Fase 01 |
| 26 | [01](Bloco_26/Fase_01.md) | Registrar quem fez cada inscrição (backend) | pendente | nada |
| 26 | [02](Bloco_26/Fase_02.md) | Rota de cancelar inscrição, apagando os registros (backend) | pendente | Fase 01 |
| 26 | [03](Bloco_26/Fase_03.md) | Cancelar inscrição no pop-up do curso (frontend) | pendente | Fase 02 |
| X | [01](Bloco_X/Fase_01.md) | Glossário das funcionalidades do modo administrador atual (só documentação) | pendente | nada |
| triagem_limpeza | [01](Bloco_triagem_limpeza/Fase_01.md) | Triagem: rodada de classificação (relatório e triagem.csv), sob demanda | pendente | nada |
| triagem_limpeza | [02](Bloco_triagem_limpeza/Fase_02.md) | Triagem: execução da limpeza do que o dono aprovou | bloqueada | Fase 01 e ordem expressa do dono |
| 27 | [01](Bloco_27/Fase_01.md) | Onda 1: ressalvas dos Blocos 26, 18, 25 e 24 | pendente | Bloco 26 concluído |
| 27 | [02](Bloco_27/Fase_02.md) | Onda 2: ressalvas: Bloco 22 | pendente | Fase 01 |
| 27 | [03](Bloco_27/Fase_03.md) | Onda 3: ressalvas: Bloco 21 e fases 22 a 12 do Bloco 23 | pendente | Fase 02 |
| 27 | [04](Bloco_27/Fase_04.md) | Onda 4: ressalvas: Fases 09 a 00 do Bloco 23 | pendente | Fase 03 |
| 27 | [05](Bloco_27/Fase_05.md) | Onda 5: ressalvas dos Blocos 12 e 20 | pendente | Fase 04 |
| 27 | [06](Bloco_27/Fase_06.md) | Onda 6: ressalvas dos Blocos 17, 16, 15, 13 e 14 | pendente | Fase 05 |
| 27 | [07](Bloco_27/Fase_07.md) | Onda 7: ressalvas dos Blocos 10, 09 e 08 | pendente | Fase 06 |
| 27 | [08](Bloco_27/Fase_08.md) | Onda 8: ressalvas dos Blocos 07, 06 e 05 | pendente | Fase 07 |
| 27 | [09](Bloco_27/Fase_09.md) | Onda 9: ressalvas dos Blocos 04 a 01 | pendente | Fase 08 |
| 28 | [01](Bloco_28/Fase_01.md) | Avaliação do que sobrou | pendente | Bloco 27 |
| 28 | [02](Bloco_28/Fase_02.md) | Plano de abordagem e lista para o dono aprovar | pendente | Fase 01 |
| 28 | [03](Bloco_28/Fase_03.md) | Correções: acesso e permissões | bloqueada | D1 e Fase 02 |
| 28 | [04](Bloco_28/Fase_04.md) | Correções: dados e API | bloqueada | D1 e Fase 03 |
| 28 | [05](Bloco_28/Fase_05.md) | Correções: comportamento das telas | bloqueada | D1 e Fase 04 |
| 28 | [06](Bloco_28/Fase_06.md) | Correções: visual, texto e acessibilidade | bloqueada | D1 e Fase 05 |
| 28 | [07](Bloco_28/Fase_07.md) | Correções: testes, ferramentas e sobras | bloqueada | D1 e Fase 06 |
| 29 | [01](Bloco_29/Fase_01.md) | Mapa da página de Início e falhas reproduzidas | pendente | nada |
| 29 | [02](Bloco_29/Fase_02.md) | Backend: avisar quando o banco está desatualizado | pendente | Fase 01 |
| 29 | [03](Bloco_29/Fase_03.md) | Corrigir a página de Início quando algo falha ou vem vazio | pendente | Fase 02 |

Bloco 01: administrador alterna entre a plataforma padrão e os eventos, e vê cores, logo e cursos de cada ambiente. VPS: não é preocupação agora (ver Bloco X).

Bloco 02: nova porta de entrada e novas homes, a partir dos desenhos 1, 3 e 9 do Figma (`_plan/figma_links.md`). Duas variantes de layout: IAClube e evento. VPS: não é preocupação agora (ver Bloco X).

Bloco 03: cabeçalho recolhível dentro do curso (Figma E1), remoção do botão cinza e botão Voltar do navegador sem sair do site. Recomendado depois do Bloco 02, que define as abas e o tema do evento. VPS: não é preocupação agora (ver Bloco X).

Bloco 04: tela de login (IAClube e evento). Decisão do dono em `Bloco_04/decisao.md`: estilo E3 (faixa colorida e corpo branco), ordem original, interruptores ligados. A Fase 01 descreve o problema e registra a escolha; as Fases 02 a 05 implementam: regras de cor, cartão E3 com aviso de erro, telas próprias de recuperação e confirmação, e a bolinha de ambientes (que substitui o link "Trocar de ambiente"). VPS: não é preocupação agora (ver Bloco X).

Bloco 05: telas 4 (Todos os cursos) e 5 (Todas as trilhas) do Figma. Decisão do dono em `Bloco_05/decisao.md`: estilo N2 (cartão com capa), ambiente IAClube, sem filtros, paginação numerada, 8 cartões por página. Fases 02 e 03 (backend) entregam os dados; fases 04 a 06 (frontend) criam os componentes, a aba Cursos e a nova aba Trilhas (só IAClube). A visão de uma trilha (tela 7) fica para outro bloco. VPS: não é preocupação agora (ver Bloco X).

Bloco 06 (prioridade absoluta, vem antes dos blocos que usam o catálogo): estrutura de dados do catálogo e importação por JSON. Parte de um diagnóstico de linha de base (Fase 01, só relatório) dos arquivos `areas.json`, `trails.json` e `courses_merge.json` contra o banco e o importador; a Fase 02 carrega os JSONs no banco local. Em 23/12/2026 foram planejadas fases de esquema, regras de visibilidade, importador e cartão de acesso restrito, **movidas para o Bloco 15** para revisão do dono. A tela de importação do admin e o leitor de SCORM enxuto ficam para o futuro (Bloco X, `requisitos_futuros.md`). O resultado também destrava as perguntas da Fase 02 do Bloco 08. VPS: não é preocupação agora (ver Bloco X).

Bloco 07: acesso ao modo admin (caixa "Ambiente" e botões de relatório e painel). Decisão do dono em `Bloco_07/decisao.md`: estilo B8 Dock branca (barra flutuante no pé da tela, selo Admin e botão Painel admin vermelhos, ambientes em bolinhas, recolhível em pílula), só para administrador e fora do curso. Fase 00 (pré-fase, só relatório): linha de base do que o bloco toca (inventário), do que o protótipo define e o React não respeita (largura do cabeçalho em ultra-wide etc.) e do impacto nas Fases 02 a 04, que o planejador atualiza depois. Fases 02 a 04: cores do catálogo, largura e cabeçalho do Figma. Fases 05 a 07: regras de dados, componente AdminDock e troca no Dashboard. VPS: não é preocupação agora (ver Bloco X).

Bloco 08: Visão de Trilha (item 7 do Figma) e pop-up do curso (item 7.1). Decisão do dono em `Bloco_08/decisao.md`: estilo V4 (título "Trilhas de Aprendizagem", ficha em cartão com chips, cursos em pílulas com botão Acessar; pop-up com tipo e horas lado a lado). Fases 02 e 03 (backend) dependem de 7 respostas do dono sobre onde guardar tema, público-alvo, pré-requisito, tipo e capítulos; Fases 04 e 05 (frontend) criam a página e o pop-up. É o destino do botão "Acessar" do cartão de trilha do Bloco 05. VPS: não é preocupação agora (ver Bloco X).

Bloco 09: tela de Início (home do IAClube e do evento) no estilo H3 "Destaque", escolhido pelo dono na prévia `Bloco_09/modelos/inicio.html` (23/12/2026). Último acesso em destaque (curso ou trilha), 2 laterais, "Outros cursos/módulos" em cartões N2 e um Resumo em números (Frequência no evento). Cabeçalho fixo, fundo `#F2F2F2` e espaço acima do cabeçalho de 52 px. Fases 01 a 05 são só frontend; a 06 (backend) e a 08 (tela) põem a última trilha no cartão pequeno de baixo, com rota própria, sem depender do Bloco 10; a 07 (acertos no catálogo) está autorizada. Perguntas respondidas. Dúvidas em `_plan/_duvidas/Bloco_09_tela_de_inicio.md`.

Bloco 10: área "Minha jornada" do aluno (itens 6, 6.1 e 6.2 do Figma). Decisão do dono em `Bloco_10/decisao.md`: cartões N2, painel P3 Faixa, cartão de trilha T1 Caminho, abas G2, menu Situação D4 e busca B5. Fase 02 (backend, rota da jornada com progresso por curso e por trilha) está liberada (o dono respondeu D1 e D2 em `_duvidas/Bloco_10_minha_jornada.md`; as outras 6 dúvidas foram resolvidas); Fases 03 a 05 (frontend) criam as regras, os componentes e as telas. Prévia extra `Bloco_10/modelos/curso_par.html` (23/12/2026): curso em par Essentials e Hands On no pop-up da trilha, com 4 pop-ups, 3 listas e 3 posições do botão de favoritar; aguarda escolha do dono (a Fase 12 espera por ela). Fase 08 (busca), Fase 11 (par conta como um, concluído só com os dois) e Fase 12 (tela da trilha com o par) planejadas a partir das dúvidas 9 e 10. Fase 06 (pedido do dono em 23/12/2026, urgente, roda antes da Fase 10): tira a etiqueta "Trilha S1" e o texto "N de M cursos" do cartão da última trilha na home; só frontend. Fase 09 (mesma data): o caminho do cartão de trilha da jornada passa a ter no máximo 10 pontos; só frontend. Os números das fases da 06 em diante seguem a ordem de execução (renumeradas em 23/12/2026; as Fases 01 a 05 não mudaram): primeiro as que não dependem das decisões sobre o curso em par (06, 07 e 08), depois as que mexem em elementos que essas decisões afetam (09, 10, 11 e 12), cada grupo do mais simples ao mais complicado. Fase 07 (pedido do dono em 23/12/2026): ficha da tela da trilha (7.1) com a competência de saída em lista de tópicos e cartão mais cuidado; só frontend. VPS: não é preocupação agora (ver Bloco X).

Bloco 11: ícones SVG das 8 áreas e dos perfis (hoje em `IAClube-Git`), organizados em `src/assets/icons/` (perfis em uma pasta por área) com um `index.json` gerado de `areas.json`, e usados onde o site cita área ou perfil: menus D4 Área e Perfil (no lugar da inicial), etiqueta de área do cartão de trilha e, depois do Bloco 08, os chips de público-alvo. Só frontend, nenhuma API muda (decisão do dono). Faltam os 7 ícones de Finanças e negócios (o site mostra a inicial até o designer entregar). Prioridade abaixo do Bloco 06. VPS: não é preocupação agora (ver Bloco X).

Bloco X (antes 19): bloco de planejamento, sem código. Glossário em `Bloco_X/glossario/` (`_sumario.md` e cinco arquivos de detalhe) com todas as funcionalidades do modo administrador atual, cada uma com ID estável, para comparar com a nova versão do administrador antes de implementá-la. Concentra as pendências de VPS de todos os blocos: `Bloco_X/pendencias_vps.md`.

Bloco 22: painel de permissões (cargos) no visual escolhido pelo dono em 28/12/2026 (`Bloco_22/modelos/painel_permissoes_admin.html#cab-E1-m-cmk-g1-x2-u1`: ordem Conceder, matriz, Pessoas; E1 tabela; G1 formulário no cartão; X2 cartão por cargo; mestre vê tudo, delegado só a matriz). Fases 01 a 05 são backend: prioridade dos cargos (mestre > delegado > administrador de evento > consulta > professor = empresa), trocar cargo e evento, poderes retirados até o teto de fábrica (tabela `role_permission_removals`, migração nova), rotas da matriz e rotas de administrador ligadas aos poderes. Fases 06 a 10 são frontend e rodam depois do Bloco 23 inteiro: a Fase 10 (que roda antes da 06) cria a aba `Acessos e perfis` no visual novo, porque o Bloco 23 não a faz (decisão do dono, 28/12/2026); a 09 remove a seção `Cargos` provisória do Bloco 20. O pop-up U1 de conceder não entra (só existe com o botão G5, não escolhido). Dúvidas em `_plan/_duvidas/Bloco_22_painel_de_permissoes.md` (todas fechadas). VPS: ver Bloco X.

Bloco 23: modo administrador com a marca. O protótipo `Bloco_23/modelos/painel_admin.html` (estilo V4) vira o painel admin, com tudo o que ele mostra funcionando, menos os `Pareadores`. Fase 00 protege a dock do aluno; Fases 01 a 09 são o visual novo (volta ao aluno no estilo E6), **sem a aba `Acompanhamento` → `Acessos e perfis` e a seção `Cargos`, que ficam como estão e são feitas inteiras pelo Bloco 22** (decisão do dono, 28/12/2026); 12 a 18 o que falta no backend e nas telas; 19 fecha com celular e roteiro; 20 (grupo `Automação` e tela `Regras automáticas`, estilo E9: quatro regras em duas camadas, texto próprio por evento) segue as dúvidas 7, 15 e 16, já decididas; 17 guarda os modelos e monta o e-mail com as cores da marca ou do evento; 21 (retenção por capítulo) mede o que o pacote grava e não depende do Bloco 18. Fases 10 e 11 dispensadas. Dúvidas em `_plan/_duvidas/Bloco_23_painel_admin.md`. Depois deste bloco, planos que mexem em `AdminPage.jsx` (Blocos 11, 18 e 22) passam a mirar `src/pages/admin/`. VPS: ver Bloco X.
Bloco 24: tratamento de erros de servidor e mensagens para o usuário (pedido do dono em 28/12/2026, com a referência `IAClube-Git/errors` como sugestão: dicionário código para texto, tela de erro e páginas estáticas que redirecionam para `?code=`). Fase 01 padroniza as respostas de erro da API (500 sem vazar detalhe e com CORS, 404, 405, 422); Fase 02 cria o dicionário e a classificação de falhas no frontend (5xx sempre texto fixo; 4xx mostra a mensagem da API); Fase 03 traz a tela de erro, o `ErrorBoundary`, a faixa sem conexão e o aviso de API fora ao abrir `/{evento}`; Fases 04 a 06 trocam os textos soltos nos fluxos de entrada, na área do aluno e no painel do administrador (esta depois do Bloco 23); Fase 07 põe páginas de erro estáticas na hospedagem (upload manual extra e linhas `ErrorDocument` no `.htaccess`); Fase 08 documenta em `docs/`. Fora: erros do pacote SCORM e páginas de erro do nginx da VPS. Sem dúvidas abertas. VPS: ver Bloco X.


Publicação (vale para todos os blocos): nenhuma fase faz deploy. Fases de backend com migração exigem backup, execução manual da migração e reinício da API na VPS. Fases de frontend exigem gerar o build e subir `dist/assets/` e `dist/index.html` à mão.

Bloco 14: tempo de estudo. Horas convertidas (carga dos cursos concluídos) e horas na plataforma (tempo com o curso aberto), no cartão clicável do Início. Fases 01 a 05 (a 05 corrige a retomada e o tempo escondido); a 04 para de contar, sem deslogar, após 10 minutos sem atividade (`_plan/_duvidas/Bloco_14_tempo_de_estudo.md`). VPS: ver Bloco X.

Bloco 13: contratos de dados do catálogo. Os três JSONs da raiz (`areas.json`, `trails.json`, `courses_merge.json`) são a referência da estrutura; a API passa a seguir esse formato, ganha rota por item (curso, área) e exportação do catálogo. Fase 01 só documento (`docs/CONTRATO_DADOS_CATALOGO.md`) com perguntas ao dono; Fase 02 backend, liberada em 24/12/2026 (contrato aprovado e Bloco 15 concluído). Fronteira com o Bloco 06: ele cuida da entrada (JSON para banco), este cuida da saída (banco para API e exportação). VPS: não é preocupação agora (ver Bloco X).

Bloco de triagem e limpeza (sem data, sob demanda): triagem do que é exemplo, adaptação ou rascunho. Decide o destino de cada item (fica, vira contrato, vira bloco novo, provisório e sai) em `Bloco_triagem_limpeza/triagem.csv`, mantido por um prompt reutilizável (`Bloco_triagem_limpeza/prompt_triagem.md`). A Fase 01 é só relatório e pode rodar sempre; a Fase 02 apaga só o aprovado pelo dono, com backup, e só com ordem expressa. VPS: não é preocupação agora (ver Bloco X).

Bloco 15: estado, acesso e importação do catálogo. Chaves `publication` (`pending`, `published`, `hidden`) e `access` (`open`, `closed`, `paid`) em curso e trilha, evento da trilha, cursos planejados, regras de visibilidade e de entrada nas rotas, importador dos 3 JSONs e cartão de acesso restrito (vitrine com cadeado). Origem: respostas do dono às dúvidas do Bloco 06. Fases 01 a 05 implementadas em 24/12/2026; a 06 (tirar cursos de evento do catálogo público) está pendente. VPS: ver Bloco X.

Bloco 16: paginação (o passador de páginas) do catálogo. O site mostra todas as páginas, com setas ‹ ›, círculos com borda cinza e centralizado; o protótipo (Bloco 05, estado N2 · T5 · D4 · B5) mostra janela com reticências (`1 2 … 7`), triângulos, círculos de 36 px sem borda, atual preenchida e alinhado à direita. Fases: regra da janela, componente `CatalogPagination` e troca nas abas Cursos e Trilhas com conferência lado a lado. Só frontend. Causa: as Fases 04 a 06 do Bloco 05 mandavam não redesenhar a paginação. VPS: não se aplica.

Bloco 18: progresso real do curso. O percentual passa a vir do que o pacote Rise 360 grava (capítulos concluídos e quiz aprovado), e o administrador pode zerar o progresso de um aluno num curso para testar. Origem: dúvida 1 do Bloco 10. Revisado em 30/12/2026 a pedido do dono (medição e leitor do Bloco 23, painel novo, poderes por cargo) e liberado. VPS: ver Bloco X.

Bloco 17: prioridade de visualização por área e perfis preferidos. O aluno do IAClube escolhe, na aba Conta (prévia do Bloco 12), uma área e perfis padrão; o bloco trata do que isso faz no resto do site (ordem, destaque ou filtro, telas, convivência com a ordem e os filtros atuais, onde guardar). **Só o problema está anotado**, sem abordagem e sem fases; as abordagens possíveis estão nas 6 dúvidas. VPS: não se aplica ainda.

Bloco 25: trilhas da "Minha jornada" só por favorita (todas) ou visita (as 3 últimas), e cursos concluídos no fim das filas. Sem migração.

Bloco 26: cancelar inscrição pelo pop-up do curso, apagando os registros do aluno no curso. Replanejado em 30/12/2026 com as decisões do dono (inscrições antigas travadas; visual da prévia); as três fases estão liberadas e rodam depois do Bloco 18.

Bloco 27: revisão das ressalvas (pedido do dono em 30/12/2026). Roda depois do Bloco 26, o último a ser executado antes dele, em 9 ondas, da execução mais recente para a mais antiga; corrige o que for pequeno e claro e lista o resto em `Bloco_27/ressalvas.csv`.

Bloco 26, prévia do pop-up de cancelar inscrição: **visual escolhido em 30/12/2026** (`Bloco_26/modelos/popup_cancelar_inscricao.html#tnab-E3-ipskox`).

Bloco 28: segunda rodada das ressalvas (pedido do dono em 31/12/2026). Avalia o que o Bloco 27 deixou, propõe os lotes e só corrige o que o dono aprovar em `Bloco_28/decisoes.csv` (D1).

Bloco 29: revisão da página de Início (pedido do dono em 31/12/2026, depois de um erro 500 causado pelo banco local sem a coluna do Bloco 26).
