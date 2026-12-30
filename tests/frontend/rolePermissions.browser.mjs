// Executar com Vite local e playwright-core; não acessa serviços externos.
// Uso: node tests/frontend/rolePermissions.browser.mjs <playwright-core/index.mjs> <url do Vite> [pasta das capturas]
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

  const matrix = page.locator('.adm-perm')
  const card = name => page.getByRole('article', { name, exact: true })
  const toggle = (power, role) => page.getByRole('switch', { name: `${power} para ${role}`, exact: true })
  const count = name => card(name).locator('.adm-perm-count').textContent()
  const puts = () => page.evaluate(() => window.fixtureRequests.filter(item => item.method === 'PUT'))
  const forbidden = () => page.evaluate(() => window.fixtureForbidden)
  const open = async query => {
    await page.goto(`${process.argv[3]}/tests/frontend/fixtures/admin-roles.html?${query}`, { waitUntil: 'domcontentloaded' })
    await page.getByRole('region', { name: 'Modo administrador' }).getByRole('button', { name: 'Painel admin' }).click()
    await page.getByRole('heading', { level: 1, name: 'Início', exact: true }).waitFor({ timeout: 8000 })
    const group = page.locator('.adm-nav-group', { has: page.locator('.adm-menu-item', { hasText: 'Acessos e perfis' }) })
    await group.locator('.adm-nav-btn').click()
    await group.locator('.adm-menu-item', { hasText: 'Acessos e perfis' }).click()
    await page.getByRole('heading', { level: 1, name: 'Acessos e perfis', exact: true }).waitFor()
  }
  const ROLES = ['Administrador delegado', 'Administrador de evento', 'Consulta', 'Professor', 'Empresa']

  // ── Mestre: cinco cartões ───────────────────────────────────────────
  await open('role=master')
  await card('Empresa').waitFor()
  assert.deepEqual(await matrix.getByRole('article').evaluateAll(nodes => nodes.map(node => node.getAttribute('aria-label'))), ROLES)
  // Interruptores só no teto; o resto é cadeado ou "Só o nome".
  const CEILING = {
    'Administrador delegado': ['painel', 'editar', 'contas', 'freq', 'lanca', 'pessoal', 'coment'],
    'Administrador de evento': ['painel', 'editar', 'freq', 'lanca', 'pessoal', 'coment'],
    'Consulta': ['painel', 'freq'],
    'Professor': ['freq', 'lanca', 'coment'],
    'Empresa': ['freq'],
  }
  for (const [name, ceiling] of Object.entries(CEILING)) {
    const rows = await card(name).locator('li').evaluateAll(items => items.map(item => ({
      column: item.dataset.column,
      switches: item.querySelectorAll('[role=switch]').length,
      locked: item.querySelector('.adm-perm-locked')?.textContent ?? null,
      lockIcon: item.querySelectorAll('.adm-perm-locked svg').length,
      fixed: item.querySelector('.adm-perm-fixed')?.textContent ?? null,
    })))
    assert.equal(rows.length, 9, name)
    assert.deepEqual(rows.filter(item => item.switches === 1).map(item => item.column), ceiling, name)
    const nameOnly = ['Consulta', 'Professor', 'Empresa'].includes(name) ? ['pessoal'] : []
    assert.deepEqual(rows.filter(item => item.fixed === 'Só o nome').map(item => item.column), nameOnly, name)
    for (const item of rows.filter(entry => !entry.switches && !nameOnly.includes(entry.column))) {
      assert.deepEqual([item.locked, item.lockIcon], ['Fora do teto', 1], `${name} ${item.column}`)
    }
    assert.equal(await count(name), `${ceiling.length}/${ceiling.length}`)
    assert.equal(await card(name).getByRole('button', { name: 'Restaurar padrão' }).count(), 1)
  }
  await card('Administrador de evento').getByText('um evento por concessão · 2 pessoas').waitFor()
  await card('Consulta').getByText('plataforma, só leitura · 0 pessoas').waitFor()
  await card('Administrador delegado').getByText('plataforma · 1 pessoa', { exact: true }).waitFor()
  await matrix.getByText('tem tudo e não é editável.').waitFor()
  await matrix.getByText('Regra:').waitFor()
  await matrix.getByText('Prioridade:').waitFor()
  assert.equal(await matrix.getByRole('table').count(), 0)
  console.log('PASS: mestre vê cinco cartões, interruptores só no teto e cadeado no resto')

  // ── Desligar e ligar, com a cascata ─────────────────────────────────
  const lastPut = async total => {
    await page.waitForFunction(total => window.fixtureRequests.filter(item => item.method === 'PUT').length === total, total)
    return (await puts()).at(-1)
  }
  const pressed = (power, role) => toggle(power, role).getAttribute('aria-pressed')
  const EVENT = 'Administrador de evento'
  await toggle('Ver o painel', EVENT).click()
  assert.deepEqual(await lastPut(1), { method: 'PUT', path: '/roles/permissions/admin_evento', body: { off: ['painel', 'editar'] } })
  assert.equal(await pressed('Ver o painel', EVENT), 'false')
  assert.equal(await pressed('Criar e editar cursos, trilhas e eventos', EVENT), 'false')
  assert.equal(await count(EVENT), '4/6')
  await toggle('Criar e editar cursos, trilhas e eventos', EVENT).click()
  assert.deepEqual((await lastPut(2)).body, { off: [] })
  assert.equal(await pressed('Ver o painel', EVENT), 'true')
  await toggle('Ver frequência e progresso', 'Professor').click()
  assert.deepEqual((await lastPut(3)).body, { off: ['freq', 'lanca'] })
  await toggle('Lançar frequência', 'Professor').click()
  assert.deepEqual((await lastPut(4)).body, { off: [] })
  await toggle('Comentários dos cursos', 'Professor').click()
  await lastPut(5)
  await toggle('Lançar frequência', 'Professor').click()
  // A lista é a completa: o que já estava desligado continua no pedido.
  assert.deepEqual((await lastPut(6)).body, { off: ['lanca', 'coment'] })
  await card('Professor').getByRole('button', { name: 'Restaurar padrão' }).click()
  assert.deepEqual(await lastPut(7), { method: 'PUT', path: '/roles/permissions/professor', body: { off: [] } })
  assert.equal(await count('Professor'), '3/3')
  // Teclado.
  await toggle('Ver o painel', 'Consulta').focus()
  await page.keyboard.press('Space')
  assert.deepEqual((await lastPut(8)).body, { off: ['painel'] })
  assert.deepEqual(await forbidden(), [])
  console.log('PASS: cada interruptor envia a lista completa com a cascata; Restaurar padrão envia off: []')

  // ── Larguras ────────────────────────────────────────────────────────
  const columns = () => matrix.getByRole('article').evaluateAll(nodes => new Set(nodes.map(node => Math.round(node.getBoundingClientRect().left))).size)
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  // Nada de um cartão passa da borda dele.
  const spills = () => matrix.getByRole('article').evaluateAll(nodes => nodes.flatMap(node => {
    const box = node.getBoundingClientRect()
    return [...node.querySelectorAll('*')].filter(child => child.getBoundingClientRect().right > box.right + 0.5).map(child => child.textContent)
  }))
  for (const [width, expected] of [[1280, 3], [1024, 2], [1023, 1], [500, 1]]) {
    await page.setViewportSize({ width, height: 900 })
    assert.equal(await columns(), expected, `colunas em ${width}`)
    assert.ok(await overflow() <= 0, `rolagem lateral em ${width}`)
    assert.deepEqual(await spills(), [], `cartão em ${width}`)
    if (shots) await matrix.screenshot({ path: `${shots}/mestre-${width}.png` })
  }
  console.log('PASS: cartões em 3, 2 e 1 coluna em 1280, 1024 e 500 px, sem rolagem lateral')
  await page.setViewportSize({ width: 1280, height: 900 })

  // ── Recusa da API ───────────────────────────────────────────────────
  await open('role=master&refuse=perm')
  await card(EVENT).waitFor()
  await toggle('Ver o painel', EVENT).click()
  await card(EVENT).getByRole('alert').filter({ hasText: 'Ligue primeiro «Ver o painel».' }).waitFor()
  assert.equal(await pressed('Ver o painel', EVENT), 'true')
  assert.equal(await pressed('Criar e editar cursos, trilhas e eventos', EVENT), 'true')
  assert.equal(await count(EVENT), '6/6')
  assert.equal((await puts()).length, 1)
  console.log('PASS: recusa da API devolve o cartão ao estado anterior e mostra a mensagem')

  // ── Delegado: só a tabela ───────────────────────────────────────────
  await open('role=delegate')
  await matrix.getByRole('table').waitFor()
  assert.equal(await matrix.getByRole('switch').count(), 0)
  assert.equal(await matrix.getByRole('button').count(), 0)
  assert.equal(await matrix.getByRole('article').count(), 0)
  assert.equal(await matrix.getByRole('row').count(), 7)
  assert.equal((await matrix.getByRole('row').nth(1).locator('th').textContent()).startsWith('Administrador mestre'), true)
  assert.equal(await matrix.getByRole('columnheader').count(), 10)
  assert.deepEqual(await matrix.getByRole('row').nth(2).locator('td').allTextContents(),
    ['Sim', 'Sim', 'Não', 'Menos contas protegidas', 'Sim', 'Sim', 'Sim', 'Moderar', 'Não'])
  assert.equal(await matrix.locator('.adm-perm-personal').count(), 7)
  await matrix.getByText('Poderes de fábrica de cada cargo (o teto).').waitFor()
  assert.equal((await puts()).length, 0)
  assert.deepEqual(await forbidden(), [])
  for (const width of [1280, 1024, 500]) {
    await page.setViewportSize({ width, height: 900 })
    assert.ok(await overflow() <= 0, `rolagem lateral em ${width}`)
    const wrap = await matrix.locator('.adm-table-wrap').evaluate(node => ({ scroll: node.scrollWidth, client: node.clientWidth, x: getComputedStyle(node).overflowX }))
    assert.equal(wrap.x, 'auto')
    if (width === 500) assert.ok(wrap.scroll > wrap.client, 'a tabela rola dentro da caixa')
    if (shots) await matrix.screenshot({ path: `${shots}/delegado-${width}.png` })
  }
  console.log('PASS: delegado vê a tabela, sem interruptor nem botão; no celular ela rola dentro da caixa')
  await page.setViewportSize({ width: 1280, height: 900 })

  // ── Os demais não veem a matriz nem a pedem ─────────────────────────
  await open('role=eventAdmin')
  await page.getByText('Logins bem-sucedidos', { exact: true }).waitFor()
  assert.equal(await matrix.count(), 0)
  assert.equal(await page.getByRole('heading', { name: 'O que cada cargo pode' }).count(), 0)
  assert.equal((await page.evaluate(() => window.fixtureRequests)).some(item => item.path.startsWith('/roles/permissions')), false)
  console.log('PASS: administrador de evento não vê a matriz nem a pede')

  // ── Erro de carga ───────────────────────────────────────────────────
  await page.addInitScript(() => {
    let real
    // O fixture troca `window.fetch`; este embrulho fica por cima e recusa só a matriz.
    Object.defineProperty(window, 'fetch', {
      get: () => (resource, options) => String(resource).includes('/roles/permissions')
        ? Promise.resolve(Response.json({ detail: 'Acesso administrativo obrigatório.' }, { status: 403 }))
        : real(resource, options),
      set: value => { real = value },
    })
  })
  await open('role=delegate')
  await matrix.getByRole('alert').filter({ hasText: 'Acesso administrativo obrigatório.' }).waitFor()
  await matrix.getByRole('heading', { name: 'O que cada cargo pode' }).waitFor()
  await page.getByText('Logins bem-sucedidos', { exact: true }).waitFor()
  console.log('PASS: 403 na carga mostra a mensagem, sem tela vazia')

  assert.deepEqual(errors, [])
  assert.deepEqual(unexpectedRequests, [])
} finally {
  await browser.close()
}
