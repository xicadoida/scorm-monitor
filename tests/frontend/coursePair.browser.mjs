// Executar com Vite local e playwright-core:
//   node coursePair.browser.mjs <playwright index.mjs> <origem do Vite> [pasta para capturas de tela]
// Usa a fixture course-detail com `?pares=1` (API fictícia); não acessa serviços externos.
// Par Essentials e Hands On: um item na lista da trilha e as duas versões lado a lado no pop-up.
import assert from 'node:assert/strict'
import process from 'node:process'
import { pathToFileURL } from 'node:url'

const { chromium } = await import(pathToFileURL(process.argv[2]).href)
const screenshots = process.argv[4]
const browser = await chromium.launch({ channel: 'msedge', headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.route('**/*', async route => {
    const url = new URL(route.request().url())
    if (url.hostname === '127.0.0.1' || url.hostname === 'localhost' || url.protocol === 'data:') await route.continue()
    else await route.abort()
  })
  const list = page.getByRole('list', { name: 'Cursos da trilha' })
  const open = async () => {
    await page.goto('about:blank')
    await page.goto(`${process.argv[3]}/tests/frontend/fixtures/course-detail.html?pares=1`, { waitUntil: 'domcontentloaded' })
    await page.getByRole('button', { name: 'Trilhas', exact: false }).first().click()
    await page.getByRole('button', { name: 'Acessar' }).first().click()
    await list.waitFor({ timeout: 10000 })
    await page.evaluate(() => document.fonts.ready)
  }
  await open()

  const dialog = page.getByRole('dialog')
  const pill = name => page.getByRole('button', { name, exact: true })
  const isClosed = async () => assert.equal(await dialog.count(), 0)
  const focused = () => page.evaluate(() => document.activeElement?.getAttribute('aria-label') || document.activeElement?.textContent)
  const enrollPosts = () => page.evaluate(() => window.fixtureRequests.filter(line => line.startsWith('POST') && line.includes('/enroll/')))
  const playerOpen = () => page.getByRole('button', { name: 'Abrir menu da plataforma' }).waitFor({ timeout: 5000 })
  // O player, ao abrir, inicia a sessão do curso que recebeu (a fixture guarda o `course_id`).
  const openedCourses = async count => {
    await page.waitForFunction(expected => window.fixtureSessions.length >= expected, count, { timeout: 5000 })
    return page.evaluate(() => window.fixtureSessions)
  }

  // Item 1: cinco pares e um curso comum são seis itens, só com o nome-base, na posição do primeiro.
  const names = await list.locator('.track-course-name').allTextContents()
  assert.deepEqual(names, ['Agentes de IA', 'Claude Cowork', 'Curso comum', 'Claude Skills', 'Segurança em MCP', 'Claude For Legal'])
  assert.equal(await list.locator('.track-course').count(), 6)
  assert.doesNotMatch(await list.innerText(), /Essentials|Hands On/)
  if (screenshots) await page.screenshot({ path: `${screenshots}/par-lista-1280.png`, fullPage: true })
  console.log('PASS: 1: lista com 5 pares e 1 curso comum mostra 6 itens, só com o nome-base')

  // Mede o pop-up aberto: cartão, colunas, células, divisória e menor letra.
  const measure = () => page.evaluate(() => {
    const box = element => { const r = element.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width } }
    const card = document.querySelector('.modal-card')
    const sections = [...card.querySelectorAll('.course-detail-version')]
    return {
      card: box(card),
      title: card.querySelector('.course-detail-title').textContent,
      sideScroll: card.scrollWidth > card.clientWidth || document.documentElement.scrollWidth > innerWidth,
      smallest: Math.min(...[...card.querySelectorAll('*')]
        .filter(element => [...element.childNodes].some(child => child.nodeType === 3 && child.textContent.trim()))
        .map(element => parseFloat(getComputedStyle(element).fontSize))),
      columns: sections.map(section => ({
        label: section.getAttribute('aria-label'),
        box: box(section),
        cells: [...section.querySelectorAll('.course-detail-cell')].map(box),
        chips: [...section.querySelectorAll('.course-detail-chip')].map(chip => chip.textContent),
        version: section.querySelector('.course-detail-version-title')?.textContent ?? null,
        progress: section.querySelector('.course-detail-progress').textContent,
        description: section.querySelector('.course-detail-description')?.textContent ?? null,
        chapters: section.querySelectorAll('.course-detail-chapters li').length,
        button: section.querySelector('.course-detail-go').textContent,
        borderLeft: getComputedStyle(section).borderLeftWidth,
        borderTop: getComputedStyle(section).borderTopWidth,
      })),
    }
  })

  // Item 2: as duas versões lado a lado, alinhadas e separadas pela divisória.
  await pill('Agentes de IA').click()
  await dialog.waitFor({ timeout: 3000 })
  assert.equal(await page.getByRole('dialog', { name: 'Agentes de IA' }).count(), 1)
  assert.equal(await focused(), 'Fechar')
  let data = await measure()
  assert.equal(Math.round(data.card.width), 1000)
  assert.deepEqual(data.columns.map(column => column.label), ['Essentials', 'Hands On'])
  assert.deepEqual(data.columns.map(column => column.version), ['Essentials', 'Hands On'])
  assert.deepEqual(data.columns.map(column => column.chips), [['Teórico', '2h'], ['Prático', '3,5h']])
  assert.deepEqual(data.columns.map(column => column.progress), ['Em andamento · 50%', 'Não iniciado'])
  assert.deepEqual(data.columns.map(column => column.chapters), [3, 5])
  assert.deepEqual(data.columns.map(column => column.button), ['Ir para Essentials', 'Ir para Hands On'])
  assert.match(data.columns[0].description, /O conceito de Agentes de IA/)
  assert.match(data.columns[1].description, /A prática de Agentes de IA/)
  const [left, right] = data.columns
  assert.ok(left.box.right <= right.box.left + 0.5, 'as colunas não estão lado a lado')
  assert.deepEqual([left.borderLeft, right.borderLeft], ['0px', '2px'])
  // Cada linha começa e termina na mesma altura nas duas colunas, apesar dos textos de tamanhos diferentes.
  assert.equal(left.cells.length, 4)
  for (let row = 0; row < 4; row++) {
    assert.ok(Math.abs(left.cells[row].top - right.cells[row].top) < 0.5, `linha ${row}: topo`)
  }
  for (let row = 0; row < 3; row++) {
    assert.ok(Math.abs(left.cells[row].bottom - right.cells[row].bottom) < 0.5, `linha ${row}: base`)
  }
  const goBoxes = await dialog.locator('.course-detail-go').evaluateAll(buttons => buttons.map(button => button.getBoundingClientRect().top))
  assert.ok(Math.abs(goBoxes[0] - goBoxes[1]) < 0.5, 'os botões não estão na mesma altura')
  if (screenshots) await page.screenshot({ path: `${screenshots}/par-popup-1280.png` })
  console.log('PASS: 2: pop-up do par com Essentials e Hands On lado a lado, linhas alinhadas e divisória')

  // Item 4: Tab percorre o X e os botões das duas colunas, sem sair do pop-up; Esc fecha.
  const order = []
  for (let step = 0; step < 3; step++) {
    await page.keyboard.press('Tab')
    order.push(await focused())
    assert.equal(await page.evaluate(() => Boolean(document.activeElement?.closest('[role="dialog"]'))), true)
  }
  assert.deepEqual(order, ['Ir para Essentials', 'Ir para Hands On', 'Fechar'])
  await page.keyboard.press('Tab')
  const outline = await dialog.locator('.course-detail-go').first().evaluate(button => {
    const style = getComputedStyle(button)
    return `${style.outlineStyle} ${style.outlineWidth}`
  })
  assert.equal(outline, 'solid 3px')
  await page.keyboard.press('Escape')
  await isClosed()
  assert.equal(await focused(), 'Agentes de IA')
  console.log('PASS: 4: Tab percorre as duas colunas com foco visível; Esc fecha e devolve o foco à pílula')

  // Par com a Hands On concluída e a Essentials sem matrícula.
  await pill('Claude Cowork').click()
  data = await measure()
  assert.deepEqual(data.columns.map(column => column.progress), ['Não iniciado', 'Concluído'])
  await page.keyboard.press('Escape')
  console.log('PASS: 2: progresso de cada versão (em andamento com percentual, concluído, não iniciado)')

  // Item 3: curso comum abre o mesmo padrão com uma coluna só.
  await pill('Curso comum').click()
  data = await measure()
  assert.equal(Math.round(data.card.width), 674)
  assert.equal(data.title, 'Curso comum')
  assert.equal(data.columns.length, 1)
  assert.equal(data.columns[0].version, null)
  assert.equal(data.columns[0].button, 'Ir para o curso')
  assert.equal(data.columns[0].borderLeft, '0px')
  assert.ok(data.columns[0].box.width > data.card.width - 80, 'a coluna única não ocupa o cartão')
  if (screenshots) await page.screenshot({ path: `${screenshots}/par-comum-1280.png` })
  await page.keyboard.press('Escape')
  await isClosed()
  console.log('PASS: 3: curso comum abre o pop-up com uma coluna só, sem coluna vazia')

  // Item 4: larguras. Lado a lado em 1280 e 1024; empilhado em 700 e 500.
  for (const width of [1280, 1024, 701, 700, 500]) {
    await page.setViewportSize({ width, height: 800 })
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `lista em ${width}px`)
    await pill('Agentes de IA').click()
    data = await measure()
    const [first, second] = data.columns
    assert.ok(data.card.left >= 0 && data.card.right <= width && data.card.top >= 0 && data.card.bottom <= 800, `${width}`)
    assert.equal(data.sideScroll, false, `${width}`)
    assert.ok(data.smallest >= 15, `letra de ${data.smallest}px em ${width}px`)
    if (width > 700) {
      assert.ok(first.box.right <= second.box.left + 0.5 && Math.abs(first.box.top - second.box.top) < 0.5, `${width}: lado a lado`)
      assert.deepEqual([second.borderLeft, second.borderTop], ['2px', '0px'], `${width}`)
    } else {
      assert.ok(first.box.bottom <= second.box.top && Math.abs(first.box.left - second.box.left) < 0.5, `${width}: empilhado`)
      assert.deepEqual([second.borderLeft, second.borderTop], ['0px', '2px'], `${width}`)
    }
    // O botão da segunda versão continua alcançável, rolando dentro do pop-up se for preciso.
    await dialog.locator('.course-detail-go').last().scrollIntoViewIfNeeded()
    if (screenshots) await page.screenshot({ path: `${screenshots}/par-popup-${width}.png` })
    await page.keyboard.press('Escape')
    await isClosed()
    if (screenshots && width === 500) await page.screenshot({ path: `${screenshots}/par-lista-500.png`, fullPage: true })
    console.log(`PASS: 4: ${width}px: ${width > 700 ? 'lado a lado' : 'empilhado'}, cartão de ${Math.round(data.card.width)}px, menor letra ${data.smallest}px`)
  }
  await page.setViewportSize({ width: 1280, height: 800 })

  // Item 2: cada botão age sobre o curso da sua versão. Hands On sem matrícula: inscreve P1H.
  await pill('Agentes de IA').click()
  await page.evaluate(() => { window.enrollGate = new Promise(resolve => { window.releaseEnroll = resolve }) })
  const buttons = dialog.locator('.course-detail-go')
  await buttons.nth(1).click()
  assert.deepEqual(await buttons.allTextContents(), ['Ir para Essentials', 'Inscrevendo…'])
  assert.deepEqual([await buttons.nth(0).isDisabled(), await buttons.nth(1).isDisabled()], [false, true])
  await page.evaluate(() => window.releaseEnroll())
  await playerOpen()
  assert.deepEqual(await enrollPosts(), ['POST /students/S1/enroll/P1H'])
  assert.deepEqual(await openedCourses(1), ['P1H'])
  console.log('PASS: 2: "Ir para Hands On" inscreve e abre a Hands On (um POST, só dela)')

  // Essentials com matrícula: abre sem POST. Voltar do player reabre a trilha sem pop-up.
  await page.goBack()
  await list.waitFor({ timeout: 5000 })
  await isClosed()
  await pill('Agentes de IA').click()
  await dialog.getByRole('button', { name: 'Ir para Essentials' }).click()
  await playerOpen()
  assert.deepEqual(await enrollPosts(), ['POST /students/S1/enroll/P1H'])
  assert.deepEqual(await openedCourses(2), ['P1H', 'P1E'])
  console.log('PASS: 2: "Ir para Essentials" abre a Essentials, sem novo POST')

  // Recusa na inscrição: a mensagem aparece só na coluna da versão pedida.
  await page.goBack()
  await list.waitFor({ timeout: 5000 })
  await pill('Claude Skills').click()
  await page.evaluate(() => { window.enrollGate = undefined; window.failEnroll = true })
  await dialog.getByRole('button', { name: 'Ir para Essentials' }).click()
  await dialog.getByRole('alert').waitFor({ timeout: 3000 })
  assert.equal(await dialog.getByRole('region', { name: 'Essentials' }).getByRole('alert').textContent(), 'Inscrição recusada no teste.')
  assert.equal(await dialog.getByRole('region', { name: 'Hands On' }).getByRole('alert').count(), 0)
  assert.equal((await enrollPosts()).at(-1), 'POST /students/S1/enroll/P3E')
  console.log('PASS: 2: a recusa aparece só na coluna da versão pedida, e o pop-up fica aberto')

  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
