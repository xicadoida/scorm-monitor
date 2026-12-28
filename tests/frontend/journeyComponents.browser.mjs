// Executar com Vite local e playwright-core:
//   node journeyComponents.browser.mjs <playwright index.mjs> <origem do Vite> [pasta para capturas de tela]
// Usa a fixture journey (dados fictícios); não acessa serviços externos.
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
  page.on('console', message => { if (message.type() === 'error' || message.type() === 'warning') errors.push(message.text()) })
  await page.route('**/*', async route => {
    const url = new URL(route.request().url())
    if (url.hostname === '127.0.0.1' || url.hostname === 'localhost' || url.protocol === 'data:') await route.continue()
    else await route.abort()
  })
  await page.goto(`${process.argv[3]}/tests/frontend/fixtures/journey.html`, { waitUntil: 'domcontentloaded' })
  await page.getByRole('tablist').waitFor({ timeout: 30000 })

  const focused = () => page.evaluate(() => document.activeElement?.textContent.trim())
  const outline = () => page.evaluate(() => {
    const style = getComputedStyle(document.activeElement)
    return `${style.outlineStyle} ${style.outlineWidth} ${style.outlineColor}`
  })
  const yellow = 'solid 3px rgb(246, 193, 73)'
  const selectedTab = () => page.getByRole('tab', { selected: true }).textContent()

  // Abas só pelo teclado.
  await page.getByRole('button', { name: 'Continuar' }).first().focus()
  await page.keyboard.press('Tab')
  assert.equal(await focused(), 'Tudo 7')
  assert.equal(await outline(), yellow)
  for (const [key, expected] of [['ArrowRight', 'Trilhas 4'], ['ArrowRight', 'Cursos 3'], ['ArrowRight', 'Tudo 7'], ['ArrowLeft', 'Cursos 3'], ['Home', 'Tudo 7'], ['End', 'Cursos 3']]) {
    await page.keyboard.press(key)
    assert.equal(await focused(), expected, key)
    assert.equal((await selectedTab()).trim(), expected, key)
    assert.equal(await outline(), yellow, key)
  }
  console.log('PASS: abas mudam com setas, Home e End, com foco visível')

  // Menu Situação só pelo teclado.
  const trigger = page.locator('.journey-status .catalog-dd-trigger')
  await page.keyboard.press('Tab')
  assert.equal(await focused(), 'Situação')
  assert.equal(await outline(), yellow)
  const focusedOption = () => page.evaluate(() => document.activeElement?.querySelector('b')?.textContent)
  await page.keyboard.press('Enter')
  assert.equal(await trigger.getAttribute('aria-expanded'), 'true')
  assert.equal(await focusedOption(), 'Todas as situações')
  assert.equal(await outline(), yellow)
  await page.keyboard.press('ArrowDown')
  assert.equal(await focusedOption(), 'Em andamento')
  assert.equal(await outline(), yellow)
  await page.keyboard.press('Escape')
  assert.equal(await trigger.getAttribute('aria-expanded'), 'false')
  assert.equal(await focused(), 'Situação')
  await page.keyboard.press('ArrowDown')
  assert.equal(await trigger.getAttribute('aria-expanded'), 'true')
  for (const key of ['ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowUp']) await page.keyboard.press(key)
  assert.equal(await focusedOption(), 'Não iniciado')
  await page.keyboard.press('Enter')
  assert.equal(await trigger.getAttribute('aria-expanded'), 'false')
  assert.equal(await focused(), 'Não iniciado')
  assert.equal(await outline(), yellow)
  await page.keyboard.press(' ')
  assert.equal(await focusedOption(), 'Não iniciado')
  await page.keyboard.press('End')
  await page.keyboard.press(' ')
  assert.equal(await focused(), 'Concluído')
  await trigger.click()
  if (screenshots) await page.screenshot({ path: `${screenshots}/situacao.png` })
  await page.mouse.click(5, 5)
  assert.equal(await trigger.getAttribute('aria-expanded'), 'false')
  console.log('PASS: menu Situação abre (Enter, seta), navega, escolhe (Enter, Espaço), fecha com Esc e clique fora')

  // Botões dos cartões e do painel: Enter aciona e o foco aparece.
  await page.evaluate(() => { window.actions = [] })
  const buttons = page.locator('.catalog-button')
  for (let index = 0; index < await buttons.count(); index += 1) {
    await buttons.nth(index).focus()
    await page.keyboard.press('Shift+Tab')
    await page.keyboard.press('Tab')
    assert.equal(await outline(), yellow, `botão ${index}`)
    await page.keyboard.press('Enter')
  }
  assert.deepEqual(await page.evaluate(() => window.actions), ['continuar C2', 'abrir T1', 'abrir T2', 'abrir T3', 'abrir T4', 'curso C1', 'curso C2', 'curso C3'])
  console.log('PASS: botões do painel e dos cartões têm foco visível e respondem ao Enter')

  // Letras, anel e caminho em três larguras.
  for (const width of [1280, 1100, 1024, 640, 360]) {
    await page.setViewportSize({ width, height: 900 })
    await page.evaluate(() => window.scrollTo(0, 0))
    await trigger.click()
    const report = await page.evaluate(() => {
      const small = []
      const walker = document.createTreeWalker(document.getElementById('root'), NodeFilter.SHOW_TEXT)
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const size = parseFloat(getComputedStyle(node.parentElement).fontSize)
        if (node.textContent.trim() && size < 15) small.push(`${node.textContent} ${size}`)
      }
      const box = element => element.getBoundingClientRect()
      const overlap = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
      const panel = box(document.querySelector('.catalog-dd-panel'))
      const panelInside = panel.left >= 0 && panel.right <= window.innerWidth
      const yellowRgb = 'rgb(246, 193, 73)'
      const covers = [...document.querySelectorAll('.catalog-card')].map(card => {
        // elementFromPoint só enxerga o que está dentro da janela.
        card.querySelector('.journey-ring').scrollIntoView({ block: 'center' })
        const cover = box(card.querySelector('.catalog-cover'))
        const ringElement = card.querySelector('.journey-ring')
        const ring = box(ringElement)
        const dotElements = [...card.querySelectorAll('.journey-dot')]
        const dots = dotElements.map(box)
        const paint = selector => getComputedStyle(card.querySelector(selector))
        const path = card.querySelector('.journey-path')
        const lines = [...card.querySelectorAll('.catalog-path-line')].map(line => box(line).width)
        return {
          ringInside: ring.top >= cover.top && ring.bottom <= cover.bottom && ring.right <= cover.right,
          ringOnTop: Boolean(document.elementFromPoint(ring.left + 32, ring.top + 32)?.closest('.journey-ring, .catalog-dd-panel')),
          ringSize: `${ring.width}x${ring.height}`,
          dotsInside: dots.every(dot => dot.left >= cover.left && dot.right <= cover.right && dot.top >= cover.top && dot.bottom <= cover.bottom),
          dotsClear: dots.every(dot => !overlap(dot, ring) && [...card.querySelectorAll('.catalog-label, .catalog-count')].every(tag => !overlap(dot, box(tag)))),
          dotSizes: dots.map(dot => `${dot.width}x${dot.height}`),
          ringColors: [paint('.journey-ring-track').fill, paint('.journey-ring-track').stroke, paint('.journey-ring-fill').stroke, paint('.journey-ring-text').fill],
          dotsYellow: dotElements.every((dot, index) => {
            const style = getComputedStyle(dot)
            return index < dotElements.length - 1
              ? style.backgroundColor === yellowRgb
              : style.backgroundColor === 'rgb(255, 255, 255)' && style.borderTopColor === yellowRgb && style.borderTopWidth === '4px'
          }),
          // Uma linha só: todos os centros na mesma altura.
          oneRow: new Set(dots.map(dot => Math.round(dot.top + dot.height / 2))).size === 1,
          lineSpread: lines.length ? Math.max(...lines) - Math.min(...lines) : 0,
          pathShare: path ? box(path).width / cover.width : 0,
        }
      })
      return {
        small,
        covers,
        panelInside,
        overflow: document.documentElement.scrollWidth - window.innerWidth,
      }
    })
    await page.keyboard.press('Escape')
    assert.deepEqual(report.small, [], `letras em ${width}`)
    assert.ok(report.overflow <= 0, `rolagem lateral em ${width}: ${report.overflow}`)
    assert.ok(report.panelInside, `painel Situação fora da tela em ${width}`)
    for (const [index, cover] of report.covers.entries()) {
      const where = `cartão ${index} em ${width}: ${JSON.stringify(cover)}`
      assert.ok(cover.ringInside && cover.ringOnTop && cover.dotsInside && cover.dotsClear, where)
      assert.equal(cover.ringSize, '64x64', where)
      assert.deepEqual(cover.dotSizes, cover.dotSizes.map((_, i) => (i === cover.dotSizes.length - 1 ? '20x20' : '12x12')), where)
      assert.deepEqual(cover.ringColors, ['none', 'rgba(255, 255, 255, 0.3)', 'rgb(246, 193, 73)', 'rgb(255, 255, 255)'], where)
      assert.ok(cover.dotsYellow, where)
      if (cover.dotSizes.length && cover.dotSizes.length <= 6) {
        assert.ok(cover.oneRow && cover.lineSpread < 1 && Math.abs(cover.pathShare - 0.55) < 0.01, where)
      }
    }
    if (screenshots) await page.screenshot({ path: `${screenshots}/jornada-${width}.png`, fullPage: true })
  }
  console.log('PASS: 1280, 1100, 1024, 640 e 360 px sem letra abaixo de 15px, sem rolagem lateral; anel e pontos dentro da capa')

  // Caminho em trilhas de 1 a 24 cursos, mais uma com par; 561 e 1100 px são as capas mais estreitas.
  await page.goto(`${process.argv[3]}/tests/frontend/fixtures/journey.html?caminho`, { waitUntil: 'domcontentloaded' })
  await page.locator('.journey-path').first().waitFor({ timeout: 30000 })
  const wrapped = new Set()
  for (const width of [1280, 1100, 1024, 640, 561, 360, 320]) {
    await page.setViewportSize({ width, height: 900 })
    const paths = await page.evaluate(() => [...document.querySelectorAll('.journey-track-card')].map(card => {
      const box = element => element.getBoundingClientRect()
      const overlap = (a, b) => a.left < b.right - 0.1 && b.left < a.right - 0.1 && a.top < b.bottom - 0.1 && b.top < a.bottom - 0.1
      const cover = box(card.querySelector('.catalog-cover'))
      const path = card.querySelector('.journey-path')
      const dots = [...path.querySelectorAll('.journey-dot')].map(box)
      const taken = [...card.querySelectorAll('.journey-ring, .catalog-label, .catalog-count')].map(box)
      // Pontos por linha, na ordem do caminho: os centros de uma linha têm a mesma altura.
      const rows = []
      let center = null
      for (const dot of dots) {
        const next = Math.round(dot.top + dot.height / 2)
        if (next !== center) rows.push(0)
        center = next
        rows[rows.length - 1] += 1
      }
      return {
        total: dots.length,
        count: card.querySelector('.catalog-count')?.textContent,
        endDots: [...path.querySelectorAll('.journey-dot')].map(dot => dot.classList.contains('journey-dot-end')),
        rows,
        width: box(path).width,
        // O primeiro passo é só o ponto; os demais são o intervalo (ligação mais ponto).
        intervals: [...path.querySelectorAll('.journey-step')].slice(1).map(step => box(step).width),
        lines: [...path.querySelectorAll('.catalog-path-line')].map(line => box(line).width),
        clear: dots.every((dot, index) => dot.left >= cover.left && dot.right <= cover.right && dot.top >= cover.top && dot.bottom <= cover.bottom
          && taken.every(other => !overlap(dot, other)) && dots.slice(index + 1).every(other => !overlap(dot, other))),
      }
    }))
    assert.equal(paths.length, 25)
    for (const [index, path] of paths.entries()) {
      const where = `trilha ${index + 1} em ${width}: ${JSON.stringify(path)}`
      // Um ponto por unidade, no máximo 10; a última trilha tem 4 cursos e 3 unidades (um par).
      const units = index === 24 ? 3 : index + 1
      assert.equal(path.total, Math.min(units, 10), where)
      assert.deepEqual(path.endDots, path.endDots.map((_, dot) => dot === path.total - 1), where)
      assert.equal(path.count, units === 1 ? '1 curso' : `${units} cursos`, where)
      assert.ok(path.clear, where)
      assert.ok(path.intervals.every(interval => interval >= 15.9), where)
      assert.ok(path.lines.every(line => line >= 3.9), where)
      // Quebra só quando não cabe (16px por intervalo, mais 20px de pontas), e nunca deixa o final só.
      if (16 * (path.total - 1) + 20 <= path.width + 0.5) assert.equal(path.rows.length, 1, where)
      if (path.rows.length > 1) {
        assert.ok(path.rows.at(-1) >= 2, where)
        wrapped.add(`${path.total}@${width}`)
      }
    }
    if (screenshots) await page.screenshot({ path: `${screenshots}/caminho-${width}.png`, fullPage: true })
  }
  // Só o caminho cheio (10 pontos) quebra, e só nas capas mais estreitas (10 pontos pedem 164px).
  assert.deepEqual([...wrapped].sort(), ['10@1100', '10@561'], 'quebra de linha fora do esperado')
  console.log('PASS: caminho de 1 a 24 cursos com no máximo 10 pontos, um ponto por par, intervalo de 16px ou mais e sem sobreposição')

  assert.deepEqual(errors, [])
  console.log('PASS: sem erros nem avisos no console')
} finally {
  await browser.close()
}
