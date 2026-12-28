// Executar com Vite local e playwright-core:
//   node courseDetail.browser.mjs <playwright index.mjs> <origem do Vite> [pasta para capturas de tela]
// Usa a fixture course-detail (API fictícia); não acessa serviços externos.
import assert from 'node:assert/strict'
import process from 'node:process'
import { pathToFileURL } from 'node:url'

const { chromium } = await import(pathToFileURL(process.argv[2]).href)
const screenshots = process.argv[4]
const browser = await chromium.launch({ channel: 'msedge', headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  const errors = []
  const dialogs = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('dialog', async dialog => { dialogs.push(dialog.message()); await dialog.dismiss() })
  await page.route('**/*', async route => {
    const url = new URL(route.request().url())
    if (url.hostname === '127.0.0.1' || url.hostname === 'localhost' || url.protocol === 'data:') await route.continue()
    else await route.abort()
  })
  await page.goto(`${process.argv[3]}/tests/frontend/fixtures/course-detail.html`, { waitUntil: 'domcontentloaded' })
  await page.getByRole('button', { name: 'Trilhas', exact: false }).first().click()
  await page.getByRole('button', { name: 'Acessar' }).first().click()
  await page.getByRole('list', { name: 'Cursos da trilha' }).waitFor({ timeout: 5000 })

  const dialog = page.getByRole('dialog')
  const close = dialog.getByRole('button', { name: 'Fechar' })
  const go = dialog.locator('.course-detail-go')
  const bodyOverflow = () => page.evaluate(() => document.body.style.overflow)
  const focused = () => page.evaluate(() => document.activeElement?.getAttribute('aria-label') || document.activeElement?.textContent)
  // Abrir a trilha também envia o registro da visita, que não é assunto deste teste.
  const posts = () => page.evaluate(() => window.fixtureRequests.filter(line => line.startsWith('POST') && !line.endsWith('/visit')))
  const isClosed = async () => assert.equal(await dialog.count(), 0)

  // Abre pela pílula e pelo "Acessar"; foco no X; rolagem do fundo bloqueada.
  const pill = page.getByRole('button', { name: 'Curso matriculado', exact: true })
  await pill.click()
  await dialog.waitFor({ timeout: 3000 })
  assert.equal(await focused(), 'Fechar')
  assert.equal(await bodyOverflow(), 'hidden')
  assert.equal(await page.getByRole('dialog', { name: 'Curso matriculado' }).count(), 1)
  console.log('PASS: clique na pílula abre o pop-up com nome acessível, foco no X e rolagem bloqueada')

  // Tab e Shift+Tab circulam dentro do pop-up, inclusive depois de clicar num texto.
  const inside = () => page.evaluate(() => Boolean(document.activeElement?.closest('[role="dialog"]')))
  for (const key of ['Tab', 'Tab', 'Tab', 'Shift+Tab', 'Shift+Tab', 'Shift+Tab']) {
    await page.keyboard.press(key)
    assert.equal(await inside(), true, key)
  }
  await dialog.locator('.course-detail-description').click()
  await page.keyboard.press('Shift+Tab')
  assert.equal(await focused(), 'Ir para o curso')
  await page.keyboard.press('Tab')
  assert.equal(await focused(), 'Fechar')
  console.log('PASS: Tab e Shift+Tab não escapam do pop-up')

  await page.keyboard.press('Escape')
  await isClosed()
  assert.equal(await bodyOverflow(), '')
  assert.equal(await focused(), 'Curso matriculado')
  console.log('PASS: Esc fecha, restaura a rolagem e devolve o foco à pílula')

  const access = page.getByRole('button', { name: 'Acessar Curso matriculado' })
  await access.click()
  await close.click()
  await isClosed()
  assert.equal(await focused(), 'Acessar Curso matriculado')
  assert.equal(await bodyOverflow(), '')
  console.log('PASS: o X fecha e o foco volta ao "Acessar" de origem')

  await access.click()
  // Arrastar de dentro do cartão até o fundo não fecha.
  const title = await dialog.locator('.course-detail-title').boundingBox()
  await page.mouse.move(title.x + 5, title.y + 5)
  await page.mouse.down()
  await page.mouse.move(5, 5)
  await page.mouse.up()
  assert.equal(await dialog.count(), 1)
  await page.mouse.click(5, 5)
  await isClosed()
  assert.equal(await focused(), 'Acessar Curso matriculado')
  assert.equal(await bodyOverflow(), '')
  console.log('PASS: clique no fundo fecha; arrastar de dentro para fora não fecha')

  // Larguras pedidas: nome no alto, chips na mesma linha logo abaixo; cartão dentro da tela; sem rolagem lateral.
  for (const width of [1280, 1024, 500]) {
    await page.setViewportSize({ width, height: 700 })
    for (const name of ['Curso matriculado', 'Curso novo', 'Curso sem dados']) {
      await page.getByRole('button', { name, exact: true }).click()
      const metrics = await page.evaluate(() => {
        const box = element => element?.getBoundingClientRect()
        const card = document.querySelector('.modal-card')
        return {
          card: box(card),
          chips: [...card.querySelectorAll('.course-detail-chip')].map(box),
          title: box(card.querySelector('.course-detail-title')),
          sideScroll: card.scrollWidth > card.clientWidth || document.documentElement.scrollWidth > innerWidth,
          innerScroll: card.scrollHeight > card.clientHeight,
          text: card.textContent,
        }
      })
      assert.ok(metrics.card.left >= 0 && metrics.card.right <= width && metrics.card.top >= 0 && metrics.card.bottom <= 700, `${width} ${name}`)
      assert.equal(metrics.sideScroll, false, `${width} ${name}`)
      if (width > 674) assert.equal(Math.round(metrics.card.width), 674)
      if (name === 'Curso sem dados') {
        assert.equal(metrics.chips.length, 0)
        assert.doesNotMatch(metrics.text, /Capítulos|null|undefined/)
      } else {
        assert.equal(metrics.chips.length, 2)
        assert.equal(metrics.chips[0].top, metrics.chips[1].top)
        assert.ok(metrics.chips[0].right < metrics.chips[1].left && metrics.title.bottom <= metrics.chips[0].top)
      }
      // Trinta capítulos passam da altura: rola dentro do pop-up e o botão continua alcançável.
      assert.equal(metrics.innerScroll, name === 'Curso novo', `${width} ${name}`)
      if (screenshots) await page.screenshot({ path: `${screenshots}/popup-${width}-${name.split(' ')[1]}.png` })
      if (name === 'Curso novo') await go.scrollIntoViewIfNeeded()
      await page.keyboard.press('Escape')
      await isClosed()
    }
    console.log(`PASS: layout em ${width}px (nome no alto, chips lado a lado abaixo, dados ausentes, rolagem interna)`)
  }
  await page.setViewportSize({ width: 1280, height: 800 })

  // Inscrição recusada: mensagem no pop-up, que continua aberto.
  await page.getByRole('button', { name: 'Curso novo', exact: true }).click()
  await page.evaluate(() => {
    window.failEnroll = true
    window.enrollGate = new Promise(resolve => { window.releaseEnroll = resolve })
  })
  await go.click()
  assert.equal(await go.textContent(), 'Inscrevendo…')
  assert.equal(await go.isDisabled(), true)
  await page.keyboard.press('Tab')
  assert.equal(await inside(), true)
  await page.evaluate(() => window.releaseEnroll())
  await dialog.getByRole('alert').waitFor({ timeout: 3000 })
  assert.equal(await dialog.getByRole('alert').textContent(), 'Inscrição recusada no teste.')
  assert.equal(await go.textContent(), 'Ir para o curso')
  assert.equal(await go.isDisabled(), false)
  assert.deepEqual(await posts(), ['POST /students/S1/enroll/C2'])
  assert.deepEqual(dialogs, [])
  console.log('PASS: "Inscrevendo…" desabilitado; falha aparece no pop-up, sem alert, e ele fica aberto')

  // Fechar durante a inscrição não abre o curso depois.
  await page.evaluate(() => {
    window.failEnroll = false
    window.enrollGate = new Promise(resolve => { window.releaseEnroll = resolve })
  })
  await go.click()
  await close.click()
  await page.evaluate(() => window.releaseEnroll())
  await page.waitForTimeout(300)
  await page.getByRole('list', { name: 'Cursos da trilha' }).waitFor()
  assert.equal(await page.getByRole('button', { name: 'Abrir menu da plataforma' }).count(), 0)
  console.log('PASS: fechar durante a inscrição não abre o curso')

  // Sem matrícula (C3): faz o POST e abre o player.
  await page.evaluate(() => { window.enrollGate = undefined })
  await page.getByRole('button', { name: 'Curso sem dados', exact: true }).click()
  await go.click()
  await page.getByRole('button', { name: 'Abrir menu da plataforma' }).waitFor({ timeout: 5000 })
  assert.equal((await posts()).filter(line => line.endsWith('/enroll/C3')).length, 1)
  assert.equal(await bodyOverflow(), '')
  console.log('PASS: sem matrícula, inscreve (um POST), abre o player e libera a rolagem')

  // Voltar do player reabre a trilha sem pop-up; com matrícula, abre sem novo POST.
  await page.goBack()
  await page.getByRole('list', { name: 'Cursos da trilha' }).waitFor({ timeout: 5000 })
  await isClosed()
  const enrollPosts = async () => (await posts()).filter(line => line.includes('/enroll/'))
  const before = await enrollPosts()
  await pill.click()
  await go.click()
  await page.getByRole('button', { name: 'Abrir menu da plataforma' }).waitFor({ timeout: 5000 })
  assert.deepEqual(await enrollPosts(), before)
  console.log('PASS: com matrícula, abre o player sem POST de inscrição')

  // Voltar do navegador com o pop-up aberto leva à lista e não deixa a rolagem presa.
  await page.goBack()
  await page.getByRole('list', { name: 'Cursos da trilha' }).waitFor({ timeout: 5000 })
  await pill.click()
  await page.goBack()
  await page.getByRole('list', { name: 'Trilhas', exact: true }).waitFor({ timeout: 3000 })
  await isClosed()
  assert.equal(await bodyOverflow(), '')
  console.log('PASS: Voltar do navegador fecha a trilha e o pop-up e libera a rolagem')

  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
