// Executar com Vite local e playwright-core:
//   node trackFavorite.browser.mjs <playwright index.mjs> <origem do Vite> [pasta para capturas de tela]
// Usa a fixture journey-screen (App inteiro, API fictícia); não acessa serviços externos.
// Favoritar uma trilha: o marcador da tela da trilha alterna, continua depois de recarregar, volta atrás
// se salvar falhar, e a favorita vem primeiro na "Minha jornada", com a estrela laranja.
import assert from 'node:assert/strict'
import process from 'node:process'
import { pathToFileURL } from 'node:url'

const { chromium } = await import(pathToFileURL(process.argv[2]).href)
const screenshots = process.argv[4]
const ORANGE = 'rgb(230, 54, 22)'
const WHITE = 'rgb(255, 255, 255)'
const TRACK = 'IA para gestores'
const browser = await chromium.launch({ channel: 'msedge', headless: true })
try {
  const errors = []
  const fixture = `${process.argv[3]}/tests/frontend/fixtures/journey-screen.html`
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } })
  const page = await context.newPage()
  page.on('pageerror', error => errors.push(error.message))
  await page.route('**/*', async route => {
    const url = new URL(route.request().url())
    if (url.origin === new URL(fixture).origin || url.protocol === 'data:') await route.continue()
    else await route.fulfill({ json: {}, headers: { 'access-control-allow-origin': '*' } })
  })
  await page.goto(fixture, { waitUntil: 'domcontentloaded' })
  await page.locator('.lms-nav').waitFor({ timeout: 30000 })

  const marker = page.locator('.track-favorite')
  const alert = page.locator('.track-favorite-error')
  const titles = () => page.locator('.journey-track-card .catalog-card-title').evaluateAll(nodes => nodes.map(node => node.innerText.replace(/\s+/g, ' ').trim()))
  const starred = () => page.locator('.journey-track-card').evaluateAll(cards => cards
    .filter(card => card.querySelector('.journey-favorite'))
    .map(card => card.querySelector('.catalog-card-title').innerText.replace(/\s+/g, ' ').trim()))
  const requests = () => page.evaluate(() => window.fixtureRequests.filter(request => request.endsWith('/favorite')))
  const openTracksTab = async () => {
    await page.locator('.lms-nav').getByRole('button', { name: 'Minha jornada', exact: true }).click()
    await page.getByRole('tab', { name: /^Trilhas/ }).click()
    await page.locator('.journey-grid').waitFor({ timeout: 5000 })
  }
  const openTrack = async () => {
    await openTracksTab()
    await page.locator('.journey-track-card', { hasText: TRACK }).getByRole('button').click()
    await marker.waitFor({ timeout: 5000 })
  }
  const paint = () => marker.evaluate(node => ({
    pressed: node.getAttribute('aria-pressed'),
    label: node.getAttribute('aria-label'),
    title: node.title,
    star: getComputedStyle(node).color,
    ribbon: getComputedStyle(node, '::before').backgroundColor,
    inside: getComputedStyle(node, '::after').backgroundColor,
    fill: node.querySelector('path').getAttribute('fill'),
  }))

  // Antes: nenhuma favorita, e a trilha escolhida não é a primeira.
  await openTracksTab()
  const before = await titles()
  assert.ok(before.indexOf(TRACK) > 0, `ordem inicial: ${before}`)
  assert.deepEqual(await starred(), [])

  // 1: marcador laranja pendurado no alto da ficha; o clique liga a marca.
  await openTrack()
  assert.deepEqual(await paint(), {
    pressed: 'false', label: 'Favoritar trilha', title: 'Favoritar', star: ORANGE, ribbon: ORANGE, inside: WHITE, fill: 'none',
  })
  for (const width of [1280, 1024, 500]) {
    await page.setViewportSize({ width, height: 900 })
    const box = await page.evaluate(() => {
      const rect = selector => document.querySelector(selector).getBoundingClientRect()
      const [button, sheet] = [rect('.track-favorite'), rect('.track-sheet')]
      const hit = document.elementFromPoint(button.left + button.width / 2, button.top + 10)
      return {
        top: Math.round(button.top - sheet.top),
        right: Math.round(sheet.right - button.right),
        size: [button.width, button.height],
        onTop: Boolean(hit?.closest('.track-favorite')),
        pageScroll: document.documentElement.scrollWidth > window.innerWidth,
        // Nada da ficha fica debaixo do marcador.
        covered: [...document.querySelectorAll('.track-sheet .track-chip, .track-sheet dt')].some(node => {
          const item = node.getBoundingClientRect()
          return item.right > button.left && item.left < button.right && item.top < button.bottom && item.bottom > button.top
        }),
      }
    })
    assert.deepEqual(box, { top: 0, right: 26, size: [46, 68], onTop: true, pageScroll: false, covered: false }, `${width}px`)
    if (screenshots) await page.screenshot({ path: `${screenshots}/favorita-desligada-${width}.png` })
  }
  await page.setViewportSize({ width: 1280, height: 900 })

  // Foco visível por teclado, como os outros botões da tela.
  await page.getByRole('button', { name: '← Voltar às trilhas' }).focus()
  await page.keyboard.press('Tab')
  const focus = await page.evaluate(() => {
    const style = getComputedStyle(document.activeElement)
    return [document.activeElement.className, style.outlineStyle, style.outlineWidth]
  })
  assert.deepEqual(focus, ['track-favorite', 'solid', '3px'])
  await page.keyboard.press('Enter')
  await page.waitForFunction(() => window.fixtureRequests.includes('PUT /tracks/T4/favorite'))
  assert.deepEqual(await paint(), {
    pressed: 'true', label: 'Trilha favorita', title: 'Favorita', star: WHITE, ribbon: ORANGE, inside: ORANGE, fill: 'currentColor',
  })
  assert.equal(await alert.count(), 0)
  if (screenshots) await page.screenshot({ path: `${screenshots}/favorita-ligada-1280.png` })
  console.log('PASS: o marcador laranja fica pendurado no alto da ficha, tem foco visível e liga a marca')

  // 1: o estado continua depois de recarregar.
  await page.reload({ waitUntil: 'domcontentloaded' })
  await marker.waitFor({ timeout: 30000 })
  assert.equal(await page.getByRole('heading', { name: TRACK, level: 2 }).count(), 1)
  assert.equal((await paint()).pressed, 'true')
  console.log('PASS: depois de recarregar, a trilha continua favorita')

  // 2: na Minha jornada a favorita vem primeiro, com a estrela laranja; as demais mantêm a ordem.
  await openTracksTab()
  assert.deepEqual(await titles(), [TRACK, ...before.filter(title => title !== TRACK)].slice(0, before.length))
  assert.deepEqual(await starred(), [TRACK])
  const star = await page.locator('.journey-favorite').evaluate(node => ({
    color: getComputedStyle(node).color, label: node.getAttribute('aria-label'), role: node.getAttribute('role'),
  }))
  assert.deepEqual(star, { color: ORANGE, label: 'Favorita', role: 'img' })
  if (screenshots) await page.screenshot({ path: `${screenshots}/jornada-trilhas-1280.png` })
  await page.getByRole('tab', { name: /^Tudo/ }).click()
  await page.locator('.journey-section').first().waitFor()
  assert.equal((await titles())[0], TRACK)
  assert.deepEqual(await starred(), [TRACK])
  console.log('PASS: na Minha jornada (abas Trilhas e Tudo) a favorita vem primeiro, com a estrela laranja')

  // Falha ao salvar: o botão volta ao estado anterior e a tela avisa.
  await openTrack()
  assert.equal((await paint()).pressed, 'true')
  await page.evaluate(() => { window.failFavorite = true })
  await marker.click()
  await alert.waitFor({ timeout: 5000 })
  assert.equal((await paint()).pressed, 'true')
  assert.equal(await alert.innerText(), 'Algo deu errado do nosso lado. Tente novamente em instantes.')
  assert.equal(await alert.getAttribute('role'), 'alert')
  assert.ok(parseFloat(await alert.evaluate(node => getComputedStyle(node).fontSize)) >= 15)
  if (screenshots) await page.screenshot({ path: `${screenshots}/favorita-falha-1280.png` })
  console.log('PASS: com a falha ao salvar, o marcador volta ao estado anterior e a tela avisa')

  // Desligar: o aviso some e a trilha volta ao lugar de antes na jornada.
  await page.evaluate(() => { window.failFavorite = false })
  await marker.click()
  await page.waitForFunction(() => window.fixtureRequests.filter(request => request === 'DELETE /tracks/T4/favorite').length === 2)
  assert.equal((await paint()).pressed, 'false')
  assert.equal(await alert.count(), 0)
  assert.deepEqual(await requests(), ['DELETE /tracks/T4/favorite', 'DELETE /tracks/T4/favorite'])
  await openTracksTab()
  assert.deepEqual(await titles(), before)
  assert.deepEqual(await starred(), [])
  console.log('PASS: desligar a marca tira a estrela e devolve a ordem de antes')

  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
