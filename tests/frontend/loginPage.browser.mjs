// Requer Vite em 127.0.0.1:5173 e caminho de playwright-core como argumento.
// Usa Edge já instalado (BROWSER_CHANNEL troca o navegador); não baixa navegador nem envia dados à API real.
import assert from 'node:assert/strict'
import process from 'node:process'
import { pathToFileURL } from 'node:url'
import { mkdir } from 'node:fs/promises'
import { dirname } from 'node:path'

const { chromium } = await import(pathToFileURL(process.argv[2]).href)
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge', headless: true })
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
  assert.equal(await page.locator('details').count(), 0)
  await page.getByRole('button', { name: 'Não recebeu a confirmação de e-mail?', exact: true }).click()
  await page.getByRole('heading', { name: 'Reenviar confirmação de e-mail', exact: true }).waitFor()
  assert.equal((await page.locator('.login-lead').textContent()).startsWith('Confira o endereço informado'), true)
  assert.equal(await page.getByLabel('Senha', { exact: true }).count(), 0)
  await page.getByLabel('E-mail', { exact: true }).fill('fixture@tests.invalid')
  await page.getByRole('button', { name: 'Reenviar link', exact: true }).click()
  await page.getByRole('status').waitFor()
  const request = JSON.parse(await page.locator('#qa-result').textContent())
  assert.match(request.url, /\/auth\/resend-email-verification$/)
  assert.deepEqual(request.body, { email: 'fixture@tests.invalid', event_slug: 'fixture-event' })
  results.push('PASS: reenvio direto sem senha e com contexto do evento')

  await open('legacy')
  await page.getByRole('button', { name: 'Esqueci a senha', exact: true }).click()
  await page.getByRole('heading', { name: 'Esqueci a senha', exact: true }).waitFor()
  assert.equal(await page.getByLabel('Senha', { exact: true }).count(), 0)
  assert.equal((await page.locator('.login-link-two').innerText()).replace(/\s+/g, ' '), 'Precisa confirmar seu e-mail? Enviar link de confirmação')
  await page.getByLabel('E-mail', { exact: true }).fill('fixture@tests.invalid')
  await page.getByRole('button', { name: 'Enviar link', exact: true }).click()
  await page.getByRole('status').waitFor()
  const recovery = JSON.parse(await page.locator('#qa-result').textContent())
  assert.match(recovery.url, /\/auth\/forgot-password$/)
  assert.deepEqual(recovery.body, { email: 'fixture@tests.invalid', event_slug: 'fixture-event' })
  results.push('PASS: Esqueci a senha é tela própria, sem senha, e envia e-mail e event_slug')

  await page.locator('.login-link-two').click()
  await page.getByRole('heading', { name: 'Reenviar confirmação de e-mail', exact: true }).waitFor()
  assert.equal(await page.getByRole('status').count(), 0)
  await page.getByRole('button', { name: 'Voltar', exact: true }).click()
  await page.getByRole('button', { name: 'Entrar', exact: true }).waitFor()
  assert.equal(await page.getByRole('heading').count(), 0)
  assert.equal(await page.getByRole('alert').count() + await page.getByRole('status').count(), 0)
  results.push('PASS: link de duas linhas abre a confirmação e Voltar retorna ao login limpo')

  await open('limited')
  await page.getByRole('button', { name: 'Não recebeu a confirmação de e-mail?', exact: true }).click()
  await page.getByLabel('E-mail', { exact: true }).fill('fixture@tests.invalid')
  await page.getByRole('button', { name: 'Reenviar link', exact: true }).click()
  await page.getByRole('alert').filter({ hasText: 'Muitas tentativas seguidas. Aguarde 90 segundos e tente de novo.' }).waitFor()
  results.push('PASS: limite 429 mostra espera antes de novo pedido')

  await open('invalid')
  await page.getByLabel('E-mail', { exact: true }).fill('fixture@tests.invalid')
  await page.getByLabel('Senha', { exact: true }).fill('fixture-password')
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  const alert = page.getByRole('alert')
  await alert.waitFor()
  assert.equal((await alert.textContent()).includes('E-mail ou senha inválidos.'), true)
  assert.equal((await alert.textContent()).includes('Confira os dados e tente de novo.'), true)
  assert.equal((await alert.textContent()).startsWith('!'), true)
  for (const label of ['E-mail', 'Senha']) {
    const field = page.getByLabel(label, { exact: true })
    assert.equal(await field.evaluate(el => getComputedStyle(el).borderTopColor), 'rgb(155, 28, 28)')
  }
  results.push('PASS: falha de credencial mostra painel vermelho, dica e campos destacados')

  await open('legacy')
  await page.getByLabel('E-mail', { exact: true }).fill('fixture@tests.invalid')
  await page.getByLabel('Senha', { exact: true }).fill('fixture-password')
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await page.getByRole('alert').waitFor()
  assert.equal((await page.getByRole('alert').textContent()).includes('Confira os dados e tente de novo.'), false)
  results.push('PASS: e-mail não confirmado não mostra a dica de credencial')

  await open('confirmed')
  await page.getByLabel('E-mail', { exact: true }).fill('fixture@tests.invalid')
  await page.getByLabel('Senha', { exact: true }).fill('fixture-password')
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await page.getByText('Sessão fictícia iniciada', { exact: true }).waitFor()
  assert.equal(await page.getByRole('button').count(), 0)
  results.push('PASS: login confirmado sai da tela de confirmação')

  const openEnvs = count => page.goto(`${baseUrl}/tests/frontend/fixtures/login.html?mode=legacy&envs=${count}`, { waitUntil: 'domcontentloaded' })
  const orb = page.getByRole('button', { name: /Trocar de ambiente/ })
  await openEnvs(0)
  assert.equal(await page.locator('.env-orb').count(), 0)
  results.push('PASS: sem outros ambientes não há bolinha')

  await openEnvs(2)
  assert.equal(await orb.getAttribute('aria-expanded'), 'false')
  assert.equal(await page.locator('.env-list').isVisible(), false)
  await orb.click()
  assert.equal(await orb.getAttribute('aria-expanded'), 'true')
  await page.locator('.env-list').waitFor()
  assert.equal(await page.getByRole('menuitem').count(), 2)
  assert.deepEqual(await page.locator('.env-label').allTextContents(), ['IAClube', 'Arctel'])
  await page.keyboard.press('Escape')
  await page.locator('.env-list').waitFor({ state: 'hidden' })
  assert.equal(await orb.getAttribute('aria-expanded'), 'false')
  assert.equal(await orb.evaluate(el => el === document.activeElement), true)
  await orb.click()
  await page.locator('.env-list').waitFor()
  await page.mouse.click(20, 600)
  await page.locator('.env-list').waitFor({ state: 'hidden' })
  results.push('PASS: bolinha abre a lista (rótulo e círculo por ambiente); Esc e clique fora fecham')

  await orb.click()
  await page.getByRole('menuitem', { name: 'Arctel' }).click()
  assert.equal(await page.locator('#qa-selected').textContent(), 'arctel')
  assert.equal(await page.locator('.env-list').isVisible(), false)
  results.push('PASS: escolher um evento entrega o slug e fecha a lista')

  await openEnvs(1)
  await orb.click()
  await page.getByRole('menuitem', { name: 'IAClube' }).click()
  assert.equal(await page.locator('#qa-selected').textContent(), 'platform')
  await page.getByRole('img', { name: 'iaclube.help - IA para todos' }).waitFor()
  assert.equal(new URL(page.url()).pathname, '/')
  results.push('PASS: escolher o IAClube mostra o login do IAClube sem recarregar, com o endereço /')

  await openEnvs(3)
  const orbColor = () => orb.evaluate(el => getComputedStyle(el).borderTopColor)
  assert.equal(await orbColor(), 'rgb(21, 42, 71)')
  await page.waitForFunction(() => getComputedStyle(document.querySelector('.env-orb')).borderTopColor !== 'rgb(21, 42, 71)', null, { timeout: 5000 })
  assert.equal(await orbColor(), 'rgb(17, 34, 51)')
  await orb.click()
  const paused = await orbColor()
  await page.waitForTimeout(3500)
  assert.equal(await orbColor(), paused)
  results.push('PASS: com 2 ou mais outros o ícone troca a cada 3 s e pausa com a lista aberta')

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openEnvs(3)
  const fixedColor = await orbColor()
  await page.waitForTimeout(3500)
  assert.equal(await orbColor(), fixedColor)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  results.push('PASS: com prefers-reduced-motion não há rodízio')

  await page.setViewportSize({ width: 320, height: 844 })
  await open('legacy')
  const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
  assert.equal(await fits(), true)
  await page.getByRole('button', { name: 'Esqueci a senha', exact: true }).click()
  assert.equal(await fits(), true)
  await page.locator('.login-link-two').click()
  assert.equal(await fits(), true)
  if (process.env.LMS_BROWSER_SCREENSHOT) {
    await mkdir(dirname(process.env.LMS_BROWSER_SCREENSHOT), { recursive: true })
    await page.screenshot({ path: process.env.LMS_BROWSER_SCREENSHOT, fullPage: true })
  }
  assert.deepEqual(errors, [])
  assert.deepEqual(unexpectedRequests, [])
  results.push('PASS: layout de 320px (login e telas próprias) sem transbordamento horizontal e sem erros JS')
  console.log(results.join('\n'))
  console.log(`TOTAL: ${results.length} cenários aprovados`)
} finally {
  await browser.close()
}
