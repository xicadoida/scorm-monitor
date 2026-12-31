// Executar com Vite local e playwright-core; não acessa serviços externos.
// Uso: node tests/frontend/peopleRoles.browser.mjs <playwright-core/index.mjs> <url do Vite> [pasta das capturas]
import assert from 'node:assert/strict'
import process from 'node:process'
import { pathToFileURL } from 'node:url'

const { chromium } = await import(pathToFileURL(process.argv[2]).href)
const shots = process.argv[4]
const browser = await chromium.launch({ channel: 'msedge', headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
  const errors = []
  const unexpectedRequests = []
  page.on('pageerror', error => errors.push(error.message))
  await page.route('**/*', async route => {
    const url = new URL(route.request().url())
    if (url.hostname === '127.0.0.1' || url.hostname === 'localhost' || url.protocol === 'data:') await route.continue()
    else { unexpectedRequests.push(url.origin); await route.abort() }
  })

  const card = page.locator('.adm-card', { has: page.getByRole('heading', { name: 'Pessoas e cargos', exact: true }) })
  const row = name => card.locator('tbody tr', { has: page.locator('.adm-person-name', { hasText: name }) })
  const nameButton = name => card.getByRole('button', { name, exact: true })
  const tags = name => row(name).locator('.adm-role-tag').evaluateAll(nodes => nodes.map(node => node.firstChild.textContent))
  const dialog = page.getByRole('dialog')
  const box = label => dialog.getByRole('region', { name: label, exact: true })
  const addForm = dialog.locator('form.adm-role-box')
  const confirm = scope => scope.getByRole('alertdialog')
  const writes = () => page.evaluate(() => window.fixtureRequests.filter(item => item.method !== 'GET' && item.path.startsWith('/roles')))
  const lastWrite = async () => (await writes()).at(-1)
  const loads = () => page.evaluate(() => window.fixtureRequests.filter(item => item.method === 'GET' && item.path === '/roles').length)
  const focused = locator => locator.evaluate(node => node === document.activeElement)
  // Espera o cartão da matriz dizer quantas pessoas têm o cargo.
  const matrixCounts = (role, people) => page.getByRole('article', { name: role, exact: true })
    .locator('.adm-perm-scope', { hasText: `· ${people}` }).waitFor({ timeout: 4000 })
  // Segura o próximo `POST /roles` até `window.releaseRole()`.
  const holdPost = () => page.evaluate(() => {
    const real = window.fetch
    window.fetch = async (resource, options) => {
      if (options?.method === 'POST' && String(resource).endsWith('/roles')) {
        await new Promise(resolve => { window.releaseRole = resolve })
        window.fetch = real
      }
      return real(resource, options)
    }
  })
  const open = async query => {
    await page.goto(`${process.argv[3]}/tests/frontend/fixtures/admin-roles.html?${query}`, { waitUntil: 'domcontentloaded' })
    await page.getByRole('region', { name: 'Modo administrador' }).getByRole('button', { name: 'Painel admin' }).click()
    await page.getByRole('heading', { level: 1, name: 'Início', exact: true }).waitFor({ timeout: 8000 })
    await page.waitForFunction(() => window.fixtureRequests.some(item => item.path === '/attendance/modules'))
    const group = page.locator('.adm-nav-group', { has: page.locator('.adm-menu-item', { hasText: 'Acessos e perfis' }) })
    await group.locator('.adm-nav-btn').click()
    await group.locator('.adm-menu-item', { hasText: 'Acessos e perfis' }).click()
    await page.getByRole('heading', { level: 1, name: 'Acessos e perfis', exact: true }).waitFor()
  }

  // ── Tabela ──────────────────────────────────────────────────────────
  await open('role=master&grant=1&people=1')
  await row('Ana Teste').waitFor()
  assert.deepEqual(await card.getByRole('columnheader').allTextContents(), ['Pessoa', 'Cargos', 'Detalhes'])
  assert.deepEqual(await card.locator('.adm-person-name').allTextContents(), ['Mestre Teste', 'Ana Teste', 'Bruno Dois'])
  assert.deepEqual(await tags('Mestre Teste'), ['Administrador mestre · fixo'])
  assert.equal(await row('Mestre Teste').locator('.adm-role-tags button').count(), 0)
  assert.deepEqual(await tags('Ana Teste'), ['Professor · Evento Um', 'Consulta'])
  assert.equal(await row('Ana Teste').locator('.adm-role-tags button').count(), 2)
  assert.equal(await row('Ana Teste').locator('.adm-person-avatar').textContent(), 'AT')
  assert.equal(await row('Ana Teste').locator('small').textContent(), 'ana@exemplo.invalid')
  assert.equal((await row('Ana Teste').locator('td').nth(2).textContent()).trim(), 'lança frequência · 1 curso')
  assert.equal((await row('Bruno Dois').locator('td').nth(2).textContent()).trim(), 'n/a')
  if (shots) await card.screenshot({ path: `${shots}/pessoas-tabela.png` })
  console.log('PASS: uma linha por pessoa, etiquetas com ×, detalhes de professor e mestre fixo sem ×')

  // ── Revogar pela tabela ─────────────────────────────────────────────
  await matrixCounts('Empresa', '1 pessoa')
  const cross = card.getByRole('button', { name: 'Revogar Empresa · Evento Um de Bruno Dois', exact: true })
  await cross.click()
  await confirm(card).filter({ hasText: 'Revogar Empresa · Evento Um de Bruno Dois? A pessoa continua aluna; conta e histórico não mudam.' }).waitFor()
  assert.equal(await focused(confirm(card).getByRole('button', { name: 'Cancelar' })), true)
  if (shots) await card.screenshot({ path: `${shots}/pessoas-confirmacao.png` })
  await confirm(card).getByRole('button', { name: 'Cancelar' }).click()
  assert.equal(await confirm(card).count(), 0)
  assert.equal(await focused(cross), true)
  assert.deepEqual(await writes(), [])
  let before = await loads()
  await cross.click()
  await confirm(card).getByRole('button', { name: 'Revogar' }).click()
  await card.getByRole('status').filter({ hasText: 'Cargo revogado.' }).waitFor()
  assert.deepEqual(await lastWrite(), { method: 'DELETE', path: '/roles/3', body: null })
  await row('Bruno Dois').waitFor({ state: 'detached' })
  assert.ok(await loads() > before)
  console.log('PASS: o × pede confirmação, Cancelar não grava e Revogar chama DELETE e recarrega')
  await matrixCounts('Empresa', '0 pessoas')
  console.log('PASS: a matriz reconta as pessoas depois de revogar')

  // ── Pop-up: abrir e fechar ──────────────────────────────────────────
  for (const [how, close] of [
    ['Esc', () => page.keyboard.press('Escape')],
    ['Fechar', () => dialog.locator('.adm-window-footer').getByRole('button', { name: 'Fechar' }).click()],
    ['X', () => dialog.locator('.modal-close').click()],
    ['clique fora', () => page.mouse.click(5, 5)],
  ]) {
    await nameButton('Ana Teste').click()
    await dialog.waitFor()
    assert.equal(await dialog.getAttribute('aria-modal'), 'true')
    assert.equal(await page.getByRole('dialog', { name: 'Ana Teste' }).count(), 1)
    await close()
    await dialog.waitFor({ state: 'detached' })
    assert.equal(await focused(nameButton('Ana Teste')), true, how)
  }
  await nameButton('Ana Teste').click()
  for (let step = 0; step < 30; step += 1) {
    await page.keyboard.press('Tab')
    assert.equal(await dialog.evaluate(node => node.contains(document.activeElement)), true, `Tab ${step}`)
  }
  await dialog.getByText('ana@exemplo.invalid').waitFor()
  await dialog.getByRole('heading', { name: 'Cargos de Ana' }).waitFor()
  await dialog.getByRole('heading', { name: 'Dar outro cargo' }).waitFor()
  assert.equal(await dialog.locator('section.adm-role-box').count(), 2)
  if (shots) await page.screenshot({ path: `${shots}/pessoa-popup.png` })
  console.log('PASS: o nome abre o pop-up; fecha por Esc, Fechar, X e clique fora, com foco preso e devolvido')

  // ── Pop-up: opções do professor ─────────────────────────────────────
  const teacher = box('Professor · Evento Um')
  const save = teacher.getByRole('button', { name: 'Salvar mudança' })
  assert.equal(await save.isDisabled(), true)
  await teacher.getByRole('button', { name: 'Tirar Curso do evento' }).click()
  let count = (await writes()).length
  await save.click()
  await teacher.getByRole('alert').filter({ hasText: 'Escolha ao menos um curso para o professor.' }).waitFor()
  assert.equal((await writes()).length, count)
  await teacher.getByLabel('Cursos que ele acompanha e comenta').fill('etica')
  await page.keyboard.press('Enter')
  // Esc com a lista de cursos aberta fecha só a lista.
  await teacher.getByLabel('Cursos que ele acompanha e comenta').fill('pro')
  await page.keyboard.press('Escape')
  assert.equal(await dialog.count(), 1)
  await teacher.getByLabel('Liberado para lançar frequência').uncheck()
  before = await loads()
  await save.click()
  await teacher.getByRole('status').filter({ hasText: 'Detalhes salvos.' }).waitFor()
  assert.deepEqual(await lastWrite(), { method: 'PATCH', path: '/roles/1', body: { can_mark_attendance: false, course_codes: ['E1'] } })
  assert.equal((await writes()).length, count + 1)
  assert.ok(await loads() > before)
  console.log('PASS: frequência e cursos num PATCH só, com a regra do curso obrigatório')

  // ── Pop-up: recusa da API ───────────────────────────────────────────
  await teacher.getByLabel('Mudar para').selectOption('consulta')
  await save.click()
  await teacher.getByRole('alert').filter({ hasText: 'Esta pessoa já tem este cargo.' }).waitFor()
  assert.equal(await teacher.getByLabel('Mudar para').inputValue(), 'consulta')
  console.log('PASS: a recusa da API aparece no quadro, como veio')

  // ── Pop-up: mudar cargo (id novo) ───────────────────────────────────
  await teacher.getByLabel('Mudar para').selectOption('empresa')
  assert.equal(await teacher.getByLabel(/^Evento/).inputValue(), '7')
  before = await loads()
  await save.click()
  await box('Empresa · Evento Um').getByRole('status').filter({ hasText: 'Professor passa a Empresa.' }).waitFor()
  assert.deepEqual(await lastWrite(), { method: 'PATCH', path: '/roles/1', body: { role: 'empresa' } })
  assert.ok(await loads() > before)
  assert.equal(await page.getByRole('dialog', { name: 'Ana Teste' }).count(), 1)
  assert.equal(await teacher.count(), 0)
  // Só o evento, sobre a concessão de id novo.
  const company = box('Empresa · Evento Um')
  await company.getByLabel(/^Evento/).selectOption('8')
  await company.getByRole('button', { name: 'Salvar mudança' }).click()
  await box('Empresa · Evento Dois').getByRole('status').filter({ hasText: 'Empresa · Evento Um passa a Empresa · Evento Dois.' }).waitFor()
  assert.deepEqual(await lastWrite(), { method: 'PATCH', path: '/roles/4', body: { event_id: 8 } })
  console.log('PASS: mudar cargo e evento chama PATCH, mostra "passa a" e segue na mesma pessoa')

  // ── Pop-up: dar outro cargo ─────────────────────────────────────────
  const add = addForm.getByRole('button', { name: 'Adicionar cargo' })
  await addForm.getByLabel(/^Cargo/).selectOption('professor')
  count = (await writes()).length
  await add.click()
  await addForm.getByRole('alert').filter({ hasText: 'Selecione o evento do cargo.' }).waitFor()
  await addForm.getByLabel(/^Evento/).selectOption('7')
  await add.click()
  await addForm.getByRole('alert').filter({ hasText: 'Escolha ao menos um curso para o professor.' }).waitFor()
  assert.equal((await writes()).length, count)
  await addForm.getByLabel('Cursos que ele acompanha e comenta').fill('programacao')
  await page.keyboard.press('Enter')
  await add.click()
  await addForm.getByRole('status').filter({ hasText: 'Professor concedido a Ana Teste.' }).waitFor()
  assert.deepEqual(await lastWrite(), {
    method: 'POST', path: '/roles',
    body: { role: 'professor', student_code: 'ALU1', event_id: 7, can_mark_attendance: false, course_codes: ['P1'] },
  })
  await box('Professor · Evento Um').waitFor()
  assert.equal(await addForm.getByLabel(/^Cargo/).inputValue(), 'admin_delegado')
  await addForm.getByLabel(/^Cargo/).selectOption('consulta')
  await add.click()
  await addForm.getByRole('alert').filter({ hasText: 'Esta pessoa já tem este cargo.' }).waitFor()
  console.log('PASS: "Dar outro cargo" chama POST e mostra a recusa')

  // ── Pop-up: revogar até ficar sem cargo ─────────────────────────────
  const viewer = box('Consulta')
  await viewer.getByRole('button', { name: 'Revogar', exact: true }).click()
  count = (await writes()).length
  await confirm(viewer).getByRole('button', { name: 'Cancelar' }).click()
  assert.equal((await writes()).length, count)
  assert.equal(await focused(viewer.getByRole('button', { name: 'Revogar', exact: true })), true)
  for (const label of ['Consulta', 'Empresa · Evento Dois', 'Professor · Evento Um']) {
    await box(label).getByRole('button', { name: 'Revogar', exact: true }).click()
    await confirm(box(label)).getByRole('button', { name: 'Revogar' }).click()
    await box(label).waitFor({ state: 'detached' })
    assert.equal((await lastWrite()).method, 'DELETE')
  }
  await dialog.getByText('Nenhum cargo: só aluno.').waitFor()
  assert.equal(await page.getByRole('dialog', { name: 'Ana Teste' }).count(), 1)
  assert.equal(await row('Ana Teste').count(), 0)
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'detached' })
  assert.equal(await focused(card.getByRole('heading', { name: 'Pessoas e cargos' }).locator('span')), true)
  console.log('PASS: revogar no pop-up, que segue aberto sem cargo nenhum')

  // ── Mestre ──────────────────────────────────────────────────────────
  await nameButton('Mestre Teste').click()
  await dialog.getByText('mestre@exemplo.invalid').waitFor()
  await dialog.getByText('Administrador mestre: fixo, vem da configuração do servidor. Não dá para mudar nem revogar aqui.').waitFor()
  assert.equal(await dialog.locator('select, input, form').count(), 0)
  assert.deepEqual(await dialog.getByRole('button').evaluateAll(nodes => nodes.map(node => node.getAttribute('aria-label') || node.textContent)), ['Fechar', 'Fechar'])
  await page.keyboard.press('Escape')
  console.log('PASS: o mestre no pop-up é só leitura')

  // ── O cartão de conceder atualiza a lista ───────────────────────────
  const grantCard = page.locator('.adm-card', { has: page.getByRole('heading', { name: 'Conceder um cargo', exact: true }) })
  await grantCard.getByLabel('Pessoa (e-mail ou código)').fill('bruno@exemplo.invalid')
  await grantCard.getByRole('button', { name: 'Conceder cargo', exact: true }).click()
  await row('Bruno Dois').waitFor()
  console.log('PASS: cargo concedido pelo outro cartão aparece na tabela')
  await matrixCounts('Administrador delegado', '1 pessoa')
  console.log('PASS: a matriz reconta as pessoas depois de conceder')

  // ── Foco quando a linha é recriada ──────────────────────────────────
  await open('role=master&grant=1&people=1')
  await nameButton('Bruno Dois').click()
  await box('Empresa · Evento Um').getByRole('button', { name: 'Revogar', exact: true }).click()
  await confirm(box('Empresa · Evento Um')).getByRole('button', { name: 'Revogar' }).click()
  await dialog.getByText('Nenhum cargo: só aluno.').waitFor()
  await addForm.getByLabel(/^Cargo/).selectOption('consulta')
  await add.click()
  await box('Consulta').waitFor()
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'detached' })
  assert.equal(await focused(nameButton('Bruno Dois')), true)
  console.log('PASS: revogar tudo, dar outro cargo e fechar devolve o foco ao nome')

  // ── O que se muda durante a gravação não se perde ───────────────────
  await nameButton('Bruno Dois').click()
  await holdPost()
  await addForm.getByLabel(/^Cargo/).selectOption('admin_delegado')
  await add.click()
  await addForm.getByLabel(/^Cargo/).selectOption('empresa')
  await page.evaluate(() => window.releaseRole())
  await addForm.getByRole('status').filter({ hasText: 'concedido a Bruno Dois.' }).waitFor()
  assert.equal(await addForm.getByLabel(/^Cargo/).inputValue(), 'empresa')
  await page.keyboard.press('Escape')
  console.log('PASS: o cargo escolhido no pop-up durante a gravação continua lá')

  // ── Larguras ────────────────────────────────────────────────────────
  const wrap = card.locator('.adm-table-wrap')
  for (const width of [1023, 500, 375]) {
    await page.setViewportSize({ width, height: 800 })
    const bounds = await card.boundingBox()
    assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= width, `${width}px`)
    if (width <= 500) assert.equal(await wrap.evaluate(node => node.scrollWidth > node.clientWidth), true, `${width}px`)
    if (shots) await card.screenshot({ path: `${shots}/pessoas-${width}.png` })
  }
  await page.setViewportSize({ width: 500, height: 800 })
  await nameButton('Bruno Dois').click()
  const size = await page.locator('.adm-person-window .modal-card').boundingBox()
  assert.ok(size.width >= 480 && size.height >= 780, `${size.width}×${size.height}`)
  assert.equal(await page.locator('.adm-person-window .modal-card').evaluate(node => node.scrollWidth > node.clientWidth), false)
  if (shots) await page.screenshot({ path: `${shots}/pessoa-popup-500.png` })
  await page.keyboard.press('Escape')
  await page.setViewportSize({ width: 1280, height: 900 })
  console.log('PASS: tabela rola de lado e o pop-up fica quase em tela cheia em 500 px')

  // ── Sem cargo e quem não é mestre ───────────────────────────────────
  for (const other of ['delegate', 'eventAdmin']) {
    await open(`role=${other}&people=1`)
    await page.getByText('Logins bem-sucedidos', { exact: true }).waitFor()
    assert.equal(await card.count(), 0, other)
  }
  console.log('PASS: delegado e administrador de evento não veem o cartão')

  assert.deepEqual(errors, [])
  assert.deepEqual(unexpectedRequests, [])
} finally {
  await browser.close()
}
