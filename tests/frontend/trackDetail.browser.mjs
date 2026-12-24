// Executar com Vite local e playwright-core:
//   node trackDetail.browser.mjs <playwright index.mjs> <origem do Vite> [pasta para capturas de tela]
// Usa a fixture course-detail com `?competencias=N` (API fictícia); não acessa serviços externos.
// Ficha da tela da trilha: tópicos da competência de saída, separadores, chips e larguras.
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
  const sheet = page.locator('.track-sheet')
  const topics = sheet.locator('ul.track-competencies > li')
  const open = async count => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto(`${process.argv[3]}/tests/frontend/fixtures/course-detail.html?competencias=${count}`, { waitUntil: 'domcontentloaded' })
    await page.getByRole('button', { name: 'Trilhas', exact: true }).click()
    await page.getByRole('button', { name: 'Acessar', exact: true }).first().click()
    await sheet.waitFor({ timeout: 10000 })
    await page.evaluate(() => document.fonts.ready)
    // Sem a fonte do app as larguras medidas seriam as de outra fonte, mais estreita.
    assert.ok(await page.evaluate(() => [...document.fonts].some(font => font.family.includes('Montserrat') && font.status === 'loaded')), 'Montserrat não carregou')
  }

  for (const count of [3, 1, 0]) {
    await open(count)
    for (const width of [1280, 1024, 500]) {
      await page.setViewportSize({ width, height: 900 })
      const where = `${count} competências em ${width}px`
      assert.equal(await topics.count(), count, where)
      const labels = await sheet.locator('dt').allTextContents()
      assert.deepEqual(labels, ['Tema', 'Público-alvo', 'Pré-requisito', ...(count ? ['Competência de saída'] : [])], where)
      for (const text of await topics.allInnerTexts()) assert.doesNotMatch(text, /[.;]\s*$/, where)
      assert.doesNotMatch(await sheet.innerText(), /;/, where)

      const data = await sheet.evaluate(node => {
        const box = node.getBoundingClientRect()
        const elements = [...node.querySelectorAll('*')]
        const style = element => getComputedStyle(element)
        return {
          width: Math.round(box.width),
          overflow: node.scrollWidth > node.clientWidth ||
            elements.some(element => element.getBoundingClientRect().right > box.right + 0.5),
          pageScroll: document.documentElement.scrollWidth > window.innerWidth,
          smallest: Math.min(...elements
            .filter(element => [...element.childNodes].some(child => child.nodeType === 3 && child.textContent.trim()))
            .map(element => parseFloat(style(element).fontSize))),
          borders: [...node.querySelectorAll('.track-group')].map(group => style(group).borderTopWidth),
          markers: [...node.querySelectorAll('.track-competencies > li')].map(item => `${style(item).display} ${style(item).listStyleType}`),
          chips: [...node.querySelectorAll('.track-chip')].map(chip => ({
            height: chip.getBoundingClientRect().height,
            radius: parseFloat(style(chip).borderTopLeftRadius),
          })),
        }
      })
      assert.equal(data.overflow, false, `algo passa do cartão: ${where}`)
      assert.equal(data.pageScroll, false, `rolagem horizontal: ${where}`)
      assert.ok(data.smallest >= 15, `letra de ${data.smallest}px: ${where}`)
      assert.deepEqual(data.borders, ['0px', ...Array(labels.length - 1).fill('1px')], where)
      assert.deepEqual(data.markers, Array(count).fill('list-item disc'), where)
      if (width === 1280) assert.equal(data.width, 340, where)
      // Chip de uma linha é pílula (raio >= metade da altura); o de várias linhas, não.
      const single = data.chips.filter(chip => chip.height < 30)
      const wrapped = data.chips.filter(chip => chip.height >= 40)
      assert.equal(single.length + wrapped.length, data.chips.length, `${where}: ${JSON.stringify(data.chips)}`)
      assert.ok(single.length >= 3 && single.every(chip => chip.radius >= chip.height / 2), `pílula: ${JSON.stringify(single)}`)
      // Em 1024px a ficha empilha e fica larga o bastante para o nome longo caber numa linha.
      if (width !== 1024) assert.ok(wrapped.length >= 1 && wrapped.every(chip => chip.radius < chip.height / 2), `${where}: ${JSON.stringify(data.chips)}`)
      if (screenshots) await page.screenshot({ path: `${screenshots}/ficha-${count}-${width}.png`, fullPage: true })
      console.log(`PASS: ${where}: cartão ${data.width}px, ${data.chips.length} chips (${wrapped.length} quebrado), menor letra ${data.smallest}px`)
    }
  }

  // O chip do pré-requisito continua abrindo a trilha exigida.
  await open(3)
  await page.getByRole('button', { name: 'Abrir a trilha T2' }).click()
  await page.getByRole('heading', { name: 'Trilha exigida' }).waitFor({ timeout: 5000 })
  console.log('PASS: o chip do pré-requisito abre a trilha exigida')

  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
