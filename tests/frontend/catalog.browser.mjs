// Executar com Vite local e playwright-core:
//   node catalog.browser.mjs <playwright index.mjs> <origem do Vite> [pasta para capturas de tela]
// Usa as fixtures home-iaclube, home-evento e course-detail (APIs fictícias); não acessa serviços externos.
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
  const open = async (fixture, query = '') => {
    await page.goto(`${process.argv[3]}/tests/frontend/fixtures/${fixture}.html${query}`, { waitUntil: 'domcontentloaded' })
    await page.locator('.lms-nav').waitFor({ timeout: 10000 })
  }
  const tab = name => page.locator('.lms-nav').getByRole('button', { name, exact: true }).click()
  const card = () => page.locator('.catalog-card').first()
  const button = () => page.locator('.catalog-card .catalog-button').first()
  const none = () => page.getByText(/disponível no momento/).count()
  // Cor computada em [r, g, b]; `color-mix` volta como "color(srgb r g b)", com os canais de 0 a 1.
  const color = (locator, property) => locator.evaluate((node, name) => {
    const value = getComputedStyle(node)[name]
    const numbers = value.match(/[\d.]+/g).slice(0, 3).map(Number)
    return value.startsWith('color(') ? numbers.map(n => Math.round(n * 255)) : numbers
  }, property)
  const near = (actual, expected, label) => assert.ok(
    actual.every((value, i) => Math.abs(value - expected[i]) <= 3), `${label}: ${actual} != ${expected}`)

  // 1: hover no IAClube (cursos e trilhas) como antes; no evento com secundária verde, verde escuro.
  const hovered = async locator => {
    await page.mouse.move(0, 0)
    const rest = await color(locator, 'backgroundColor')
    await locator.hover()
    return { rest, over: await color(locator, 'backgroundColor'), text: await color(locator, 'color') }
  }
  await open('home-iaclube')
  await tab('Cursos')
  await card().waitFor()
  const iaclube = await hovered(button())
  near(iaclube.rest, [230, 54, 22], 'IAClube em repouso')
  near(iaclube.over, [196, 45, 16], 'IAClube com o mouse')
  near(iaclube.text, [255, 255, 255], 'texto do botão')

  await open('course-detail')
  await tab('Trilhas')
  await card().waitFor()
  near((await hovered(button())).over, [196, 45, 16], 'IAClube na aba Trilhas')

  await open('home-evento', '?secondary=1E8E3E')
  await tab('Todos os Módulos')
  await card().waitFor()
  const green = await hovered(button())
  near(green.rest, [30, 142, 62], 'evento em repouso')
  near(green.over, [26, 121, 53], 'evento com o mouse')
  near(green.text, [255, 255, 255], 'texto do botão no evento')
  if (screenshots) await page.screenshot({ path: `${screenshots}/catalogo-hover-verde.png` })
  console.log(`PASS: 1: hover IAClube ${iaclube.over.join(',')} (antes 196,45,16); evento verde ${green.rest.join(',')} -> ${green.over.join(',')}`)

  // 2: carregando, erro com nova tentativa, lista vazia e falha que veio da home.
  const loading = () => page.getByRole('status').filter({ hasText: 'Carregando cursos...' })
  // A home e a aba de cursos usam a tela de erro compacta (a fixture responde 500).
  const alert = () => page.getByRole('alert').filter({ hasText: 'Algo deu errado do nosso lado.' })
  const retry = () => page.getByRole('button', { name: 'Tentar de novo' })
  const hold = () => page.evaluate(() => { window.publicGate = new Promise(resolve => { window.releasePublic = resolve }) })
  const release = () => page.evaluate(() => window.releasePublic())

  await open('home-iaclube', '?public=gate')
  await tab('Cursos')
  await loading().waitFor()
  assert.equal(await none(), 0, '"Nenhum" enquanto carrega')
  assert.equal(await page.locator('.catalog-card').count(), 0)
  await release()
  await card().waitFor()
  assert.equal(await loading().count(), 0)
  console.log('PASS: 2: "Carregando cursos..." até a lista chegar')

  // A home já falhou: ao abrir a aba, o novo pedido aparece como carregando, e não como o erro antigo.
  await open('home-iaclube', '?public=fail')
  await alert().waitFor()
  await hold()
  await tab('Cursos')
  await loading().waitFor()
  assert.equal(await alert().count(), 0, 'erro antigo durante o novo pedido')
  await release()
  await alert().waitFor()
  assert.equal(await none(), 0, '"Nenhum" com a lista em erro')
  if (screenshots) await page.screenshot({ path: `${screenshots}/catalogo-erro.png` })

  // Sair e voltar com o erro guardado: de novo carregando.
  await tab('Conta')
  await hold()
  await tab('Cursos')
  await loading().waitFor()
  assert.equal(await alert().count(), 0)
  await release()
  await alert().waitFor()

  await hold()
  await retry().click()
  await loading().waitFor()
  await release()
  await alert().waitFor()
  await page.evaluate(() => { window.failPublic = false })
  await retry().click()
  await card().waitFor({ timeout: 5000 })
  assert.equal(await alert().count(), 0)
  console.log('PASS: 2: erro com "Tentar de novo" (falhando e depois recarregando) e sem "Nenhum curso"')

  // Com a lista em mãos, uma recarga que falha não a tira da tela.
  await page.evaluate(() => { window.failPublic = true })
  await tab('Conta')
  await tab('Cursos')
  await card().waitFor()
  await page.waitForTimeout(300)
  assert.equal(await alert().count(), 0)
  assert.ok(await page.locator('.catalog-card').count() > 0)
  console.log('PASS: 2: recarga com falha mantém a lista já carregada')

  await open('home-iaclube', '?enrolled=0&others=0')
  await tab('Cursos')
  await page.getByText('Nenhum curso disponível no momento.').waitFor()
  assert.equal(await alert().count() + await loading().count(), 0)
  console.log('PASS: 2: "Nenhum curso disponível" com a lista vazia')

  await open('home-evento', '?public=fail')
  await tab('Todos os Módulos')
  await alert().waitFor()
  assert.equal(await page.locator('.error-screen--compact').count(), 1)
  console.log('PASS: 2: no evento a aba de cursos mostra a tela de erro compacta')

  // 3: contorno de foco por teclado no botão do cartão e em "Limpar filtros".
  const tabTo = async locator => {
    for (let i = 0; i < 40; i += 1) {
      await page.keyboard.press('Tab')
      if (await locator.evaluate(node => node === document.activeElement)) return
    }
    assert.fail('o Tab não chegou ao elemento')
  }
  const outline = locator => locator.evaluate(node => {
    const style = getComputedStyle(node)
    return `${style.outlineStyle} ${style.outlineWidth} ${style.outlineColor} ${style.outlineOffset}`
  })
  const yellow = 'solid 3px rgb(246, 193, 73) 2px'

  await open('home-iaclube')
  await tab('Cursos')
  await card().waitFor()
  await tabTo(button())
  assert.equal(await outline(button()), yellow)
  if (screenshots) await page.screenshot({ path: `${screenshots}/catalogo-foco.png` })

  await open('course-detail')
  await tab('Trilhas')
  await card().waitFor()
  await tabTo(button())
  assert.equal(await outline(button()), yellow)

  // "Limpar filtros" só existe com um filtro ligado.
  await open('home-iaclube', '?areas=1')
  await tab('Cursos')
  await card().waitFor()
  await page.getByRole('button', { name: 'Área' }).click()
  await page.getByRole('option').nth(1).click()
  const clear = page.getByRole('button', { name: 'Limpar filtros' })
  await clear.waitFor()
  await page.getByRole('searchbox').focus()
  await tabTo(clear)
  assert.equal(await outline(clear), yellow)
  console.log('PASS: 3: contorno amarelo de 3px no botão do cartão (Cursos e Trilhas) e em "Limpar filtros"')

  // Lupa: o foco que sai antes de a caixa terminar de abrir não a tira do centro.
  const search = page.locator('.catalog-search-b5')
  await search.locator('input').focus()
  await page.evaluate(() => document.activeElement.blur())
  await page.waitForTimeout(500)
  assert.equal(await search.evaluate(node => node.scrollLeft), 0, 'a lupa saiu do centro')
  console.log('PASS: 4: lupa no centro depois de um foco curto')

  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
