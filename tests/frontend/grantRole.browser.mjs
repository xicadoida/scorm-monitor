// Executar com Vite local e playwright-core; não acessa serviços externos.
// Uso: node tests/frontend/grantRole.browser.mjs <playwright-core/index.mjs> <url do Vite> [pasta das capturas]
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

  const card = page.locator('.adm-card', { has: page.getByRole('heading', { name: 'Conceder um cargo', exact: true }) })
  const person = card.getByLabel('Pessoa (e-mail ou código)')
  const role = card.getByLabel(/^Cargo/)
  const event = card.getByLabel(/^Evento/)
  const attendance = card.getByLabel('Liberar para lançar frequência (desligado por padrão)')
  const search = card.getByLabel('Cursos que ele acompanha e comenta')
  const suggestions = card.locator('.adm-pick-item')
  const removers = card.getByRole('button', { name: /^Tirar / })
  const submit = card.getByRole('button', { name: 'Conceder cargo', exact: true })
  // A linha da Ana no cartão `Pessoas e cargos`, que se atualiza a cada concessão.
  const ana = page.locator('tbody tr', { has: page.locator('.adm-person-name', { hasText: 'Ana Teste' }) })
  const posts = () => page.evaluate(() => window.fixtureRequests.filter(item => item.method === 'POST' && item.path === '/roles'))
  const listLoads = () => page.evaluate(() => window.fixtureRequests.filter(item => item.method === 'GET' && item.path === '/roles').length)
  const chosen = () => removers.evaluateAll(nodes => nodes.map(node => node.getAttribute('aria-label').replace('Tirar ', '')))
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
  const grant = async () => {
    const before = (await posts()).length
    await submit.click()
    await page.waitForFunction(total => window.fixtureRequests.filter(item => item.method === 'POST' && item.path === '/roles').length > total, before)
    return (await posts()).at(-1).body
  }

  // ── O cartão ────────────────────────────────────────────────────────
  await open('role=master&grant=1')
  await card.waitFor()
  assert.deepEqual(await role.locator('option').allTextContents(),
    ['Administrador delegado', 'Administrador de evento', 'Consulta', 'Professor', 'Empresa'])
  await card.getByText('Plataforma. O mestre não entra aqui: ele vem da configuração do servidor.').waitFor()
  assert.equal(await event.count(), 0)
  await submit.click()
  await card.getByRole('alert').filter({ hasText: 'Informe o e-mail ou o código da pessoa.' }).waitFor()
  console.log('PASS: o mestre vê o cartão, com os cinco cargos e o alcance no subtítulo')

  // ── Cargos sem curso: corpo só com o que aceitam ────────────────────
  for (const [value, label, needsEvent] of [
    ['admin_delegado', 'Administrador delegado', false],
    ['admin_evento', 'Administrador de evento', true],
    ['consulta', 'Consulta', false],
    ['empresa', 'Empresa', true],
  ]) {
    await person.fill('ana@exemplo.invalid')
    await role.selectOption(value)
    assert.equal(await event.count(), needsEvent ? 1 : 0, value)
    assert.equal(await attendance.count(), 0, value)
    assert.equal(await search.count(), 0, value)
    if (needsEvent) await event.selectOption('7')
    const loads = await listLoads()
    assert.deepEqual(await grant(), { role: value, email: 'ana@exemplo.invalid', ...(needsEvent && { event_id: 7 }) })
    await card.getByRole('status').filter({ hasText: `${label} concedido a Ana Teste.` }).waitFor()
    // Formulário limpo e a lista de quem tem cargo buscada de novo.
    assert.equal(await person.inputValue(), '')
    assert.equal(await role.inputValue(), 'admin_delegado')
    await page.waitForFunction(total => window.fixtureRequests.filter(item => item.method === 'GET' && item.path === '/roles').length > total, loads)
    await ana.locator('.adm-role-tag', { hasText: label }).waitFor()
  }
  assert.equal(await card.getByRole('status').evaluate(node => getComputedStyle(node).color), 'rgb(21, 128, 61)')
  console.log('PASS: quatro cargos sem curso concedidos, com mensagem verde e lista recarregada')

  // ── Professor: busca em balões ──────────────────────────────────────
  await person.fill('ALU1')
  assert.equal(await card.getByRole('status').count(), 0)
  await role.selectOption('professor')
  assert.equal(await search.isDisabled(), true)
  await card.getByText('Escolha o evento para ver os cursos.').waitFor()
  await event.selectOption('7')
  await card.getByText('Nenhum curso escolhido.').waitFor()
  const before = (await posts()).length
  await submit.click()
  await card.getByRole('alert').filter({ hasText: 'Escolha ao menos um curso para o professor.' }).waitFor()
  assert.equal((await posts()).length, before)

  // Sem acento e em caixa alta; o desativado e o do outro evento ficam de fora.
  await search.fill('ETICA')
  assert.deepEqual(await suggestions.allTextContents(), ['Ética em IA'])
  await search.fill('xyz')
  await card.getByText('Nenhum curso encontrado.').waitFor()
  await search.press('Escape')
  assert.equal(await card.locator('.adm-pick-list').count(), 0)
  // Enter sem lista aberta não envia o formulário.
  await search.press('Enter')
  assert.equal((await posts()).length, before)
  assert.deepEqual(await chosen(), [])

  await search.fill('programacao')
  await search.press('Enter')
  assert.deepEqual(await chosen(), ['Introdução à Programação'])
  assert.equal(await search.inputValue(), '')
  assert.equal((await posts()).length, before)
  await search.fill('Étic')
  await suggestions.filter({ hasText: 'Ética em IA' }).click()
  assert.deepEqual(await chosen(), ['Introdução à Programação', 'Ética em IA'])
  assert.equal(await search.evaluate(node => node === document.activeElement), true)
  await search.fill('etica')
  assert.equal(await suggestions.count(), 0)
  if (shots) await card.screenshot({ path: `${shots}/conceder-professor.png` })
  await search.press('Escape')

  await card.getByRole('button', { name: 'Tirar Introdução à Programação', exact: true }).click()
  assert.deepEqual(await chosen(), ['Ética em IA'])
  assert.equal(await card.locator('.adm-pick-list').count(), 0)

  // Pelo teclado: Tab até a sugestão e Enter; Esc dentro da lista fecha sem reabrir.
  await search.fill('curso')
  await search.press('Tab')
  await page.keyboard.press('Escape')
  assert.equal(await card.locator('.adm-pick-list').count(), 0)
  await search.fill('curso do')
  await search.press('Tab')
  await page.keyboard.press('Enter')
  assert.deepEqual(await chosen(), ['Ética em IA', 'Curso do evento'])

  // Trocar de evento ou de cargo limpa os balões.
  await search.fill('pro')
  await event.selectOption('8')
  assert.deepEqual(await chosen(), [])
  assert.equal(await search.inputValue(), '')
  await search.fill('etica')
  assert.deepEqual(await suggestions.allTextContents(), ['Ética no Evento Dois'])
  await search.press('Enter')
  await role.selectOption('empresa')
  await role.selectOption('professor')
  assert.deepEqual(await chosen(), [])
  console.log('PASS: cursos do evento, busca sem acento e caixa, balões com ×, teclado e limpeza')

  await event.selectOption('7')
  await attendance.check()
  await search.fill('etica')
  await search.press('Enter')
  await search.fill('programacao')
  await search.press('Enter')
  assert.deepEqual(await grant(), {
    role: 'professor', student_code: 'ALU1', event_id: 7, can_mark_attendance: true, course_codes: ['E1', 'P1'],
  })
  await card.getByRole('status').filter({ hasText: 'Professor concedido a Ana Teste.' }).waitFor()
  await ana.getByRole('cell', { name: 'lança frequência · 2 cursos' }).waitFor()
  console.log('PASS: professor concedido com os cursos em balões e a frequência liberada')

  // ── Recusa da API ───────────────────────────────────────────────────
  await person.fill('ana@exemplo.invalid')
  await role.selectOption('consulta')
  await submit.click()
  await card.getByRole('alert').filter({ hasText: 'Esta pessoa já tem este cargo.' }).waitFor()
  assert.equal(await person.inputValue(), 'ana@exemplo.invalid')
  assert.equal(await role.inputValue(), 'consulta')
  assert.equal(await card.getByRole('status').count(), 0)
  if (shots) await card.screenshot({ path: `${shots}/conceder-recusa.png` })
  console.log('PASS: recusa 409 mostra a mensagem da API e mantém o formulário')

  // ── O que se digita durante a gravação não se perde ─────────────────
  await role.selectOption('empresa')
  await event.selectOption('7')
  await page.evaluate(() => {
    const real = window.fetch
    window.fetch = async (resource, options) => {
      if (options?.method === 'POST' && String(resource).endsWith('/roles')) {
        await new Promise(resolve => { window.releaseRole = resolve })
        window.fetch = real
      }
      return real(resource, options)
    }
  })
  await person.fill('ALU2')
  await submit.click()
  await person.fill('ana@exemplo.invalid')
  await page.evaluate(() => window.releaseRole())
  await card.getByRole('status').filter({ hasText: 'Empresa concedido a Bruno Dois.' }).waitFor()
  assert.equal(await person.inputValue(), 'ana@exemplo.invalid')
  console.log('PASS: o que se digita durante a gravação continua no formulário')

  // ── Largura ─────────────────────────────────────────────────────────
  await role.selectOption('professor')
  await event.selectOption('7')
  const columns = () => card.locator('.adm-grant').evaluate(node => getComputedStyle(node).gridTemplateColumns.split(' ').length)
  assert.ok(await columns() > 1)
  for (const width of [1023, 390]) {
    await page.setViewportSize({ width, height: 900 })
    assert.equal(await columns(), 1, `${width}px`)
    const box = await card.boundingBox()
    assert.ok(box.x >= 0 && box.x + box.width <= width, `${width}px`)
    assert.equal(await card.evaluate(node => node.scrollWidth > node.clientWidth), false, `${width}px`)
    if (shots) await card.screenshot({ path: `${shots}/conceder-${width}.png` })
  }
  await page.setViewportSize({ width: 1280, height: 900 })
  console.log('PASS: uma coluna abaixo de 1024 px, sem estourar em 390 px')

  // ── Quem não é mestre ───────────────────────────────────────────────
  for (const other of ['delegate', 'eventAdmin']) {
    await open(`role=${other}`)
    await page.getByText('Logins bem-sucedidos', { exact: true }).waitFor()
    assert.equal(await card.count(), 0, other)
  }
  console.log('PASS: delegado e administrador de evento não veem o cartão')

  assert.deepEqual(errors, [])
  assert.deepEqual(unexpectedRequests, [])
} finally {
  await browser.close()
}
