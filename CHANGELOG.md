# Changelog

Registro das entregas grandes. Mantido pela skill `escriba`. Mais recente no topo.
Cada entrada traz o comando de terminal para subir a entrega; quem executa é o usuário.

---

## 2026-12-28 · Decisões dos Blocos 10 (C2.1) e 12 (Conta C6) registradas
**Estado:** pendente

Só dúvidas e protótipo. Bloco 10: variação C2.1 do comentário (título com a seta do balão para voltar), escolhida pelo dono e fechada na dúvida 13. Bloco 12: nova prévia conta_v2 com o estilo C6 (faixa de perfil e acordeão); decisão do dono em nova dúvida e no README.

```
git add CHANGELOG.md NEXT.md _plan/Implementacao/Bloco_12 _plan/_duvidas/Bloco_10_minha_jornada.md _plan/_duvidas/Bloco_12_aba_conta.md
git commit -m "plan: decide C2.1 no bloco 10 e C6 na conta do bloco 12

- bloco 10: duvida 13 fechada com o estilo C2.1
- bloco 12: previa conta_v2 com C6 e decisao registrada em nova duvida
- NEXT.md atualizado"
git push
```

---

## 2026-12-28 · Prévia do Bloco 22 (painel de permissões) e ajustes nos protótipos dos Blocos 10 e 12
**Estado:** commitado (d4618b5)

Só protótipo e dúvidas. Bloco 22: prévia com 4 estilos (tabela, pessoa em detalhe, grupos por cargo, quadro), matriz de permissões e concessão de cargo de mentira. Bloco 10: variação C2.1 do comentário. Bloco 12: Conta centralizada nos estilos C3 e C4.

```
git add CHANGELOG.md _plan/Implementacao/Bloco_22 _plan/Implementacao/Bloco_10/modelos/curso_par.html _plan/Implementacao/Bloco_12/modelos/conta.html _plan/_duvidas/Bloco_10_minha_jornada.md
git commit -m "plan: previa do painel de permissoes (Bloco 22) e ajustes nos prototipos 10 e 12

- previa do Bloco 22 com 4 estilos, matriz de cargos e ordem livre
- Bloco 10: variacao C2.1 do comentario e decisoes na duvida 13
- Bloco 12: Conta centralizada nos estilos C3 e C4"
git push
```

---

## 2026-12-28 · Protótipo e planejamento do Bloco 23 (modo admin com a marca)
**Estado:** commitado (21bf0da)

Só planejamento e protótipo. O arquivo trazido pelo dono foi para modelos/ com a logo do site no lugar da provisória, e virou 10 fases de frontend. Duas dúvidas abertas, que não travam as fases. O Bloco 22 e o conta.html ficaram de fora.

```
git add CHANGELOG.md _plan/Implementacao/Bloco_23 _plan/_duvidas/Bloco_23_painel_admin.md _plan/Implementacao/indice.md _plan/painel.csv _plan/fila.csv NEXT.md
git commit -m "plan: prototipo e fases do modo admin com a marca (Bloco 23)

- prototipo do painel admin com a logo do site
- 10 fases de frontend: base visual, inicio e as abas
- duvidas sobre funcoes novas e sobre as trilhas"
git push
```

---

## 2026-12-28 · Envio de curso só pelo mestre e ajustes do Bloco 20 (Fase 09)
**Estado:** commitado (d432992)

Implementada e verificada: APROVADO. Suíte do backend com 656 testes e do frontend com 433 (um arquivo por vez; em paralelo há falha intermitente do cache do Vite). Sem migração. O painel traz junto a linha do Bloco 22, anotada pela prototipação.

```
git add backend src tests/frontend _plan/Retorno/Bloco_20/Fase_09.md _plan/Verificacao/Bloco_20/Fase_09.md _plan/Implementacao/Bloco_20/roteiro_de_teste.md _plan/painel.csv _plan/fila.csv NEXT.md
git commit -m "feat: so o mestre envia curso e corrige defeitos do bloco 20

- envio e troca de pacote SCORM e logo em SVG passam a ser so do mestre
- consulta ve a frequencia por aluno, somente leitura
- contagem de inscricoes por evento deixa de sair zerada
- corrige erros 500 em turma repetida e comentario, e o menu Filtrar"
git push
```

---

## 2026-12-28 · Planejamento da Fase 09 do Bloco 20 e decisões 18 a 22
**Estado:** commitado (f4bb2a8)

Só planejamento. O dono fechou o envio de curso (só o mestre por padrão), manteve o convite como está, mandou fazer os ajustes e levou o painel de permissões para o Bloco 22. Comitar antes da implementação.

```
git add CHANGELOG.md _plan/Implementacao/Bloco_20/Fase_09.md _plan/Implementacao/Bloco_20/README.md _plan/Implementacao/indice.md _plan/_duvidas/Bloco_20_cargos_e_acessos.md
git commit -m "plan: fase 09 do bloco 20 e decisoes sobre permissoes

- duvidas 18 a 22 respondidas
- painel de permissoes vira o bloco 22"
git push
```

---

## 2026-12-27 · Cargos e acesso delegado (Bloco 20)
**Estado:** commitado (9204dc8)

Fases 02 a 08 implementadas e verificadas (a 02 aprovada; 03 a 08 aprovadas com ressalvas). Suíte do backend com 648 testes e do frontend com 430. O banco local foi migrado, com cópia anterior. Faltam as dúvidas 18 a 20 do bloco antes de publicar; a VPS fica no Bloco X.

```
git add backend src tests/frontend _plan/Retorno/Bloco_20 _plan/Verificacao/Bloco_20 _plan/Implementacao/Bloco_20/roteiro_de_teste.md _plan/_duvidas/Bloco_20_cargos_e_acessos.md _plan/painel.csv NEXT.md
git commit -m "feat: cargos e acesso delegado (Bloco 20)

- sete cargos, por plataforma ou por evento, com o mestre ainda em ADMIN_EMAILS
- dado pessoal so para administradores, com rotas proprias para os demais cargos
- comentarios do professor nos cursos, com visibilidade e moderacao
- telas provisorias de cargos, painel por cargo e acompanhamento
- migracoes de cargos e de comentarios (rodar antes de publicar o backend)"
git push
```

---

## 2026-12-27 · Planejamento das fases de código do Bloco 20
**Estado:** commitado (92667a5)

Só planejamento. Sete fases de código (02 a 08) a partir das decisões do bloco; a Fase 01, só de descrição, fica dispensada. Comitar antes da implementação.

```
git add CHANGELOG.md _plan/Implementacao/Bloco_20/Fase_01.md _plan/Implementacao/Bloco_20/Fase_02.md _plan/Implementacao/Bloco_20/Fase_03.md _plan/Implementacao/Bloco_20/Fase_04.md _plan/Implementacao/Bloco_20/Fase_05.md _plan/Implementacao/Bloco_20/Fase_06.md _plan/Implementacao/Bloco_20/Fase_07.md _plan/Implementacao/Bloco_20/Fase_08.md _plan/Implementacao/Bloco_20/README.md _plan/Implementacao/Bloco_10/Fase_00.md _plan/Implementacao/Bloco_X/pendencias_vps.md _plan/Implementacao/indice.md _plan/fila.csv
git commit -m "plan: fases de codigo do bloco 20 (cargos e acesso delegado)

- fases 02 a 08, backend primeiro e telas provisorias depois
- fase 01 dispensada
- comentarios no pop-up do curso ficam com o bloco 10"
git push
```

---

## 2026-12-24 · Bloco 20 liberado: dúvidas respondidas e fila atualizada
**Estado:** commitado (5d170c5)

Só planejamento. As respostas do dono às dúvidas 4 e 4.1 entram como decisão (toda a lógica agora, logo depois do Bloco 17, com tela provisória). A Fase 01 do Bloco 20 passa de em espera para pendente na fila, e o painel e o README do bloco acompanham.

```
git add CHANGELOG.md _plan/Implementacao/Bloco_20/README.md _plan/fila.csv _plan/painel.csv
git commit -m "plan: libera o bloco 20 depois das duvidas respondidas

- fase 01 sai de espera na fila
- painel e readme do bloco 20 refletem as decisoes do dono"
git push
```

---

## 2026-12-24 · Planejamento do Bloco 21: baixar o pacote SCORM
**Estado:** commitado (961dbd8)

Só planejamento. Fase 01 é estudo, sem código; a Fase 02 planeja a solução depois dele. O índice ganha as duas fases.

```
git add _plan/Implementacao/Bloco_21 _plan/Implementacao/indice.md
git commit -m "plan: bloco 21 (baixar o pacote SCORM pelo administrador mestre)

- fase 01 estuda o envio atual e os caminhos para devolver o arquivo
- fase 02 bloqueada: planeja a solucao depois do estudo
- indice com as duas fases"
git push
```

---

## 2026-12-24 · Dúvida do estilo dos comentários passa do Bloco 20 para o 10
**Estado:** commitado (d548700)

A pergunta sobre o estilo dos comentários no pop-up vira a dúvida 13 do Bloco 10, onde o pop-up será implementado. O arquivo do Bloco 20 leva também as anotações do dono sobre a dúvida 4.1, ainda não processadas. NEXT.md acompanha.

```
git add _plan/_duvidas/Bloco_10_minha_jornada.md _plan/_duvidas/Bloco_20_cargos_e_acessos.md NEXT.md
git commit -m "docs: move a duvida dos comentarios do Bloco 20 para o Bloco 10

- estilo dos comentarios vira a duvida 13 do bloco 10
- bloco 20 fica so com a 4.1 aberta, com anotacoes do dono
- lista de proximos passos atualizada"
git push
```

---

## 2026-12-24 · Letras claras na leitura dos arquivos de dúvidas
**Estado:** commitado (756f966)

Folha de estilo para a visualização das dúvidas em tema escuro. O link para ela está no arquivo do Bloco 20, que vai no commit seguinte.

```
git add CHANGELOG.md _plan/_duvidas/duvidas.css
git commit -m "chore: letras claras na visualizacao das duvidas em tema escuro"
git push
```

---

## 2026-12-24 · Área e perfil preferidos, com o catálogo já filtrado (Bloco 17)
**Estado:** commitado (65e3b39, aa4218f)

O aluno do IAClube escolhe área e perfil na aba Conta, e as abas Cursos e Trilhas abrem com esses filtros marcados. Verificado: Fases 01 e 02 APROVADO, Fase 03 APROVADO COM RESSALVAS. 503 testes do backend e 407 do frontend. Publicar primeiro o backend, com a migração (ver Bloco X), depois o upload do frontend.

```
git add CHANGELOG.md backend/models.py backend/schemas.py backend/routes/students.py backend/student_preferences.py backend/migrate_add_student_preferences.py backend/migrate_c1_02.py backend/tests/test_student_preferences.py backend/tests/test_migration_c102.py src/pages/Dashboard.jsx src/pages/AccountPreferences.css src/utils/catalogFilters.js src/components/catalog tests/frontend/catalogFilters.test.mjs tests/frontend/accountPreferences.test.mjs tests/frontend/accountPreferences.browser.mjs tests/frontend/catalogPreference.browser.mjs tests/frontend/catalogPagination.browser.mjs tests/frontend/fixtures/home-iaclube.jsx _plan/Implementacao/Bloco_17 _plan/Retorno/Bloco_17 _plan/Verificacao/Bloco_17 _plan/Implementacao/Bloco_X/pendencias_vps.md _plan/_duvidas/Bloco_17_prioridade_de_visualizacao.md _plan/painel.csv _plan/fila.csv
git commit -m "feat: area e perfil preferidos no catalogo (Bloco 17)

- aluno grava area e perfil na aba Conta, por rota nova
- abas Cursos e Trilhas abrem com os filtros marcados
- linha informa que o filtro vem da preferencia e quantos itens mostra
- migracao cria a tabela da area preferida"
git push
```

---

## 2026-12-24 · Bloco 10: Fase 00 de reorganização e comentários do professor no curso em par
**Estado:** commitado (eb2865a)

Só planejamento e protótipo. Fase 00 do Bloco 10 (bloqueada) para o planejador reavaliar as fases pendentes com as decisões do par, dos comentários e dos cargos. O protótipo do curso em par ganha o grupo "Comentários do professor" (estilos C2 a C8, papéis de aluno, professor e administrador, filtro). O README do Bloco 10 descreve a prévia. O `NEXT.md` fica de fora.

```
git add CHANGELOG.md _plan/Implementacao/Bloco_10/Fase_00.md _plan/Implementacao/Bloco_10/README.md _plan/Implementacao/Bloco_10/modelos/curso_par.html
git commit -m "plan: fase 00 do bloco 10 e comentarios do professor no curso em par

- fase 00 bloqueada: reorganizar as fases pendentes depois das decisoes
- prototipo do curso em par com os estilos de comentarios C2 a C8
- readme do bloco 10 descreve a previa"
git push
```

---

## 2026-12-24 · Passador de páginas igual ao protótipo (Bloco 16)
**Estado:** commitado (dd51d3d)

Abas Cursos e Trilhas, e também a Minha jornada, passam a mostrar a janela de páginas com reticências. Três fases verificadas: APROVADO, 394 testes OK. Só frontend: falta o upload manual na Hostinger.

```
git add CHANGELOG.md src/components/catalog/CatalogPagination.jsx src/components/catalog/catalog.css src/pages/Dashboard.jsx src/styles/theme.js src/utils/catalogCards.js tests/frontend/catalogCards.test.mjs tests/frontend/catalogPagination.test.mjs tests/frontend/catalogPagination.browser.mjs tests/frontend/dashboardPagination.test.mjs tests/frontend/fixtures/catalog-pagination.html tests/frontend/fixtures/catalog-pagination.jsx tests/frontend/journeyScreen.browser.mjs tests/frontend/switchEvent.browser.mjs _plan/Retorno/Bloco_16 _plan/Verificacao/Bloco_16 _plan/painel.csv _plan/fila.csv
git commit -m "feat: passador de paginas igual ao prototipo (Bloco 16)

- mostra primeira, ultima, atual e vizinhas, com reticencias
- circulos sem borda, alinhado a direita, com rotulos de acessibilidade
- vale para Cursos, Trilhas e Minha jornada
- remove os estilos antigos do passador"
git push
```

---

## 2026-12-24 · Planejamento dos Blocos 16, 17 e 20: exemplos da paginação, catálogo com preferência e cargos
**Estado:** commitado (417f6bd)

Só planejamento. Bloco 16: exemplos e regra das reticências corrigidos nas três fases, e a dúvida sobre a Minha jornada. Bloco 17: Fase 03 reescrita com a escolha do dono (menus Área e Perfil já marcados, sem pastilhas, com a linha "vindo da sua preferência" e "Mostrando N de M"), dúvida 7 e prévia do catálogo. Bloco 20: cargos e acessos (todos os 7 cargos, por ambiente, toda a lógica agora com tela provisória), Fase 01 descritiva e dúvidas. O painel leva junto a linha da Fase 00 do Bloco 10. Código, relatórios e verificação do Bloco 16 ficam de fora.

```
git add CHANGELOG.md _plan/Implementacao/Bloco_16/Fase_01.md _plan/Implementacao/Bloco_16/Fase_02.md _plan/Implementacao/Bloco_16/Fase_03.md _plan/Implementacao/Bloco_17/Fase_03.md _plan/Implementacao/Bloco_17/README.md _plan/Implementacao/Bloco_17/modelos _plan/Implementacao/Bloco_20/Fase_01.md _plan/Implementacao/Bloco_20/README.md _plan/_duvidas/Bloco_16_paginacao.md _plan/_duvidas/Bloco_17_prioridade_de_visualizacao.md _plan/_duvidas/Bloco_20_cargos_e_acessos.md _plan/painel.csv
git commit -m "plan: blocos 16, 17 e 20 (paginacao, preferencia no catalogo, cargos)

- bloco 16: exemplos e regra das reticencias corrigidos, duvidas registradas
- bloco 17: fase 03 sem pastilhas, linha com preferencia e contagem, duvida 7 e previa
- bloco 20: cargos por ambiente, fase 01 descritiva e duvidas atualizadas
- painel atualizado"
git push
```

---

## 2026-12-24 · Catálogo na API: rotas por item, áreas e exportação (Bloco 13, Fase 02)
**Estado:** commitado (e50fa12)

Dez rotas novas de leitura no formato dos três JSONs. Verificada: APROVADO COM RESSALVAS, 489 testes OK. Na VPS a migração vem antes do código (ver Bloco X); o frontend não muda. O índice, o painel e a fila levam junto linhas do Bloco 10 escritas em outra sessão.

```
git add CHANGELOG.md backend/routes/catalog_contract.py backend/routes/courses.py backend/main.py backend/models.py backend/scorm_publication.py backend/migrate_add_contrato_catalogo.py backend/migrate_c1_02.py backend/c1_importer.py backend/import_catalog_json.py backend/tests docs/CONTRATO_DADOS_CATALOGO.md docs/IMPORTACAO_CATALOGO.md _plan/Implementacao/Bloco_13 _plan/Retorno/Bloco_13/Fase_02.md _plan/Verificacao/Bloco_13/Fase_02.md _plan/Implementacao/Bloco_X/pendencias_vps.md _plan/Implementacao/indice.md _plan/_duvidas/Bloco_13_contrato_de_dados.md _plan/painel.csv _plan/fila.csv
git commit -m "feat: catalogo por item e exportacao na API (Bloco 13)

- rotas de areas, trilhas e cursos no formato do contrato
- exportacao completa restrita ao administrador
- migracao guarda ordem do percurso do perfil e ferramenta sem slug
- curso novo nao pode repetir o codigo de catalogo de outro"
git push
```

---

## 2026-12-24 · Horas convertidas contam todo curso concluído (Bloco 14, Fase 06)
**Estado:** commitado (63674e1)

O cartão Horas de estudo passa a somar também o curso concluído que saiu do ar ou perdeu a matrícula. Sem migração: basta reiniciar a API (VPS: ver Bloco X). O painel e a fila levam junto as anotações de espera dos Blocos 10 e 11 e linhas dos Blocos 10 e 20 escritas em outra sessão.

```
git add CHANGELOG.md backend/routes/sessions.py backend/tests/test_study_time.py backend/tests/test_visibility_rules.py _plan/Implementacao/Bloco_14 _plan/Retorno/Bloco_14/Fase_06.md _plan/Verificacao/Bloco_14/Fase_06.md _plan/_duvidas/Bloco_14_tempo_de_estudo.md _plan/painel.csv _plan/fila.csv
git commit -m "fix: horas convertidas contam todo curso concluido (Bloco 14)

- curso desativado, ocultado ou sem matricula continua somando
- arquivo SCORM trocado nao muda o total
- relatorios da fase 06 e espera dos Blocos 10 e 11 na fila"
git push
```

---

## 2026-12-24 · Cursos de evento fora do catálogo público (Bloco 15, Fase 06)
**Estado:** commitado (f033a18)

A rota pública GET /catalog deixa de listar cursos de evento; o site não usa essa lista. Sem migração: basta reiniciar a API (VPS: ver Bloco X).

```
git add CHANGELOG.md backend/routes/catalog.py backend/tests/test_migration_c102.py backend/tests/test_visibility_rules.py docs/CONTRATO_DADOS_CATALOGO.md _plan/Retorno/Bloco_15/Fase_06.md _plan/Verificacao/Bloco_15/Fase_06.md _plan/painel.csv _plan/fila.csv
git commit -m "fix: tira os cursos de evento do catalogo publico (Bloco 15)

- GET /catalog nao lista curso com evento, ativo ou nao
- a data do catalogo muda na publicacao, para quem guarda copia buscar de novo
- relatorios da fase 06"
git push
```

---

## 2026-12-24 · Decisões do dono nas dúvidas dos Blocos 15, 17 e 18
**Estado:** commitado (c252e53)

Só dúvidas. Bloco 15: a dúvida 1 (curso de evento no catálogo público) fecha na opção A, que vira a Fase 06. Bloco 17: filtros de área e perfil já marcados, sem segundo grau de ordem. Bloco 18: confirmação de zerar progresso em pop-up.

```
git add _plan/_duvidas
git commit -m "docs: registra as decisoes do dono nas duvidas dos Blocos 15, 17 e 18

- Bloco 15: curso de evento fora do catalogo publico (opcao A, vira Fase 06)
- Bloco 17: filtros de area e perfil ja marcados, sem segundo grau de ordem
- Bloco 18: confirmacao de zerar progresso em pop-up"
git push
```

---

## 2026-12-24 · Bloco 17 com a abordagem do dono; fila e painel atualizados
**Estado:** commitado (6c6b9af)

Planejamento: o Bloco 17 ganha a abordagem decidida pelo dono (filtros de área e perfil já marcados, ainda sem fases) e a referência visual. Fila reordenada (concluídos, pendentes por prioridade, pausados) e painel com os Blocos 14, 15 e 17 atualizados. O índice marca o Bloco 15 Fase 05 como verificada e lista a Fase 06. Esta entrada leva também o `CHANGELOG.md`, e por isso deve ser commitada antes da de dúvidas.

```
git add CHANGELOG.md _plan/Implementacao _plan/fila.csv _plan/painel.csv
git commit -m "plan: atualiza fila, painel e Bloco 17 com a abordagem do dono

- fila reordenada: concluidos, pendentes por prioridade e pausados
- painel com Blocos 14, 15 e 17 atualizados
- Bloco 17 com filtros de area e perfil ja marcados, sem fases ainda
- indice com Bloco 15 Fases 05 e 06 e referencia visual do Bloco 17"
git push
```

---

## 2026-12-24 · Estado, acesso e importação do catálogo (Bloco 15, Fases 01 a 05)
**Estado:** commitado (6110371)

Publicação e acesso de curso e trilha, regras de visibilidade e de entrada, importador dos três JSONs e cartão de acesso restrito; a Fase 05 fecha brechas de inscrição, ficha da trilha, home e jornada. Substitui a entrada que era só do planejamento. Leva também a resposta sobre horas convertidas (Fase 06 do Bloco 14, só planejada). Nada publicado: o backend precisa de backup, migração (backend/migrate_add_estado_acesso.py) e reinício antes do upload manual do frontend (VPS: ver Bloco X).

```
git add CHANGELOG.md backend src tests/frontend docs _plan/Implementacao _plan/Retorno/Bloco_15 _plan/Verificacao/Bloco_15 _plan/_duvidas _plan/painel.csv _plan/fila.csv
git commit -m "feat: estado, acesso e importacao do catalogo (Bloco 15)

- publicacao e acesso de curso e trilha, evento e cursos planejados da trilha
- rotas so mostram o publicado e barram a entrada em curso restrito
- importador dos tres JSONs com previa, backup e sem duplicar curso
- cartao de acesso restrito no catalogo, na trilha, na home e na jornada
- migracao nova e relatorios das fases 01 a 05"
git push
```

---

## 2026-12-24 · Contrato de dados do catálogo proposto (Bloco 13, Fase 01)
**Estado:** commitado (89922cc)

Só documento e planejamento: nada a publicar. Falta o dono responder às dúvidas 10 e 13; a seção 4.5 do contrato ainda tem um padrão de publicação a corrigir (dúvida 12).

```
git add CHANGELOG.md docs/CONTRATO_DADOS_CATALOGO.md _plan/Implementacao/Bloco_13 _plan/Retorno/Bloco_13 _plan/Verificacao/Bloco_13 _plan/_duvidas/Bloco_13_contrato_de_dados.md _plan/painel.csv _plan/fila.csv
git commit -m "docs: propoe o contrato de dados do catalogo (Bloco 13)

- estrutura de cursos, trilhas e areas, com chaves e valores controlados
- comparacao dos JSONs com o que a API devolve hoje
- rotas propostas de lista, item e exportacao
- perguntas ao dono no arquivo de duvidas do bloco"
git push
```

---

## 2026-12-24 · Tempo de estudo implementado (Bloco 14, Fases 01 a 05)
**Estado:** commitado (e457db9)

Horas convertidas e horas na plataforma no cartão do Início; a contagem para após 10 minutos parado. A Fase 05 corrige a perda do ponto de retomada do curso. Nada publicado: o backend precisa de backup, migração (backend/migrate_add_session_active_seconds.py) e reinício antes do upload manual do frontend (VPS: ver Bloco X). No modo de player isolado, publicar o player antes ou junto do LMS. O painel, a fila e o índice vão junto.

```
git add CHANGELOG.md src tests/frontend backend/models.py backend/routes/sessions.py backend/migrate_add_session_active_seconds.py backend/tests/test_study_time.py _plan/Implementacao/Bloco_14 _plan/Implementacao/indice.md _plan/Retorno/Bloco_14 _plan/Verificacao/Bloco_14 _plan/painel.csv _plan/fila.csv _plan/_duvidas/Bloco_14_tempo_de_estudo.md
git commit -m "feat: mede o tempo de estudo e corrige a retomada do curso (Bloco 14)

- batimento do player soma o tempo com o curso aberto e a aba visivel
- cartao Horas de estudo abre com horas convertidas e horas na plataforma
- apos 10 minutos sem atividade a contagem para, sem deslogar
- ponto de retomada vem da ultima sessao que gravou algo
- migracao nova em course_sessions e relatorios das fases 01 a 05"
git push
```

---

## 2026-12-23 · Busca, ficha da trilha e cartão da home (Bloco 10, Fases 06 a 08)
**Estado:** commitado (7df3929)

Código, testes e relatórios. Estas fases são só frontend, mas um build novo leva junto a Minha jornada, que precisa da rota no servidor antes do upload (VPS: ver Bloco X). O painel e a fila trazem também a reordenação da fila feita em outra sessão.

```
git add CHANGELOG.md src tests/frontend _plan/Retorno/Bloco_10 _plan/Verificacao/Bloco_10 _plan/painel.csv _plan/fila.csv _plan/_duvidas/Bloco_10_minha_jornada.md
git commit -m "feat: melhora a busca, a ficha da trilha e o cartao da home (Bloco 10)

- busca por nome, codigo e palavras soltas em Cursos, Trilhas e Minha jornada
- competencia de saida da trilha vira lista de topicos
- cartao da ultima trilha sem etiqueta e sem contagem
- relatorios das fases 06 a 08"
git push
```

---

## 2026-12-23 · Minha jornada implementada (Bloco 10, Fases 02 a 05)
**Estado:** commitado (183978d)

Código, testes e relatórios. Nada publicado: a rota nova pede deploy do backend (VPS: ver Bloco X) e, depois dele, upload manual do frontend. Acertos pendentes na dúvida 11 do Bloco 10. Comitar depois da entrada da renumeração, que leva o CHANGELOG, o painel, a fila e as dúvidas.

```
git add backend/journey.py backend/routes/students.py backend/tests/test_journey.py src/components/journey src/components/home/HomeIAClube.jsx src/pages/Dashboard.jsx src/pages/Journey.jsx src/pages/Journey.css src/utils tests/frontend _plan/Retorno/Bloco_10 _plan/Verificacao/Bloco_10
git commit -m "feat: implementa a Minha jornada (Bloco 10, fases 02 a 05)

- rota GET /students/{code}/journey com cursos, trilhas e resumo
- regras puras e componentes: anel, cartoes, abas, situacao e painel
- tela Minha jornada no IAClube, com as abas Tudo, Trilhas e Cursos
- relatorios de implementacao e verificacao"
git push
```

---

## 2026-12-23 · Bloco 10: fases 06 a 12 renumeradas na ordem de execução
**Estado:** commitado (a73863d)

Só documentos (planejamento e dúvidas; nada implementado, nada publicado). Renomeia os arquivos `Fase_06` a `Fase_12` do Bloco 10 para seguirem a ordem em que serão implementados, e atualiza os links e as citações em `README.md` do bloco, `indice.md`, `painel.csv`, `fila.csv` e `_duvidas/Bloco_10_minha_jornada.md`. De antes para agora: 11 virou 06 (cartão da última trilha sem etiqueta e sem contagem), 12 virou 09 (no máximo 10 pontos no caminho), 06 virou 10 (favoritar), 09 virou 11 (o par conta como um) e 10 virou 12 (tela da trilha com o par, bloqueada); 07 e 08 ficaram. As Fases 01 a 05 não mudaram. As entradas antigas deste arquivo e os arquivos de `Retorno/` e `Verificacao/` citam os números de antes. O CHANGELOG entra aqui por ser a única entrada pendente. `indice.md`, `painel.csv` e `fila.csv` podem trazer linhas de outras execuções em andamento.

```
git add CHANGELOG.md _plan/Implementacao/Bloco_10/ _plan/Implementacao/indice.md _plan/painel.csv _plan/fila.csv _plan/_duvidas/Bloco_10_minha_jornada.md
git commit -m "plan: renumera as fases 06 a 12 do Bloco 10 na ordem de execucao

- 11 vira 06, 12 vira 09, 06 vira 10, 09 vira 11 e 10 vira 12
- links e citacoes atualizados no README, indice, painel, fila e duvidas
- so documentos, sem deploy"
git push
```

---

## 2026-12-23 · Bloco 10: fases 08 a 12, curso em par e nova ordem de execução
**Estado:** commitado (521e45a)

Só documentos (planejamento e dúvidas; nada implementado, nada publicado). Cobre: Fases 08 (busca), 09 (par conta como um), 10 (tela da trilha com o par, bloqueada), 11 (cartão da última trilha sem etiqueta e sem contagem) e 12 (no máximo 10 pontos no caminho) do Bloco 10; ajustes na Fase 06 e anotações nas Fases 02 a 05; dúvidas 9, 9.1, 9.2 e 10 respondidas; tabela de fases no README do Bloco 10 e ordem de execução (11, 07 e 08 primeiro; depois 12, 06, 09 e 10); protótipo `modelos/curso_par.html` (6 pop-ups, 6 listas, 6 botões, 4 cores). O CHANGELOG entra aqui por ser a única entrada pendente. `indice.md`, `painel.csv` e `fila.csv` podem trazer linhas de outras execuções em andamento.

```
git add CHANGELOG.md _plan/Implementacao/Bloco_10/ _plan/Implementacao/indice.md _plan/painel.csv _plan/fila.csv _plan/_duvidas/Bloco_10_minha_jornada.md
git commit -m "plan: planeja as fases 08 a 12 do Bloco 10 e o curso em par

- fases 08 (busca), 09 (par conta como um), 10 (tela da trilha com o par, bloqueada), 11 e 12 (cartoes de trilha)
- duvidas 9, 9.1, 9.2 e 10 respondidas e prototipo curso_par.html
- tabela de fases no README e nova ordem de execucao
- so documentos, sem deploy"
git push
```

---

## 2026-12-23 · Ficha da trilha em tópicos, Fase 07 do Bloco 10 planejada
**Estado:** commitado (52ff18b)

Só documentos (planejamento; nada implementado). O CHANGELOG entra aqui por ser a entrada pendente mais antiga. `indice.md` e `painel.csv` podem trazer também linhas de outras execuções em andamento: confira com `git diff` antes de colar.

```
git add CHANGELOG.md _plan/Implementacao/Bloco_10/Fase_07.md _plan/Implementacao/indice.md _plan/painel.csv
git commit -m "plan: planeja a ficha da trilha em topicos (Bloco 10 Fase 07)

- competencia de saida da tela da trilha vira lista de topicos
- cartao da ficha com separadores e mais espaco
- so frontend, sem deploy na VPS"
git push
```

---

## 2026-12-23 · Escudo do dock admin escondido
**Estado:** commitado (169d062)

Mudança de código (CSS). Só o frontend: precisa de build e upload manual do `dist/` no Hostinger se for publicar; nada na VPS. O CHANGELOG vai na entrada pendente mais antiga (Bloco 10), então não entra aqui.

```
git add src/components/AdminDock.css
git commit -m "chore: esconde o escudo do dock admin

- admin-dock-seal passa a display none
- comentario no CSS guarda o valor original (inline-flex)"
git push
```

---

## 2026-12-23 · Painel enxuto: só blocos, títulos com a palavra principal na frente
**Estado:** commitado (ca79dd9)

Só documentos. O CHANGELOG vai na entrada pendente mais antiga (Bloco 10), então não entra aqui.

```
git add _plan/painel.csv
git commit -m "plan: enxuga o painel e reescreve os titulos dos blocos pendentes

- remove as linhas de fase dos Blocos 01 a 09 e deixa so a linha de cada bloco
- titulos dos Blocos 10 a 18, triagem e X comecam pelo assunto principal"
git push
```

---

## 2026-12-23 · Prévia da aba Conta com área e perfis preferidos (Bloco 12)
**Estado:** commitado (7ae3da9)

Só documentos. O CHANGELOG vai na entrada pendente mais antiga (Bloco 10), então não entra aqui.

```
git add _plan/Implementacao/Bloco_12/README.md _plan/Implementacao/Bloco_12/modelos/conta.html
git commit -m "plan: acrescenta area e perfis preferidos na previa da aba Conta (Bloco 12)

- novo item so do IAClube com tres formatos: chips, menus e estrela por area
- ordem original passa a ter Frequencia e Area e perfis empatadas em primeiro
- menu do prototipo refeito com secoes numeradas e textos explicativos
- README do bloco atualizado com os novos controles e a URL de cada estado"
git push
```

---

## 2026-12-23 · Minha jornada sem etiquetas e protótipo com as decisões (Bloco 10)
**Estado:** commitado (68bcbef)

Só documentos.

```
git add CHANGELOG.md _plan/Implementacao/Bloco_10 _plan/_duvidas/Bloco_10_minha_jornada.md
git commit -m "plan: tira as etiquetas da Minha jornada (Bloco 10)

- prototipo abre com as opcoes decididas pelo dono
- cartoes sem etiqueta, como no Bloco 05
- corrige a decisao, a duvida 6 e as fases 01 e 04"
git push
```

---

## 2026-12-23 · Blocos 17 e 18 em espera
**Estado:** commitado (b12c490)

Só documentos.

```
git add _plan/Implementacao/Bloco_17 _plan/_duvidas/Bloco_17_prioridade_de_visualizacao.md _plan/Implementacao/Bloco_18/README.md _plan/Implementacao/indice.md _plan/fila.csv _plan/painel.csv
git commit -m "plan: anota o Bloco 17 e deixa os Blocos 17 e 18 em espera

- registra o problema da prioridade de visualizacao e as duvidas
- marca na fila que os dois ficam para depois das outras pendencias"
git push
```

---

## 2026-12-23 · Plano da paginação do catálogo (Bloco 16)
**Estado:** commitado (dde52b2)

Só documentos.

```
git add _plan/Implementacao/Bloco_16
git commit -m "plan: planeja a paginacao igual ao prototipo (Bloco 16)

- regra da janela de paginas, componente novo e troca nas abas Cursos e Trilhas"
git push
```

---

## 2026-12-23 · Plano do estado e acesso do catálogo (Bloco 15)
**Estado:** commitado (3eac671)

Só documentos. Planejamento ainda por revisar. Primeiro dos três a rodar: leva o CHANGELOG.

```
git add CHANGELOG.md _plan/Implementacao/Bloco_15 _plan/Implementacao/Bloco_06/README.md
git commit -m "plan: planeja estado, acesso e importacao do catalogo (Bloco 15)

- quatro fases para revisar antes de implementar
- publicacao, acesso e evento da trilha, importador e cartao restrito
- move do Bloco 06 as fases de estado e importador"
git push
```

---

## 2026-12-23 · Plano do progresso real (Bloco 18) e respostas do Bloco 10
**Estado:** commitado (46c32dd)

Só documentos. A pasta do Bloco 10 e os arquivos indice.md, fila.csv e painel.csv levam também planejamento feito em outra sessão (Blocos 12 e 17).

```
git add CHANGELOG.md _plan/Implementacao/Bloco_18 _plan/Implementacao/Bloco_10 _plan/_duvidas/Bloco_10_minha_jornada.md _plan/_duvidas/Bloco_18_progresso_real.md _plan/Implementacao/indice.md _plan/fila.csv _plan/painel.csv
git commit -m "plan: planeja o progresso real do curso e libera a jornada

- cria o Bloco 18 com medicao do pacote Rise 360, zerar progresso e percentual real
- registra as respostas 1 e 2 das duvidas do Bloco 10
- libera a Fase 02 do Bloco 10
- acrescenta a Fase 06 do Bloco 10, favoritar trilha"
git push
```

---

## 2026-12-23 · Bloco 09: última trilha na home e cabeçalho atual do Figma
**Estado:** commitado (e86692f)

Frontend e backend. O frontend pede upload manual de dist/; o backend, VPS: ver Bloco X (inclui rodar migrate_add_track_visits.py). Os arquivos indice.md, fila.csv e painel.csv levam também linhas de planejamento dos Blocos 06, 10, 15 e 16, feitas em outra sessão.

```
git add CHANGELOG.md backend/models.py backend/routes/tracks.py backend/migrate_add_track_visits.py backend/tests/test_last_track.py src/components/CourseDetailModal.jsx src/components/Navbar.jsx src/components/PlayerHeader.css src/components/PlayerHeader.jsx src/components/home src/pages/Dashboard.jsx src/styles/lmsFont.css src/utils/homeCourses.js src/utils/playerNav.js tests/frontend _plan/Implementacao/Bloco_09 _plan/Retorno/Bloco_09 _plan/Verificacao/Bloco_09 _plan/_duvidas/Bloco_09_tela_de_inicio.md _plan/figma_links.md _plan/Implementacao/indice.md _plan/fila.csv _plan/painel.csv
git commit -m "feat: mostra a última trilha na home e troca o cabeçalho pelo desenho atual

- registra a visita à trilha e devolve a última, com tabela nova
- home do IAClube ganha o cartão da última trilha
- cabeçalho ganha Minha jornada e, em evento, fica branco na cor principal
- cabeçalho do curso segue o mesmo desenho
- conserta dois testes de navegador desatualizados"
git push
```

---

## 2026-12-23 · Decisões do tempo de estudo (Bloco 14)
**Estado:** commitado (d138475)

Só documentos.

```
git add CHANGELOG.md _plan/Implementacao/Bloco_14 _plan/Implementacao/indice.md _plan/_duvidas/Bloco_14_tempo_de_estudo.md _plan/painel.csv
git commit -m "plan: destrava a parada de contagem por inatividade do Bloco 14"
git push
```

---

## 2026-12-23 · Envio de pacote SCORM no ambiente local
**Estado:** commitado (f773364)

Só muda o ambiente local; em produção o envio segue por FTP.

```
git add CHANGELOG.md .gitignore backend/scorm_publication.py backend/tests/test_scorm_publication.py src/pages/AdminPage.jsx _plan/_duvidas/envio_de_imagens_local.md _plan/_duvidas/Bloco_14_tempo_de_estudo.md _plan/Implementacao/Bloco_14/Fase_04.md
git commit -m "fix: permite enviar e trocar pacote SCORM no ambiente local

- sem senha de FTP no local, o pacote vai para public/scorm/_local
- a tela do admin mostra o motivo quando a troca falha
- registra a medicao de deteccao e peso do tempo de estudo"
git push
```

---

## 2026-12-23 · Plano do tempo de estudo (Bloco 14) e da última trilha na home
**Estado:** commitado (4986423)

Só documentos.

```
git add CHANGELOG.md _plan/Implementacao/Bloco_14 _plan/Implementacao/Bloco_09 _plan/Implementacao/indice.md _plan/Implementacao/Bloco_X/pendencias_vps.md _plan/_duvidas/Bloco_09_tela_de_inicio.md _plan/_duvidas/Bloco_14_tempo_de_estudo.md _plan/painel.csv
git commit -m "plan: planeja o tempo de estudo e a ultima trilha na home

- cria o Bloco 14 com horas convertidas e horas na plataforma
- replaneja a trilha na home do Bloco 09 nas Fases 06 e 08
- registra as decisoes dos itens 10 e 11 das duvidas do Bloco 09"
git push
```

---

## 2026-12-23 · Correções de evento: rodapé, edição e envio de imagem no local
**Estado:** commitado (de54fd7)

Frontend e backend. No ambiente publicado, o rodapé precisa só do upload manual de `dist/`; o envio local de imagem não muda nada em produção.

```
git add CHANGELOG.md .gitignore backend/routes/events.py backend/tests/test_event_images.py src/App.jsx src/pages/AdminPage.jsx src/pages/Dashboard.jsx src/components/Footer.jsx src/components/EventImageField.jsx src/utils/switchEvent.js tests/frontend/switchEvent.test.mjs tests/frontend/dashboardWidth.test.mjs _plan/_duvidas/envio_de_imagens_local.md _plan/_duvidas/Bloco_09_tela_de_inicio.md
git commit -m "fix: permite ligar o rodape na edicao do evento e enviar imagem no local

- formulario de edicao ganha rodape, barra de progresso e nome do item
- a sessao atualiza o evento ao sair do painel
- o rodape vai ate o pe da pagina mesmo com o dock do administrador
- logo e icone na edicao ganham o botao Salvar link
- sem senha de FTP no ambiente local, a imagem fica numa pasta do projeto"
git push
```

---

## 2026-12-23 · Dúvida sobre o envio de imagens no ambiente local
**Estado:** commitado (52dda31)

Só documentos.

```
git add CHANGELOG.md _plan/_duvidas/envio_de_imagens_local.md
git commit -m "docs: registra a duvida sobre o envio de imagens no ambiente local"
git push
```

---

## 2026-12-23 · Bloco 09 implementado: tela de Início no estilo H3 (menos a trilha)
**Estado:** commitado (74fdb21)

Só frontend: publicar é o upload manual de `dist/assets/` e `dist/index.html`. A trilha na home (Fase 06) fica para depois da rota da jornada (Bloco 10 Fase 02).

```
git add CHANGELOG.md src/ tests/frontend/ _plan/Retorno/Bloco_09/ _plan/Verificacao/Bloco_09/ _plan/Implementacao/Bloco_09/ _plan/_duvidas/Bloco_09_tela_de_inicio.md _plan/fila.csv _plan/painel.csv
git commit -m "feat: implementa o Bloco 09 (tela de Inicio no estilo H3)

- Inicio do IAClube e do evento com destaque, cartoes laterais, cartoes N2 e Resumo
- estados de carregando, vazio e erro, sem salto de altura
- espaco acima do cabecalho reduzido e rodape alinhado em telas largas
- aba Cursos mostra carregando e erro, com hover e foco corrigidos
- trilha na tela de Inicio fica para depois da rota da jornada"
git push
```

---

## 2026-12-23 · Planejamento: Bloco 09 reescrito (tela de Início no estilo H3) com prévia e dúvidas respondidas
**Estado:** commitado (6c2823f)

Só documentos, sem código. O Bloco 09 deixa de ser diagnóstico e vira a implementação da tela de Início no estilo H3 "Destaque", escolhido na prévia `Bloco_09/modelos/inicio.html` (5 estilos, IAClube e evento). São 7 fases: espaço acima do cabeçalho em 52 px, regras puras, componentes, home do IAClube, home do evento, trilha na home (bloqueada pela rota da jornada do Bloco 10) e acertos no catálogo. As dúvidas D1 a D4 foram respondidas pelo dono; a D3 (rodapé do site real) fica para conferir quando houver evento com rodapé. O retorno e a verificação antigos do Bloco 09 foram apagados (nunca tinham sido commitados). Não exige deploy nem upload.

```
git add CHANGELOG.md _plan/Implementacao/Bloco_09/ _plan/Implementacao/indice.md _plan/figma_links.md _plan/fila.csv _plan/painel.csv _plan/_duvidas/Bloco_09_tela_de_inicio.md
git commit -m "docs: replaneja o Bloco 09 (tela de Inicio no estilo H3) com a previa

- Bloco 09 vira a implementacao da home em 7 fases, no lugar do diagnostico
- previa modelos/inicio.html com 5 estilos, IAClube e evento, estados e ordem livre
- duvidas D1 a D4 respondidas pelo dono; D3 (rodape do site real) fica para conferir
- cabecalho fixo, fundo F2F2F2 e espaco acima do cabecalho de 52 px como regras do bloco
- fase 06 (trilha na home) bloqueada pela rota da jornada do Bloco 10
- indice, painel, fila e figma_links atualizados
- nao altera codigo"
git push
```

---

## 2026-12-23 · Pendências de VPS reunidas no Bloco X
**Estado:** commitado (bdd373f)

Só documentos. Não exige publicação.

```
git add CHANGELOG.md _plan/Implementacao/Bloco_X/README.md _plan/Implementacao/Bloco_X/pendencias_vps.md _plan/Implementacao/indice.md _plan/painel.csv _plan/_duvidas/Bloco_08_ficha_da_trilha.md
git commit -m "docs: reune as pendencias de VPS no Bloco X

- lista unica do que falta na VPS, adiada por decisao do dono
- indice e painel marcam em cada bloco que a VPS fica no Bloco X
- duvida sobre o banco da VPS fica em stand-by"
git push
```

---

## 2026-12-23 · Bloco 08 implementado: visão de trilha, pop-up do curso e ajustes do cabeçalho
**Estado:** commitado (f5ddee0)

Publicação, nesta ordem: na VPS, backup do banco, `migrate_add_track_area.py` (pendente desde o Bloco 05), `migrate_add_trilha_ficha.py` e reinício da API; não rodar a C1-02 de novo se ela já rodou. A migração nova é só para SQLite: confirmar o banco da VPS antes. Depois, upload manual de `dist/assets/` e `dist/index.html`.

```
git add CHANGELOG.md backend/ src/ tests/frontend/ tools/run_regressions.py _plan/Retorno/Bloco_08/ _plan/Verificacao/Bloco_08/ _plan/Verificacao/Bloco_03/Fase_03.md _plan/_duvidas/Bloco_08_ficha_da_trilha.md _plan/fila.csv _plan/painel.csv
git commit -m "feat: implementa o Bloco 08 (visao de trilha, pop-up do curso e cabecalho)

- banco guarda tema, competencias, tipo, descricao e capitulos; migracao e carga local
- nova rota de detalhe da trilha com ficha e cursos em ordem
- tela da trilha e pop-up do curso com o botao Ir para o curso
- cabecalho ajustado aos prototipos
- sair da conta nao reabre a trilha no proximo login; testes de navegador atualizados
- publicar exige migracao e deploy na VPS antes do upload do frontend"
git push
```

---

## 2026-12-23 · Planejamento: Blocos 13 (contratos do catálogo) e triagem_limpeza, com índice, painel e fila
**Estado:** commitado (0e6903f)

Só documentos de `_plan/Implementacao/` e registros. Bloco 13 planeja o contrato de dados do catálogo e as rotas por item, de áreas e de exportação (Fase 02 bloqueada até o dono aprovar o contrato). Bloco_triagem_limpeza (sem data, sob demanda) traz a triagem do que é exemplo ou rascunho, com `triagem.csv` e prompt reutilizável; a Fase 02 só roda com ordem expressa do dono. Não exige deploy nem upload.

```
git add _plan/Implementacao/Bloco_13/ _plan/Implementacao/Bloco_triagem_limpeza/ _plan/Implementacao/indice.md _plan/painel.csv _plan/fila.csv
git commit -m "docs: planeja o Bloco 13 (contratos do catalogo) e o bloco de triagem e limpeza

- Bloco 13: contrato de dados do catalogo e rotas por item, de areas e de exportacao
- Bloco_triagem_limpeza: triagem.csv, prompt reutilizavel e fase de limpeza bloqueada
- indice, painel e fila ganham as linhas dos dois blocos
- nao altera codigo"
git push
```

---

## 2026-12-23 · Planejamento: Fases 06 e 07 do Bloco 08 (cabeçalho e ajustes de trilha)
**Estado:** commitado (3c418f7)

Só documentos de planejamento. A Fase 06 do Bloco 08 revisa o cabeçalho (`Navbar`) contra os protótipos e o Figma E1, corrigindo só o que os protótipos concordam; a Fase 07 está em `Fase_07.md`. `figma_links.md` ajustado nas notas do cabeçalho E1 e da Home. Não exige deploy nem upload.

```
git add CHANGELOG.md _plan/Implementacao/Bloco_08/Fase_06.md _plan/Implementacao/Bloco_08/Fase_07.md _plan/figma_links.md
git commit -m "docs: planeja as Fases 06 e 07 do Bloco 08 e atualiza notas do Figma

- Fase 06: revisao medida do cabecalho contra os prototipos e o Figma E1
- Fase 07 do Bloco 08 adicionada ao planejamento
- figma_links com notas do cabecalho E1 e da Home atualizadas
- nao altera codigo"
git push
```

---

## 2026-12-23 · Planejamento: Blocos 08 a 12, fila, painel e figma atualizados
**Estado:** commitado (f5f26d8)

Só documentos de `_plan/`, sem código. O Bloco 08 (Visão de Trilha) tem as Fases 02 a 06 com retornos e verificações da Fase 02 e da Fase 03. O Bloco 09 vira o diagnóstico da tela de Início, e Minha jornada passa ao Bloco 10. Ícones ficam no Bloco 11 e a prévia da aba Conta no Bloco 12. Fila, painel, figma_links e legenda seguem o estado de 23/12. Não exige deploy nem upload.

```
git add CHANGELOG.md _plan/
git commit -m "docs: atualiza planejamento dos Blocos 08 a 12, fila, painel e figma

- Bloco 08 com fases 02 a 06, retornos e verificacoes das Fases 02 e 03
- Bloco 09 vira diagnostico da tela de Inicio; Minha jornada segue no Bloco 10
- icones no Bloco 11 e previa da aba Conta no Bloco 12
- fila, painel, figma_links e legenda seguem o estado de 23/12
- nao altera codigo"
git push
```

---

## 2026-12-23 · Bloco 07 implementado: cores, largura, cabeçalho do Figma e dock do administrador
**Estado:** commitado (c3c8868)

```
git add CHANGELOG.md src/ tests/frontend/ _plan/Retorno/Bloco_07/ _plan/Verificacao/Bloco_07/ _plan/Implementacao/Bloco_07/Fase_07.md _plan/fila.csv _plan/painel.csv
git commit -m "feat: implementa o Bloco 07 (catalogo, cabecalho do Figma e dock do admin)

- botoes, filtros e capas do catalogo voltam a ter cor na plataforma padrao
- dashboard limitado a 1376 px, cabecalho do Figma e fundo #F2F2F2 em todas as abas
- dock do administrador substitui a caixa Ambiente e os dois botoes, com troca de ambiente e aviso de erro
- testes novos de cores, largura, cabecalho e dock; testes de navegador atualizados para o dock
- planos, relatorios, verificacoes, fila e painel do bloco atualizados
- so frontend: publicar exige upload manual de dist, sem deploy na VPS"
git push
```

---

## 2026-12-22 · Bloco 11: prévia da aba Conta com 6 layouts
**Estado:** commitado (888ac84)

```
git add _plan/Implementacao/Bloco_11/
git commit -m "docs: adiciona a previa da aba Conta (Bloco 11)

- previa autonoma com 6 layouts, versao IAClube e versao evento com frequencia
- cores do evento variaveis, ordem livre e frequencia em tabela opcional
- README do bloco; so a previa, sem fases, aguarda escolha do dono
- a linha do Bloco 11 no indice.md segue no commit de renumeracao do Bloco 07"
git push
```

---

## 2026-12-22 · Bloco 07: retornos e verificacoes das Fases 02 a 04
**Estado:** commitado (76c006b)

```
git add _plan/Retorno/Bloco_07/ _plan/Verificacao/Bloco_07/
git commit -m "docs: registra retornos e verificacoes das Fases 02 a 04 do Bloco 07

- relatorios de implementacao das Fases 02, 03 e 04 em Retorno
- vereditos das Fases 02 e 03 em Verificacao"
git push
```

---

## 2026-12-22 · Bloco 07: fases renumeradas na ordem de execução
**Estado:** commitado (ed92c1f, 68dbb52)

```
git add CHANGELOG.md _plan/Implementacao/Bloco_07/ _plan/Implementacao/indice.md _plan/fila.csv _plan/painel.csv
git commit -m "docs: renumera as fases do Bloco 07 na ordem de execucao

- cores do catalogo passam a Fase 02 e largura a Fase 03
- fases do dock passam de 02 a 04 para 04 a 06
- Fases 00 e 01 marcadas como concluidas, para o ciclo completo pular as duas
- referencias atualizadas nas fases, no indice, na fila e no painel
- o relatorio da Fase 00 mantem os numeros antigos, com nota de correspondencia na fase
- adiciona a Fase 07 do Bloco 07
- CHANGELOG marca o replanejamento como commitado"
git push
```

---

## 2026-12-22 · Bloco 07 replanejado: cores do catálogo, largura e fases do dock
**Estado:** commitado (f5d6dc8)

```
git add CHANGELOG.md _plan/Implementacao/Bloco_07/ _plan/Implementacao/indice.md _plan/fila.csv _plan/painel.csv
git commit -m "docs: replaneja o Bloco 07 com o relatorio da linha de base

- cria a Fase 05: cores padrao do catalogo, para botoes e filtros voltarem a aparecer
- cria a Fase 06: largura maxima de 1376 px no dashboard
- atualiza as Fases 02 a 04 do dock: cores proprias, cor de evento validada e espaco depois do rodape
- ordem do codigo: 05, 06, 02, 03 e 04
- indice, fila e painel atualizados
- CHANGELOG marca a linha de base como commitada"
git push
```

---

## 2026-12-22 · Bloco 07 Fase 00: linha de base antes do dock do administrador
**Estado:** commitado (3010cbf)

```
git add CHANGELOG.md _plan/painel.csv _plan/Retorno/Bloco_07/Fase_00.md _plan/Verificacao/Bloco_07/Fase_00.md _plan/_duvidas/Bloco_07_linha_de_base.md
git commit -m "docs: registra a linha de base do Bloco 07 antes do dock

- relatorio da Fase 00: inventario, prototipo x React e impacto nas Fases 02 a 04
- verificacao aprovada com ressalvas
- defeito achado: botoes e filtros do catalogo sem cor na plataforma padrao, ainda nao corrigido
- decisoes resolvidas: corrigir os botoes, limitar o site a 1376 px e deixar o cabecalho do Figma para fase propria
- CHANGELOG marca o fechamento do Bloco 06 como commitado"
git push
```

---

## 2026-12-22 · Bloco 06 fechado: carga dos JSONs no banco local verificada
**Estado:** commitado (f658848)

```
git add CHANGELOG.md .gitignore backend/load_catalog_json_local.py backend/tests/test_load_catalog_json_local.py _plan/Implementacao/Bloco_06/Fase_02.md _plan/Implementacao/Bloco_06/tabela_implicacoes.md _plan/Implementacao/Bloco_07/Fase_00.md _plan/Retorno/Bloco_06/Fase_02.md _plan/Verificacao/Bloco_06/Fase_02.md _plan/fila.csv _plan/painel.csv
git commit -m "feat: fecha a carga dos JSONs no banco local (Bloco 06 Fase 02)

- carga local verificada: 8 areas, 56 perfis, 54 trilhas, 22 ferramentas e 103 cursos; 326 testes do backend passando
- script grava sempre o nome Claude Code e recusa com mensagem um sqlite em host remoto
- plano ajustado: 54 trilhas no banco e 52 na API, porque C4 e E4 nao tem curso
- Fase 00 do Bloco 07 recebe o retrato das telas atuais e o defeito dos filtros sem cor na plataforma padrao
- fila atualizada com os Blocos 05 e 06 concluidos
- gitignore passa a ignorar a pasta de capturas de tela
- CHANGELOG marca a entrada dos JSONs como commitada"
git push
```

---

## 2026-12-22 · JSONs do catálogo com publicação, acesso e evento
**Estado:** commitado (07c56bf)

```
git add CHANGELOG.md courses_merge.json trails.json
git commit -m "chore: atualiza JSONs do catalogo com publicacao, acesso e evento

- courses_merge.json ganha publication nos 133 cursos, todos published
- 14 cursos de evento passam de access open para closed; agora os 30 de evento sao closed
- trails.json ganha publication, access e event nas 54 trilhas (published, open, sem evento)
- a carga da Fase 02 do Bloco 06 ainda nao grava essas chaves no banco
- CHANGELOG marca os quatro commits anteriores como feitos"
git push
```

---

## 2026-12-22 · Arquivos em aberto separados em 4 commits por assunto
**Estado:** commitado (2dc5cf5, cda1f21, 1e97b55, bd2bdd7)

Os arquivos que estavam em aberto no working tree foram agrupados por assunto, sem código do site. Cada bloco abaixo é um commit: sugestões externas do Bloco 06; ajustes do planejamento do Bloco 06 (com esta entrada e a marca de commitado no Bloco 06 anterior); planejamento do Bloco 10 (ícones), com as fases 03 e 04 do Bloco 08 que citam os ícones; e a mudança do Bloco 19 para o Bloco X, que fica em espera. Não exige deploy nem upload. Atenção: `_plan/Implementacao/Bloco_X/README.md` ainda tem o título "Bloco 19" e não foi corrigido.

```
git add _plan/Implementacao/Bloco_06/sugestoes_bloco_43.md
git commit -m "docs: adiciona sugestoes para o Bloco 43 do uv-data-structure

- documento de contexto externo, para levar ao outro repositorio
- nada implementado neste repositorio"

git add CHANGELOG.md _plan/Implementacao/Bloco_06/Fase_02.md _plan/Implementacao/Bloco_06/README.md _plan/Implementacao/Bloco_06/chaves_estado_acesso.md _plan/_duvidas/Bloco_06_carga_dos_jsons.md
git commit -m "docs: ajusta planejamento da carga dos JSONs (Bloco 06)

- Fase 02 usa Claude Code como nome da ferramenta e roda a migracao de eventos antes da carga
- README do Bloco 06 lista os arquivos de contexto externo
- chaves e documento de duvidas atualizados
- CHANGELOG marca a entrada do Bloco 06 como commitada"

git add _plan/Implementacao/Bloco_10 _plan/Implementacao/Bloco_08/Fase_03.md _plan/Implementacao/Bloco_08/Fase_04.md _plan/Implementacao/indice.md _plan/fila.csv _plan/painel.csv
git commit -m "docs: planeja o Bloco 10 (icones de areas e perfis)

- 4 fases so de frontend, sem API nova
- Bloco 08 fases 03 e 04 passam a trazer area e nome do perfil para os icones
- indice, fila e painel seguem a nova numeracao"

git add _plan/Implementacao/Bloco_19 _plan/Implementacao/Bloco_X
git commit -m "docs: move glossario do Bloco 19 para o Bloco X (em espera)

- Bloco 19 fica em espera; glossario e Fase 01 vao para o Bloco X
- anota requisitos futuros do dono (estados do curso)
- nao altera codigo"

git push
```

---

## 2026-12-22 · Bloco 06: diagnóstico dos dados verificado e carga dos JSONs no banco local (Fase 02)
**Estado:** commitado (8aa4dee, 7d737fc)

Fase 01 (diagnóstico, só relatório) com Retorno e Verificação APROVADO COM RESSALVAS; produção não foi consultada. Fase 02 planejada e implementada: `backend/load_catalog_json_local.py` carrega áreas, perfis, trilhas, ferramentas e cursos dos JSONs da raiz **só em SQLite local**, usando as colunas que já existem; prévia por padrão (`--dry-run`), grava só com `--apply`, nunca apaga e recusa banco que não seja SQLite. Testes em `test_load_catalog_json_local.py` (backend inteiro: 323 testes passam; carga validada numa cópia do banco com 0 a criar na repetição). O banco local **não** foi carregado: `migrate_c1_02.py` recusou por colunas legadas ausentes em `events`. Fase 02 ainda sem Verificação. Inclui a tabela de implicações e o documento de dúvidas do dono (`_plan/_duvidas/`). Não exige deploy nem upload: o script não é caminho de produção.

```
git add CHANGELOG.md backend/load_catalog_json_local.py backend/tests/test_load_catalog_json_local.py _plan/Implementacao/indice.md _plan/Implementacao/Bloco_06 _plan/Retorno/Bloco_06 _plan/Verificacao/Bloco_06 _plan/_duvidas _plan/painel.csv
git commit -m "feat: diagnostico dos dados (Bloco 06 Fase 01) e carga dos JSONs no banco local (Fase 02)

- verifica a Fase 01 (aprovada com ressalvas) e registra o Retorno
- adiciona load_catalog_json_local.py: carrega areas, perfis, trilhas, ferramentas e cursos so em SQLite local, com --dry-run por padrao e --apply para gravar
- cobre a carga com testes e nunca apaga dados nem roda fora de SQLite
- planeja a Fase 02, com tabela de implicacoes e duvidas do dono em _plan/_duvidas
- atualiza indice e painel
- nao exige deploy nem upload"

git push
```

---

## 2026-12-22 · Planejamento reorganizado: novo Bloco 06 (dados do catálogo), renumeração 07 a 09 e glossário no Bloco 19
**Estado:** commitado (3ba8399, 9d4f004 e 376a8a3)

Só documentos de `_plan/`, sem código do site. O Bloco 06 passa a ser o diagnóstico de linha de base dos três JSONs (`areas.json`, `trails.json`, `courses_merge.json`) contra o banco e o importador, com prioridade sobre os blocos que usam o catálogo. Os blocos antigos descem um número: dock do admin vira 07 (ganha a Fase 00, pré-fase de linha de base, e perde a pasta de protótipo antiga), visão de trilha vira 08, Minha jornada vira 09 e o glossário do admin vira 19. Referências cruzadas do Bloco 05 e `indice.md` ajustadas. Segundo commit: `fila.csv`, `painel.csv` e `figma_links.md` seguem a nova numeração e o estado atual (Bloco 05 revisado, itens 4 e 5 do Figma em laranja, legenda ⏸️). Terceiro, opcional: o relatório de pendências dos Blocos 01 a 04 e o prompt para outra IA planejar as correções. Não exige deploy nem upload.

```
git add CHANGELOG.md _plan/Implementacao/indice.md _plan/Implementacao/Bloco_05/README.md _plan/Implementacao/Bloco_05/decisao.md _plan/Implementacao/Bloco_05/modelos/catalogo.html _plan/Implementacao/Bloco_06 _plan/Implementacao/Bloco_07 _plan/Implementacao/Bloco_08 _plan/Implementacao/Bloco_09 _plan/Implementacao/Bloco_19
git commit -m "docs: reorganiza os blocos de planejamento (novo Bloco 06 de dados, renumera 07 a 09, glossario no 19)

- Bloco 06 passa a ser o diagnostico de linha de base dos 3 JSONs contra banco e importador
- dock do admin vira Bloco 07 (com a Fase 00 de linha de base), visao de trilha vira 08, Minha jornada vira 09
- glossario do modo administrador muda para o Bloco 19
- ajusta referencias cruzadas no Bloco 05 e no indice.md
- nao altera codigo do site"

git add _plan/fila.csv _plan/painel.csv _plan/figma_links.md
git commit -m "docs: atualiza fila, painel e figma_links para a nova numeracao e o estado atual

- fila e painel seguem os Blocos 06 a 09 e 19 renumerados
- Bloco 05 Fase 02 revisada e marcada como concluida
- figma_links: itens 4 e 5 em laranja, 6 e 7 como parados, E1 em amarelo, legenda do pausado e notas de status"

git add _plan/Verificacao/Relatorio_pendencias_Blocos_01_a_04.md _plan/Verificacao/Prompt_planejar_correcoes.md
git commit -m "docs: adiciona relatorio de pendencias dos Blocos 01 a 04 e prompt para planejar as correcoes

- relatorio com cada problema em aberto, severidade, estado e como conferir
- prompt para outra IA planejar (sem implementar) a correcao
- nao altera codigo do site"

git push
```

---

## 2026-12-22 · Bloco 05 revisado e reexecutado (catálogo N2 com T5, filtros D4, busca B5 e quebra de título)
**Estado:** commitado (168ff41 e 0c7ef1c)

Dois commits, backend primeiro e frontend depois. Fases 02 a 08 revisadas e verificadas (APROVADO ou APROVADO COM RESSALVAS, 0 FALHA). Fases 02 e 03 ficaram sem mudança de código. Fase 07 (breakTitle) e Fase 08 (backend) são novas; Fases 04, 05 e 06 foram reimplementadas com o cartão sem etiqueta, cartão de trilha T5, filtros D4, busca B5 e fundo F2F2F2. A Fase 08 adotou as respostas provisórias do plano (areas.json como fonte, uma área por trilha, curso em trilha herda áreas e perfis da trilha); o dono pode corrigir. Publicação: o backend exige deploy na VPS, **migração `backend/migrate_add_track_area.py` rodada antes do reinício da API** (conferir o campo `unmatched` da saída) e reinício; só depois o upload manual de `dist/assets/` e `dist/index.html`. Fica de fora, de propósito: `_plan/figma_links.md`, `_plan/fila.csv`, `_plan/Verificacao/Prompt_planejar_correcoes.md` e `_plan/Verificacao/Relatorio_pendencias_Blocos_01_a_04.md`, que não são desta entrega.

```
git add CHANGELOG.md backend/c1_importer.py backend/catalog_utils.py backend/models.py backend/routes/catalog.py backend/routes/courses.py backend/routes/tracks.py backend/migrate_add_track_area.py backend/tests/test_tracks_route.py backend/tests/test_track_area_filters.py _plan/Implementacao/Bloco_05/Fase_02.md _plan/Implementacao/Bloco_05/Fase_03.md _plan/Implementacao/Bloco_05/Fase_08.md _plan/Retorno/Bloco_05/Fase_02.md _plan/Retorno/Bloco_05/Fase_03.md _plan/Retorno/Bloco_05/Fase_08.md _plan/Verificacao/Bloco_05/Fase_02.md _plan/Verificacao/Bloco_05/Fase_03.md _plan/Verificacao/Bloco_05/Fase_08.md
git commit -m "feat: area da trilha, filtros do catalogo e heranca de areas e perfis

- GET /tracks passa a trazer a area unica de cada trilha
- adiciona GET /catalog/filters com areas e perfis ativos e a area de cada perfil
- curso que esta em trilha herda areas e perfis das trilhas ativas dele
- migrate_add_track_area.py cria tracks.area_id e learning_profiles.area_id a partir do areas.json
- exige backup, migracao rodada antes do reinicio da API e deploy na VPS"

git add src/components/catalog src/pages/Dashboard.jsx src/utils/catalogCards.js src/utils/catalogFilters.js src/utils/titleBreak.js tests/frontend/catalogCards.test.mjs tests/frontend/catalogFilters.test.mjs tests/frontend/dashboardTrilhas.test.mjs tests/frontend/titleBreak.test.mjs _plan/Implementacao/Bloco_05/Fase_04.md _plan/Implementacao/Bloco_05/Fase_05.md _plan/Implementacao/Bloco_05/Fase_06.md _plan/Retorno/Bloco_05/Fase_04.md _plan/Retorno/Bloco_05/Fase_05.md _plan/Retorno/Bloco_05/Fase_06.md _plan/Retorno/Bloco_05/Fase_07.md _plan/Verificacao/Bloco_05/Fase_04.md _plan/Verificacao/Bloco_05/Fase_05.md _plan/Verificacao/Bloco_05/Fase_06.md _plan/Verificacao/Bloco_05/Fase_07.md _plan/painel.csv
git commit -m "feat: catalogo N2 com cartao de trilha T5, filtros D4, busca B5 e quebra de titulo

- cartao de curso sem etiqueta e titulo quebrado por breakTitle (25 a 35 caracteres, balanceado)
- cartao de trilha T5 com caminho de pontos e etiqueta unica de area
- menus Area e Perfil (D4) e lupa que abre (B5) nas abas Cursos e Trilhas
- fundo F2F2F2 nas duas abas do catalogo
- exige upload manual de dist/assets e dist/index.html depois do backend"

git push
```

---

## 2026-12-22 · Bloco 09: glossário do modo administrador atual
**Estado:** commitado (046fa99)

Só documentos de `_plan/`, sem código do site. Pasta `Bloco_09/glossario/` com `_sumario.md` (99 funcionalidades com ID estável e mapa das telas) e cinco arquivos de detalhe (acesso e quadro de rotas, alunos e cursos, turmas e frequência, eventos e acessos, relatório, catálogo, SCORM e manutenção). Serve para sobrepor ao novo administrador e achar o que ficaria para trás. `indice.md` ganha a linha do bloco. `painel.csv` e `fila.csv` ficam de fora: têm alterações do Bloco 05 em andamento. Não exige deploy nem upload.

```
git add CHANGELOG.md _plan/Implementacao/indice.md _plan/Implementacao/Bloco_09
git commit -m "docs: adiciona o glossario do modo administrador atual (Bloco 09)

- _sumario.md com 99 funcionalidades, IDs estaveis e mapa das telas
- detalhe por area: acesso e rotas, alunos e cursos, turmas e frequencia, eventos e acessos, relatorio, catalogo e SCORM
- cada item com o que faz, objetivo aparente, regras, dados e pontos de atencao
- indice.md com o Bloco 09
- nao altera codigo do site"

git push
```

---

## 2026-12-22 · Bloco 08 planejado: Minha jornada, Meus Cursos e Minhas Trilhas
**Estado:** commitado (f772296)

Só documentos de `_plan/`, sem código do site. Fases 01 a 05. A Fase 02 (rota da jornada com progresso por curso e por trilha) fica bloqueada por 6 perguntas ao dono; a Fase 03 (funções puras) pode começar antes. O protótipo tem 6 interruptores e a decisão cita 4: etiquetas e contagem de cursos ficam ligados por premissa. Não exige deploy nem upload.

```
git add _plan/Implementacao/Bloco_08/Fase_01.md _plan/Implementacao/Bloco_08/Fase_02.md _plan/Implementacao/Bloco_08/Fase_03.md _plan/Implementacao/Bloco_08/Fase_04.md _plan/Implementacao/Bloco_08/Fase_05.md
git commit -m "docs: planeja o Bloco 08 (minha jornada, meus cursos e minhas trilhas)

- Fase 01 descreve o problema e registra a escolha V2 N2, P3, T1, G2, D4 e B5
- Fase 02 (backend) bloqueada por 6 perguntas ao dono
- Fase 03: funcoes puras de status, resumo, ordenacao, filtro e busca
- Fase 04: componentes anel, cartoes N2 e T1, abas, menu Situacao e painel
- Fase 05: telas Minha jornada, Meus Cursos e Minhas Trilhas
- nao altera codigo do site"

git push
```

---

## 2026-12-22 · Bloco 07 planejado: Visão de Trilha (V4) e pop-up do curso
**Estado:** commitado (f04a18c)

Só documentos de `_plan/`, sem código do site. Fases 01 a 05. As Fases 02 e 03 (backend) ficam bloqueadas por 7 perguntas ao dono: tema, público-alvo, pré-requisito, tipo e capítulos não existem no banco. Não exige deploy nem upload.

```
git add _plan/Implementacao/Bloco_07/Fase_01.md _plan/Implementacao/Bloco_07/Fase_02.md _plan/Implementacao/Bloco_07/Fase_03.md _plan/Implementacao/Bloco_07/Fase_04.md _plan/Implementacao/Bloco_07/Fase_05.md
git commit -m "docs: planeja o Bloco 07 (visao de trilha V4 e pop-up do curso)

- Fase 01 descreve o problema e registra a escolha V4
- Fases 02 e 03 (backend) bloqueadas por 7 perguntas ao dono
- Fase 04: pagina Trilhas de Aprendizagem com ficha e cursos
- Fase 05: pop-up 7.1 com modal acessivel e Ir para o curso
- nao altera codigo do site"

git push
```

---

## 2026-12-22 · Bloco 06 planejado: dock do administrador (B8)
**Estado:** commitado (f7b1eca)

Só documentos de `_plan/`, sem código do site. Fases 02 a 04 do Bloco 06 (dados e regras do dock, componente AdminDock, troca no Dashboard) e Fase 01 marcada como decidida. Esta entrada também leva os três arquivos compartilhados (`indice.md`, `painel.csv`, `fila.csv`), que ganham as linhas dos Blocos 06, 07 e 08. Não exige deploy nem upload.

```
git add CHANGELOG.md _plan/Implementacao/indice.md _plan/painel.csv _plan/fila.csv _plan/Implementacao/Bloco_06/Fase_01.md _plan/Implementacao/Bloco_06/Fase_02.md _plan/Implementacao/Bloco_06/Fase_03.md _plan/Implementacao/Bloco_06/Fase_04.md
git commit -m "docs: planeja o Bloco 06 (dock do administrador B8)

- Fase 01 marcada como decidida
- Fase 02: funcoes puras de dados do dock e mensagem de erro
- Fase 03: componente AdminDock no estilo B8 Dock branca
- Fase 04: troca do bloco admin do Dashboard pelo dock e testes de navegador
- indice, painel e fila com as linhas dos Blocos 06, 07 e 08
- nao altera codigo do site"

git push
```

---

## 2026-12-22 · Bloco 05 prototipo: filtros por Area e Perfil (D4), busca B5 e interruptor de etiquetas
**Estado:** commitado (cbf46c4)

So o prototipo `catalogo.html` e o README do Bloco 05, sem codigo do site. Traz do Bloco 08 o menu D4 (agora Area e Perfil, ao lado da busca) e a busca B5 (lupa que abre), com dados reais copiados de `areas.json`, `trails.json` e `courses_merge.json` (80 cursos e 52 trilhas, embutidos no HTML). Ficam de fora, de proposito, os tres `.json` da raiz (untracked): o prototipo nao depende deles. As Fases 05 e 06 do plano nao mudam; area e perfil so entram no plano depois da escolha do dono. Nao exige deploy nem upload.

```
git add CHANGELOG.md _plan/Implementacao/Bloco_05/README.md _plan/Implementacao/Bloco_05/modelos/catalogo.html
git commit -m "docs: adiciona filtros por area e perfil e busca B5 ao prototipo do Bloco 05

- catalogo.html: menu D4 com Area e Perfil ao lado da busca, chips e desligado como opcoes
- busca B5 (lupa que abre) como alternativa a busca atual
- dados reais de areas.json, trails.json e courses_merge.json: 80 cursos e 52 trilhas
- interruptor para mostrar ou ocultar as etiquetas dos cartoes
- paginacao com janela quando ha mais de 7 paginas
- README do bloco atualizado
- nao altera codigo do site"

git push
```

---

## 2026-12-22 · Planejamento: legenda do Figma e fila atualizada
**Estado:** commitado (bf3f190)

Só documentos de `_plan/`, sem código do site. `figma_links.md` ganha a legenda das bolinhas e o 💡 nos itens 6, 6.1, 6.2, 7 e 7.1 (protótipo pronto, aguarda escolha). `fila.csv` reflete os Blocos 01 a 05 como feitos e o que segue pendente. Não exige deploy nem upload.

```
git add CHANGELOG.md _plan/figma_links.md _plan/fila.csv
git commit -m "docs: atualiza a fila e a legenda de status do Figma

- figma_links.md: legenda das bolinhas e item 6 a 7.1 marcados como prototipo pronto
- fila.csv: Blocos 01 a 05 como concluidos e demais fases pendentes
- nao altera codigo do site"

git push
```

---

## 2026-12-22 · Bloco 05 implementado e verificado (catálogo de cursos e trilhas no estilo N2)
**Estado:** commitado (3666aae e 7087d15)

Dois commits, backend primeiro e frontend depois. O Bloco 05 teve a Fase 01 (decisão do dono: estilo N2) e as Fases 02 a 06 implementadas e verificadas (APROVADO COM RESSALVAS, sem FALHA em critério). A aba Trilhas usa o cartão T0 (igual ao do curso) até o dono escolher entre T1 e T4. Planejamento revisado antes da Fase 05: textos com `item_name`, ordem por prioridade mantida e cabeçalho E1 do Figma no `Navbar` fora do bloco. Publicação: o backend exige deploy na VPS e reinício da API (sem migração); o frontend exige build e upload manual de `dist/assets/` e `dist/index.html`, depois do backend. Fica de fora, de propósito: `_plan/figma_links.md` e `_plan/fila.csv`, que têm edição sua e não são do Bloco 05.

```
git add CHANGELOG.md backend/catalog_utils.py backend/main.py backend/routes/courses.py backend/routes/tracks.py backend/tests/test_public_courses_catalog.py backend/tests/test_tracks_route.py _plan/Retorno/Bloco_05/Fase_02.md _plan/Retorno/Bloco_05/Fase_03.md _plan/Verificacao/Bloco_05/Fase_02.md _plan/Verificacao/Bloco_05/Fase_03.md
git commit -m "feat: devolve dados do catalogo em cursos publicos e adiciona a rota de trilhas

- GET /courses/public passa a trazer ferramenta, horas, capa, descricao, areas e perfis
- adiciona GET /tracks com as trilhas, areas, perfis e numero de cursos (vazio para sessao de evento)
- load_course_catalog_labels em catalog_utils.py reaproveita os rotulos do catalogo
- 12 testes novos (suite completa: 304 OK)
- exige deploy do backend na VPS e reinicio da API; sem migracao"

git add src/pages/Dashboard.jsx src/utils/homeCourses.js src/utils/playerNav.js src/utils/catalogCards.js src/components/catalog tests/frontend/playerNav.test.mjs tests/frontend/catalogCards.test.mjs tests/frontend/dashboardTrilhas.test.mjs _plan/Retorno/Bloco_05/Fase_04.md _plan/Retorno/Bloco_05/Fase_05.md _plan/Retorno/Bloco_05/Fase_06.md _plan/Verificacao/Bloco_05/Fase_04.md _plan/Verificacao/Bloco_05/Fase_05.md _plan/Verificacao/Bloco_05/Fase_06.md _plan/Implementacao/Bloco_05/Fase_05.md _plan/Implementacao/Bloco_05/Fase_06.md _plan/painel.csv
git commit -m "feat: aba Cursos no estilo N2 e nova aba Trilhas no IAClube

- cria CatalogCard e CatalogGrid (cartao com capa, 4 colunas, 8 por pagina) e catalogCards.js
- aba Cursos usa o nome do item do evento, busca sem acento e a ordem por prioridade que ja existia
- nova aba Trilhas so no IAClube, carregando GET /tracks, com aviso Em breve no botao Acessar
- Trilhas entra no menu e no cabecalho do curso do IAClube
- revisa as Fases 05 e 06 do plano: item_name, Navbar E1 fora do bloco, cartao T0
- exige upload manual de dist/assets e dist/index.html, depois do deploy do backend"

git push
```

---

## 2026-12-22 · Bloco 04 implementado e verificado (login no estilo E3 e bolinha de ambientes)
**Estado:** commitado (ba11a5e e fe40d35)

Dois commits, planejamento primeiro e implementacao depois. O Bloco 04 teve a Fase 01 (decisao do dono: estilo E3) e as Fases 02 a 05 implementadas e verificadas (APROVADO COM RESSALVAS, sem FALHA em criterio). No commit de planejamento entram tambem `indice.md` e `fila.csv`, que carregam linhas dos Blocos 05, 07 e 08 deixadas de fora do commit do Bloco 08; essas linhas nao sao do Bloco 04. `painel.csv` so mudou nas linhas do Bloco 04 e vai no commit de implementacao. Fica de fora: `.gitignore`, `README.md` e `zLimpar.md`, se ainda estiverem sujos.

```
git add CHANGELOG.md _plan/Implementacao/Bloco_04/Fase_01.md _plan/Implementacao/Bloco_04/Fase_02.md _plan/Implementacao/Bloco_04/Fase_03.md _plan/Implementacao/Bloco_04/Fase_04.md _plan/Implementacao/Bloco_04/Fase_05.md _plan/Implementacao/indice.md _plan/fila.csv
git commit -m "docs: planeja o Bloco 04 (login no estilo E3 e bolinha de ambientes)

- registra na Fase 01 a decisao do dono: estilo E3, telas proprias em vez de pop-up
- planeja as Fases 02 a 05: regras de cor, cartao E3 com aviso de erro, telas de recuperacao e confirmacao, bolinha de ambientes
- atualiza indice.md e fila.csv com as fases do Bloco 04
- nao altera codigo do site"

git add src/App.jsx src/pages/LoginPage.jsx src/pages/LoginPage.css src/components/EnvironmentSwitcher.jsx src/components/EnvironmentSwitcher.css src/utils/loginTheme.js src/utils/environmentSwitcher.js tests/frontend/loginTheme.test.mjs tests/frontend/loginPage.test.mjs tests/frontend/loginPage.browser.mjs tests/frontend/environmentSwitcher.test.mjs tests/frontend/fixtures/login.html tests/frontend/fixtures/login.jsx _plan/Retorno/Bloco_04 _plan/Verificacao/Bloco_04 _plan/painel.csv
git commit -m "feat: refaz o login no estilo E3 e adiciona a bolinha de ambientes

- adiciona regras de cor em loginTheme.js: contraste, cor do texto e circulo com inicial
- refaz o cartao de login com faixa colorida, corpo branco e painel de erro com campos destacados
- transforma Esqueci a senha, reenvio de confirmacao, nova senha e confirmar e-mail em telas proprias
- adiciona a bolinha de ambientes com rodizio de 3 s e lista em cascata, no lugar do link Trocar de ambiente
- cobre com testes Node e teste de navegador da fixture
- exige upload manual de dist/assets e dist/index.html"

git push
```

---

## 2026-12-22 · Bloco 08 prototipo de Minha jornada (Meus Cursos e Minhas Trilhas)
**Estado:** commitado (7528a87)

So a pasta nova `_plan/Implementacao/Bloco_08` (README e `modelos/jornada.html`). Prototipo apenas, sem fases; aguarda a escolha do dono. Nao altera codigo do site. Fica de fora, de proposito: `_plan/Implementacao/indice.md`, `fila.csv` e `painel.csv`, que misturam o planejamento do Bloco 04 (a linha e o paragrafo do Bloco 08 no `indice.md` entram quando esse planejamento for commitado), e tudo o que e do Bloco 04 em `src/`, `tests/` e `_plan/`.

```
git add CHANGELOG.md _plan/Implementacao/Bloco_08
git commit -m "docs: adiciona prototipo de Minha jornada, Meus Cursos e Minhas Trilhas (Bloco 08)

- jornada.html autonomo com 5 estilos: fiel ao Figma, Cartoes N2, Lista, Linha do tempo e Mestre e detalhe
- painel superior separado do estilo (5 versoes), 5 desenhos de abas, 4 de menu Situacao e 6 de busca (inclui o S2 do Bloco 06)
- cartao da trilha com as 5 propostas do Bloco 05 (T0 a T4) e interruptor de trilha com ordem
- header do Figma (E1) no computador e, no celular, logo e botao de menu em blocos separados
- README do bloco; ainda sem fases, aguarda a escolha do dono
- nao altera codigo do site"

git push
```

---

## 2026-12-22 · Header do Figma (E1) nos prototipos dos Blocos 05, 06 e 07
**Estado:** commitado (e9c1dc7)

Os estilos novos dos prototipos (N2, N4, N5 no Bloco 05; fundo N2 no Bloco 06; todos os estilos no Bloco 07) usavam uma faixa fina de uns 64 px. Passam a usar o header do Figma (item E1, no 1539:318: 109,45 px, abas de 20,15 px em Montserrat). O A0 fica como esta. `fila.csv`, `painel.csv` e `indice.md` tem mudancas misturadas com o planejamento do Bloco 04 e do Bloco 08, por isso ficam para o commit desse planejamento.

```
git add CHANGELOG.md _plan/Implementacao/Bloco_05/modelos/catalogo.html _plan/Implementacao/Bloco_05/README.md _plan/Implementacao/Bloco_06/modelos/modo-admin.html _plan/Implementacao/Bloco_06/README.md _plan/Implementacao/Bloco_07/modelos/trilha.html _plan/Implementacao/Bloco_07/README.md
git commit -m "docs: usa o header do Figma (E1) nos prototipos dos Blocos 05, 06 e 07

- catalogo.html, modo-admin.html e trilha.html: header de 109 px com abas de 20 px em todos os estilos, menos o A0
- trilha.html ganha a logo e o icone de sair do Figma
- READMEs dos Blocos 05, 06 e 07 deixam de descrever a faixa fina do N2
- nao altera codigo do site"

git push
```

---

## 2026-12-21 · Bloco 05 planejado (catalogo N2 e trilhas) com decisoes do dono
**Estado:** commitado (67e77da)

Terceiro commit, so de planejamento. Rode depois dos dois anteriores: o `indice.md` ja cita o Bloco 07. A pasta `_plan/Implementacao/Bloco_05` inteira e da tarefa (decisao.md, README, catalogo.html com as 4 propostas de cartao de trilha e as Fases 02 a 06). Nao altera codigo do site; nada foi implementado nem publicado. Fica de fora: `.gitignore` e `zLimpar.md`.

```
git add _plan/figma_links.md _plan/fila.csv _plan/painel.csv _plan/Implementacao/indice.md _plan/Implementacao/Bloco_05
git commit -m "docs: planeja o Bloco 05 (catalogo N2) e registra as decisoes do dono

- decisao.md: estilo N2, ambiente IAClube, filtros desligados, paginacao numerada
- cria as Fases 02 a 06: dados do catalogo, rota GET /tracks, cartao N2, aba Cursos e aba Trilhas
- catalogo.html ganha 4 propostas de cartao de trilha (T1 a T4) e o interruptor de ordem
- atualiza indice, fila e painel, com a linha do Bloco 07
- marca no figma_links.md o status das telas ja prototipadas
- nao altera codigo do site"

git push
```

---

## 2026-12-21 · Bloco 07 prototipo da visao de trilha e do pop-up do curso
**Estado:** commitado (e997282)

Segundo commit: so a pasta nova `_plan/Implementacao/Bloco_07` (README e `modelos/trilha.html`). Prototipo apenas, sem fases; aguarda a escolha do dono. Nao altera codigo do site.

```
git add _plan/Implementacao/Bloco_07
git commit -m "docs: adiciona prototipo da visao de trilha e do pop-up do curso (Bloco 07)

- trilha.html autonomo com 3 estilos: fiel ao Figma, Percurso e Mural
- usa o cabecalho do estilo N2 do Bloco 05 e ordem livre dos elementos
- inclui o pop-up do curso (Figma 7.1) e o interruptor que tira a numeracao dos cursos
- README do bloco; ainda sem fases, aguarda a escolha do dono"

git push
```

---

## 2026-12-21 · README: passo a passo do servidor local e como tornar um e-mail administrador
**Estado:** commitado (8601e6b)

Primeiro commit, so `README.md` (e este `CHANGELOG.md`, que vai aqui por ser a entrada pendente mais antiga). Documentacao; nao altera codigo. Fica de fora: `.gitignore` e `zLimpar.md` (rascunho com comando de limpeza do banco local).

```
git add CHANGELOG.md README.md
git commit -m "docs: adiciona passo a passo do servidor local e do e-mail admin

- checklist para subir API e frontend locais com banco descartavel
- explica ADMIN_EMAILS no local e na VPS e o cuidado de criar a conta antes
- nao altera codigo"

git push
```

---

## 2026-12-21 · Bloco 03 implementado e verificado (cabecalho recolhivel do curso e botao Voltar)
**Estado:** commitado (2ac0a6e)

Um commit, so de frontend (Fases 01, 02 e 03). Entram tambem o Retorno e a Verificacao do bloco em `_plan/`. Fica de fora: `.gitignore`, `README.md`, `zLimpar.md`, `_plan/painel.csv` e `_plan/fila.csv` (tem linhas dos Blocos 05 e 07, de outro planejamento) e os arquivos dos Blocos 05 e 07. Se quiser as linhas do Bloco 03 no painel, comite o `painel.csv` junto com o planejamento dos outros blocos.

```
git add CHANGELOG.md src/components/PlayerHeader.jsx src/components/PlayerHeader.css src/utils/playerNav.js src/utils/appHistory.js src/App.jsx src/pages/Dashboard.jsx tests/frontend/playerNav.test.mjs tests/frontend/appHistory.test.mjs tests/frontend/appHistory.browser.mjs tests/frontend/scormGateway.browser.mjs tests/frontend/scormIsolation.browser.mjs _plan/Retorno/Bloco_03 _plan/Verificacao/Bloco_03
git commit -m "feat: adiciona cabecalho recolhivel no curso e botao Voltar da plataforma

- adiciona o PlayerHeader, aba com seta dupla que desce por cima do curso com o menu da plataforma
- liga o cabecalho a todas as telas de curso e remove o botao cinza Voltar para cursos
- leva o menu do cabecalho a aba escolhida do dashboard, com dica na primeira vez
- faz o Voltar do navegador voltar a tela anterior da plataforma em vez de sair do site
- ajusta os testes de navegador SCORM para abrir o cabecalho e cobre com testes Node
- exige upload manual de dist/assets e dist/index.html"

git push
```

---

## 2026-12-21 · Pasta de planejamento `_plan/` passa a ser versionada
**Estado:** commitado (a129385)

Só a pasta `_plan/` inteira: Blocos 01 a 06 em `Implementacao/` (fases, README, `decisao.md` e os protótipos HTML de `modelos/` dos Blocos 04, 05 e 06), `Retorno/` e `Verificacao/` dos Blocos 01 e 02, `figma_links.md`, `fila.csv` e `painel.csv`. Os Blocos 04, 05 e 06 são só protótipos aguardando a escolha do dono: nada em `src/`, `public/` ou `backend/` foi alterado por eles e nada foi publicado. O `CHANGELOG.md` não entra aqui (vai no primeiro commit da entrada do Bloco 02). A mudança do `.gitignore` (linha `_plan/` removida) **não** entra neste commit; ela já está feita no arquivo e fica para um commit à parte, junto com o que mais estiver sujo nele. Atenção: o `.gitignore` do último commit ainda tem marcas de conflito de merge (`<<<<<<<`, `=======`, `>>>>>>>`).

```
git add _plan
git commit -m "docs: passa a versionar a pasta de planejamento _plan

- inclui os blocos 01 a 06 de Implementacao, com fases, README e decisao.md
- inclui os prototipos HTML dos blocos 04, 05 e 06 em modelos
- inclui Retorno e Verificacao dos blocos 01 e 02
- inclui figma_links.md, fila.csv e painel.csv
- nao altera codigo do site; o gitignore vai em commit separado"

git push
```

---

## 2026-12-21 · Bloco 02 implementado e verificado (nova porta de entrada e novas homes)
**Estado:** commitado (d7e2438, 4b9aca0)

Dois commits, backend primeiro (Fases 01, 02, 04 e 06) e frontend depois (Fases 03, 05, 07 e 08). O frontend depende do backend no ar. Fica de fora: `.gitignore`, `README.md`, `zLimpar.md` e as capturas, que ja estavam sujos antes do bloco. `_plan/` tem entrada e commit proprios (acima).

```
git add CHANGELOG.md backend/models.py backend/event_utils.py backend/event_images.py backend/migrate_add_event_branding.py backend/schemas.py backend/routes/auth.py backend/routes/catalog.py backend/routes/courses.py backend/routes/events.py backend/routes/sessions.py backend/tests/test_event_branding.py backend/tests/test_event_images.py backend/tests/test_environments.py backend/tests/test_progress_fields.py
git commit -m "feat: adiciona marca do evento, imagens, lista de ambientes e nota no progresso

- adiciona icon_url, show_in_chooser e a tabela event_footer_logos, com migrate_add_event_branding.py que preserva as tres logos de rodape atuais
- devolve icon_url, show_in_chooser e footer_logos nos dois serializadores de evento
- adiciona envio de imagem por arquivo ou link em logo, icone e logos de apoio, com validacao de link, tipo e tamanho
- adiciona GET /environments, publica, com o IAClube e os eventos marcados para a tela de escolha
- adiciona last_access_at e score na rota de progresso
- exige backup, migracao na VPS e so depois reinicio da API"

git add package.json package-lock.json public/icon-iaclube.png src/main.jsx src/App.jsx src/styles/theme.js src/styles/lmsFont.css src/components/Footer.jsx src/components/Navbar.jsx src/components/EventImageField.jsx src/components/InfoHint.jsx src/components/home src/pages/AdminPage.jsx src/pages/Dashboard.jsx src/pages/LoginPage.jsx src/pages/EnvironmentChooser.jsx src/pages/EnvironmentChooser.css src/utils/environmentChooser.js src/utils/eventImages.js src/utils/homeCourses.js src/utils/homeEvent.js tests/frontend/environmentChooser.test.mjs tests/frontend/eventImages.test.mjs tests/frontend/homeCourses.test.mjs tests/frontend/homeEvent.test.mjs
git commit -m "feat: adiciona escolha de ambiente, campos de imagem no admin e novas homes

- adiciona a tela de escolha de ambiente na raiz, com a fonte Montserrat local
- adiciona campos de imagem com dica, arquivo ou link nos formularios de evento
- adiciona a home do IAClube com ultimos acessos e outros cursos
- adiciona a home de evento com topo sem barra, cartoes de modulo e rodape de apoio por evento
- atualiza as cores de theme.js para as do Figma
- exige upload manual de dist/assets, dist/index.html e icon-iaclube.png"

git push
```

---

## 2026-12-21 · Bloco 01 implementado e verificado (administrador alterna entre ambientes)
**Estado:** commitado (fda03ac, 28213c4)

Dois commits: Fase 01 (backend) e Fases 02+03 (frontend). As Fases 02 e 03 mexem nos mesmos arquivos (`App.jsx`, `switchEvent.browser.mjs`, fixture), por isso ficam juntas.

```
git add CHANGELOG.md backend/routes/auth.py backend/schemas.py backend/tests/test_admin_switch_event.py
git commit -m "feat: adiciona rota de troca de ambiente do administrador

- adiciona POST /auth/switch-event, so para administrador, com resposta no formato do login
- emite token com evt do evento ativo ou sem evt para a plataforma padrao
- recusa slug inexistente, evento inativo e evento arquivado
- registra o acesso como switch_event, sem inflar a contagem de logins
- cobre com 7 testes em test_admin_switch_event.py
- sem migracao; exige deploy na VPS e reinicio da API"

git add src/App.jsx src/pages/Dashboard.jsx src/pages/AdminPage.jsx src/utils/switchEvent.js tests/frontend/switchEvent.test.mjs tests/frontend/switchEvent.browser.mjs tests/frontend/fixtures/switch-event.html tests/frontend/fixtures/switch-event.jsx
git commit -m "feat: adiciona seletor de ambiente e visualizar ambiente para o administrador

- adiciona o seletor Ambiente no dashboard, so para administrador
- adiciona a troca de sessao em src/utils/switchEvent.js e switchEnvironment em App.jsx
- mantem a sessao de administrador em evento ao abrir a raiz
- adiciona o botao Visualizar ambiente na lista e na edicao de eventos do painel admin
- cobre com testes Node e teste de navegador com fetch ficticio
- exige upload manual de dist/assets e dist/index.html"

git push
```

---
