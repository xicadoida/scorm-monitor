// Executar com Vite local e playwright-core:
//   node restrictedCards.browser.mjs <playwright index.mjs> <origem do Vite> [pasta para capturas de tela]
// Usa a fixture course-detail com `?vitrine=` (APIs fictícias); não acessa serviços externos.
import assert from 'node:assert/strict'
import process from 'node:process'
import { pathToFileURL } from 'node:url'

const { chromium } = await import(pathToFileURL(process.argv[2]).href)
const screenshots = process.argv[4]
const browser = await chromium.launch({ channel: 'msedge', headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.route('**/*', async route => {
    const url = new URL(route.request().url())
    if (url.hostname === '127.0.0.1' || url.hostname === 'localhost' || url.protocol === 'data:') await route.continue()
    else await route.abort()
  })
  const open = async showcase => {
    await page.goto(`${process.argv[3]}/tests/frontend/fixtures/course-detail.html?vitrine=${showcase}`, { waitUntil: 'domcontentloaded' })
    await page.locator('.lms-nav').waitFor({ timeout: 10000 })
  }
  const tab = async name => {
    await page.locator('.lms-nav').getByRole('button', { name, exact: true }).click()
    await page.locator('.catalog-card').first().waitFor()
    await page.evaluate(() => document.fonts.ready)
  }
  const cardOf = title => page.locator('.catalog-card').filter({ has: page.getByRole('heading', { name: title, exact: false }) })
  const sizes = () => page.locator('.catalog-card').evaluateAll(cards => Object.fromEntries(cards.map(card => {
    const box = card.getBoundingClientRect()
    return [card.querySelector('h3').textContent, `${Math.round(box.width)}x${Math.round(box.height)}`]
  })))
  const requests = () => page.evaluate(() => window.fixtureRequests.length)
  const settle = () => page.waitForTimeout(400)

  // Etiqueta dentro da capa, sem cobrir insígnia nem ponto do caminho; nenhum texto abaixo de 15px.
  const layout = () => page.locator('.catalog-card:has(.catalog-restricted)').evaluateAll(cards => cards.flatMap(card => {
    const problems = []
    const name = card.querySelector('h3').textContent
    const badge = card.querySelector('.catalog-restricted').getBoundingClientRect()
    const cover = card.querySelector('.catalog-cover').getBoundingClientRect()
    if (badge.left < cover.left || badge.right > cover.right || badge.top < cover.top || badge.bottom > cover.bottom) problems.push(`${name}: etiqueta fora da capa`)
    for (const other of card.querySelectorAll('.catalog-label, .catalog-count, .catalog-path-dot, .catalog-path-line')) {
      const box = other.getBoundingClientRect()
      if (badge.left < box.right && badge.right > box.left && badge.top < box.bottom && badge.bottom > box.top) problems.push(`${name}: etiqueta cobre ${other.className}`)
    }
    for (const node of card.querySelectorAll('*')) {
      const hasText = [...node.childNodes].some(child => child.nodeType === 3 && child.textContent.trim())
      if (hasText && parseFloat(getComputedStyle(node).fontSize) < 15) problems.push(`${name}: texto abaixo de 15px`)
    }
    const button = card.querySelector('.catalog-button').getBoundingClientRect()
    const box = card.getBoundingClientRect()
    if (button.right > box.right || button.left < box.left || button.height > 45) problems.push(`${name}: botão quebrado ou fora do cartão`)
    return problems
  }))

  // 1 e 2: cadeado, etiqueta, botão; mesmo tamanho do cartão aberto; sem rolagem horizontal.
  for (const width of [1280, 1101, 1024, 561, 500]) {
    await page.setViewportSize({ width, height: 900 })
    for (const [name, restricted, total] of [['Cursos', 3, 4], ['Trilhas', 2, 3]]) {
      await open(0)
      await tab(name)
      const before = await sizes()
      assert.equal(await page.locator('.catalog-restricted').count(), 0, 'cadeado com tudo aberto')
      await open(1)
      await tab(name)
      assert.equal(await page.locator('.catalog-card').count(), total)
      assert.equal(await page.locator('.catalog-restricted').count(), restricted)
      assert.equal(await page.locator('.catalog-restricted svg[aria-hidden="true"]').count(), restricted)
      const buttons = page.locator('.catalog-card').getByRole('button', { name: 'Acesso restrito' })
      assert.equal(await buttons.count(), restricted)
      for (const button of await buttons.all()) assert.equal(await button.isDisabled(), true)
      assert.deepEqual(await sizes(), before, `${name} em ${width}px mudou de tamanho`)
      assert.deepEqual(await layout(), [], `${name} em ${width}px`)
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      assert.ok(overflow <= 0, `rolagem horizontal de ${overflow}px em ${width}px`)
      if (screenshots) await page.screenshot({ path: `${screenshots}/vitrine-${name.toLowerCase()}-${width}.png`, fullPage: true })
    }
    console.log(`PASS: 1/2: ${width}px: cadeado e botão restrito, mesmo tamanho, 15px, sem sobreposição nem rolagem`)
  }
  await page.setViewportSize({ width: 1280, height: 900 })

  // 2 e 3: foco por teclado, sem hover; clique, Enter e espaço não fazem nada.
  const tabTo = async locator => {
    for (let i = 0; i < 60; i += 1) {
      await page.keyboard.press('Tab')
      if (await locator.evaluate(node => node === document.activeElement)) return
    }
    assert.fail('o Tab não chegou ao elemento')
  }
  const style = locator => locator.evaluate(node => {
    const computed = getComputedStyle(node)
    return `${computed.outlineStyle} ${computed.outlineWidth} ${computed.outlineColor} ${computed.outlineOffset}`
  })
  const inert = async (button, label) => {
    await settle()
    const [count, url, history] = [await requests(), page.url(), await page.evaluate(() => window.history.length)]
    await button.click({ force: true })
    await button.press('Enter')
    await button.press(' ')
    await settle()
    assert.equal(await requests(), count, `${label}: fez requisição`)
    assert.equal(page.url(), url, `${label}: mudou o endereço`)
    assert.equal(await page.evaluate(() => window.history.length), history, `${label}: navegou`)
    assert.equal(await page.locator('iframe').count(), 0, `${label}: abriu o player`)
  }

  await open(1)
  await tab('Cursos')
  for (const title of ['Curso pago', 'Curso matriculado e fechado']) {
    const button = cardOf(title).getByRole('button', { name: 'Acesso restrito' })
    await inert(button, title)
    assert.equal(await page.locator('.catalog-card').count(), 4, `${title}: saiu do catálogo`)
    const rest = await button.evaluate(node => getComputedStyle(node).backgroundColor)
    await button.hover({ force: true })
    assert.equal(await button.evaluate(node => getComputedStyle(node).backgroundColor), rest, 'escureceu com o mouse')
  }
  await open(1)
  await tab('Cursos')
  const first = page.locator('.catalog-card').getByRole('button', { name: 'Acesso restrito' }).first()
  await tabTo(first)
  assert.equal(await style(first), 'solid 3px rgb(246, 193, 73) 2px')
  if (screenshots) await page.screenshot({ path: `${screenshots}/vitrine-foco.png` })
  console.log('PASS: 2/3: foco amarelo; clique, Enter e espaço no curso restrito não navegam nem chamam a API')

  await tab('Trilhas')
  const trackButton = cardOf('Trilha 2 de teste').getByRole('button', { name: 'Acesso restrito' })
  await inert(trackButton, 'trilha fechada')
  assert.equal(await page.locator('.catalog-card').count(), 3, 'a tela da trilha abriu')
  console.log('PASS: 3: botão da trilha restrita não abre a trilha nem chama a API')

  // Ficha da trilha aberta e pop-up do curso restrito.
  await cardOf('Trilha 1 de teste').getByRole('button', { name: 'Acessar' }).click()
  await page.locator('.track-course').first().waitFor()
  const sheetButtons = page.locator('.track-course .track-button[aria-disabled="true"]')
  assert.equal(await sheetButtons.count(), 2)
  assert.equal(await page.locator('.track-course .track-button').filter({ hasText: /^Acessar$/ }).count(), 1)
  await inert(sheetButtons.first(), 'ficha da trilha')
  assert.equal(await page.getByRole('dialog').count(), 0, 'o botão restrito abriu o pop-up')
  await page.locator('.track-course-name').filter({ hasText: 'Curso novo' }).click()
  const dialog = page.getByRole('dialog')
  const go = dialog.getByRole('button', { name: 'Acesso restrito' })
  assert.equal(await go.isDisabled(), true)
  assert.equal(await dialog.getByRole('button', { name: 'Ir para o curso' }).count(), 0)
  await inert(go, 'pop-up do curso')
  assert.equal(await dialog.count(), 1)
  if (screenshots) await page.screenshot({ path: `${screenshots}/vitrine-popup.png` })
  console.log('PASS: 3: ficha e pop-up com "Acesso restrito", sem inscrição nem player')

  // Bloco 15 Fase 05: home do IAClube e Minha jornada.
  const openHome = async (extra = '') => {
    // Sem passar por outra página, o mesmo endereço guarda o `history.state` e reabriria a trilha.
    await page.goto('about:blank')
    await page.goto(`${process.argv[3]}/tests/frontend/fixtures/course-detail.html?vitrine=1&home=1${extra}`, { waitUntil: 'domcontentloaded' })
    await page.locator('.home-highlight .home-side--track').waitFor({ timeout: 10000 })
    await page.evaluate(() => document.fonts.ready)
  }
  const openJourney = async () => {
    await page.locator('.lms-nav').getByRole('button', { name: 'Minha jornada', exact: true }).click()
    await page.locator('.journey-panel').waitFor()
  }
  // Contorno inteiro no foco: a opacidade do botão restrito sai.
  const visibleFocus = async (button, label) => {
    await tabTo(button)
    const focus = await button.evaluate(node => [getComputedStyle(node).outlineStyle, getComputedStyle(node).outlineWidth, getComputedStyle(node).opacity])
    assert.deepEqual(focus, ['solid', '3px', '1'], `${label}: foco apagado`)
  }
  // Nenhuma etiqueta de vitrine na capa cobre anel, ponto do caminho ou insígnia, nem sai dela.
  const badges = () => page.locator('.catalog-cover:has(.catalog-restricted), .home-cover:has(.catalog-restricted)').evaluateAll(covers => covers.flatMap(cover => {
    const badge = cover.querySelector('.catalog-restricted').getBoundingClientRect()
    const box = cover.getBoundingClientRect()
    const name = (cover.closest('article')?.querySelector('h3')?.textContent) ?? ''
    const problems = []
    if (badge.left < box.left || badge.right > box.right || badge.top < box.top || badge.bottom > box.bottom) problems.push(`${name}: etiqueta fora da capa`)
    const card = cover.closest('.catalog-card') ?? cover
    for (const other of card.querySelectorAll('.catalog-label, .catalog-count, .catalog-path-dot, .journey-ring')) {
      const o = other.getBoundingClientRect()
      if (badge.left < o.right && badge.right > o.left && badge.top < o.bottom && badge.bottom > o.top) problems.push(`${name}: etiqueta cobre ${other.getAttribute('class')}`)
    }
    return problems
  }))
  const noOverflow = async label => {
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    assert.ok(overflow <= 0, `${label}: rolagem horizontal de ${overflow}px`)
  }

  const homeLocked = () => page.locator('.home-highlight, .home-others').getByRole('button', { name: 'Acesso restrito' })
  await openHome()
  // Destaque, um curso ao lado, a trilha e os três de "Outros cursos" (dois restritos).
  assert.equal(await homeLocked().count(), 5)
  assert.equal(await page.locator('.home-others').getByRole('button', { name: 'Inscrever' }).count(), 1)
  for (const button of await homeLocked().all()) {
    assert.equal(await button.isDisabled(), true)
    await inert(button, 'home')
  }
  assert.equal(await page.locator('.home-highlight').count(), 1, 'saiu da home')
  for (const [index, label] of [[0, 'destaque'], [1, 'lateral'], [3, 'outros cursos']]) {
    await openHome()
    await visibleFocus(homeLocked().nth(index), label)
  }
  for (const width of [1280, 1101, 700, 360]) {
    await page.setViewportSize({ width, height: 900 })
    await openHome()
    assert.deepEqual(await badges(), [], `home em ${width}px`)
    await noOverflow(`home em ${width}px`)
    if (screenshots) await page.screenshot({ path: `${screenshots}/home-aluno-${width}.png`, fullPage: true })
  }
  await page.setViewportSize({ width: 1280, height: 900 })
  console.log('PASS: home do aluno: "Acesso restrito" sem chamada à API, foco visível, etiquetas no lugar')

  await openHome()
  await openJourney()
  const journeyLocked = () => page.locator('.journey').getByRole('button', { name: 'Acesso restrito' })
  // Painel, duas trilhas e dois cursos.
  assert.equal(await journeyLocked().count(), 5)
  for (const button of await journeyLocked().all()) await inert(button, 'jornada')
  assert.equal(await page.locator('.journey-panel').count(), 1, 'saiu da jornada')
  await visibleFocus(journeyLocked().first(), 'jornada')
  for (const width of [1280, 640, 360]) {
    await page.setViewportSize({ width, height: 900 })
    for (const tabName of ['Tudo', 'Trilhas']) {
      await page.getByRole('tab', { name: new RegExp(`^${tabName}`) }).click()
      assert.deepEqual(await badges(), [], `jornada ${tabName} em ${width}px`)
      await noOverflow(`jornada ${tabName} em ${width}px`)
      if (screenshots) await page.screenshot({ path: `${screenshots}/jornada-aluno-${tabName}-${width}.png`, fullPage: true })
    }
  }
  await page.setViewportSize({ width: 1280, height: 900 })
  console.log('PASS: jornada do aluno: itens restritos aparecem sem entrada, foco visível')

  // Administrador: vê o cadeado e os botões valem.
  await openHome('&admin=1')
  assert.equal(await page.getByRole('button', { name: 'Acesso restrito' }).count(), 0)
  assert.equal(await page.locator('.home-highlight .catalog-restricted--inline').count(), 2)
  if (screenshots) await page.screenshot({ path: `${screenshots}/home-admin.png`, fullPage: true })
  const requested = async (part, label) => {
    await page.waitForFunction(text => window.fixtureRequests.some(item => item.includes(text)), part, { timeout: 5000 })
      .catch(() => assert.fail(`${label}: não chamou ${part}`))
  }
  await page.locator('.home-others').getByRole('button', { name: 'Inscrever' }).nth(1).click()
  await requested('/enroll/P2', 'inscrição em curso restrito')
  await openHome('&admin=1')
  await page.locator('.home-side--track').getByRole('button', { name: 'Continuar' }).click()
  await requested('POST /tracks/T2/visit', 'trilha restrita')
  await openHome('&admin=1')
  await page.locator('.home-featured').getByRole('button', { name: 'Continuar' }).click()
  await page.locator('.home-featured').waitFor({ state: 'detached' })
  await openHome('&admin=1')
  await openJourney()
  assert.equal(await page.locator('.journey').getByRole('button', { name: 'Acesso restrito' }).count(), 0)
  assert.deepEqual(await badges(), [], 'jornada do admin')
  if (screenshots) await page.screenshot({ path: `${screenshots}/jornada-admin.png`, fullPage: true })
  await page.locator('.journey-panel').getByRole('button', { name: 'Continuar' }).click()
  await page.locator('.journey-panel').waitFor({ state: 'detached' })

  await open(1)
  await page.evaluate(() => localStorage.clear())
  await openHome('&admin=1')
  await page.locator('.lms-nav').getByRole('button', { name: 'Trilhas', exact: true }).click()
  await cardOf('Trilha 1 de teste').getByRole('button', { name: 'Acessar' }).click()
  await page.locator('.track-course').first().waitFor()
  assert.equal(await page.locator('.track-course .catalog-restricted').count(), 2)
  assert.equal(await page.locator('.track-course .track-button[aria-disabled]').count(), 0)
  if (screenshots) await page.screenshot({ path: `${screenshots}/ficha-admin.png`, fullPage: true })
  await page.locator('.track-course').filter({ hasText: 'Curso novo' }).locator('.track-button').click()
  assert.equal(await dialog.locator('.catalog-restricted').count(), 1)
  if (screenshots) await page.screenshot({ path: `${screenshots}/popup-admin.png` })
  await dialog.getByRole('button', { name: 'Ir para o curso' }).click()
  await requested('/enroll/C2', 'pop-up do admin')
  console.log('PASS: administrador: cadeado visível e entrada na home, jornada, ficha e pop-up')

  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
