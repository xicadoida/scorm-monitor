# Sumário do glossário do modo administrador (atual)

Lista estruturada e completa das funcionalidades do modo administrador. Cada item tem **ID estável** e está explicado no arquivo indicado (seções com o mesmo ID). Use os IDs na comparação com a nova versão do administrador.

**Como ler:** "sem tela" = existe no backend mas o painel atual não oferece botão. Itens "em desenvolvimento" referem trabalho ainda não commitado.

## Mapa rápido: telas do painel atual

| Tela / aba | Arquivo de detalhe | IDs |
|---|---|---|
| Barra de admin do Dashboard (Ambiente, relatório, painel) | [00](00_acesso_e_estrutura_do_admin.md) | ACS-07 a ACS-10 |
| Painel Administrativo: cabeçalho e abas | [00](00_acesso_e_estrutura_do_admin.md) | ACS-13 |
| Aba Alunos | [01](01_alunos_e_cursos.md) | ALU-01 a ALU-08 |
| Aba Cursos | [01](01_alunos_e_cursos.md) | CUR-01 a CUR-08 |
| Aba Turmas e matrículas | [02](02_turmas_e_frequencia.md) | TUR-01 a TUR-03 |
| Aba Frequência | [02](02_turmas_e_frequencia.md) | FRQ-01 a FRQ-09 |
| Aba Eventos | [03](03_eventos_e_acessos.md) | EVT-01 a EVT-17 |
| Aba Acessos e perfis | [03](03_eventos_e_acessos.md) | ACE-01 a ACE-09 |
| Relatório do professor | [04](04_relatorio_e_catalogo_admin.md) | REL-01 a REL-06 |
| Sem tela no painel atual | [04](04_relatorio_e_catalogo_admin.md) | OPS-02, CAT-05, CAT-08, SCO-06, OPS-01 |

## Acesso, autorização e estrutura do painel

Barra de admin do Dashboard, troca de ambiente, sessão, navegação e quadro de todas as rotas. Detalhe: [00_acesso_e_estrutura_do_admin.md](00_acesso_e_estrutura_do_admin.md).

- **ACS-01** · Como alguém vira administrador (`ADMIN_EMAILS`)
- **ACS-02** · Token de sessão assinado e validação a cada requisição
- **ACS-03** · Guardas de rota: `require_admin` e `require_self_or_admin`
- **ACS-04** · O que muda para o admin no login
- **ACS-05** · Escopo de ambiente no login do admin (`_can_use_event_context`)
- **ACS-06** · Troca de ambiente no backend (`POST /auth/switch-event`)
- **ACS-07** · Seletor "Ambiente" na barra de admin do Dashboard
- **ACS-08** · Troca de ambiente no frontend (`requestEventSwitch`, `applyEventSession`, `switchEnvironment`)
- **ACS-09** · Barra de admin do Dashboard (botões "Ver relatório do professor" e "Painel admin")
- **ACS-10** · "Visualizar ambiente" a partir do painel (`onViewEvent`, `viewEventBlockReason`)
- **ACS-11** · Roteamento interno e histórico para `admin` e `report`
- **ACS-12** · Sessão local, logout e expiração (efeito para o admin)
- **ACS-13** · Cabeçalho e navegação do `AdminPage`
- **ACS-14** · Modal "Redefinir senha" (ponto de entrada)
- **ACS-15** · Escolha pública de ambiente e bolinha de ambientes (não pertencem ao admin)
- **ACS-16** · Comportamentos especiais do admin em rotas de aluno
- **ACS-17** · Quadro de autorização de todos os endpoints

## Aba "Alunos" e aba "Cursos"

Cadastro, matrícula, edição, redefinição de senha e exclusão de alunos; publicação e gestão de cursos SCORM. Detalhe: [01_alunos_e_cursos.md](01_alunos_e_cursos.md).

- **ALU-01** · Cadastrar aluno
- **ALU-02** · Matricular aluno
- **ALU-03** · Alunos cadastrados: agrupamento por plataforma padrão e por evento
- **ALU-04** · Tabela de alunos e coluna "Tipo"
- **ALU-05** · Editar nome do aluno
- **ALU-06** · Redefinir senha do aluno (modal)
- **ALU-07** · Excluir aluno (desativação com histórico preservado)
- **ALU-08** · Carga inicial dos dados e contador "Alunos"
- **CUR-01** · Cadastrar curso (formulário com upload do pacote SCORM)
- **CUR-02** · Código do curso: sugestão automática e "Gerar novo código"
- **CUR-03** · Cursos cadastrados: cartões, busca e "Mostrar arquivados"
- **CUR-04** · Detalhe e edição do curso (modal)
- **CUR-05** · Trocar o arquivo SCORM de um curso
- **CUR-06** · Ativar / Desativar curso
- **CUR-07** · Arquivar curso
- **CUR-08** · Campo "Ferramenta de IA" com sugestões (SuggestInput)

## Abas "Turmas e matrículas" e "Frequência"

Turmas, matrícula em lote, módulos, partes/aulas, presença e relatório de presença. Detalhe: [02_turmas_e_frequencia.md](02_turmas_e_frequencia.md).

- **TUR-01** · Criar turma
- **TUR-02** · Adicionar alunos à turma
- **TUR-03** · Matricular turma em curso
- **FRQ-01** · Cabeçalho da aba e modelo de dados de frequência (módulo > parte/aula)
- **FRQ-02** · Criar módulo de presença
- **FRQ-03** · Criar parte / aula
- **FRQ-04** · Registrar presença manualmente
- **FRQ-05** · Módulos dos cursos (listagem agrupada por evento)
- **FRQ-06** · Editar módulo e editar parte (modais)
- **FRQ-07** · Excluir módulo e excluir parte (exclusão ou arquivamento)
- **FRQ-08** · Cálculo da presença (manual vs. automática) e estatísticas
- **FRQ-09** · Relatório de presença e exportação CSV

## Abas "Eventos" e "Acessos e perfis"

Eventos (marca, convidados, participantes) e indicadores de acesso, perfis e auditoria. Detalhe: [03_eventos_e_acessos.md](03_eventos_e_acessos.md).

- **EVT-01** · Cabeçalho da aba e regra de convites
- **EVT-02** · Criar evento (formulário "Criar evento")
- **EVT-03** · Campos de imagem: "Logo completa" e "Ícone" (componente `EventImageField`)
- **EVT-04** · Endereço público (slug)
- **EVT-05** · Cores do evento (principal e destaque)
- **EVT-06** · Opções de exibição: nome no lugar de "Curso", barra de progresso e rodapé
- **EVT-07** · "Mostrar na tela de escolha de ambiente"
- **EVT-08** · Tabela de eventos cadastrados
- **EVT-09** · Editar evento ("Configurações de ...")
- **EVT-10** · Envio de arquivo da logo e do ícone (upload)
- **EVT-11** · Logos de apoio (rodapé)
- **EVT-12** · Visualizar ambiente (ver o evento como o aluno)
- **EVT-13** · Excluir (arquivar) evento
- **EVT-14** · E-mails convidados do evento (adicionar)
- **EVT-15** · Remover e-mail convidado e lista de convidados
- **EVT-16** · Participantes confirmados neste evento
- **EVT-17** · Quem fez atividades substitutivas
- **ACE-01** · Filtros de indicadores ("Aplicar filtros")
- **ACE-02** · Cartões-resumo (Cadastros, Logins bem-sucedidos, Pessoas que acessaram, Eventos de origem)
- **ACE-03** · Perfis de cadastro
- **ACE-04** · Cadastros por evento
- **ACE-05** · Últimos acessos
- **ACE-06** · Trilha de auditoria ("Ver trilha de auditoria (N registros)")
- **ACE-07** · Origens com mais atividade ("Ver origens com mais atividade")
- **ACE-08** · Redefinir senha de aluno (modal "Redefinir senha")
- **ACE-09** · Coleta dos eventos de acesso (`access_events`), anonimização e retenção (suporte da aba)

## Relatório do professor, catálogo, SCORM e manutenção

Relatório de sessões, catálogo, trilhas, publicação SCORM, scripts de manutenção e rotas sem tela. Detalhe: [04_relatorio_e_catalogo_admin.md](04_relatorio_e_catalogo_admin.md).

- **REL-01** · Entrada na tela "Relatório do professor"
- **REL-02** · Carga das sessões (`GET /sessions`)
- **REL-03** · Cartões de resumo
- **REL-04** · Filtros
- **REL-05** · Tabela de sessões
- **REL-06** · Exportação "Exportar concluídos" (CSV)
- **CAT-01** · Catálogo público de cursos (`GET /catalog`, `GET /catalog/last-update`)
- **CAT-02** · Campos de catálogo do curso (edição na aba Cursos)
- **CAT-03** · Lista de cursos do aluno com etiquetas (`GET /courses/public`)
- **CAT-04** · Trilhas de aprendizagem (`GET /tracks`, leitura apenas)
- **CAT-05** · Entidades do catálogo de aprendizagem C1 (sem tela)
- **CAT-06** · Importador aditivo do catálogo C1 (`backend/c1_importer.py`)
- **CAT-07** · Filtros Área/Perfil do catálogo (`GET /catalog/filters`) e áreas das trilhas (em desenvolvimento)
- **CAT-08** · Criar curso por JSON (`POST /courses`) (sem tela)
- **SCO-01** · Publicação de curso novo (`POST /courses/upload`)
- **SCO-02** · Substituição do arquivo de um curso (`POST /courses/{course_code}/replace-file`)
- **SCO-03** · Validação do pacote ZIP (`backend/scorm_package.py`)
- **SCO-04** · Validação do manifesto SCORM (`backend/scorm_manifest.py`)
- **SCO-05** · Publicação recuperável por FTP com journal (`backend/scorm_publication.py`)
- **SCO-06** · Recuperação manual de publicação (`recover_scorm_publication.py`) (sem tela)
- **SCO-07** · Listagem FTP segura (`backend/ftp_storage.py`)
- **SCO-08** · Concessão de acesso ao conteúdo (`POST /scorm/launches` e `/revoke`)
- **SCO-09** · Gateway privado de conteúdo (`scorm_content.py`, `scorm_content_app.py`)
- **SCO-10** · Conteúdo SCORM estático legado (`public/scorm/`)
- **OPS-01** · Scripts de migração e manutenção do banco (`backend/migrate_*.py`)
- **OPS-02** · Rotas administrativas sem tela no painel atual
- **OPS-03** · Modo homologação (`staging_main.py`, `staging_config.py`)
- **OPS-04** · Auditoria de acessos, retenção e envio de e-mail (apoio ao admin)

## Observações para a comparação

- Total de funcionalidades catalogadas: 99 (cada uma com "O que faz", "Objetivo aparente", "Regras e validações", "Dados e API" e "Pontos de atenção").
- Os pontos de atenção dos arquivos 01 a 04 listam comportamentos frágeis do painel atual (falhas silenciosas, campos que não limpam, lacunas de interface). Decida, item a item, se a nova versão deve **manter**, **corrigir** ou **descartar**.
- Itens "em desenvolvimento" (ex.: CAT-07, filtros e áreas) ainda não estão commitados; dizer se entram no escopo da comparação.
