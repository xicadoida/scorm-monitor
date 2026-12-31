// Cabeçalho recolhível do curso (PlayerHeader) sobre o quadro do curso: dica de primeira vez, Esc,
// clique fora, foco e "reduzir movimento".
// Executar com Vite local e playwright-core: node playerHeader.browser.mjs <playwright index.mjs> <origem do Vite>.
// Usa a fixture switch-event (API fictícia); o curso é uma página fictícia servida pelo próprio teste.
import assert from 'node:assert/strict'
import process from 'node:process'
import { pathToFileURL } from 'node:url'

const { chromium } = await import(pathToFileURL(process.argv[2]).href)
const browser = await chromium.launch({ channel: 'msedge', headless: true })
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  const origin = new URL(process.argv[3]).origin
  await page.route('**/*', async route => {
    const url = new URL(route.request().url())
    if (url.protocol === 'data:') return route.continue()
    if (url.origin !== origin) return route.abort()
    // O `scorm_path` da fixture não existe: sem isto o Vite devolveria o próprio app dentro do quadro.
    if (url.pathname === '/x/index.html') {
      return route.fulfill({ contentType: 'text/html', body: '<!doctype html><button>Botão do curso</button>' })
    }
    return route.continue()
  })
  // A fixture não abre sessão de curso; sem ela o player troca o quadro por uma mensagem de erro.
  await page.addInitScript(() => {
    let fixtureFetch = window.fetch
    const fake = async (url, options) => new URL(url, location.origin).pathname === '/sessions/start'
      ? Response.json({ session_id: 7 })
      : fixtureFetch(url, options)
    Object.defineProperty(window, 'fetch', { configurable: true, get: () => fake, set: value => { fixtureFetch = value } })
  })
  await page.goto(`${process.argv[3]}/tests/frontend/fixtures/switch-event.html`, { waitUntil: 'domcontentloaded' })

  const handle = page.getByRole('button', { name: 'Abrir menu da plataforma' })
  const bar = page.locator('.player-header-bar')
  const hint = page.locator('.player-header-hint')
  const openCourse = async () => {
    await page.getByRole('button', { name: 'Minha jornada' }).click()
    await page.getByRole('button', { name: 'Iniciar' }).click()
    await handle.waitFor({ timeout: 5000 })
    await page.frameLocator('iframe[title="SCORM"]').getByRole('button', { name: 'Botão do curso' }).waitFor()
  }
  const focused = () => page.evaluate(() => document.activeElement.getAttribute('aria-label') || document.activeElement.textContent)

  // Dica só na primeira abertura, por uns 3 s.
  await openCourse()
  await hint.waitFor({ timeout: 1000 })
  assert.equal(await hint.textContent(), 'Menu da plataforma')
  await hint.waitFor({ state: 'detached', timeout: 5000 })
  await handle.click()
  await page.getByRole('button', { name: 'Início', exact: true }).click()
  await openCourse()
  assert.equal(await hint.count(), 0)
  console.log('PASS: a dica aparece só na primeira abertura de um curso e some sozinha')

  // Aberto: foco no primeiro item, Tab fica dentro e Esc fecha devolvendo o foco à alça.
  await handle.click()
  await bar.waitFor({ state: 'visible' })
  assert.equal(await focused(), 'Início')
  await page.keyboard.press('Shift+Tab')
  assert.equal(await focused(), 'Fechar menu da plataforma')
  await page.keyboard.press('Tab')
  assert.equal(await focused(), 'Início')
  await page.keyboard.press('Escape')
  await bar.waitFor({ state: 'hidden' })
  assert.equal(await focused(), 'Abrir menu da plataforma')
  console.log('PASS: o foco entra no menu, não escapa por Tab e volta à alça com Esc')

  // Com o foco dentro do curso, abrir o menu o traz para fora: o Esc continua valendo.
  await page.frameLocator('iframe[title="SCORM"]').getByRole('button', { name: 'Botão do curso' }).click()
  await handle.click()
  await bar.waitFor({ state: 'visible' })
  await page.keyboard.press('Escape')
  await bar.waitFor({ state: 'hidden' })
  // Clique na área escura, que cobre o curso.
  await handle.click()
  await bar.waitFor({ state: 'visible' })
  const covered = await page.evaluate(() => document.elementFromPoint(innerWidth / 2, innerHeight - 20).className)
  assert.equal(covered, 'player-header-backdrop')
  await page.mouse.click(20, page.viewportSize().height - 20)
  await bar.waitFor({ state: 'hidden' })
  console.log('PASS: o menu fica sobre o curso e fecha com Esc ou clique fora')

  // Menos movimento: sem transição e com a dica parada.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await handle.click()
  await page.getByRole('button', { name: 'Início', exact: true }).click()
  await page.evaluate(() => localStorage.removeItem('lms_player_hint_seen'))
  await openCourse()
  await hint.waitFor({ timeout: 1000 })
  const motion = await page.evaluate(() => ({
    transition: getComputedStyle(document.querySelector('.player-header')).transitionDuration,
    animation: getComputedStyle(document.querySelector('.player-header-handle-pill.is-hint')).animationName,
  }))
  assert.deepEqual(motion, { transition: '0s', animation: 'none' })
  assert.deepEqual(errors, [])
  console.log('PASS: com prefers-reduced-motion o cabeçalho não anima e a dica fica parada')
} finally {
  await browser.close()
}
