// Executar com Vite local e playwright-core; não acessa serviços externos.
// Uso: node tests/frontend/adminRoles.browser.mjs <playwright-core/index.mjs> <url do Vite>
import assert from 'node:assert/strict'
import process from 'node:process'
import { pathToFileURL } from 'node:url'

const { chromium } = await import(pathToFileURL(process.argv[2]).href)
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
  }
  const sent = async (method, path) => {
    await page.waitForFunction(([method, path]) => window.fixtureRequests.some(item => item.method === method && item.path === path), [method, path], { timeout: 5000 })
    return (await requests()).filter(item => item.method === method && item.path === path).at(-1)
  }
  const ALL = ['Alunos', 'Turmas e matrículas', 'Eventos', 'Frequência', 'Cursos', 'Acessos e perfis']
  const DENIED = 'Só o administrador mestre envia ou troca arquivo de curso.'
  // Na aba Cursos: nem formulário de cadastro nem troca de arquivo. Deixa o detalhe do curso aberto.
  const noCourseFiles = async () => {
    await page.getByText(DENIED).waitFor()
    assert.equal(await heading('Cadastrar curso').count(), 0)
    assert.equal(await button('Criar curso').count(), 0)
    await page.locator('.admin-course-card').click()
    await button('Salvar alterações').waitFor()
    assert.equal(await page.getByText(DENIED).count(), 2)
    assert.equal(await page.locator('.admin-page input[type=file]').count(), 0)
  }

  // ── Mestre: tudo como antes, mais a seção Cargos ────────────────────
  await open('role=master')
  await dock.getByRole('group', { name: 'Ambiente' }).waitFor({ timeout: 8000 })
  await dock.getByRole('button', { name: 'Evento Um', exact: true }).waitFor()
  await openPanel('role=master')
  assert.deepEqual(await tabs(), ALL)
  for (const name of ['Cadastrar aluno', 'Matricular aluno', 'Alunos cadastrados']) await heading(name).waitFor()
  await page.getByRole('columnheader', { name: 'E-mail' }).first().waitFor({ state: 'attached' })
  assert.equal(await page.locator('.admin-page fieldset').count(), 0)
  await tab('Turmas e matrículas')
  assert.equal(await page.getByLabel('Evento da turma').count(), 0)
  await page.getByPlaceholder('Nome da turma').fill('Turma nova')
  await button('Criar turma').click()
  assert.deepEqual((await sent('POST', '/classes')).body, { name: 'Turma nova' })
  await tab('Cursos')
  await page.locator('option', { hasText: 'Curso público (visível pra todo mundo)' }).waitFor({ state: 'attached' })
  await heading('Cadastrar curso').waitFor()
  await page.locator('.admin-course-card').click()
  assert.equal(await page.locator('.admin-file-action input[type=file]').count(), 1)
  assert.equal(await page.getByText(DENIED).count(), 0)
  await button('✕').click()
  await tab('Eventos')
  await button('Criar evento').waitFor()
  assert.equal(await button('Visualizar ambiente').count(), 2)
  await tab('Acessos e perfis')
  await heading('Cargos').waitFor()
  console.log('PASS: mestre vê todas as abas, a seção Cargos e a troca de ambiente')

  const grantRow = label => page.getByRole('row').filter({ has: page.getByRole('cell', { name: label, exact: true }) })
  const cases = [
    ['admin_delegado', 'Administrador delegado', false],
    ['admin_evento', 'Administrador de evento', true],
    ['professor', 'Professor', true],
    ['empresa', 'Empresa', true],
    ['consulta', 'Consulta', false],
  ]
  for (const [value, label, needsEvent] of cases) {
    await page.getByLabel('E-mail ou código da pessoa').fill('ana@exemplo.invalid')
    await page.getByLabel(/^Cargo/).selectOption(value)
    assert.equal(await page.getByLabel(/^Evento do cargo/).count(), needsEvent ? 1 : 0)
    assert.equal(await page.getByLabel('Lança frequência').count(), value === 'professor' ? 1 : 0)
    if (needsEvent) await page.getByLabel(/^Evento do cargo/).selectOption('7')
    if (value === 'professor') {
      await page.getByLabel('Lança frequência').check()
      await page.getByLabel('Curso do evento').check()
    }
    await button('Conceder cargo').click()
    await grantRow(label).waitFor()
    const body = (await sent('POST', '/roles')).body
    assert.equal(body.role, value)
    assert.equal(body.event_id, needsEvent ? 7 : undefined)
    assert.equal(body.email, 'ana@exemplo.invalid')
    if (value === 'professor') assert.deepEqual([body.can_mark_attendance, body.course_codes], [true, ['C1']])
  }
  console.log('PASS: mestre concede os cinco cargos')

  await grantRow('Professor').getByRole('button', { name: 'Editar' }).click()
  await page.getByLabel('Lança frequência').uncheck()
  await page.getByLabel('Curso do evento').uncheck()
  await button('Salvar cargo').click()
  assert.deepEqual((await sent('PATCH', '/roles/3')).body, { can_mark_attendance: false, course_codes: [] })
  await grantRow('Professor').getByRole('cell', { name: 'Todos do evento' }).waitFor()
  assert.equal(await page.getByRole('button', { name: 'Editar', exact: true }).count(), 1)
  console.log('PASS: mestre altera frequência e cursos do professor')

  for (const [index, [, label]] of cases.entries()) {
    await grantRow(label).getByRole('button', { name: 'Revogar' }).click()
    await sent('DELETE', `/roles/${index + 1}`)
    await grantRow(label).waitFor({ state: 'detached' })
    assert.match(dialogs.at(-1), /Revogar o cargo/)
  }
  await page.getByText('Nenhum cargo concedido.').waitFor()
  assert.deepEqual(await forbidden(), [])
  console.log('PASS: mestre revoga os cinco cargos, com confirmação')

  // ── Delegado ────────────────────────────────────────────────────────
  await openPanel('role=delegate')
  assert.deepEqual(await tabs(), ALL)
  await heading('Cadastrar aluno').waitFor()
  await page.locator('summary', { hasText: 'Plataforma padrão' }).waitFor()
  await page.getByRole('row').filter({ hasText: 'Mestre Teste' }).first().getByRole('button', { name: 'Editar nome' }).click()
  await page.waitForFunction(() => window.fixtureRequests.some(item => item.method === 'PUT' && item.path === '/students/MST'))
  await page.waitForTimeout(200)
  assert.equal(dialogs.at(-1), 'Esta conta é protegida.')
  await tab('Cursos')
  await noCourseFiles()
  await button('✕').click()
  await tab('Acessos e perfis')
  await page.getByRole('heading', { level: 2, name: 'Acessos e perfis', exact: true }).waitFor()
  assert.equal(await heading('Cargos').count(), 0)
  assert.equal((await requests()).some(item => item.path === '/roles'), false)
  assert.deepEqual(await forbidden(), [])
  console.log('PASS: delegado sem a seção Cargos; conta protegida mostra a recusa da API')

  // ── Administrador de evento ─────────────────────────────────────────
  await open('role=eventAdmin')
  await dock.getByRole('button', { name: 'Painel admin' }).waitFor({ timeout: 8000 })
  assert.equal(await dock.getByRole('group', { name: 'Ambiente' }).count(), 0)
  assert.equal((await requests()).some(item => item.path === '/events'), false)
  await openPanel('role=eventAdmin')
  assert.deepEqual(await tabs(), ALL)
  await heading('Alunos cadastrados').waitFor()
  await page.locator('summary', { hasText: 'Evento Um' }).waitFor()
  assert.equal(await heading('Cadastrar aluno').count(), 0)
  assert.equal(await page.getByRole('button', { name: /Editar nome|Redefinir senha/ }).count(), 0)
  assert.equal(await button('Excluir').count(), 0)
  assert.equal(await page.locator('summary', { hasText: 'Plataforma padrão' }).count(), 0)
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
  await button('✕').click()
  await tab('Turmas e matrículas')
  await page.getByPlaceholder('Nome da turma').fill('Turma do evento')
  await button('Criar turma').click()
  assert.equal(dialogs.at(-1), 'Selecione o evento da turma.')
  await page.getByLabel('Evento da turma').selectOption('7')
  await button('Criar turma').click()
  assert.deepEqual((await sent('POST', '/classes')).body, { name: 'Turma do evento', event_id: 7 })
  await tab('Frequência')
  assert.equal(await page.locator('option', { hasText: /Todos os alunos|Disponível para todos/ }).count(), 0)
  assert.equal(await page.locator('summary', { hasText: 'Público' }).count(), 0)
  await button('Gerar relatório').click()
  assert.equal(dialogs.at(-1), 'Selecione o evento do relatório.')
  await tab('Eventos')
  assert.equal(await button('Criar evento').count(), 0)
  assert.equal(await button('Excluir').count(), 0)
  assert.equal(await button('Visualizar ambiente').count(), 0)
  await button('Editar evento').click()
  await button('Salvar configurações').waitFor()
  assert.equal(await button('Visualizar ambiente').count(), 0)
  await tab('Acessos e perfis')
  await page.getByRole('heading', { level: 2, name: 'Acessos e perfis', exact: true }).waitFor()
  assert.equal(await heading('Cargos').count(), 0)
  assert.deepEqual(await forbidden(), [])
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
  assert.deepEqual(await tabs(), ALL.slice(0, 5))
  await page.locator('summary', { hasText: 'Evento Um (1 participantes)' }).waitFor()
  const enabledControls = () => page.evaluate(() => [...document.querySelectorAll('.admin-page main input, .admin-page main select, .admin-page main textarea, .admin-page main button')]
    .filter(node => !node.matches(':disabled') && !node.closest('nav') && !node.matches('.admin-stat-card, .admin-course-card') && !node.closest('header'))
    .map(node => node.textContent || node.getAttribute('placeholder') || node.tagName))
  const noPersonalData = async () => {
    const text = await page.locator('.admin-page main').textContent()
    assert.doesNotMatch(text, /@exemplo\.invalid|Pessoa física|Pessoa jurídica|convidados/)
    assert.equal(await page.locator('.admin-page th', { hasText: /E-?mail|Tipo/ }).count(), 0)
  }
  assert.deepEqual(await enabledControls(), [])
  await noPersonalData()
  // Só leitura que continua ligada em cada aba.
  const expected = {
    'Cursos': ['Pesquisar por título, código, evento ou ferramenta', 'INPUT'],
    'Turmas e matrículas': ['Selecione uma turmaTurma A'],
    'Frequência': ['Selecione o eventoEvento UmEvento Dois'],
    'Eventos': [],
  }
  for (const [name, readers] of Object.entries(expected)) {
    await tab(name)
    assert.deepEqual(await enabledControls(), readers, name)
    await noPersonalData()
  }
  await tab('Frequência')
  await page.getByLabel('Evento da presença').selectOption('7')
  const presence = page.locator('.admin-page .admin-table-wrap').filter({ hasText: 'Módulo fictício' })
  await presence.getByRole('cell', { name: 'Ana Teste' }).waitFor()
  await presence.getByRole('cell', { name: 'Presente' }).waitFor()
  await presence.getByRole('cell', { name: '100%' }).waitFor()
  assert.equal(await presence.locator('select, input, button').count(), 0)
  await noPersonalData()
  console.log('PASS: consulta vê a frequência por aluno do evento, sem controle nem e-mail')

  await tab('Turmas e matrículas')
  await page.getByRole('combobox').nth(0).selectOption('3')
  await page.getByText('✓ Já está na turma').waitFor()
  await noPersonalData()
  await tab('Cursos')
  await noCourseFiles()
  for (const name of ['Salvar alterações', 'Desativar', 'Arquivar']) assert.equal(await button(name).isDisabled(), true, name)
  assert.equal(await button('✕').isDisabled(), false)
  await button('✕').click()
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
  const other = page.locator('details', { has: page.locator('summary', { hasText: 'Evento Dois' }) })
  await other.locator('summary', { hasText: '1 participantes' }).click()
  await other.getByRole('cell', { name: 'Bruno Dois' }).waitFor()
  await other.getByRole('cell', { name: 'ALU2' }).waitFor()
  assert.deepEqual(await other.getByRole('columnheader').allTextContents(), ['Código', 'Nome'])
  assert.equal(await other.locator('button').count(), 0)
  await page.locator('summary', { hasText: 'Evento Um (1 cadastrados' }).waitFor()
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
