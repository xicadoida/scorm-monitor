// Executar com Vite local e playwright-core:
//   node errorScreen.browser.mjs <playwright index.mjs> <origem do Vite> [pasta para capturas de tela]
// Abre o app de verdade (main.jsx) com a API mockada na rede e a fixture home-evento; não acessa
// serviços externos. BROWSER_CHANNEL troca o navegador (padrão: msedge).
import assert from 'node:assert/strict'
import process from 'node:process'
import { pathToFileURL } from 'node:url'

const { chromium } = await import(pathToFileURL(process.argv[2]).href)
const origin = process.argv[3]
const screenshots = process.argv[4]
const BANNER = 'Sem conexão com a internet. Algumas ações não vão funcionar até a conexão voltar.'
const WIDTHS = [375, 500, 1024, 1280]
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge', headless: true })

// Página nova com a API (qualquer origem que não seja a do Vite) controlada por `api.mode`:
// 'down' derruba a rede, um número responde esse status e 'up' responde o evento.
const openPage = async () => {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } })
  const page = await context.newPage()
  const api = { mode: 'up', calls: [] }
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.route('**/*', async route => {
    const url = new URL(route.request().url())
    if (url.origin === new URL(origin).origin || url.protocol === 'data:') return route.continue()
    if (url.port !== '8000') return route.abort()
    api.calls.push(url.pathname)
    if (api.mode === 'down') return route.abort('connectionrefused')
    const headers = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' }
    if (typeof api.mode === 'number') return route.fulfill({ status: api.mode, headers, body: '<html>proxy</html>' })
    const json = url.pathname === '/events/slug/ficticio'
      ? { success: true, event: { id: 7, name: 'Evento Fictício', slug: 'ficticio', active: true } }
      : url.pathname.startsWith('/events/slug/') ? { success: false } : []
    return route.fulfill({ status: 200, headers, json })
  })
  return { context, page, api, errors }
}

const noOverflow = (page, width) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
  .then(ok => assert.ok(ok, `rolagem horizontal em ${width}`))
const box = (page, selector) => page.locator(selector).first().boundingBox()

try {
  // 1 e 3: API fora ao abrir o link do evento, nas quatro larguras; volta e segue.
  {
    const { context, page, api, errors } = await openPage()
    api.mode = 'down'
    await page.goto(`${origin}/ficticio`)
    const retry = page.getByRole('button', { name: 'Tentar de novo' })
    await retry.waitFor({ timeout: 10000 })
    assert.equal(await page.getByRole('alert').locator('h1').textContent(), 'Servidor fora do ar')
    assert.equal(await page.locator('.error-screen-code').textContent(), '!')
    assert.ok(await retry.evaluate(node => node === document.activeElement), 'botão sem foco')
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 800 })
      await page.evaluate(() => document.fonts.ready)
      await noOverflow(page, width)
      const block = await box(page, '.error-screen-block')
      const button = await box(page, '.error-screen-button')
      assert.ok(block.x >= 0 && block.x + block.width <= width && block.width <= 560, `bloco em ${width}`)
      assert.ok(button.y + button.height <= 800, `botão fora da tela em ${width}`)
      assert.equal(Math.round(button.width) === Math.round(block.width), width <= 560, `largura do botão em ${width}`)
      if (screenshots) await page.screenshot({ path: `${screenshots}/erro-${width}.png` })
      console.log(`PASS: 1: ${width}px: bloco ${Math.round(block.width)}px, botão ${Math.round(button.width)}px`)
    }
    // Ainda fora: tentar de novo volta para a mesma tela, com outro pedido.
    const before = api.calls.length
    await retry.click()
    await retry.waitFor()
    assert.ok(api.calls.length > before, 'não repetiu o pedido')
    api.mode = 'up'
    await retry.click()
    await page.locator('input[type="password"]').first().waitFor({ timeout: 10000 })
    assert.equal(await page.locator('.error-screen').count(), 0)
    assert.equal(new URL(page.url()).pathname, '/ficticio')
    assert.deepEqual(errors, [])
    console.log('PASS: 3: API fora mostra a tela; com a API de volta, "Tentar de novo" abre o login do evento')
    await context.close()
  }

  // 3: 5xx mostra o número; link com a API no ar e evento inexistente não mostram a tela.
  {
    const { context, page, api } = await openPage()
    for (const [status, title] of [[503, 'Serviço indisponível'], [502, 'Servidor sem resposta'], [500, 'Erro interno']]) {
      api.mode = status
      await page.goto(`${origin}/ficticio`)
      await page.getByRole('button', { name: 'Tentar de novo' }).waitFor({ timeout: 10000 })
      assert.equal(await page.locator('.error-screen-code').textContent(), String(status))
      assert.equal(await page.locator('.error-screen-title').textContent(), title)
    }
    console.log('PASS: 3: 503, 502 e 500 mostram o número e o título')
    api.mode = 'up'
    for (const path of ['ficticio', 'nao-existe']) {
      await page.goto(`${origin}/${path}`)
      await page.locator('input[type="password"]').first().waitFor({ timeout: 10000 })
      assert.equal(await page.locator('.error-screen').count(), 0)
    }
    console.log('PASS: 3: com a API no ar, o link do evento e um endereço sem evento seguem como antes')
    await context.close()
  }

  // 2: erro de desenho no app de verdade (a tela de login é trocada por uma que quebra).
  {
    const { context, page } = await openPage()
    await page.route('**/src/pages/LoginPage.jsx*', route => route.fulfill({
      contentType: 'text/javascript',
      body: 'export default function LoginPage() { throw new Error("quebra de teste") }',
    }))
    const logs = []
    page.on('console', message => { if (message.type() === 'error') logs.push(message.text()) })
    await page.goto(`${origin}/ficticio`)
    const reload = page.getByRole('button', { name: 'Recarregar a página' })
    await reload.waitFor({ timeout: 10000 })
    assert.equal(await page.locator('.error-screen-code').textContent(), '500')
    assert.ok(logs.some(text => text.startsWith('Erro ao desenhar a tela:')), 'erro não registrado no console')
    await page.evaluate(() => { window.beforeReload = true })
    await Promise.all([page.waitForEvent('load'), reload.click()])
    assert.equal(await page.evaluate(() => window.beforeReload), undefined)
    console.log('PASS: 2: erro de desenho mostra a tela 500, registra no console e o botão recarrega')
    await context.close()
  }

  // 4: faixa "sem conexão" no dashboard e no player.
  {
    const { context, page, errors } = await openPage()
    await page.goto(`${origin}/tests/frontend/fixtures/home-evento.html`)
    await page.locator('.home-featured').waitFor({ timeout: 10000 })
    const banner = page.getByText(BANNER)
    assert.equal(await banner.count(), 0)
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 800 })
      const navBefore = await box(page, '.lms-nav')
      await context.setOffline(true)
      await banner.waitFor()
      const strip = await banner.boundingBox()
      const nav = await box(page, '.lms-nav')
      assert.ok(strip.y === 0 && strip.height <= 64, `faixa de ${strip.height}px em ${width}`)
      assert.ok(nav.y >= strip.height && Math.abs(nav.y - navBefore.y - strip.height) < 1, `cabeçalho coberto em ${width}`)
      await noOverflow(page, width)
      if (screenshots) await page.screenshot({ path: `${screenshots}/offline-${width}.png` })
      await context.setOffline(false)
      await banner.waitFor({ state: 'detached' })
      assert.equal((await box(page, '.lms-nav')).y, navBefore.y)
      console.log(`PASS: 4: ${width}px: faixa de ${Math.round(strip.height)}px empurra o cabeçalho e some`)
    }
    assert.equal(await page.locator('output[role="status"][aria-live="polite"]').count(), 1)

    await page.locator('.home-featured').getByRole('button', { name: 'Continuar' }).click()
    const handle = page.getByRole('button', { name: 'Abrir menu da plataforma' })
    await handle.waitFor()
    await page.evaluate(() => window.dispatchEvent(new Event('offline')))
    await banner.waitFor()
    const strip = await banner.boundingBox()
    // A faixa é medida no quadro seguinte ao que a desenha.
    await page.waitForFunction(() => parseFloat(getComputedStyle(document.querySelector('.player-header')).marginTop) > 0)
    assert.ok((await handle.boundingBox()).y >= strip.height - 1, 'alça do curso sob a faixa')
    await handle.click()
    await page.waitForTimeout(400)
    assert.ok((await box(page, '.player-header-bar')).y >= strip.height - 1, 'menu do curso sob a faixa')
    assert.ok(await page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight), 'curso passou da janela')
    await page.evaluate(() => window.dispatchEvent(new Event('online')))
    await banner.waitFor({ state: 'detached' })
    assert.equal((await box(page, '.player-header-bar')).y, 0)
    assert.deepEqual(errors, [])
    console.log('PASS: 4: no curso, a faixa não cobre o menu e o curso cabe na janela')
    await context.close()
  }
} finally {
  await browser.close()
}
