// Executar com Vite local e playwright-core; não acessa serviços externos.
// Uso: node tests/frontend/adminRoles.browser.mjs <playwright-core/index.mjs> <url do Vite> [pasta das capturas]
import assert from 'node:assert/strict'
import process from 'node:process'
import { pathToFileURL } from 'node:url'

const { chromium } = await import(pathToFileURL(process.argv[2]).href)
const shots = process.argv[4]
const browser = await chromium.launch({ channel: 'msedge', headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
  const errors = []
  const dialogs = []
  const unexpectedRequests = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('dialog', dialog => { dialogs.push(dialog.message()); return dialog.accept('Nome novo') })
  await page.route('**/*', async route => {
    const url = new URL(route.request().url())
    if (url.hostname === '127.0.0.1' || url.hostname === 'localhost' || url.protocol === 'data:') await route.continue()
    else { unexpectedRequests.push(url.origin); await route.abort() }
  })

  const dock = page.getByRole('region', { name: 'Modo administrador' })
  const heading = name => page.getByRole('heading', { name, exact: true })
  const button = name => page.getByRole('button', { name, exact: true })
  const tabs = () => page.locator('.adm-menu-item').allTextContents()
  // As abas ficam nos menus da barra: abre o grupo que tem a aba e escolhe.
  const tab = async name => {
    const group = page.locator('.adm-nav-group', { has: page.locator('.adm-menu-item', { hasText: name }) })
    await group.locator('.adm-nav-btn').click()
    await group.locator('.adm-menu-item', { hasText: name }).click()
  }
  // Volta para a tela do aluno pelo cantinho.
  const backToStudent = async () => {
    await page.locator('.adm-corner-toggle').click()
    await page.locator('.adm-corner .adm-btn').click()
  }
  const panelHeader = page.locator('.adm-header')
  const chip = name => page.getByRole('group', { name: 'Filtrar por evento' }).getByRole('button', { name })
  const requests = () => page.evaluate(() => window.fixtureRequests)
  const forbidden = () => page.evaluate(() => window.fixtureForbidden)
  const open = async query => {
    await page.goto(`${process.argv[3]}/tests/frontend/fixtures/admin-roles.html?${query}`, { waitUntil: 'domcontentloaded' })
  }
  const openPanel = async query => {
    await open(query)
    await dock.getByRole('button', { name: 'Painel admin' }).click()
    await panelHeader.waitFor({ timeout: 8000 })
    await page.waitForFunction(() => window.fixtureRequests.some(item => item.path === '/attendance/modules'))
    // O painel abre no Início, em todo cargo; o roteiro segue pela aba Alunos.
    await page.getByRole('heading', { level: 1, name: 'Início', exact: true }).waitFor()
    await tab('Alunos')
  }
  const sent = async (method, path) => {
    await page.waitForFunction(([method, path]) => window.fixtureRequests.some(item => item.method === method && item.path === path), [method, path], { timeout: 5000 })
    return (await requests()).filter(item => item.method === method && item.path === path).at(-1)
  }
  const ALL = ['Alunos', 'Turmas e matrículas', 'Eventos', 'Frequência', 'Cursos', 'Trilhas', 'Acessos e perfis', 'Regras automáticas']
  // Quem só administra um evento não tem as abas Trilhas e Regras automáticas.
  const EVENT_TABS = ALL.filter(name => name !== 'Trilhas' && name !== 'Regras automáticas')
  const DENIED = 'Só o administrador mestre envia ou troca arquivo de curso.'
  // Na aba Cursos: nem `Novo curso` nem troca de arquivo. Deixa a janela do curso aberta.
  const noCourseFiles = async () => {
    await page.getByText(DENIED).waitFor()
    assert.equal(await button('+ Novo curso').count(), 0)
    await page.locator('.adm-course').click()
    await button('Ver como aluno').waitFor()
    assert.equal(await page.getByText(DENIED).count(), 2)
    assert.equal(await button('Trocar SCORM').count(), 0)
    assert.equal(await button('Baixar SCORM').count(), 0)
    assert.equal(await page.locator('.adm input[type=file]').count(), 0)
  }
  const closeCourse = () => page.getByRole('dialog').getByRole('button', { name: 'Fechar', exact: true }).last().click()

  // Aba Acessos e perfis: os blocos de permissões ficam abaixo dos indicadores.
  const INSIGHTS = ['Cadastros', 'Perfis de cadastro', 'Cadastros por evento', 'Últimos acessos']
  const GRANT = 'Conceder um cargo'
  const MATRIX = 'O que cada cargo pode'
  const PEOPLE = 'Pessoas e cargos'
  const cardOf = title => page.locator('.adm-card', { has: page.getByRole('heading', { level: 2, name: title, exact: true }) })
  // Indicadores e cartões na ordem do documento (o primeiro número, `Cadastros`, representa a faixa).
  const blocks = () => page.evaluate(() => [...document.querySelectorAll('.adm main .adm-stats, .adm main h2.adm-card-title')]
    .map(node => node.matches('h2') ? node.textContent : 'Cadastros'))
  const openAccessTab = async () => {
    await tab('Acessos e perfis')
    await page.getByRole('heading', { level: 1, name: 'Acessos e perfis', exact: true }).waitFor()
    await page.getByText('Logins bem-sucedidos', { exact: true }).waitFor()
  }
  // Em cada largura: sem rolagem lateral da página, nenhum bloco em cima de outro nem fora da tela,
  // e nenhum pedido recusado com 403.
  const fits = async who => {
    for (const width of [1280, 1024, 500]) {
      await page.setViewportSize({ width, height: 900 })
      const problems = await page.evaluate(() => {
        const nodes = [...document.querySelector('.adm main').children].filter(node => node.getBoundingClientRect().height > 0)
        const found = []
        if (document.documentElement.scrollWidth > document.documentElement.clientWidth) found.push('rolagem lateral')
        nodes.forEach((node, index) => {
          const box = node.getBoundingClientRect()
          if (box.left < -0.5 || box.right > document.documentElement.clientWidth + 0.5) found.push(`fora da tela: ${index}`)
          if (index > 0 && box.top < nodes[index - 1].getBoundingClientRect().bottom - 0.5) found.push(`sobreposto: ${index}`)
        })
        return found
      })
      assert.deepEqual(problems, [], `${who} em ${width}`)
      if (shots) await page.screenshot({ path: `${shots}/acessos-${who}-${width}.png`, fullPage: true })
    }
    await page.setViewportSize({ width: 1280, height: 900 })
    assert.deepEqual(await forbidden(), [], who)
    assert.equal(await page.locator('.adm main [role=alert]').count(), 0, who)
  }
  const rolePaths = async () => (await requests()).filter(item => item.path === '/roles' || item.path.startsWith('/roles/'))
    .map(item => item.path).filter(path => path !== '/roles/me')

  // ── Mestre: tudo como antes, mais os blocos de permissões ───────────
  await open('role=master')
  await dock.getByRole('group', { name: 'Ambiente' }).waitFor({ timeout: 8000 })
  await dock.getByRole('button', { name: 'Evento Um', exact: true }).waitFor()
  await openPanel('role=master')
  assert.deepEqual(await tabs(), ALL)
  await button('+ Novo aluno').waitFor()
  await page.getByRole('columnheader', { name: 'E-mail' }).first().waitFor({ state: 'attached' })
  assert.equal(await page.locator('.adm fieldset').count(), 0)
  await tab('Turmas e matrículas')
  await button('+ Nova turma').click()
  assert.equal(await page.getByLabel('Evento da turma').count(), 0)
  await page.getByPlaceholder('Nome da turma').fill('Turma nova')
  await button('Criar turma').click()
  assert.deepEqual((await sent('POST', '/classes')).body, { name: 'Turma nova' })
  await tab('Cursos')
  await button('+ Novo curso').click()
  await page.locator('option', { hasText: 'Curso público (visível pra todo mundo)' }).waitFor({ state: 'attached' })
  await closeCourse()
  await page.locator('.adm-course').click()
  assert.equal(await button('Trocar SCORM').count(), 1)
  assert.equal(await button('Baixar SCORM').count(), 1)
  assert.equal(await page.locator('.adm-window input[type=file]').count(), 1)
  assert.equal(await page.getByText(DENIED).count(), 0)
  await closeCourse()
  await tab('Eventos')
  await button('+ Criar evento').waitFor()
  for (const name of ['Evento Um', 'Evento Dois']) {
    await page.locator('.adm-event', { hasText: name }).click()
    await button('Visualizar ambiente').waitFor()
    await closeCourse()
  }
  // `grant=1` dá ao Evento Um mais cursos para o professor, sem mexer na aba Cursos vista acima.
  await openPanel('role=master&grant=1')
  await openAccessTab()
  for (const title of [GRANT, MATRIX, PEOPLE]) await cardOf(title).waitFor()
  await page.getByRole('article', { name: 'Empresa', exact: true }).waitFor()
  assert.deepEqual(await blocks(), [...INSIGHTS, GRANT, MATRIX, PEOPLE])
  const tops = await Promise.all([page.locator('.adm-stats'), page.locator('.adm-access-columns'), cardOf(GRANT), cardOf(MATRIX), cardOf(PEOPLE)]
    .map(async locator => (await locator.boundingBox()).y))
  assert.deepEqual(tops, [...tops].sort((one, other) => one - other))
  assert.equal(await heading('Cargos').count(), 0)
  console.log('PASS: mestre vê os indicadores e, abaixo, Conceder, matriz e Pessoas e cargos; troca de ambiente')

  const cases = [
    ['admin_delegado', 'Administrador delegado', false],
    ['admin_evento', 'Administrador de evento', true],
    ['professor', 'Professor', true],
    ['empresa', 'Empresa', true],
    ['consulta', 'Consulta', false],
  ]
  const grantCard = cardOf(GRANT)
  const people = cardOf(PEOPLE)
  const ana = people.locator('tbody tr', { has: page.locator('.adm-person-name', { hasText: 'Ana Teste' }) })
  const tagName = (label, needsEvent) => needsEvent ? `${label} · Evento Um` : label
  for (const [value, label, needsEvent] of cases) {
    await grantCard.getByLabel('Pessoa (e-mail ou código)').fill('ana@exemplo.invalid')
    await grantCard.getByLabel(/^Cargo/).selectOption(value)
    assert.equal(await grantCard.getByLabel(/^Evento/).count(), needsEvent ? 1 : 0)
    assert.equal(await grantCard.getByLabel(/^Liberar para lançar frequência/).count(), value === 'professor' ? 1 : 0)
    if (needsEvent) await grantCard.getByLabel(/^Evento/).selectOption('7')
    if (value === 'professor') {
      await grantCard.getByLabel(/^Liberar para lançar frequência/).check()
      await grantCard.getByLabel('Cursos que ele acompanha e comenta').fill('curso do')
      await page.keyboard.press('Enter')
    }
    await grantCard.getByRole('button', { name: 'Conceder cargo', exact: true }).click()
    await people.getByRole('button', { name: `Revogar ${tagName(label, needsEvent)} de Ana Teste`, exact: true }).waitFor()
    const body = (await sent('POST', '/roles')).body
    assert.equal(body.role, value)
    assert.equal(body.event_id, needsEvent ? 7 : undefined)
    assert.equal(body.email, 'ana@exemplo.invalid')
    if (value === 'professor') assert.deepEqual([body.can_mark_attendance, body.course_codes], [true, ['C1']])
  }
  assert.equal(await ana.locator('.adm-role-tag').count(), 5)
  console.log('PASS: mestre concede os cinco cargos, que aparecem em Pessoas e cargos')

  await people.getByRole('button', { name: 'Ana Teste', exact: true }).click()
  const teacher = page.getByRole('dialog').getByRole('region', { name: 'Professor · Evento Um', exact: true })
  await teacher.getByLabel('Liberado para lançar frequência').uncheck()
  await teacher.getByRole('button', { name: 'Tirar Curso do evento' }).click()
  await teacher.getByLabel('Cursos que ele acompanha e comenta').fill('etica')
  await page.keyboard.press('Enter')
  await teacher.getByLabel('Cursos que ele acompanha e comenta').fill('programacao')
  await page.keyboard.press('Enter')
  await teacher.getByRole('button', { name: 'Salvar mudança' }).click()
  await teacher.getByRole('status').filter({ hasText: 'Detalhes salvos.' }).waitFor()
  assert.deepEqual((await sent('PATCH', '/roles/3')).body, { can_mark_attendance: false, course_codes: ['E1', 'P1'] })
  await page.keyboard.press('Escape')
  await page.getByRole('dialog').waitFor({ state: 'detached' })
  await ana.getByRole('cell').nth(2).filter({ hasText: '2 cursos' }).waitFor()
  assert.doesNotMatch(await ana.getByRole('cell').nth(2).textContent(), /lança frequência/)
  console.log('PASS: mestre altera frequência e cursos do professor')
  await fits('mestre')
  console.log('PASS: a aba do mestre fecha em 1280, 1024 e 500 px, sem sobreposição nem 403')

  for (const [index, [, label, needsEvent]] of cases.entries()) {
    const cross = people.getByRole('button', { name: `Revogar ${tagName(label, needsEvent)} de Ana Teste`, exact: true })
    await cross.click()
    await people.getByRole('alertdialog').getByRole('button', { name: 'Revogar', exact: true }).click()
    await sent('DELETE', `/roles/${index + 1}`)
    await cross.waitFor({ state: 'detached' })
  }
  await ana.waitFor({ state: 'detached' })
  assert.deepEqual(await forbidden(), [])
  console.log('PASS: mestre revoga os cinco cargos, com confirmação')

  // ── Delegado ────────────────────────────────────────────────────────
  await openPanel('role=delegate')
  assert.deepEqual(await tabs(), ALL)
  await button('+ Novo aluno').waitFor()
  await chip('Plataforma padrão').waitFor()
  await button('Abrir ficha de Mestre Teste').click()
  await button('Editar nome').click()
  await page.getByLabel('Nome do aluno').fill('Nome novo')
  await button('Salvar nome').click()
  await page.waitForFunction(() => window.fixtureRequests.some(item => item.method === 'PUT' && item.path === '/students/MST'))
  await page.waitForTimeout(200)
  assert.equal(dialogs.at(-1), 'Esta conta é protegida.')
  await button('Fechar').first().click()
  await tab('Cursos')
  await noCourseFiles()
  await closeCourse()
  await openAccessTab()
  await cardOf(MATRIX).getByRole('table').waitFor()
  assert.deepEqual(await blocks(), [...INSIGHTS, MATRIX])
  assert.equal(await cardOf(MATRIX).locator('input, select, button, [role=switch]').count(), 0)
  assert.deepEqual([...new Set(await rolePaths())], ['/roles/permissions'])
  await fits('delegado')
  console.log('PASS: delegado vê só a matriz em tabela abaixo dos indicadores; conta protegida mostra a recusa da API')

  // ── Administrador de evento ─────────────────────────────────────────
  await open('role=eventAdmin')
  await dock.getByRole('button', { name: 'Painel admin' }).waitFor({ timeout: 8000 })
  assert.equal(await dock.getByRole('group', { name: 'Ambiente' }).count(), 0)
  assert.equal((await requests()).some(item => item.path === '/events'), false)
  await openPanel('role=eventAdmin')
  assert.deepEqual(await tabs(), EVENT_TABS)
  await chip('Evento Um').waitFor()
  assert.equal(await button('+ Novo aluno').count(), 0)
  assert.equal(await chip('Plataforma padrão').count(), 0)
  await button('Abrir ficha de Ana Teste').click()
  await page.getByRole('dialog').waitFor()
  assert.equal(await page.getByRole('button', { name: /Editar nome|Redefinir senha|Excluir/ }).count(), 0)
  await button('Fechar').first().click()
  await tab('Cursos')
  await noCourseFiles()
  assert.equal(await page.locator('option', { hasText: 'Curso público' }).count(), 0)

  // Menu "Filtrar" no detalhe do curso em 1280×720: tudo alcançável sem sair da janela.
  await page.setViewportSize({ width: 1280, height: 720 })
  await button('Filtrar').click()
  const menu = page.getByRole('group', { name: 'Filtrar comentários' })
  await menu.waitFor()
  const hidden = await menu.evaluate(node => [...node.querySelectorAll('select, button')].filter(control => {
    const box = control.getBoundingClientRect()
    return box.top < 0 || box.bottom > innerHeight || box.left < 0 || box.right > innerWidth
      || !control.contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2))
  }).map(control => control.textContent))
  assert.deepEqual(hidden, [])
  assert.equal(await menu.locator('select, button').count(), 4)
  await menu.getByLabel('Autor').selectOption('Prof. Um')
  await menu.getByRole('button', { name: 'Limpar filtros' }).click()
  await menu.waitFor({ state: 'detached' })
  console.log('PASS: menu Filtrar inteiro dentro da janela de 1280×720')
  await page.setViewportSize({ width: 1280, height: 900 })
  await closeCourse()
  await tab('Turmas e matrículas')
  await button('+ Nova turma').click()
  await page.getByPlaceholder('Nome da turma').fill('Turma do evento')
  await button('Criar turma').click()
  assert.equal(dialogs.at(-1), 'Selecione o evento da turma.')
  await page.getByLabel('Evento da turma').selectOption('7')
  await button('Criar turma').click()
  assert.deepEqual((await sent('POST', '/classes')).body, { name: 'Turma do evento', event_id: 7 })
  await tab('Frequência')
  assert.equal(await page.locator('option', { hasText: /Todos os alunos/ }).count(), 0)
  assert.equal(await page.locator('.adm-event', { hasText: 'Plataforma' }).count(), 0)
  await page.locator('.adm-event', { hasText: 'Evento Um' }).click()
  await button('+ Novo módulo').click()
  assert.equal(await page.locator('option', { hasText: 'Disponível para todos' }).count(), 0)
  await button('Cancelar').click()
  await button('← Voltar aos eventos').click()
  await button('Gerar relatório').click()
  assert.equal(dialogs.at(-1), 'Selecione o evento do relatório.')
  await tab('Eventos')
  assert.equal(await button('+ Criar evento').count(), 0)
  assert.equal(await page.locator('.adm-event').count(), 1)
  await page.locator('.adm-event').click()
  await page.getByRole('dialog').waitFor()
  for (const name of ['Arquivar evento', 'Visualizar ambiente']) assert.equal(await button(name).count(), 0, name)
  await button('Editar evento').click()
  await button('Salvar evento').waitFor()
  await button('Cancelar').click()
  await closeCourse()
  await openAccessTab()
  assert.deepEqual(await blocks(), INSIGHTS)
  assert.deepEqual(await rolePaths(), [])
  await fits('admin-evento')
  await backToStudent()
  await dock.getByRole('button', { name: 'Relatório' }).click()
  await page.getByRole('cell', { name: 'ana@exemplo.invalid' }).waitFor({ timeout: 5000 })
  assert.deepEqual(await forbidden(), [])
  console.log('PASS: administrador de evento só com o que pode, sem nenhum 403')

  // ── Consulta ────────────────────────────────────────────────────────
  await open('role=viewer')
  await dock.getByRole('button', { name: 'Painel admin' }).waitFor({ timeout: 8000 })
  assert.equal(await dock.getByRole('group', { name: 'Ambiente' }).count(), 0)
  await openPanel('role=viewer')
  assert.deepEqual(await tabs(), ALL.slice(0, 6))
  assert.equal(await page.locator('.adm-menu-item', { hasText: 'Acessos e perfis' }).count(), 0)
  assert.deepEqual(await rolePaths(), [])
  assert.equal((await chip('Evento Um').textContent()).trim(), 'Evento Um 1')
  const enabledControls = () => page.evaluate(() => [...document.querySelectorAll('.adm main input, .adm main select, .adm main textarea, .adm main button')]
    .filter(node => !node.matches(':disabled') && !node.closest('nav') && !node.matches('.adm-course:not(.adm-track), .adm-event') && !node.closest('header, .adm-search, .adm-chips') && !node.matches('.adm-link'))
    .map(node => node.textContent || node.getAttribute('placeholder') || node.tagName))
  const noPersonalData = async () => {
    const text = await page.locator('.adm main').textContent()
    assert.doesNotMatch(text, /@exemplo\.invalid|Pessoa física|Pessoa jurídica|convidados/)
    assert.equal(await page.locator('.adm th', { hasText: /E-?mail|Tipo/ }).count(), 0)
  }
  assert.deepEqual(await enabledControls(), [])
  await noPersonalData()
  assert.equal(await button('+ Novo aluno').isDisabled(), true)
  await button('Abrir ficha de Ana Teste').click()
  await page.getByRole('dialog').waitFor()
  for (const name of ['Editar nome', 'Redefinir senha', 'Excluir aluno']) assert.equal(await button(name).isDisabled(), true, name)
  assert.equal(await page.getByLabel('Matricular em curso').isDisabled(), true)
  await noPersonalData()
  await button('Fechar').first().click()
  // Só leitura que continua ligada em cada aba.
  const expected = {
    'Cursos': [],
    'Turmas e matrículas': [],
    'Frequência': [],
    'Eventos': [],
  }
  for (const [name, readers] of Object.entries(expected)) {
    await tab(name)
    assert.deepEqual(await enabledControls(), readers, name)
    await noPersonalData()
  }
  await tab('Eventos')
  await page.locator('.adm-event', { hasText: 'Evento Um' }).click()
  await page.getByRole('dialog').waitFor()
  for (const name of ['Editar evento', 'Arquivar evento']) assert.equal(await button(name).isDisabled(), true, name)
  await noPersonalData()
  await closeCourse()
  console.log('PASS: consulta abre a ficha do evento sem escrita nem convite')
  await tab('Frequência')
  await page.locator('.adm-event', { hasText: 'Evento Um' }).click()
  const presence = page.locator('.adm .adm-attendance').filter({ hasText: 'Módulo fictício' })
  await presence.getByRole('cell', { name: 'Ana Teste' }).waitFor()
  await presence.getByRole('cell', { name: 'Presente' }).waitFor()
  await presence.getByRole('cell', { name: '100%' }).waitFor()
  assert.equal(await presence.locator('select, input, button').count(), 0)
  await noPersonalData()
  console.log('PASS: consulta vê a frequência por aluno do evento, sem controle nem e-mail')

  await tab('Turmas e matrículas')
  assert.equal(await button('+ Nova turma').isDisabled(), true)
  await page.locator('.adm-class', { hasText: 'Turma A' }).click()
  await page.getByText('✓ Já está na turma').waitFor()
  for (const name of ['Adicionar selecionados', 'Matricular turma']) assert.equal(await button(name).isDisabled(), true, name)
  assert.equal(await page.getByLabel('Curso', { exact: true }).isDisabled(), true)
  assert.doesNotMatch(await page.getByRole('dialog').textContent(), /@exemplo\.invalid/)
  await noPersonalData()
  await closeCourse()
  await tab('Cursos')
  await noCourseFiles()
  for (const name of ['Editar curso', 'Desativar', 'Arquivar curso']) assert.equal(await button(name).isDisabled(), true, name)
  await closeCourse()
  await backToStudent()
  await dock.getByRole('button', { name: 'Relatório' }).click()
  await page.getByRole('cell', { name: 'Ana Teste' }).waitFor({ timeout: 5000 })
  await page.getByRole('cell', { name: 'C1' }).waitFor()
  assert.equal(await page.getByRole('columnheader', { name: 'E-mail' }).count(), 0)
  assert.deepEqual(await forbidden(), [])
  assert.equal((await requests()).some(item => item.method !== 'GET'), false)
  console.log('PASS: consulta sem escrita ligada, sem e-mail, tipo ou convite e sem nenhum 403')

  // ── Administrador de evento que também consulta ─────────────────────
  await openPanel('role=mixed')
  await chip('Evento Dois').click()
  await page.getByText('1 participantes', { exact: true }).waitFor()
  const other = page.locator('.adm .adm-table-wrap')
  await other.getByRole('cell', { name: 'Bruno Dois' }).waitFor()
  await other.getByRole('cell', { name: 'ALU2' }).waitFor()
  assert.deepEqual(await other.getByRole('columnheader').allTextContents(), ['Código', 'Nome'])
  assert.equal(await other.locator('button').count(), 0)
  await chip('Evento Um').click()
  await page.getByText('1 cadastrados;').waitFor()
  await tab('Eventos')
  await page.locator('.adm-event', { hasText: 'Evento Dois' }).click()
  await page.getByRole('dialog').getByRole('cell', { name: 'Bruno Dois' }).waitFor()
  assert.equal(await button('Editar evento').count(), 0)
  assert.equal(await page.getByRole('dialog').getByRole('columnheader', { name: 'E-mail' }).count(), 0)
  await closeCourse()
  await tab('Cursos')
  await noCourseFiles()
  assert.deepEqual(await forbidden(), [])
  console.log('PASS: quem administra um evento e consulta vê os participantes do outro, sem ações')

  // ── Recusas e quem não entra ────────────────────────────────────────
  await openPanel('role=master&fail=classes')
  await page.getByRole('alert').filter({ hasText: 'Não foi possível carregar: turmas.' }).waitFor()
  await page.getByRole('cell', { name: 'Mestre Teste' }).first().waitFor()
  console.log('PASS: um 403 numa lista não deixa a tela vazia')

  for (const role of ['professor', 'student']) {
    await open(`role=${role}`)
    await page.getByRole('navigation').first().waitFor({ timeout: 8000 })
    await page.waitForTimeout(500)
    assert.equal(await dock.count(), 0, role)
  }
  console.log('PASS: professor e aluno não têm a barra do painel')

  await open('role=revoked')
  const [notice] = await Promise.all([
    page.waitForEvent('dialog', { timeout: 8000 }),
    dock.getByRole('button', { name: 'Painel admin' }).click(),
  ])
  assert.equal(notice.message(), 'Sua conta não tem mais acesso ao painel.')
  // De volta ao dashboard, já sem a barra.
  await page.locator('.lms-nav').waitFor({ timeout: 8000 })
  assert.equal(await panelHeader.count(), 0)
  assert.equal(await dock.count(), 0)
  assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('loggedStudent')).roles), [])
  console.log('PASS: cargo revogado é reconhecido ao abrir o painel')

  assert.deepEqual(errors, [])
  assert.deepEqual(unexpectedRequests, [])
} finally {
  await browser.close()
}
