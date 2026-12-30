// Percentual medido e status do curso nas telas do aluno, inclusive na volta do curso sem recarregar.
// Executar com Vite local e playwright-core; não acessa serviços externos. Usa a fixture student-progress.
// Uso: node tests/frontend/studentProgress.browser.mjs <playwright-core/index.mjs> <url do Vite>
// Usa Edge já instalado (BROWSER_CHANNEL troca o navegador).
import assert from 'node:assert/strict'
import process from 'node:process'
import { pathToFileURL } from 'node:url'

const { chromium } = await import(pathToFileURL(process.argv[2]).href)
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge', headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.route('**/*', async route => {
    const url = new URL(route.request().url())
    if (url.hostname === '127.0.0.1' || url.hostname === 'localhost' || url.protocol === 'data:') await route.continue()
    else await route.abort()
  })

  const fixture = `${process.argv[3]}/tests/frontend/fixtures/student-progress.html`
  const server = values => page.evaluate(next => { Object.assign(window.server, next) }, values)
  const menu = () => page.getByRole('button', { name: 'Abrir menu da plataforma' })
  // Volta do curso pelo menu do cabeçalho do player, como o aluno faz.
  const leaveCourse = async tab => {
    await menu().click()
    await page.getByRole('button', { name: tab, exact: true }).click()
  }
  const summary = async () => {
    await page.locator('[aria-label="Resumo"][aria-busy="false"]').waitFor({ timeout: 5000 })
    return (await page.locator('.home-summary-item').first().innerText()).replace(/\s+/g, ' ')
  }
  const featured = page.locator('.home-featured')
  const bar = () => featured.getByRole('progressbar').getAttribute('aria-valuenow')

  await page.goto(fixture, { waitUntil: 'domcontentloaded' })
  await featured.waitFor({ timeout: 10000 })
  await page.evaluate(() => { window.sameDocument = true })
  assert.equal(await bar(), '0')
  assert.match(await summary(), /^0 Cursos em andamento/i)

  // Abrir o curso cria a sessão; na volta ele está em 0% e conta como em andamento.
  await featured.getByRole('button', { name: 'Continuar' }).click()
  await menu().waitFor({ timeout: 5000 })
  await page.waitForFunction(() => window.server.sessions === 1)
  await leaveCourse('Início')
  await featured.waitFor({ timeout: 5000 })
  assert.match(await summary(), /^1 Curso em andamento/i)
  assert.equal(await bar(), '0')
  assert.equal(await featured.getByRole('button', { name: 'Continuar' }).count(), 1)
  console.log('PASS: home do IAClube, curso aberto em 0% conta como em andamento')

  // O número muda enquanto a pessoa está no curso: a volta traz o novo, no mesmo documento.
  for (const [percent, shown] of [[40, '40'], [null, '50']]) {
    await featured.getByRole('button', { name: 'Continuar' }).click()
    await menu().waitFor({ timeout: 5000 })
    await server({ percent })
    await leaveCourse('Início')
    await featured.waitFor({ timeout: 5000 })
    await summary()
    assert.equal(await bar(), shown, `barra com progress_percent ${percent}`)
  }
  assert.equal(await page.evaluate(() => window.sameDocument), true)
  console.log('PASS: barra mostra 40% medido; sem o campo, a estimativa antiga; volta sem recarregar')

  // Jornada: botão, anel, painel e Situação seguem o status; o pop-up também.
  await featured.getByRole('button', { name: 'Continuar' }).click()
  await menu().waitFor({ timeout: 5000 })
  await server({ percent: 0 })
  await leaveCourse('Minha jornada')
  const card = page.locator('.journey-card').first()
  await card.waitFor({ timeout: 5000 })
  assert.equal(await card.getByRole('button', { name: 'Continuar' }).count(), 1)
  assert.equal(await card.getByRole('img', { name: '0 por cento concluído' }).count(), 1)
  const panel = page.locator('.journey-panel')
  assert.match((await panel.innerText()).replace(/\s+/g, ' '), /1 em andamento/)
  assert.match(await panel.locator('.journey-panel-name').innerText(), /Curso de cinco capítulos/)
  await card.getByRole('button', { name: 'Curso de cinco capítulos' }).click()
  await page.getByRole('dialog').getByText('Em andamento · 0%').waitFor({ timeout: 5000 })
  await page.keyboard.press('Escape')
  console.log('PASS: jornada e detalhe mostram o curso em 0% como em andamento')

  // Jornada: a volta do curso também traz o número novo.
  await card.getByRole('button', { name: 'Continuar' }).click()
  await menu().waitFor({ timeout: 5000 })
  await server({ percent: 17 })
  await leaveCourse('Minha jornada')
  await page.getByRole('img', { name: '17 por cento concluído' }).waitFor({ timeout: 5000 })
  console.log('PASS: jornada traz o percentual novo na volta do curso')

  // Evento: status, barra da lista "Meus Cursos" e detalhe.
  await page.goto(`${fixture}?event=1`, { waitUntil: 'domcontentloaded' })
  await featured.waitFor({ timeout: 10000 })
  await featured.getByRole('button', { name: 'Continuar' }).click()
  await menu().waitFor({ timeout: 5000 })
  await page.waitForFunction(() => window.server.sessions === 1)
  await leaveCourse('Início')
  await featured.getByText('Em andamento').waitFor({ timeout: 5000 })
  assert.match(await summary(), /^1 /)
  await server({ percent: 40 })
  await page.getByRole('button', { name: 'Meus Cursos', exact: true }).click()
  // A lista do evento usa o progresso já carregado: abrir e voltar do curso busca de novo.
  await page.getByRole('button', { name: 'Acessar' }).click()
  await menu().waitFor({ timeout: 5000 })
  await leaveCourse('Meus Cursos')
  await page.getByText('40%', { exact: true }).waitFor({ timeout: 5000 })
  console.log('PASS: evento mostra "Em andamento" em 0% e 40% na lista "Meus Cursos"')

  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
