// Dashboard real com API fictícia; somente servidor local de fixtures.
// node tests/frontend/coursePlanning.browser.mjs CAMINHO/playwright-core/index.mjs http://127.0.0.1:PORTA
import assert from 'node:assert/strict'
import process from 'node:process'
import { pathToFileURL } from 'node:url'

const origin = new URL(process.argv[3])
if (origin.protocol !== 'http:' || !['127.0.0.1', 'localhost', '[::1]'].includes(origin.hostname)) {
  throw new Error('Este teste aceita apenas servidor HTTP de loopback')
}
const { chromium } = await import(pathToFileURL(process.argv[2]).href)
const browser = await chromium.launch({ channel: 'msedge', headless: true })
const passed = []
try {
  const page = await browser.newPage()
  const errors = []
  const unexpectedRequests = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('dialog', dialog => dialog.dismiss())
  await page.route('**/*', async route => {
    const url = new URL(route.request().url())
    if (url.origin === origin.origin || url.protocol === 'data:') await route.continue()
    else {
      unexpectedRequests.push(url.origin)
      await route.abort()
    }
  })
  const open = mode => page.goto(`${origin.origin}/tests/frontend/fixtures/course-planning.html?mode=${mode}`, { waitUntil: 'domcontentloaded' })
  const card = title => page.getByText(title, { exact: true }).locator('..')
  const requests = () => page.evaluate(() => window.fixtureRequests)
  const opens = () => page.evaluate(() => window.fixtureOpens)
  const assertPlanned = async title => {
    const button = card(title).getByRole('button', { name: 'Em breve', exact: true })
    await button.waitFor()
    assert.equal(await button.isDisabled(), true)
    // HTMLElement.click também deve respeitar disabled, sem matrícula/abertura.
    await button.evaluate(element => element.click())
  }

  await open('public')
  await assertPlanned('Planejado fictício novo')
  await assertPlanned('Planejado fictício com matrícula antiga')
  assert.equal(await card('Publicado indisponível fictício').getByRole('button', { name: 'Indisponível', exact: true }).isDisabled(), true)
  assert.equal(await page.getByText('Publicado oculto fictício', { exact: true }).count(), 0)
  assert.equal((await requests()).filter(request => request.method === 'POST').length, 0)
  assert.deepEqual(await opens(), [])
  passed.push('PASS: planejados visíveis ficam Em breve sem matrícula ou abertura; ocultos não são descobertos')

  await card('Publicado fictício').getByRole('button', { name: 'Inscrever', exact: true }).click()
  await card('Publicado fictício').getByRole('button', { name: 'Acessar', exact: true }).click()
  assert.deepEqual(await opens(), ['published'])
  assert.deepEqual((await requests()).filter(request => request.method === 'POST').map(request => request.courseCode), ['published'])
  passed.push('PASS: curso publicado executável permite matrícula e abertura')

  await card('Legado fictício').getByRole('button', { name: 'Inscrever', exact: true }).click()
  await card('Legado fictício').getByRole('button', { name: 'Acessar', exact: true }).click()
  assert.deepEqual(await opens(), ['published', 'legacy'])
  assert.deepEqual((await requests()).filter(request => request.method === 'POST').map(request => request.courseCode), ['published', 'legacy'])
  passed.push('PASS: payload legado continua permitindo matrícula e abertura')

  await open('enrolled')
  await page.getByRole('button', { name: 'Meus Cursos', exact: true }).click()
  await assertPlanned('Planejado fictício com matrícula antiga')
  assert.equal((await requests()).some(request => request.path.includes('/progress/') && request.courseCode === 'planned-old'), false)
  assert.equal((await requests()).filter(request => request.method === 'POST').length, 0)
  assert.deepEqual(await opens(), [])
  passed.push('PASS: matrícula antiga não libera planejado nem consulta progresso inacessível')

  await card('Publicado oculto fictício').getByRole('button', { name: 'Acessar', exact: true }).click()
  assert.deepEqual(await opens(), ['hidden-published'])
  await page.getByRole('button', { name: 'Todos os Cursos', exact: true }).click()
  await card('Publicado fictício').getByRole('button', { name: 'Acessar', exact: true }).waitFor()
  assert.equal(await page.getByText('Publicado oculto fictício', { exact: true }).count(), 0)
  passed.push('PASS: ocultação do catálogo preserva acesso de publicado já matriculado')

  assert.deepEqual(errors, [])
  assert.deepEqual(unexpectedRequests, [])
  console.log(passed.join('\n'))
  console.log(`TOTAL: ${passed.length} cenários aprovados`)
} finally {
  await browser.close()
}
