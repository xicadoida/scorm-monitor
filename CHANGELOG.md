# Changelog

Registro das entregas grandes. Mantido pela skill `escriba`. Mais recente no topo.
Cada entrada traz o comando de terminal para subir a entrega; quem executa é o usuário.

---

## 2026-12-31 · Bloco 29 implementado: revisão da página de Início
**Estado:** commitado (adf323b)

A API passa a avisar quando o banco está desatualizado (`backend/check_schema.py` e log na partida), e o Início deixa de tratar pedido que falhou como lista vazia. As três fases APROVADO COM RESSALVAS. Backend com 1000 testes e frontend com 750; testes de navegador só no Chrome. Nada publicado: backend na VPS sem migração própria e frontend à mão. O banco local continua sem as migrações de origem da inscrição e dos e-mails.

```
git add CHANGELOG.md README.md backend/check_schema.py backend/main.py backend/tests/test_check_schema.py src/App.jsx src/components/CourseDetailModal.jsx src/components/home/ src/pages/Dashboard.jsx src/utils/homeCourses.js src/utils/homeRequests.js tests/frontend/ _plan/Implementacao/Bloco_29/ _plan/Retorno/Bloco_29/ _plan/Verificacao/Bloco_29/ _plan/painel.csv _plan/fila.csv
git commit -m "fix: avisa banco desatualizado e trata falhas no Inicio (Bloco 29)

- check_schema.py aponta o que falta no banco e qual migracao rodar
- a API avisa no log na partida, sem alterar o banco
- o Inicio nao trata pedido que falhou como lista vazia
- README com o que fazer quando o banco esta desatualizado"
git push
```

---

## 2026-12-31 · Bloco 28 Fases 01 e 02: ressalvas avaliadas e lista para aprovação
**Estado:** commitado (27f4785)

209 itens avaliados e 201 confirmados, em 27 lotes, na `decisoes.csv`; as duas fases APROVADO COM RESSALVAS. Nenhum código mudou. As Fases 03 a 07 esperam o dono preencher a coluna `Dono`.

```
git add CHANGELOG.md _plan/Implementacao/Bloco_28/ _plan/Retorno/Bloco_28/ _plan/Verificacao/Bloco_28/ _plan/fila.csv _plan/painel.csv
git commit -m "plan: avalia as ressalvas e monta a lista de aprovacao (Bloco 28)

- 209 itens avaliados, 201 confirmados em 27 lotes
- decisoes.csv, abordagem.md e roteiro de conferencia na mao
- relatorios e vereditos das fases 01 e 02
- fases 03 a 07 esperam a aprovacao do dono"
git push
```

---

## 2026-12-31 · Vereditos do Bloco 10 e relatório de pendências mudam de pasta
**Estado:** commitado (5b459c2)

Os vereditos do Bloco 10 passam para `_plan/Verificacao/Bloco_03/Bloco_10/` e o relatório de pendências dos Blocos 01 a 04 para `_plan/`, sem mudança de conteúdo.

```
git add _plan/Verificacao/Bloco_10/ _plan/Verificacao/Bloco_03/Bloco_10/ _plan/Verificacao/Relatorio_pendencias_Blocos_01_a_04.md _plan/Relatorio_pendencias_Blocos_01_a_04.md
git commit -m "chore: move vereditos do Bloco 10 e relatorio de pendencias

- vereditos do Bloco 10 para Verificacao/Bloco_03/Bloco_10
- relatorio dos blocos 01 a 04 para _plan
- conteudo sem mudanca"
git push
```

---

## 2026-12-31 · README com o passo a passo no Linux
**Estado:** commitado (88d1799)

Instalação, banco local, API, frontend e troca de senha do administrador no Linux.

```
git add README.md
git commit -m "docs: acrescenta ao README o passo a passo no Linux

- instalacao, banco local, API, frontend e troca de senha"
```

---

## 2026-12-31 · Bloco 28 planejado: segunda rodada das ressalvas
**Estado:** commitado (b6327c6)

Sete fases: avaliação do que sobrou, lista para o dono aprovar e correções. As Fases 03 a 07 ficam bloqueadas até a aprovação. Nada implementado.

```
git add _plan/Implementacao/Bloco_28/ _plan/Implementacao/indice.md
git commit -m "plan: planeja o Bloco 28, segunda rodada das ressalvas

- sete fases: avaliacao, lista para aprovacao e correcoes
- fases 03 a 07 bloqueadas ate o dono aprovar
- indice dos planos com os blocos 18 e 25 a 28"
```

---

## 2026-12-31 · Acompanhamento dos blocos executados
**Estado:** commitado (6d1d260)

Painel e fila com o que foi executado até o Bloco 27, notas de próximos passos de 30/12 e o registro do commit do Bloco 27.

```
git add CHANGELOG.md NEXT.md _plan/painel.csv _plan/fila.csv
git commit -m "chore: atualiza painel, fila e proximos passos dos blocos

- painel e fila com os blocos 18 e 21 a 27
- NEXT.md com a situacao de 30/12
- changelog com o commit do Bloco 27"
```

---

## 2026-12-30 · Bloco 27 implementado: revisão das ressalvas em 9 ondas
**Estado:** commitado (f1d4a15)

Revisão de tudo o que ficou em ressalva nos blocos executados, do mais recente ao mais antigo. Em `_plan/Implementacao/Bloco_27/ressalvas.csv`: 787 ressalvas, 82 corrigidas, 183 já resolvidas, **171 aguardam decisão do dono**, 280 não valem correção e 71 só dá para conferir na mão. Backend com 990 testes e frontend com 740; testes de navegador só no Chrome. Nada publicado: backend na VPS sem migração própria (ver Bloco X) e frontend à mão.

```
git add CHANGELOG.md backend/ src/ tests/ docs/ _plan/Implementacao/Bloco_27/ _plan/Retorno/Bloco_27/ _plan/Verificacao/Bloco_27/ _plan/Implementacao/Bloco_X/pendencias_vps.md
git commit -m "fix: revisao das ressalvas dos blocos executados (Bloco 27)

- corrige o que era pequeno e claro, com teste
- registra em ressalvas.csv o que depende de decisao do dono
- frontend e backend mudam; sem migracao propria"
git push
```

---

## 2026-12-30 · Bloco 26 implementado: cancelar inscrição pelo pop-up do curso
**Estado:** commitado (ff14541)

O aluno cancela a própria inscrição num curso que ele mesmo escolheu e não concluiu, apagando os registros dele naquele curso. Curso de evento, de turma, dado por administrador e inscrições antigas ficam travados. Fase 01 APROVADO; 02 e 03 APROVADO COM RESSALVAS. Backend com 968 testes e frontend com 734. Nada publicado: rodar `migrate_add_enrollment_source.py` antes da API nova (também no banco local); o frontend vai depois, à mão.

```
git add CHANGELOG.md backend/models.py backend/routes/classes.py backend/routes/enrollments.py backend/migrate_add_enrollment_source.py backend/tests/ src/components/CourseDetailModal.css src/components/CourseDetailModal.jsx src/components/CourseDetailPopup.jsx src/components/CourseUnenrollConfirm.css src/components/CourseUnenrollConfirm.jsx src/components/Modal.css src/components/Modal.jsx src/pages/Dashboard.jsx src/pages/TrackDetail.jsx src/utils/modalStack.js src/utils/unenroll.js tests/frontend/ _plan/Implementacao/Bloco_26/ _plan/_duvidas/Bloco_26_cancelar_inscricao.md _plan/Retorno/Bloco_26/ _plan/Verificacao/Bloco_26/ _plan/Implementacao/Bloco_X/pendencias_vps.md
git commit -m "feat: cancelar inscricao pelo pop-up do curso (Bloco 26)

- cada inscricao guarda a origem; as antigas ficam travadas
- cancelar apaga os registros do aluno naquele curso
- confirmacao em pop-up com etiqueta no topo do curso
- migracao da origem da inscricao vai antes da API nova"
git push
```

---

## 2026-12-30 · Bloco 18 implementado: progresso real do curso e zerar progresso
**Estado:** commitado (c23a037)

O percentual passa a ser o que o pacote Rise 360 calcula (capítulos e quiz aprovado em partes iguais); o mestre ou o delegado com `Contas de aluno` zera o progresso de um aluno num curso, guardando cópia. Roteiro em `docs/TESTE_PROGRESSO.md`. As cinco fases APROVADO COM RESSALVAS. Backend com 944 testes e frontend com 725; testes de navegador só no Chrome. Nada publicado: rodar `migrate_add_session_archive.py` antes da API nova; o frontend vai depois, à mão.

```
git add CHANGELOG.md backend/chapter_retention.py backend/journey.py backend/migrate_c1_02.py backend/migrate_add_session_archive.py backend/models.py backend/routes/role_views.py backend/routes/sessions.py backend/routes/students.py backend/tests/ docs/RISE360_PROGRESSO.md docs/TESTE_PROGRESSO.md src/components/admin/admin.css src/components/journey/ src/pages/AdminPage.jsx src/pages/admin/AlunosTab.jsx src/utils/courseDetail.js src/utils/homeCourses.js src/utils/journey.js tests/frontend/ _plan/Implementacao/Bloco_18/ _plan/_duvidas/Bloco_18_progresso_real.md _plan/Retorno/Bloco_18/ _plan/Verificacao/Bloco_18/ _plan/Implementacao/Bloco_X/pendencias_vps.md
git commit -m "feat: progresso real do curso e zerar progresso (Bloco 18)

- o percentual passa a ser o que o pacote calcula, com quiz aprovado
- zerar o progresso de um aluno num curso, guardando uma copia
- botao na ficha do aluno e roteiro de teste em docs
- migracao do arquivo de sessoes vai antes da API nova"
git push
```

---

## 2026-12-30 · Bloco 25 implementado: jornada por favorita ou visita e concluídos no fim
**Estado:** commitado (10fd4e8)

A jornada traz as trilhas favoritas e as 3 últimas visitadas; a última trilha do Início vem só de visita; os cursos concluídos vão para o fim das filas e cada aba vazia tem texto próprio. Fases 01 e 02 APROVADO. Backend com 916 testes e frontend com 722; testes de navegador só no Chrome. Nada publicado: backend na VPS antes do frontend, sem migração (VPS: ver Bloco X).

```
git add CHANGELOG.md backend/routes/students.py backend/routes/tracks.py backend/tests/ src/pages/Journey.jsx src/utils/homeCourses.js src/utils/journey.js tests/frontend/ _plan/Implementacao/Bloco_25/ _plan/Retorno/Bloco_25/ _plan/Verificacao/Bloco_25/ _plan/Implementacao/Bloco_X/pendencias_vps.md
git commit -m "feat: jornada por favorita ou visita e concluidos no fim (Bloco 25)

- trilhas da jornada vem de favorita ou das 3 ultimas visitas
- cursos concluidos vao para o fim das filas do inicio e da jornada
- cada aba vazia da jornada tem seu proprio texto"
git push
```

---

## 2026-12-30 · Bloco 24 implementado: mensagens de erro de servidor
**Estado:** commitado (e3d57c8)

A API padroniza 500, 404, 405 e 422; o app tem um dicionário de falhas, tela de erro com "Tentar de novo", faixa sem conexão e páginas de erro para a Hostinger; catálogo em `docs/ERROS_E_MENSAGENS.md`. Corrige o "Cancelar" do cadastro, que derrubava o app. Fases 01 a 03 APROVADO; 04 a 08 APROVADO COM RESSALVAS (detalhes em `_plan/Verificacao/Bloco_24/`). Backend com 913 testes e frontend com 716; testes de navegador só no Chrome, porque não há Edge. Nada publicado: backend na VPS sem migração; no frontend subir `assets/`, `index.html`, `erro.html` e `erros/`, e acrescentar as 4 linhas `ErrorDocument` ao `.htaccess` do servidor sem substituí-lo.

```
git add CHANGELOG.md backend/main.py backend/error_responses.py backend/tests/ src/App.jsx src/main.jsx src/components/ src/pages/ src/utils/serverErrors.js src/utils/switchEvent.js public/.htaccess public/erro.html public/erros/ tests/frontend/ docs/ERROS_E_MENSAGENS.md _plan/Implementacao/Bloco_24/ _plan/Retorno/Bloco_24/ _plan/Verificacao/Bloco_24/ _plan/Implementacao/Bloco_X/pendencias_vps.md
git commit -m "feat: mensagens de erro de servidor no app e na API (Bloco 24)

- API padroniza as respostas de erro e inclui o CORS no 500
- dicionario de falhas, tela de erro com tentar de novo e faixa sem conexao
- paginas de erro para a Hostinger e catalogo em docs
- corrige o botao Cancelar do cadastro, que derrubava o app"
git push
```

---

## 2026-12-30 · Bloco 22 implementado: poderes por cargo e aba Acessos e perfis
**Estado:** commitado (75b9ec0)

O mestre tira e devolve poderes de cada cargo, concede cargo e administra pessoas e cargos na aba `Acessos e perfis`. Este commit traz as Fases 03 a 10 (01 e 02 entraram em d4839c7): 04 APROVADO, as demais APROVADO COM RESSALVAS. Backend com 903 testes e frontend com 675; testes de navegador só no Chrome, porque não há Edge. **Ver antes de publicar:** com `Dado pessoal` desligado a API ainda devolve e-mails ao delegado, e um delegado sem poderes ainda grava sessão e inscreve outro aluno (detalhes em `_plan/Verificacao/Bloco_22/`, Fases 05 e 09). Nada publicado: rodar `migrate_add_role_permission_removals.py` antes da API nova (VPS: ver Bloco X); o frontend vai depois, à mão.

```
git add CHANGELOG.md backend/auth_utils.py backend/routes/auth.py backend/routes/catalog_contract.py backend/routes/events.py backend/routes/role_views.py backend/routes/roles.py backend/routes/students.py backend/schemas.py backend/tests/test_role_views.py backend/tests/test_roles.py backend/tests/test_admin_powers.py backend/tests/test_role_permissions.py src/components/admin/ src/pages/AdminPage.jsx src/pages/admin/AcessosTab.jsx src/utils/grantForm.js src/utils/permissions.js src/utils/roleGroups.js tests/frontend/ _plan/Implementacao/Bloco_22/ _plan/Retorno/Bloco_22/ _plan/Verificacao/Bloco_22/ _plan/Implementacao/Bloco_X/pendencias_vps.md
git commit -m "feat: poderes por cargo e aba Acessos e perfis (Bloco 22)

- o mestre tira e devolve poderes de cada cargo, ate o padrao de fabrica
- rotas de administrador passam a obedecer aos poderes retirados
- aba com conceder cargo, matriz de poderes e pessoas e cargos
- migracao das retiradas vai antes da API nova; frontend depois"
git push
```

---

## 2026-12-29 · Bloco 21 implementado: baixar o pacote SCORM publicado
**Estado:** commitado (d16c886)

O mestre baixa o `.zip` do que está no ar, pela janela do curso, pela edição e pela aula (`GET /courses/{course_code}/package`). Fase 03 APROVADO COM RESSALVAS e Fase 04 APROVADO; 01 e 02 dispensadas. Backend com 888 testes e frontend com 652. Nada publicado: backend antes do frontend, sem migração (VPS: ver Bloco X).

```
git add CHANGELOG.md backend/routes/courses.py backend/scorm_publication.py backend/tests/test_course_package.py backend/tests/test_role_leaks.py src/components/admin/ src/pages/AdminPage.jsx src/pages/admin/CursosTab.jsx src/utils/courseDownload.js tests/frontend/ _plan/Retorno/Bloco_21/ _plan/Verificacao/Bloco_21/ _plan/Implementacao/Bloco_X/pendencias_vps.md
git commit -m "feat: mestre baixa o pacote SCORM publicado (Bloco 21)

- rota que remonta o zip do que esta no ar, sem o marcador de publicacao
- botao Baixar SCORM so para o mestre, na janela do curso e na aula
- fases 03 e 04 verificadas; backend vai antes do frontend"
git push
```

---

## 2026-12-29 · Bloco 23 implementado: painel do administrador com a marca
**Estado:** commitado (af66aaf)

Fases 00 a 09 e 12 a 22 implementadas e verificadas (10 e 11 dispensadas): 00 APROVADO, as demais APROVADO COM RESSALVAS; 02, 16, 17 e 21 precisaram de um retrabalho. Ressalvas de cada fase em `_plan/Verificacao/Bloco_23/`. Backend com 873 testes e frontend com 644; testes de navegador só no Chrome, em cópias, porque não há Edge. Nada publicado: antes da API nova, rodar `migrate_add_track_editing.py`, `migrate_add_event_fields.py` e `migrate_add_email_rules.py` (VPS: ver Bloco X); o frontend vai depois, à mão. Ficaram fora deste commit `painel.csv`, `fila.csv`, `indice.md`, `NEXT.md` e `README.md`, que têm mudanças de outro trabalho.

```
git add CHANGELOG.md backend/ docs/RISE360_PROGRESSO.md src/components/EventImageField.jsx src/components/admin/ src/pages/AdminPage.jsx src/pages/admin/ src/utils/ tests/ _plan/Implementacao/Bloco_23/ _plan/Implementacao/Bloco_X/pendencias_vps.md _plan/Retorno/Bloco_23/ _plan/Verificacao/Bloco_23/
git commit -m "feat: novo painel do administrador com a marca (Bloco 23)

- abas Inicio, Alunos, Cursos, Trilhas, Eventos, Frequencia, Turmas e Regras no visual novo
- trilhas criadas e editadas na tela; curso com capitulos, ferramenta, trilhas e retencao
- cadastro em lote por JSON e campos novos de evento e aula
- backend com regras de e-mail e lembrete; 3 migracoes novas, rodar antes da API
- verificado com ressalvas; testes de navegador so no Chrome"
git push
```

---

## 2026-12-28 · Bloco 23 Fase 01: base visual e barra do modo admin
**Estado:** commitado (c4580ba)

Fase 01 do painel admin implementada, no front-end: casca nova (`src/components/admin/`: botão, cartão, janela sobre o `Modal`, tabela, selo, número, cabeçalho com grupos de menu, cantinho `Visão do aluno`, `admin.css`), fonte Ubuntu servida pelo build (`@fontsource/ubuntu`) e `AdminPage.jsx` dentro da casca, com o conteúdo das abas como estava. Verificação: APROVADO COM RESSALVAS (a falha é uma frase errada do relatório sobre a tipografia, que passou de Segoe UI para Montserrat como a fase pede). Sem gaveta no código. Testes revistos e novos (`adminHeader.browser.mjs`, `adminShell.test.mjs`). Nada publicado: para subir, rodar `npm ci` (dependência nova), `npm run build` e enviar `dist/assets/` e `dist/index.html` à mão ao Hostinger; não há mudança de backend. Entram junto `NEXT.md`, `painel.csv` e `fila.csv`, que já refletem a fase.

```
git add _plan/Implementacao/Bloco_23/Fase_01.md _plan/Retorno/Bloco_23 _plan/Verificacao/Bloco_23 src/components/admin src/App.jsx src/pages/AdminPage.jsx package.json package-lock.json tests/frontend/adminAccess.browser.mjs tests/frontend/adminRoles.browser.mjs tests/frontend/appHistory.browser.mjs tests/frontend/courseCode.browser.mjs tests/frontend/fixtures/admin-roles.jsx tests/frontend/follow.browser.mjs tests/frontend/search.browser.mjs tests/frontend/switchEvent.browser.mjs tests/frontend/adminHeader.browser.mjs tests/frontend/adminShell.test.mjs NEXT.md _plan/painel.csv _plan/fila.csv
git commit -m "feat: base visual e barra do modo admin (Bloco 23 fase 01)

- casca nova em src/components/admin: cabecalho com grupos, janela, botao, cartao, tabela, selo
- cantinho Visao do aluno no lugar do botao Voltar, sem gaveta
- fonte Ubuntu servida pelo build, sem Google Fonts
- AdminPage dentro da casca, conteudo das abas como estava
- testes do cabecalho e da casca; testes antigos do painel revistos
- verificacao: aprovado com ressalvas"
git push
```

---

## 2026-12-28 · Fases 02 a 21 do Bloco 23 revistas contra o painel_admin_v2 (estilo V4)
**Estado:** commitado (7e78085)

Planejamento, sem código. As Fases 02 a 21 passam a apontar para `modelos/painel_admin_v2.html`, estilo V4 (a Fase 01 não foi tocada: já estava em implementação). Acrescentado, fase a fase, o que o v2 tem de novo: campos obrigatórios com `*` e mensagem curta (Fases 03, 05, 13, 14 e 16), lote sem seletor de modo (Fases 04 e 15), sem selo `Com SCORM` (Fases 05 e 06), arquivar evento sem `Restaurar` e sem o bloco de header (Fase 07). Nova Fase 22 (última do bloco): varredura de sobras no front-end do painel, com remoção do que for provadamente sem uso. README do bloco e dúvida 19 acertados. Fora do v2, por decisão anterior: `Pareadores`, `Permissões admin`, pílula `Visão do aluno` solta.

```
git add _plan/Implementacao/Bloco_23/README.md _plan/Implementacao/Bloco_23/Fase_02.md _plan/Implementacao/Bloco_23/Fase_03.md _plan/Implementacao/Bloco_23/Fase_04.md _plan/Implementacao/Bloco_23/Fase_05.md _plan/Implementacao/Bloco_23/Fase_06.md _plan/Implementacao/Bloco_23/Fase_07.md _plan/Implementacao/Bloco_23/Fase_08.md _plan/Implementacao/Bloco_23/Fase_09.md _plan/Implementacao/Bloco_23/Fase_13.md _plan/Implementacao/Bloco_23/Fase_14.md _plan/Implementacao/Bloco_23/Fase_15.md _plan/Implementacao/Bloco_23/Fase_16.md _plan/Implementacao/Bloco_23/Fase_18.md _plan/Implementacao/Bloco_23/Fase_19.md _plan/Implementacao/Bloco_23/Fase_20.md _plan/Implementacao/Bloco_23/Fase_21.md _plan/Implementacao/Bloco_23/Fase_22.md _plan/Implementacao/indice.md _plan/Implementacao/Bloco_23/modelos/painel_admin_v2.html _plan/Implementacao/Bloco_23/modelos/icones/index.html _plan/_duvidas/Bloco_23_painel_admin.md
git commit -m "plan: fases 02 a 21 do painel admin seguem o painel_admin_v2 estilo V4 (Bloco 23)

- todas as fases apontam para o painel_admin_v2.html e sem gaveta
- campos obrigatorios com asterisco, lote sem seletor de modo, sem selo Com SCORM
- evento: arquivar sem restaurar, bloco de header fica para a duvida 20
- adiciona o painel_admin_v2.html que as fases usam como referencia
- nova Fase 22: varredura e remocao de sobras (gaveta e restos) no fim do bloco
- README, indice e duvida 19 atualizados"
git push
```

---

## 2026-12-28 · Bloco 22 backend: prioridade, troca de concessão e poderes retirados
**Estado:** commitado (d4839c7)

Backend do Bloco 22. Fases 01 e 02 com Retorno e Verificação APROVADO. Fase 03 com código, migração e testes, mas sem Retorno nem Verificação. Fase 04 não feita: `/roles/permissions` ainda não existe. Suíte completa do backend: 746 testes, OK. A migração `migrate_add_role_permission_removals.py` não foi rodada em nenhum banco.

```
git add CHANGELOG.md backend/access_control.py backend/auth_utils.py backend/migrate_c1_02.py backend/models.py backend/routes/roles.py backend/schemas.py backend/tests/test_access_control.py backend/tests/test_migration_c102.py backend/tests/test_roles.py backend/migrate_add_role_permission_removals.py backend/tests/test_migrate_role_permission_removals.py _plan/Retorno/Bloco_22 _plan/Verificacao/Bloco_22
git commit -m "feat: cargos com prioridade, troca de concessao e poderes retirados

- prioridade dos cargos no backend: quem tem menos nao altera quem tem mais (fase 01)
- PATCH /roles/{id} troca cargo, evento, frequencia e cursos; GET /roles/masters (fase 02)
- tabela role_permission_removals e calculo das retiradas, sem rota nova (fase 03)
- suite do backend: 746 testes OK
- migracao role_permission_removals ainda nao rodada: rodar antes da API nova"
git push
```

---

## 2026-12-28 · Aba Acessos e perfis passa para o Bloco 22 (planejamento dos Blocos 22 e 23)
**Estado:** commitado (aafe121)

Decisão do dono: o Bloco 23 não implementa nada da aba `Acompanhamento` → `Acessos e perfis` (dúvida 18 fechada como B); o Bloco 22 faz a aba inteira e roda depois. Bloco 23: Fase 09 só com `Turmas e matrículas`; Fases 01 e 19 e o README registram que a aba e a seção `Cargos` ficam como estão. Bloco 22: nova Fase 10 (aba no visual novo, roda antes da 06) e Fases 06 a 09 dependem dela. Também fecha a dúvida 14 (arquivos da trilha ficam fora) na Fase 13 do Bloco 23. Só planejamento, sem código. Ficam fora: `painel_admin_v2.html` (sem commit, de outra execução) e a pasta `SVG/`.

```
git add CHANGELOG.md _plan/Implementacao/indice.md _plan/Implementacao/Bloco_22/README.md _plan/Implementacao/Bloco_22/Fase_06.md _plan/Implementacao/Bloco_22/Fase_07.md _plan/Implementacao/Bloco_22/Fase_08.md _plan/Implementacao/Bloco_22/Fase_09.md _plan/Implementacao/Bloco_22/Fase_10.md _plan/Implementacao/Bloco_23/README.md _plan/Implementacao/Bloco_23/Fase_01.md _plan/Implementacao/Bloco_23/Fase_09.md _plan/Implementacao/Bloco_23/Fase_13.md _plan/Implementacao/Bloco_23/Fase_19.md _plan/_duvidas/Bloco_22_painel_de_permissoes.md _plan/_duvidas/Bloco_23_painel_admin.md
git commit -m "plan: aba Acessos e perfis passa para o Bloco 22 (Blocos 22 e 23)

- Bloco 23: Fase 09 so com Turmas e matriculas; Acessos e perfis e Cargos ficam como estao
- Bloco 22: nova Fase 10 cria a aba no visual novo; Fases 06 a 09 dependem dela
- duvida 18 do Bloco 23 fechada e duvida 14 fechada (arquivos da trilha ficam fora)
- indice e READMEs atualizados"
git push
```

---

## 2026-12-28 · Bloco 24: fases do tratamento de erros de servidor e mensagens
**Estado:** commitado (a606bfd)

Planejamento do Bloco 24 (README e Fases 01 a 08): respostas de erro da API padronizadas, dicionário de códigos para texto, tela de erro e faixa sem conexão, mensagens nos fluxos de entrada, na área do aluno e no painel admin, páginas de erro da hospedagem e catálogo em `docs/`. Só planejamento, sem código. A linha do Bloco 24 no `indice.md` já vai no commit do Bloco 23, logo abaixo (o arquivo é um só).

```
git add CHANGELOG.md _plan/Implementacao/Bloco_24/
git commit -m "plan: fases do tratamento de erros de servidor e mensagens (Bloco 24)

- API: respostas de erro padronizadas, 500 sem vazar detalhe e com CORS
- frontend: dicionario de codigos para texto e classificacao de falhas
- tela de erro, rede de seguranca do app, faixa sem conexao e aviso de API fora
- mensagens nos fluxos de entrada, na area do aluno e no painel admin
- paginas de erro da hospedagem e catalogo de erros em docs"
git push
```

---

## 2026-12-28 · Bloco 23: fases revisadas com o código, e-mails em duas camadas e ícones próprios
**Estado:** commitado (4fa1f24)

Fases 17 e 20 reescritas com as dúvidas 7, 15 e 16: quatro regras em duas camadas, texto e liga/desliga por evento, cores da marca ou do evento, prévia vinda do servidor, grupo `Automação`. Fases 12, 13, 14, 16, 18 e 19 acertadas depois de conferir o código. Dúvida 14 fechada: o campo de arquivos da trilha fica fora. Prévia do painel com SVG próprio no lugar de emoji (lápis, fechar, chave, capelo) em `modelos/icones/`. Ficam fora deste comando: `painel_admin_v2.html` (sem commit, de outra execução) e a pasta `SVG/` (variantes enviadas pelo dono). `indice.md` leva junto a linha do Bloco 24.

```
git add CHANGELOG.md _plan/Implementacao/indice.md _plan/Implementacao/Bloco_23/README.md _plan/Implementacao/Bloco_23/Fase_12.md _plan/Implementacao/Bloco_23/Fase_13.md _plan/Implementacao/Bloco_23/Fase_14.md _plan/Implementacao/Bloco_23/Fase_16.md _plan/Implementacao/Bloco_23/Fase_17.md _plan/Implementacao/Bloco_23/Fase_18.md _plan/Implementacao/Bloco_23/Fase_19.md _plan/Implementacao/Bloco_23/Fase_20.md _plan/Implementacao/Bloco_23/modelos/painel_admin.html _plan/Implementacao/Bloco_23/modelos/icones/ _plan/_duvidas/Bloco_23_painel_admin.md
git commit -m "plan: acerta fases 17 e 20 do painel admin e cria icones SVG (Bloco 23)

- Fase 17: quatro regras de e-mail em duas camadas, texto e liga/desliga por evento, cores da marca ou do evento, previa e envio manual
- Fase 20: grupo Automacao e tela Regras automaticas (E9), previa vinda do servidor
- Fases 12, 13, 14, 16, 18 e 19 conferidas com o codigo: colunas novas da trilha, Course.tool, horas decimais, Event.code diferente de slug, contagem de nunca acessaram
- duvidas 15 e 16 anotadas e indice atualizado, com as linhas do Bloco 24
- previa do painel com SVG proprio no lugar de emoji: lapis, fechar, chave e capelo"
git push
```

---

## 2026-12-28 · Prévia do painel de permissões só com a aba Acompanhamento
**Estado:** commitado (576b47b)

Prévia do Bloco 22 reduzida à aba Acompanhamento: menu, busca e atalhos de URL não abrem mais outras telas. Sem URL, a prévia abre com a combinação decidida (ordem cab, X2). Conferido no Edge: a página padrão é igual à do link decidido. As funções das outras telas ficam no arquivo, sem acesso; apagá-las é pedido à parte.

```
git add CHANGELOG.md _plan/Implementacao/Bloco_22/modelos/painel_permissoes_admin.html
git commit -m "docs: previa do painel de permissoes so com a aba Acompanhamento

- remove menu, busca e atalhos de URL que abrem outras abas
- padrao da previa e a combinacao decidida (ordem cab, X2)
- funcoes das outras telas ficam no arquivo, sem acesso"
git push
```

---

## 2026-12-28 · Bloco 12: aba Conta no estilo C6 e várias áreas e perfis preferidos
**Estado:** commitado (a7d0670)

Vereditos: Fases 01 a 05 APROVADO COM RESSALVAS (aceitas no comando da fila). Dúvida 4 do Bloco 12 aberta para o dono. Falta publicar: backend com a migração `migrate_student_preferences_many_areas.py` (VPS: ver Bloco X) e upload manual do frontend.

```
git add CHANGELOG.md backend/ src/ tests/frontend/ _plan/Retorno/Bloco_12/ _plan/Verificacao/Bloco_12/ _plan/_duvidas/Bloco_12_aba_conta.md _plan/fila.csv _plan/painel.csv
git commit -m "feat: aba Conta em faixa e acordeao e varias areas e perfis preferidos (Bloco 12)

- Conta do IAClube e do evento com faixa de perfil e acordeao
- frequencia do evento dentro do acordeao, com os tres numeros na faixa
- backend guarda varias areas e perfis por aluno, com migracao da chave
- API antiga (area e profile) continua aceita e devolvida
- Conta escolhe varias areas e perfis em menus de multipla escolha
- catalogo abre filtrado pelas varias areas e perfis preferidos"
```

---

## 2026-12-28 · Bloco 10 Fases 09 a 14: par como um só, pop-up P6, favoritar trilha e comentários
**Estado:** commitado (875d578)

Vereditos: Fases 11 e 12 APROVADO; 09, 10, 13 e 14 APROVADO COM RESSALVAS (aceitas no comando da fila). Dúvidas 15 e 16 do Bloco 10 abertas para o dono. Falta publicar: backend com a migração `migrate_add_track_favorites.py` (VPS: ver Bloco X) e upload manual do frontend.

```
git add CHANGELOG.md backend/ src/ tests/frontend/ _plan/Retorno/Bloco_10/ _plan/Verificacao/Bloco_10/ _plan/_duvidas/Bloco_10_minha_jornada.md _plan/fila.csv _plan/painel.csv
git commit -m "feat: par Essentials e Hands On como um so, pop-up do curso e favoritar trilha (Bloco 10)

- backend conta o par como uma unidade nas trilhas e soma as horas de todo curso concluido
- cartao de trilha da jornada com um ponto por par e no maximo 10
- tela da trilha agrupa o par e o pop-up mostra as duas versoes lado a lado
- favoritar trilha: tabela nova com migracao, rotas e marcador laranja
- comentarios do professor dentro do pop-up
- clique no cartao abre o pop-up em todas as listas, com rota nova de detalhe do curso"
```

---

## 2026-12-28 · README simplificado para subir o servidor local
**Estado:** commitado (c9b0ea6)

Só o README. Ficou com a primeira vez, o terminal A (API), o terminal B (frontend) e os endereços para conferir. Saíram checklists, publicação VPS, homologação e testes: continuam em `AGENTS.md` e `docs/`. Versão anterior: `git show HEAD:README.md`.

```
git add CHANGELOG.md README.md
git commit -m "docs: simplifica o README para subir o servidor local

- deixa so a primeira vez, o terminal A (API) e o terminal B (frontend)
- tira checklists, publicacao VPS, homologacao e testes do README
- detalhes continuam em AGENTS.md e docs/"
git push
```

---

## 2026-12-28 · Bloco 14 Fase 07: a nota do curso só sobe
**Estado:** commitado (5993f4d)

```
git add CHANGELOG.md backend/routes/sessions.py backend/tests/test_study_time.py _plan/Retorno/Bloco_14/Fase_07.md _plan/Verificacao/Bloco_14/Fase_07.md _plan/fila.csv _plan/painel.csv
git commit -m "fix: aprovado por nota nao e desfeito por nota menor (Bloco 14 Fase 07)

- a sessao guarda a maior nota e e ela que decide contra a minima do curso
- sessao ja aprovada ignora status diferente de passed
- a data da primeira aprovacao nao e sobrescrita por nova nota
- 7 testes novos em test_study_time.py; suite do backend com 663 testes OK
- retorno, veredito (APROVADO), fila e painel atualizados"
```

---

## 2026-12-28 · Revisão das fases dos Blocos 10, 12 e 14 antes de implementar
**Estado:** commitado (4615daf)

Só planejamento, sem código. Fases pendentes conferidas contra o código. Bloco 10: Fases 09 a 13 acertadas (dados do par, testes que quebrariam, comentários no par) e Fase 14 nova (pop-up em todas as listas). Bloco 12: Fases 01 a 05 acertadas, com a compatibilidade da API antiga. Bloco 14: Fase 07 protege a aprovação obtida por nota. Decisões registradas como dúvidas 14 (Bloco 10), 3 (Bloco 12) e 9 (Bloco 14).

```
git add CHANGELOG.md _plan/Implementacao/Bloco_10/ _plan/Implementacao/Bloco_12/ _plan/Implementacao/Bloco_14/Fase_07.md _plan/Implementacao/indice.md _plan/_duvidas/Bloco_10_minha_jornada.md _plan/_duvidas/Bloco_12_aba_conta.md _plan/_duvidas/Bloco_14_tempo_de_estudo.md
git commit -m "plan: revisa as fases dos blocos 10, 12 e 14 antes de implementar

- bloco 10: fases 09 a 13 acertadas contra o codigo
- bloco 10: fase 14 nova, pop-up do curso em todas as listas
- bloco 12: fases 01 a 05 acertadas, sem apagar preferencia na API antiga
- bloco 14: fase 07 protege a aprovacao obtida por nota
- duvidas e indice atualizados"
git push
```

---

## 2026-12-28 · Decisões do Bloco 22 (visual) e do Bloco 23 (e-mail E9)
**Estado:** commitado (cd7ff46)

Só planejamento. Bloco 22: visual escolhido pelo link `#cab-E1-m-cmk-g1-x2-u1` (dúvida 4 nova). Bloco 23: estilo do e-mail E9 pelo link `#ltxbr-E9-111-1`, com a dúvida 7 fechada e a Fase 20 liberada. Índice e READMEs atualizados.

```
git add CHANGELOG.md _plan/Implementacao/Bloco_22/README.md _plan/_duvidas/Bloco_22_painel_de_permissoes.md _plan/Implementacao/Bloco_23/Fase_20.md _plan/Implementacao/Bloco_23/README.md _plan/_duvidas/Bloco_23_painel_admin.md _plan/Implementacao/indice.md
git commit -m "plan: escolhe o visual do bloco 22 e o e-mail E9 do bloco 23

- bloco 22: visual escolhido pelo link cab-E1-m-cmk-g1-x2-u1 (duvida 4)
- bloco 23: estilo E9 do e-mail, duvida 7 fechada e fase 20 liberada
- indice e READMEs atualizados"
git push
```

---

## 2026-12-28 · Dúvida 8 decidida e e-mail em duas camadas (Bloco 23)
**Estado:** commitado (a6ae2b3)

Só planejamento. Dúvida 8 decidida: a Fase 21 (retenção por capítulo) faz o gráfico dentro do Bloco 23, sem esperar o Bloco 18, que segue em espera. Dúvida 15: cada evento pode ter o próprio texto de e-mail, que nasce com o padrão. Dúvida 16 (cores do e-mail) resolvida pelo planejador. Prévia do e-mail em duas camadas (IAClube e eventos). Fase 21 de bloqueada a pendente.

```
git add CHANGELOG.md _plan/Implementacao/Bloco_23/Fase_21.md _plan/Implementacao/Bloco_23/README.md _plan/Implementacao/Bloco_23/modelos/email.html _plan/Implementacao/indice.md _plan/_duvidas/Bloco_23_painel_admin.md
git commit -m "plan: duvida 8 decidida e e-mail em duas camadas (Bloco 23)

- fase 21 (retencao por capitulo) sem esperar o bloco 18
- duvida 15: cada evento pode ter o seu texto de e-mail
- duvida 16: cores do e-mail resolvidas
- previa do e-mail com regras do IAClube e dos eventos
- indice e fase 21 atualizados"
git push
```

---

## 2026-12-28 · Planejamento do Bloco 23: funções novas do painel admin e cantinho E6
**Estado:** commitado (7457d95)

Só planejamento, dúvidas e protótipos. Fases 12 a 21 novas (trilhas, janela do curso, lote por JSON, campos novos, e-mails, Início, roteiro; 20 e 21 bloqueadas), 10 e 11 dispensadas, E6 escolhido para a volta ao aluno. Prévia nova do modelo de e-mail (11 estilos, aguarda escolha) e tela de pareadores retirada. Abertas as dúvidas 8 e 14; a 7 espera o estilo do e-mail. Falta levar as fases novas ao painel e à fila.

```
git add _plan/Implementacao/Bloco_23 _plan/_duvidas/Bloco_23_painel_admin.md _plan/Implementacao/indice.md
git commit -m "plan: funcoes novas do painel admin e cantinho E6 (Bloco 23)

- fases 12 a 21 novas, 10 e 11 dispensadas, 01 a 09 ajustadas
- volta ao aluno no E6, lote por JSON e o LMS manda nas trilhas
- previa nova do modelo de e-mail e tela de pareadores retirada
- abertas as duvidas 8 e 14 e a escolha do estilo do e-mail
- indice com as fases novas"
git push
```

---

## 2026-12-28 · Segunda prévia do painel de permissões (Bloco 22)
**Estado:** commitado (68afd2d)

Só protótipos e dúvidas. Segunda prévia dentro do painel do Bloco 23, em três rodadas: pop-up da pessoa, 5 formas de conceder cargo, 4 de editar permissões e 4 versões do pop-up. Três decisões do dono em arquivo próprio, nenhuma aberta. A primeira prévia ganha o rodapé novo. Sem escolha do visual e sem fases.

```
git add _plan/Implementacao/Bloco_22 _plan/_duvidas/Bloco_22_painel_de_permissoes.md
git commit -m "plan: segunda previa do painel de permissoes (Bloco 22)

- previa dentro do painel do bloco 23, com pop-up da pessoa e de conceder cargo
- variantes para conceder cargo e para editar o que cada cargo pode
- decisoes: prioridade entre cargos e edicao so ate o teto
- rodape com o endereco do estado na primeira previa"
git push
```

---

## 2026-12-28 · Rodapé com o endereço do estado nos protótipos (Blocos 10 e 12)
**Estado:** commitado (d90e1e3)

Só protótipos. As quatro prévias ganham o rodapé padrão com o endereço do estado mostrado e botão de copiar.

```
git add CHANGELOG.md _plan/Implementacao/Bloco_10/modelos _plan/Implementacao/Bloco_12/modelos
git commit -m "plan: rodape com o endereco do estado nos prototipos 10 e 12

- curso_par, jornada, conta e conta_v2 mostram o endereco do estado
- botao para copiar o endereco"
git push
```

---

## 2026-12-28 · Bloco 18 em espera até ser revisado
**Estado:** commitado (bb9e919)

O plano do Bloco 18 é de 23/12 e pode estar desatualizado. O aviso de revisar antes de rodar entra no README do bloco, na fila, no painel e no NEXT.md.

```
git add NEXT.md _plan/Implementacao/Bloco_18/README.md _plan/fila.csv _plan/painel.csv
git commit -m "docs: marca o bloco 18 para revisao antes de rodar

- anota o que conferir: botao de zerar, cargos, nota que so sobe e retomada
- fila, painel e NEXT.md com o mesmo aviso"
git push
```

---

## 2026-12-28 · Logos novas em SVG e favicon em PNG
**Estado:** commitado (c1fbeb0)

Os PNGs da logo e do ícone saem; entram os SVGs do dono (login e cadastro com slogan, barra e player sem slogan, ícone no seletor de ambiente) e o favicon.png gerado do ícone. 55 testes do frontend afetados passaram e o lint não deu erro. Sem conferência visual no navegador. Ao publicar, enviar os quatro arquivos novos para a raiz de public_html, além de assets e index.html.

```
git add CHANGELOG.md index.html public/favicon.png public/icon-iaclube.svg public/logo-iaclube.svg public/logo-iaclube_menos.svg public/icon-iaclube.png public/logo-iaclube.png src/components/Navbar.jsx src/pages/LoginPage.jsx src/pages/RegisterPage.jsx src/utils/environmentChooser.js src/utils/playerNav.js tests/frontend/dashboardHeader.test.mjs tests/frontend/environmentSwitcher.test.mjs tests/frontend/loginPage.test.mjs tests/frontend/playerNav.test.mjs tools/staging_build.py
git commit -m "feat: troca as logos PNG pelas SVG e usa favicon em PNG

- login e cadastro com a logo com slogan, barra e player sem slogan
- icone SVG no seletor de ambiente
- favicon.png gerado do icone
- testes e staging_build apontam para os arquivos novos"
git push
```

---

## 2026-12-28 · Planejamento: Bloco 21 (baixar pacote SCORM) e ajustes no Bloco 23
**Estado:** commitado (049767b)

Só planejamento e dúvidas. Bloco 21 replanejado: Fases 01 e 02 dispensadas, Fase 03 (backend baixa o .zip remontado) e Fase 04 (painel), com dúvidas em arquivo próprio. Bloco 23: Fases 00 e 11 novas, protótipo voltar_aluno.html e fases 01 a 10 ajustadas. NEXT.md atualizado.

```
git add CHANGELOG.md NEXT.md _plan/Implementacao/Bloco_21 _plan/Implementacao/Bloco_23 _plan/_duvidas/Bloco_21_baixar_pacote_scorm.md _plan/_duvidas/Bloco_23_painel_admin.md
git commit -m "plan: replaneja o bloco 21 (baixar pacote SCORM) e ajusta o bloco 23

- bloco 21: fases 01 e 02 dispensadas, fases 03 (backend) e 04 (painel)
- duvidas do bloco 21 em arquivo proprio
- bloco 23: fases 00 e 11 novas, prototipo voltar_aluno e fases ajustadas
- atualiza NEXT.md"
git push
```

---

## 2026-12-28 · Planejamento: Fase 07 do Bloco 14 (nota só sobe) e reorganização do Bloco 10
**Estado:** commitado (d1b4d67)

Só planejamento e dúvidas. Bloco 14: dúvidas 7 e 8 decididas e Fase 07 (a nota só sobe). Bloco 10: a Fase 00 reordenou as pendentes (09 backend do par e horas da jornada, 10 pontos do cartão, 11 tela e pop-up P6, 12 favoritar, 13 comentários C2.1). NEXT.md reescrito, fila reordenada (blocos prontos juntos, bloqueados no fim), painel resumido nos Blocos 08, 13, 15 e 20 e pendências da VPS atualizadas.

```
git add CHANGELOG.md NEXT.md _plan/Implementacao/Bloco_10 _plan/Implementacao/Bloco_14 _plan/Implementacao/Bloco_X/pendencias_vps.md _plan/Implementacao/indice.md _plan/painel.csv _plan/fila.csv _plan/_duvidas/Bloco_10_minha_jornada.md _plan/_duvidas/Bloco_14_tempo_de_estudo.md _plan/_duvidas/Bloco_20_cargos_e_acessos.md
git commit -m "plan: fase 07 do bloco 14 e reorganiza as fases do bloco 10

- bloco 14: duvidas 7 e 8 decididas e fase 07 (a nota so sobe)
- bloco 10: fases 09 a 12 reordenadas e fase 13 nova (comentarios C2.1)
- NEXT.md, indice, painel, fila e pendencias da VPS atualizados"
git push
```

---

## 2026-12-28 · Planejamento do Bloco 12 (aba Conta no estilo C6)
**Estado:** commitado (9a70d79)

Só planejamento. Cinco fases: 01 Conta do IAClube e 02 Conta de evento no estilo C6 (faixa de perfil e acordeão); 03 backend com várias áreas e perfis (migração); 04 Conta e 05 catálogo com várias áreas. Dúvida 2 respondida pelo dono (várias áreas), que também fecha a dúvida 6 do Bloco 17.

```
git add CHANGELOG.md NEXT.md _plan/Implementacao/Bloco_12 _plan/_duvidas/Bloco_12_aba_conta.md _plan/_duvidas/Bloco_17_prioridade_de_visualizacao.md _plan/Implementacao/indice.md _plan/Implementacao/Bloco_X/pendencias_vps.md _plan/painel.csv _plan/fila.csv
git commit -m "plan: fases da aba Conta no estilo C6 (Bloco 12)

- fase 01 Conta do IAClube e fase 02 Conta de evento, so frontend
- fases 03 a 05: varias areas (backend com migracao, Conta e catalogo)
- indice, painel, fila e NEXT.md atualizados"
git push
```

---

## 2026-12-28 · Decisões dos Blocos 10 (C2.1) e 12 (Conta C6)
**Estado:** commitado (b615cb2)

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