// Casca do modo admin no navegador: barra, menus, sair, cantinho e larguras. Usa a fixture admin-roles
// (API fictícia); não acessa serviços externos.
// Uso: node tests/frontend/adminHeader.browser.mjs <playwright-core/index.mjs> <url do Vite>
import assert from 'node:assert/strict'
import process from 'node:process'
import { pathToFileURL } from 'node:url'

const { chromium } = await import(pathToFileURL(process.argv[2]).href)
// Com a barra de rolagem à mostra, como no computador: ela muda a largura útil.
const browser = await chromium.launch({ channel: 'msedge', headless: true, ignoreDefaultArgs: ['--hide-scrollbars'] })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  const errors = []
  const unexpectedRequests = []
  page.on('pageerror', error => errors.push(error.message))
  await page.route('**/*', async route => {
    const url = new URL(route.request().url())
    if (url.hostname === '127.0.0.1' || url.hostname === 'localhost' || url.protocol === 'data:') await route.continue()
    else { unexpectedRequests.push(url.origin); await route.abort() }
  })

  const dock = page.getByRole('region', { name: 'Modo administrador' })
  const header = page.locator('.adm-header')
  const toggle = page.locator('.adm-corner-toggle')
  // Pela classe: fechado, o botão redondo também se chama "Visão do aluno".
  const studentView = page.locator('.adm-corner .adm-btn')
  const rect = locator => locator.evaluate(node => {
    const box = node.getBoundingClientRect()
    return { x: box.x, y: box.y, width: box.width, height: box.height, right: box.right, bottom: box.bottom }
  })
  const near = (actual, expected, message) => assert.ok(Math.abs(actual - expected) <= 0.6, `${message}: ${actual} ≠ ${expected}`)
  const focused = locator => locator.evaluate(node => node === document.activeElement)
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  const openDashboard = async query => {
    await page.goto(`${process.argv[3]}/tests/frontend/fixtures/admin-roles.html?${query}`, { waitUntil: 'domcontentloaded' })
    await dock.getByRole('button', { name: 'Painel admin' }).waitFor({ timeout: 8000 })
    await page.evaluate(() => document.fonts.ready)
  }
  const enterPanel = async () => {
    await dock.getByRole('button', { name: 'Painel admin' }).click()
    await header.waitFor({ timeout: 8000 })
    await page.waitForFunction(() => window.fixtureRequests.some(item => item.path === '/attendance/modules'))
  }
  const openGroup = label => page.getByRole('button', { name: label, exact: true }).click()
  const openTab = async (group, tab) => {
    await openGroup(group)
    await page.locator('.adm-menu-item', { hasText: tab }).click()
    await page.getByRole('heading', { level: 1, name: tab, exact: true }).waitFor()
  }
  const TABS = [
    ['Pessoas', 'Alunos'], ['Pessoas', 'Turmas e matrículas'], ['Pessoas', 'Eventos'], ['Pessoas', 'Frequência'],
    ['Conteúdo', 'Cursos'], ['Conteúdo', 'Trilhas'], ['Acompanhamento', 'Acessos e perfis'],
    ['Automação', 'Regras automáticas'],
  ]

  // ── Cada cargo só com as abas dele ──────────────────────────────────
  const BY_ROLE = {
    master: ['Pessoas', 'Conteúdo', 'Acompanhamento', 'Automação'],
    delegate: ['Pessoas', 'Conteúdo', 'Acompanhamento', 'Automação'],
    eventAdmin: ['Pessoas', 'Conteúdo', 'Acompanhamento'],
    viewer: ['Pessoas', 'Conteúdo'],
  }
  for (const [role, groups] of Object.entries(BY_ROLE)) {
    await openDashboard(`role=${role}`)
    await enterPanel()
    await page.getByRole('heading', { level: 1, name: 'Início', exact: true }).waitFor()
    assert.deepEqual(await page.locator('.adm-nav-btn').allTextContents(), ['Início', ...groups.map(group => `${group}▾`)], role)
    // Trilhas não é de quem só administra um evento.
    const expected = TABS.filter(([group, tab]) => groups.includes(group) && !(role === 'eventAdmin' && tab === 'Trilhas')).map(([, tab]) => tab)
    assert.deepEqual(await page.locator('.adm-menu-item').allTextContents(), expected, role)
  }
  console.log('PASS: mestre, delegado, administrador de evento e consulta só com as abas do cargo')

  // ── Largura igual à do aluno, barra baixa, logo e cantinho ──────────
  for (const width of [1920, 1280, 500]) {
    await page.setViewportSize({ width, height: 800 })
    await openDashboard('role=master')
    const student = await rect(page.locator('.lms-nav'))
    const exitDrawing = await page.locator('.lms-nav-logout svg').innerHTML()
    await enterPanel()
    const admin = await rect(header)
    near(admin.x, student.x, `${width}: posição do cabeçalho`)
    near(admin.width, student.width, `${width}: largura do cabeçalho`)
    near(admin.y, student.y, `${width}: altura na tela`)
    near((await rect(toggle)).right, admin.right, `${width}: borda direita do botão redondo`)
    await toggle.click()
    near((await rect(toggle)).right, admin.right, `${width}: botão redondo aberto`)
    const open = await rect(page.locator('.adm-corner'))
    assert.ok(open.x >= 0 && open.right <= await page.evaluate(() => document.documentElement.clientWidth), `${width}: cantinho na tela`)
    await page.keyboard.press('Escape')
    assert.equal(await page.locator('.adm-logout svg').innerHTML(), exitDrawing)
    assert.deepEqual(await page.locator('.adm-logout').evaluate(node => {
      const icon = node.querySelector('svg').getBoundingClientRect()
      return [node.offsetWidth, node.offsetHeight, icon.width, icon.height, getComputedStyle(node).borderTopWidth]
    }), [42, 42, 24, 24, '0px'])
    if (width === 1280) assert.equal(admin.height, 72)
  }
  console.log('PASS: cabeçalho na mesma largura e posição do aluno e cantinho no fim dele (1920, 1280, 500)')

  await page.setViewportSize({ width: 1280, height: 800 })
  const drawn = await page.locator('.adm-logo').evaluate(async image => {
    await image.decode()
    const box = image.getBoundingClientRect()
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(box.width)
    canvas.height = Math.round(box.height)
    const context = canvas.getContext('2d')
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    const { data } = context.getImageData(0, 0, canvas.width, canvas.height)
    const rows = []
    for (let y = 0; y < canvas.height; y += 1) {
      for (let x = 0; x < canvas.width; x += 1) {
        if (data[(y * canvas.width + x) * 4 + 3] > 40) { rows.push(y); break }
      }
    }
    return { source: image.getAttribute('src'), height: rows.at(-1) - rows[0] + 1 }
  })
  assert.equal(drawn.source, '/logo-iaclube_menos.svg')
  assert.ok(drawn.height >= 46 && drawn.height <= 50, `desenho da logo: ${drawn.height}`)
  assert.ok(await page.evaluate(() => [...document.fonts].some(font => font.family.includes('Ubuntu') && font.status === 'loaded')))
  console.log(`PASS: logo com o desenho em ${drawn.height} px e Ubuntu carregada do build`)

  // ── Menus ───────────────────────────────────────────────────────────
  for (const width of [1280, 500, 375]) {
    await page.setViewportSize({ width, height: 800 })
    await page.evaluate(() => scrollTo(0, 0))
    for (const group of ['Pessoas', 'Conteúdo', 'Acompanhamento', 'Automação']) {
      await openGroup(group)
      const button = await rect(page.getByRole('button', { name: group, exact: true }))
      const menu = page.locator('.adm-menu:not([hidden])')
      assert.equal(await menu.count(), 1)
      const box = await rect(menu)
      const align = await menu.locator('.adm-menu-item').first().evaluate(node => getComputedStyle(node).textAlign)
      if (width > 900) {
        near(box.right, button.right, `${group}: menu encostado à direita`)
        assert.equal(align, 'right')
      } else {
        near(box.x, button.x, `${group}: menu encostado à esquerda`)
        assert.equal(align, 'left')
      }
      assert.ok(box.x >= 0 && box.right <= width, `${width} ${group}: menu na tela`)
      assert.equal(await overflow(), 0, `${width} ${group}: sem rolagem horizontal com o menu aberto`)
      await page.keyboard.press('Escape')
      assert.equal(await menu.count(), 0)
      assert.ok(await focused(page.getByRole('button', { name: group, exact: true })), 'Esc devolve o foco ao grupo')
    }
  }
  await page.setViewportSize({ width: 1280, height: 800 })
  await openGroup('Pessoas')
  await openGroup('Conteúdo')
  assert.deepEqual(await page.locator('.adm-menu:not([hidden]) .adm-menu-item').allTextContents(), ['Cursos', 'Trilhas'])
  // No canto do título: o meio dele fica embaixo do menu aberto.
  await page.getByRole('heading', { level: 1 }).click({ position: { x: 5, y: 5 } })
  assert.equal(await page.locator('.adm-menu:not([hidden])').count(), 0)
  console.log('PASS: menus à direita no computador e à esquerda até 900 px, na tela, com Esc e clique fora')

  // ── Oito abas, sem rolagem horizontal mesmo com textos longos ───────
  for (const width of [1280, 500]) {
    await page.setViewportSize({ width, height: 800 })
    await openDashboard('role=master&long=1')
    await enterPanel()
    for (const [group, tab] of TABS) {
      await openTab(group, tab)
      assert.equal(await page.locator('.adm-nav-btn.is-active').textContent(), `${group}▾`)
      assert.equal(await page.locator('.adm-menu-item[aria-current="page"]').textContent(), tab)
      await page.waitForTimeout(200)
      await page.evaluate(() => document.querySelectorAll('.adm details').forEach(node => { node.open = true }))
      assert.equal(await overflow(), 0, `${width} ${tab}: rolagem horizontal`)
      const box = await rect(header)
      for (const control of await page.locator('.adm-header > img, .adm-nav-btn, .adm-logout').all()) {
        const item = await rect(control)
        assert.ok(item.x >= box.x && item.right <= box.right && item.y >= box.y - 0.5 && item.bottom <= box.bottom + 0.5, `${width} ${tab}: item fora da barra`)
      }
    }
  }
  console.log('PASS: as oito abas abrem pelo menu, sem rolagem horizontal em 1280 e 500 px')

  // ── Cantinho: abrir, fechar e voltar ────────────────────────────────
  await page.setViewportSize({ width: 1280, height: 800 })
  await openDashboard('role=master')
  await enterPanel()
  await page.mouse.move(0, 0)
  const opacity = () => page.locator('.adm-corner').evaluate(node => getComputedStyle(node).opacity)
  assert.equal(await opacity(), '0.5')
  assert.equal(await toggle.getAttribute('aria-label'), 'Visão do aluno')
  const closed = await rect(toggle)
  assert.deepEqual([closed.width, closed.height], [44, 44])
  near(800 - (await rect(page.locator('.adm-corner'))).bottom, 14, 'cantinho a 14 px do pé')
  for (const close of ['Esc', 'clique fora', '×']) {
    await toggle.click()
    await studentView.waitFor()
    assert.equal((await studentView.textContent()).trim(), 'Visão do aluno')
    assert.equal(await toggle.getAttribute('aria-label'), 'Fechar')
    assert.equal(await toggle.getAttribute('aria-expanded'), 'true')
    assert.ok((await rect(studentView)).right <= closed.x, 'o botão abre à esquerda')
    assert.deepEqual(await rect(toggle), closed, 'o botão redondo não sai do lugar')
    if (close === 'Esc') await page.keyboard.press('Escape')
    else if (close === '×') await toggle.click()
    else await page.getByRole('heading', { level: 1 }).click()
    await studentView.waitFor({ state: 'detached' })
    assert.ok(await focused(toggle), `${close}: foco no botão redondo`)
  }
  await toggle.click()
  await openTab('Conteúdo', 'Cursos')
  const field = page.locator('.adm-course-search')
  await field.click()
  assert.ok(await focused(field), 'clique num campo não perde o foco')
  assert.equal(await studentView.count(), 0)
  await toggle.click()
  await studentView.click()
  await dock.getByRole('button', { name: 'Painel admin' }).waitFor()
  assert.equal(await header.count(), 0)
  assert.equal(await page.evaluate(() => localStorage.getItem('accessToken')), 'tok')
  console.log('PASS: cantinho abre, fecha com Esc, clique fora e ×, e volta ao aluno sem deslogar')

  // ── Sair ────────────────────────────────────────────────────────────
  await enterPanel()
  await page.getByRole('button', { name: 'Sair', exact: true }).click()
  await header.waitFor({ state: 'detached' })
  assert.ok(await page.evaluate(() => window.fixtureRequests.some(item => item.method === 'POST' && item.path === '/auth/logout')))
  assert.deepEqual(await page.evaluate(() => [localStorage.getItem('loggedStudent'), localStorage.getItem('accessToken')]), [null, null])
  console.log('PASS: Sair encerra a sessão')

  assert.deepEqual(errors, [])
  assert.deepEqual(unexpectedRequests, [])
} finally {
  await browser.close()
}
