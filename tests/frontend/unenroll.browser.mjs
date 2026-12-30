// Executar com Vite local e playwright-core:
//   node unenroll.browser.mjs <playwright index.mjs> <origem do Vite> [pasta para capturas de tela]
// Usa a fixture course-detail com `?cancelar=1` (API fictícia); não acessa serviços externos.
// `BROWSER_CHANNEL` troca o navegador (padrão: Edge).
import assert from 'node:assert/strict'
import process from 'node:process'
import { pathToFileURL } from 'node:url'

const { chromium } = await import(pathToFileURL(process.argv[2]).href)
const screenshots = process.argv[4]
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge', headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
  await page.route('**/*', async route => {
    const url = new URL(route.request().url())
    if (url.hostname === '127.0.0.1' || url.hostname === 'localhost' || url.protocol === 'data:') await route.continue()
    else await route.abort()
  })

  const course = page.getByRole('dialog')
  const confirm = page.getByRole('alertdialog')
  const chip = course.locator('.course-detail-unenroll')
  const go = course.locator('.course-detail-go')
  const keep = confirm.getByRole('button', { name: 'Manter inscrição' })
  const drop = confirm.locator('.unenroll-drop')
  const nav = name => page.locator('.lms-nav').getByRole('button', { name, exact: true }).click()
  const bodyOverflow = () => page.evaluate(() => document.body.style.overflow)
  const focused = () => page.evaluate(() => document.activeElement?.getAttribute('aria-label') || document.activeElement?.textContent)
  const requests = pattern => page.evaluate(source => window.fixtureRequests.filter(line => new RegExp(source).test(line)), pattern.source)
  const count = async pattern => (await requests(pattern)).length
  const deletes = () => count(/^DELETE \/students\/S1\/enrollments\//)
  const shot = async name => { if (screenshots) await page.screenshot({ path: `${screenshots}/${name}.png` }) }
  const open = async query => {
    await page.goto('about:blank')
    await page.goto(`${process.argv[3]}/tests/frontend/fixtures/course-detail.html?cancelar=1${query}`, { waitUntil: 'domcontentloaded' })
  }
  const openTrack = async () => {
    await open('')
    await nav('Trilhas')
    await page.getByRole('button', { name: 'Acessar' }).first().click()
    await page.getByRole('list', { name: 'Cursos da trilha' }).waitFor({ timeout: 5000 })
  }
  const pill = name => page.getByRole('button', { name, exact: true })
  // Só o pop-up do curso continua aberto, com o fundo travado e o foco de volta na etiqueta.
  const backToCourse = async label => {
    await confirm.waitFor({ state: 'detached', timeout: 3000 })
    assert.equal(await course.count(), 1, label)
    assert.equal(await bodyOverflow(), 'hidden', label)
    assert.equal(await focused(), 'Cancelar inscrição', label)
    assert.equal(await deletes(), 0, label)
  }

  // ── Trilha ─────────────────────────────────────────────────────────────────────────────────────
  await openTrack()
  await pill('Curso novo').click()
  await course.waitFor()
  assert.equal(await chip.count(), 0)
  await page.keyboard.press('Escape')
  await course.waitFor({ state: 'detached' })
  assert.equal(await bodyOverflow(), '')

  await pill('Curso matriculado').click()
  assert.equal(await chip.count(), 1)
  const line = await course.locator('.course-detail-chips').boundingBox()
  const box = await chip.boundingBox()
  assert.ok(Math.abs(line.x + line.width - (box.x + box.width)) < 1, 'etiqueta encostada à direita')
  await shot('trilha-1280-popup')
  console.log('PASS: a etiqueta só aparece no curso com inscrição cancelável, à direita')

  await chip.click()
  await confirm.waitFor()
  assert.equal(await focused(), 'Manter inscrição')
  assert.equal(await confirm.locator('.unenroll-course').textContent(), 'Curso matriculado')
  const card = await confirm.boundingBox()
  const top = await keep.boundingBox()
  const bottom = await drop.boundingBox()
  assert.equal(Math.round(card.width), 440)
  assert.ok(top.y < bottom.y && top.width === bottom.width && top.width > 350, 'botões um embaixo do outro')
  for (const key of ['Tab', 'Tab', 'Tab', 'Tab', 'Shift+Tab', 'Shift+Tab', 'Shift+Tab', 'Shift+Tab']) {
    await page.keyboard.press(key)
    assert.equal(await page.evaluate(() => Boolean(document.activeElement?.closest('[role="alertdialog"]'))), true, key)
  }
  await shot('trilha-1280-confirmacao')
  console.log('PASS: confirmação de 440px, foco em "Manter", botões empilhados e Tab preso nela')

  await page.keyboard.press('Escape')
  await backToCourse('Esc')
  await chip.click()
  await confirm.getByRole('button', { name: 'Fechar' }).click()
  await backToCourse('X')
  await chip.click()
  await page.mouse.click(5, 5)
  await backToCourse('clique fora')
  await chip.click()
  await keep.click()
  await backToCourse('Manter')
  // O pop-up do curso, sozinho de novo, volta a responder a Tab e Esc.
  await page.keyboard.press('Shift+Tab')
  assert.equal(await page.evaluate(() => Boolean(document.activeElement?.closest('[role="dialog"]'))), true)
  await page.keyboard.press('Escape')
  await course.waitFor({ state: 'detached' })
  assert.equal(await bodyOverflow(), '')
  assert.equal(await focused(), 'Curso matriculado')
  console.log('PASS: Manter, Esc, X e clique fora fecham só a confirmação, sem chamar a API')

  // Falha: mensagem dentro da confirmação, inscrição mantida.
  await pill('Curso matriculado').click()
  await page.evaluate(() => {
    window.failUnenroll = true
    window.unenrollGate = new Promise(resolve => { window.releaseUnenroll = resolve })
  })
  await chip.click()
  await drop.click()
  assert.equal(await drop.textContent(), 'Cancelando…')
  assert.equal(await drop.isDisabled(), true)
  assert.equal(await keep.isDisabled(), true)
  assert.equal(await confirm.getByRole('button', { name: 'Fechar' }).isDisabled(), true)
  await page.keyboard.press('Escape')
  await page.mouse.click(5, 5)
  await page.keyboard.press('Tab')
  assert.equal(await confirm.count(), 1)
  assert.equal(await course.count(), 1)
  await shot('trilha-1280-cancelando')
  await page.evaluate(() => window.releaseUnenroll())
  await confirm.getByRole('alert').waitFor({ timeout: 3000 })
  assert.equal(await confirm.getByRole('alert').textContent(), 'Curso concluído não pode ser cancelado.')
  assert.equal(await focused(), 'Manter inscrição')
  assert.equal(await drop.textContent(), 'Cancelar inscrição')
  await shot('trilha-1280-falha')
  await keep.click()
  await confirm.waitFor({ state: 'detached' })
  assert.equal(await chip.count(), 1)
  assert.equal(await deletes(), 1)
  console.log('PASS: "Cancelando…" trava tudo; a falha aparece na confirmação e a inscrição fica')

  // Sucesso: a confirmação fecha, o curso continua aberto, sem inscrição.
  await page.evaluate(() => { window.failUnenroll = false; window.unenrollGate = undefined })
  const listsBefore = await count(/^GET \/students\/S1\/courses$/)
  await chip.click()
  assert.equal(await confirm.getByRole('alert').count(), 0, 'a falha anterior não volta')
  await drop.click()
  await confirm.waitFor({ state: 'detached', timeout: 3000 })
  assert.equal(await course.count(), 1)
  assert.equal(await chip.count(), 0)
  assert.equal(await course.locator('.course-detail-progress').textContent(), 'Não iniciado')
  assert.equal(await focused(), 'Ir para o curso')
  assert.equal(await bodyOverflow(), 'hidden')
  assert.equal(await deletes(), 2)
  assert.ok((await count(/^GET \/students\/S1\/courses$/)) > listsBefore)
  await shot('trilha-1280-cancelado')
  await page.keyboard.press('Escape')
  await course.waitFor({ state: 'detached' })
  assert.equal(await bodyOverflow(), '')
  console.log('PASS: cancelado, o pop-up fica sem inscrição e o foco vai para "Ir para o curso"')

  // Voltar do navegador com a confirmação aberta não deixa a rolagem presa.
  await openTrack()
  await pill('Curso matriculado').click()
  await chip.click()
  await confirm.waitFor()
  await page.goBack()
  await page.getByRole('list', { name: 'Trilhas', exact: true }).waitFor({ timeout: 3000 })
  assert.equal(await course.count() + await confirm.count(), 0)
  assert.equal(await bodyOverflow(), '')
  console.log('PASS: Voltar do navegador fecha os dois e libera a rolagem')

  // Par: cada versão tem a sua, e a confirmação diz qual.
  await open('&pares=1')
  await nav('Trilhas')
  await page.getByRole('button', { name: 'Acessar' }).first().click()
  await page.getByRole('button', { name: 'Agentes de IA', exact: true }).click()
  assert.equal(await chip.count(), 1)
  await shot('par-1280-popup')
  await chip.click()
  assert.equal(await confirm.locator('.unenroll-course').textContent(), 'Agentes de IA · Essentials')
  await shot('par-1280-confirmacao')
  await page.setViewportSize({ width: 375, height: 800 })
  await shot('par-375-confirmacao')
  const small = await confirm.boundingBox()
  assert.ok(small.x >= 0 && small.x + small.width <= 375)
  assert.ok((await keep.boundingBox()).y < (await drop.boundingBox()).y)
  await keep.click()
  await confirm.waitFor({ state: 'detached' })
  assert.ok(await page.evaluate(() => [...document.querySelectorAll('.modal-card')].every(el => el.scrollWidth <= el.clientWidth)))
  await course.locator('.modal-close').scrollIntoViewIfNeeded()
  await shot('par-375-popup')
  await page.setViewportSize({ width: 1280, height: 800 })
  console.log('PASS: no par, só a versão cancelável tem etiqueta; em 375px tudo cabe')

  // ── Início ─────────────────────────────────────────────────────────────────────────────────────
  await open('&vitrine=0&home=1')
  await page.locator('.home-featured').waitFor({ timeout: 10000 })
  const title = 'Curso matriculado e fechado'
  await page.locator('.home-featured').getByRole('button', { name: title }).click()
  await chip.waitFor()
  const studyBefore = await count(/^GET \/students\/S1\/study-time$/)
  const trackBefore = await count(/^GET \/students\/S1\/last-track$/)
  await chip.click()
  await drop.click()
  await confirm.waitFor({ state: 'detached', timeout: 3000 })
  assert.equal(await course.count(), 1)
  assert.equal(await chip.count(), 0)
  assert.equal(await course.locator('.course-detail-progress').textContent(), 'Não iniciado')
  await page.waitForTimeout(500)
  assert.ok((await count(/^GET \/students\/S1\/study-time$/)) > studyBefore, 'tempo de estudo')
  assert.ok((await count(/^GET \/students\/S1\/last-track$/)) > trackBefore, 'última trilha')
  await page.keyboard.press('Escape')
  await course.waitFor({ state: 'detached' })
  assert.equal(await page.locator('.home-featured').getByRole('button', { name: title }).count(), 0)
  console.log('PASS: no Início, o curso sai dos matriculados e o tempo de estudo é pedido de novo')

  // ── Minha jornada ──────────────────────────────────────────────────────────────────────────────
  await open('&vitrine=0&home=1')
  await page.locator('.home-featured').waitFor({ timeout: 10000 })
  await nav('Minha jornada')
  const journeyCard = page.locator('.journey').getByRole('button', { name: title, exact: true })
  await journeyCard.first().click()
  await chip.waitFor()
  const journeyBefore = await count(/^GET \/students\/S1\/journey$/)
  await chip.click()
  await drop.click()
  await confirm.waitFor({ state: 'detached', timeout: 3000 })
  assert.equal(await course.count(), 1)
  assert.equal(await chip.count(), 0)
  await page.locator('.journey-section').first().waitFor({ timeout: 3000 })
  assert.ok((await count(/^GET \/students\/S1\/journey$/)) > journeyBefore, 'jornada')
  assert.equal(await journeyCard.count(), 0)
  await shot('jornada-1280-cancelado')
  await page.keyboard.press('Escape')
  await course.waitFor({ state: 'detached' })
  assert.equal(await bodyOverflow(), '')
  console.log('PASS: na jornada, o curso some e o pop-up continua aberto')

  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
