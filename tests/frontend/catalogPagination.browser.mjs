// Executar com Vite local e playwright-core:
//   node catalogPagination.browser.mjs <playwright index.mjs> <origem do Vite> [pasta para capturas de tela]
// Passador de páginas nas abas "Cursos" e "Trilhas": cliques, teclado, busca, larguras, dock e cores
// do evento. Usa a fixture catalog-pagination (API fictícia); não acessa serviços externos.
import assert from 'node:assert/strict'
import process from 'node:process'
import { pathToFileURL } from 'node:url'

const { chromium } = await import(pathToFileURL(process.argv[2]).href)
const screenshots = process.argv[4]
const browser = await chromium.launch({ channel: 'msedge', headless: true })
try {
  const errors = []
  const open = async (query = '', tabName = 'Cursos') => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } })
    const page = await context.newPage()
    page.on('pageerror', error => errors.push(error.message))
    await page.route('**/*', async route => {
      const url = new URL(route.request().url())
      if (url.hostname === '127.0.0.1' || url.hostname === 'localhost' || url.protocol === 'data:') await route.continue()
      else await route.abort()
    })
    await page.goto(`${process.argv[3]}/tests/frontend/fixtures/catalog-pagination.html${query}`, { waitUntil: 'domcontentloaded' })
    await page.locator('.lms-nav').waitFor({ timeout: 30000 })
    await page.locator('.lms-nav').getByRole('button', { name: tabName, exact: true }).click()
    await page.locator('.catalog-card').first().waitFor()
    return page
  }
  const nav = page => page.getByRole('navigation', { name: 'Paginação' })
  const button = (page, name) => nav(page).getByRole('button', { name, exact: true })
  const current = page => nav(page).locator('[aria-current="page"]').textContent()
  const items = page => nav(page).locator(':scope > *').evaluateAll(nodes => nodes.map(node => node.getAttribute('aria-label') ?? node.textContent))
  const titles = page => page.locator('.catalog-card .catalog-card-title').evaluateAll(nodes => nodes.map(node => node.innerText.replace(/\s+/g, ' ').trim()))
  const windowAt = middle => ['Anterior', ...middle, 'Próxima']

  // Clique em número, setas e última página; a busca volta à página 1.
  for (const [tabName, prefix, search] of [['Cursos', 'Curso público', 'Pesquise o curso'], ['Trilhas', 'Trilha fictícia', 'Pesquise a trilha']]) {
    const page = await open('', tabName)
    const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => `${prefix} ${from + i}`)
    const shows = async (number, from, to) => {
      assert.equal(await current(page), String(number), tabName)
      assert.deepEqual([...await titles(page)].sort(), range(from, to).sort(), `${tabName} página ${number}`)
    }
    await shows(1, 1, 8)
    assert.deepEqual(await items(page), windowAt(['1', '2', '…', '10']))
    assert.equal(await button(page, 'Anterior').isDisabled(), true)
    await button(page, '2').click()
    await shows(2, 9, 16)
    await button(page, '3').click()
    await shows(3, 17, 24)
    await button(page, 'Próxima').click()
    await shows(4, 25, 32)
    await button(page, '5').click()
    assert.deepEqual(await items(page), windowAt(['1', '…', '4', '5', '6', '…', '10']))
    await button(page, '10').click()
    await shows(10, 73, 80)
    assert.equal(await button(page, 'Próxima').isDisabled(), true)
    await button(page, 'Anterior').click()
    await shows(9, 65, 72)

    await page.locator('.catalog-search-b5').click()
    await page.getByRole('searchbox', { name: search }).fill(prefix)
    await shows(1, 1, 8)

    // Teclado: Tab percorre os botões (o "Anterior" desabilitado fica de fora) e Enter aciona.
    await page.getByRole('searchbox', { name: search }).fill('')
    await page.locator('.catalog-card .catalog-button').last().focus()
    const focused = () => page.evaluate(() => document.activeElement.getAttribute('aria-label') ?? document.activeElement.textContent)
    const reached = []
    for (let i = 0; i < 4; i += 1) {
      await page.keyboard.press('Tab')
      reached.push(await focused())
    }
    assert.deepEqual(reached, ['1', '2', '10', 'Próxima'])
    assert.equal(await button(page, 'Próxima').evaluate(node => {
      const style = getComputedStyle(node)
      return `${style.outlineStyle} ${style.outlineWidth} ${style.outlineColor} ${style.outlineOffset}`
    }), 'solid 3px rgb(246, 193, 73) 2px')
    await page.keyboard.press('Enter')
    await shows(2, 9, 16)
    console.log(`PASS: aba ${tabName}: número, setas, última página, busca volta à 1 e teclado`)
    await page.context().close()
  }

  // Até 8 itens não há passador.
  {
    const page = await open('?courses=8&tracks=9')
    assert.equal(await nav(page).count(), 0)
    await page.locator('.lms-nav').getByRole('button', { name: 'Trilhas', exact: true }).click()
    // A lista de trilhas chega depois do clique: sem esperar, o passador ainda não existe.
    await nav(page).waitFor()
    assert.deepEqual(await items(page), windowAt(['1', '2']))
    console.log('PASS: com 8 itens não há passador; com 9 há duas páginas')
    await page.context().close()
  }

  // Larguras pedidas: sem rolagem horizontal, letra a partir de 15px, à direita e sem o dock por cima.
  for (const tabName of ['Cursos', 'Trilhas']) {
    const page = await open('?admin=1', tabName)
    await page.getByRole('region', { name: 'Modo administrador' }).waitFor()
    for (const width of [1280, 1024, 500]) {
      await page.setViewportSize({ width, height: 900 })
      await button(page, '1').click()
      for (const number of ['2', '3', '4', '5']) await button(page, number).click()
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `rolagem horizontal ${tabName} ${width}`)
      const layout = await nav(page).evaluate(node => {
        const boxes = [...node.children].map(child => child.getBoundingClientRect())
        const grid = document.querySelector('.catalog-grid').getBoundingClientRect()
        const own = node.getBoundingClientRect()
        return {
          font: Math.min(...[...node.querySelectorAll('button, span')].map(child => parseFloat(getComputedStyle(child).fontSize))),
          rightGap: Math.round(grid.right - boxes.at(-1).right),
          gridGap: Math.round(own.top - grid.bottom),
        }
      })
      assert.ok(layout.font >= 15, `letra ${layout.font}px ${tabName} ${width}`)
      assert.equal(layout.rightGap, 0, `alinhamento à direita ${tabName} ${width}`)
      assert.equal(layout.gridGap, 28, `espaço até a grade ${tabName} ${width}`)
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
      const covered = await nav(page).getByRole('button').evaluateAll(buttons => buttons.filter(node => {
        const box = node.getBoundingClientRect()
        return [box.left + 2, box.left + box.width / 2, box.right - 2].some(x => !node.contains(document.elementFromPoint(x, box.top + box.height / 2)))
      }).map(node => node.getAttribute('aria-label') ?? node.textContent))
      assert.deepEqual(covered, [], `dock cobre a paginação ${tabName} ${width}`)
      if (screenshots) await page.screenshot({ path: `${screenshots}/dock-${tabName.toLowerCase()}-${width}.png` })
    }
    console.log(`PASS: aba ${tabName} em 1280, 1024 e 500px sem rolagem horizontal, 15px, à direita e livre do dock`)
    await page.context().close()
  }

  // Cores: a atual usa a secundária do ambiente e os números a primária.
  for (const [query, tabName, accent, ink] of [
    ['', 'Cursos', 'rgb(230, 54, 22)', 'rgb(15, 59, 111)'],
    ['?event=1', 'Todos os Módulos', 'rgb(30, 142, 62)', 'rgb(91, 42, 134)'],
  ]) {
    const page = await open(query, tabName)
    const style = locator => locator.evaluate(node => {
      const { backgroundColor, color, fontWeight, width, height } = getComputedStyle(node)
      return { backgroundColor, color, fontWeight, width, height }
    })
    assert.deepEqual(await style(button(page, '1')), { backgroundColor: accent, color: 'rgb(255, 255, 255)', fontWeight: '700', width: '36px', height: '36px' })
    assert.deepEqual(await style(button(page, '2')), { backgroundColor: 'rgba(0, 0, 0, 0)', color: ink, fontWeight: '700', width: '36px', height: '36px' })
    assert.equal(await button(page, 'Anterior').evaluate(node => getComputedStyle(node).opacity), '0.35')
    if (screenshots && query) {
      for (const number of ['2', '3', '4', '5']) await button(page, number).click()
      await page.screenshot({ path: `${screenshots}/evento-cursos-1280.png`, fullPage: true })
    }
    console.log(`PASS: ${query ? 'evento' : 'IAClube'}: atual ${accent}, números ${ink}, seta apagada no limite`)
    await page.context().close()
  }

  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
