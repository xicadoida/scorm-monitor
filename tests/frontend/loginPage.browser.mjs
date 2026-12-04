// Requer Vite em 127.0.0.1:5173 e caminho de playwright-core como argumento.
// Usa Edge já instalado; não baixa navegador nem envia dados à API real.
import assert from 'node:assert/strict'
import process from 'node:process'
import { pathToFileURL } from 'node:url'
import { mkdir } from 'node:fs/promises'
import { dirname } from 'node:path'

const { chromium } = await import(pathToFileURL(process.argv[2]).href)
const browser = await chromium.launch({ channel: 'msedge', headless: true })
const results = []
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
  const unexpectedRequests = []
  await page.route('**/*', async route => {
    const url = new URL(route.request().url())
    if (url.hostname === '127.0.0.1' || url.hostname === 'localhost' || url.protocol === 'data:') {
      await route.continue()
    } else {
      unexpectedRequests.push(url.origin)
      await route.abort()
    }
  })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  const baseUrl = process.argv[3] || 'http://127.0.0.1:5173'
  const open = mode => page.goto(`${baseUrl}/tests/frontend/fixtures/login.html?mode=${mode}`, { waitUntil: 'domcontentloaded' })
  for (const mode of ['legacy', 'current']) {
    await open(mode)
    await page.getByLabel('E-mail', { exact: true }).fill('fixture@tests.invalid')
    await page.getByLabel('Senha', { exact: true }).fill('fixture-password')
    await page.getByRole('button', { name: 'Entrar', exact: true }).click()
    await page.getByRole('button', { name: 'Enviar novo link de confirmação', exact: true }).waitFor()
    if (mode === 'legacy') {
      await page.getByLabel('E-mail', { exact: true }).fill('other@tests.invalid')
      assert.equal(await page.getByRole('button', { name: 'Enviar novo link de confirmação', exact: true }).count(), 0)
    }
    results.push(`PASS: aviso pendente com API ${mode}`)
  }
  await open('legacy')
  await page.getByText('Não recebeu a confirmação de e-mail?', { exact: true }).click()
  await page.getByRole('button', { name: 'Reenviar confirmação de e-mail', exact: true }).click()
  assert.equal(await page.getByLabel('Senha', { exact: true }).count(), 0)
  await page.getByLabel('E-mail', { exact: true }).fill('fixture@tests.invalid')
  await page.getByRole('button', { name: 'Reenviar link', exact: true }).click()
  await page.getByRole('status').waitFor()
  const request = JSON.parse(await page.locator('#qa-result').textContent())
  assert.deepEqual(request.body, { email: 'fixture@tests.invalid', event_slug: 'fixture-event' })
  results.push('PASS: reenvio direto sem senha e com contexto do evento')

  await open('limited')
  await page.getByText('Não recebeu a confirmação de e-mail?', { exact: true }).click()
  await page.getByRole('button', { name: 'Reenviar confirmação de e-mail', exact: true }).click()
  await page.getByLabel('E-mail', { exact: true }).fill('fixture@tests.invalid')
  await page.getByRole('button', { name: 'Reenviar link', exact: true }).click()
  await page.getByRole('alert').filter({ hasText: 'Aguarde 2 minuto(s)' }).waitFor()
  results.push('PASS: limite 429 mostra espera antes de novo pedido')

  await open('confirmed')
  await page.getByLabel('E-mail', { exact: true }).fill('fixture@tests.invalid')
  await page.getByLabel('Senha', { exact: true }).fill('fixture-password')
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await page.getByText('Sessão fictícia iniciada', { exact: true }).waitFor()
  assert.equal(await page.getByRole('button').count(), 0)
  results.push('PASS: login confirmado sai da tela de confirmação')

  await page.setViewportSize({ width: 320, height: 844 })
  await open('legacy')
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true)
  if (process.env.LMS_BROWSER_SCREENSHOT) {
    await mkdir(dirname(process.env.LMS_BROWSER_SCREENSHOT), { recursive: true })
    await page.screenshot({ path: process.env.LMS_BROWSER_SCREENSHOT, fullPage: true })
  }
  assert.deepEqual(errors, [])
  assert.deepEqual(unexpectedRequests, [])
  results.push('PASS: layout de 320px sem transbordamento horizontal e sem erros JS')
  console.log(results.join('\n'))
  console.log(`TOTAL: ${results.length} cenários aprovados`)
} finally {
  await browser.close()
}
