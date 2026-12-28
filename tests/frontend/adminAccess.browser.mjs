// Executar com Vite local e playwright-core; não acessa serviços externos.
import assert from 'node:assert/strict'
import process from 'node:process'
import { pathToFileURL } from 'node:url'

const { chromium } = await import(pathToFileURL(process.argv[2]).href)
const browser = await chromium.launch({ channel: 'msedge', headless: true })
try {
  const page = await browser.newPage()
  const errors = []
  const unexpectedRequests = []
  page.on('pageerror', error => errors.push(error.message))
  await page.route('**/*', async route => {
    const url = new URL(route.request().url())
    if (url.hostname === '127.0.0.1' || url.hostname === 'localhost' || url.protocol === 'data:') {
      await route.continue()
    } else {
      unexpectedRequests.push(url.origin)
      await route.abort()
    }
  })
  await page.goto(`${process.argv[3]}/tests/frontend/fixtures/admin-access.html`, { waitUntil: 'domcontentloaded' })
  await page.getByRole('button', { name: 'Acompanhamento', exact: true }).click()
  await page.getByRole('button', { name: 'Acessos e perfis', exact: true }).click()
  await page.getByRole('heading', { level: 2, name: 'Acessos e perfis' }).waitFor({ timeout: 5000 })
  await page.getByText('Logins bem-sucedidos', { exact: true }).waitFor()
  await page.getByLabel(/^Evento/).selectOption('12')
  await page.getByLabel(/^Perfil/).selectOption('pf')
  await page.getByRole('button', { name: 'Aplicar filtros', exact: true }).click()
  await page.waitForFunction(() => window.fixtureRequests.some(url => url.includes('/admin/insights/summary?') && url.includes('event_id=12') && url.includes('person_type=pf')))
  assert.deepEqual(errors, [])
  assert.deepEqual(unexpectedRequests, [])
  console.log('PASS: aba Acessos e perfis renderiza e aplica filtros sem erro JavaScript')
} finally {
  await browser.close()
}
