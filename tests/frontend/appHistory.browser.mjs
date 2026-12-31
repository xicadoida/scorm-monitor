// Executar com Vite local e playwright-core: node appHistory.browser.mjs <playwright index.mjs> <origem do Vite>.
// Usa a fixture switch-event (API fictícia, administrador); não acessa serviços externos.
import assert from 'node:assert/strict'
import process from 'node:process'
import { pathToFileURL } from 'node:url'

const { chromium } = await import(pathToFileURL(process.argv[2]).href)
const browser = await chromium.launch({ channel: 'msedge', headless: true })
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.route('**/*', async route => {
    const url = new URL(route.request().url())
    if (url.hostname === '127.0.0.1' || url.hostname === 'localhost' || url.protocol === 'data:') await route.continue()
    else await route.abort()
  })
  // Documento anterior: o Voltar que sai da plataforma tem de cair aqui.
  await page.goto('about:blank')
  const fixture = `${process.argv[3]}/tests/frontend/fixtures/switch-event.html`
  await page.goto(fixture, { waitUntil: 'domcontentloaded' })
  await page.getByRole('button', { name: 'Painel admin' }).waitFor({ timeout: 5000 })
  // Marca do documento: se aparecer depois, a página não foi recarregada.
  await page.evaluate(() => { window.sameDocument = true })

  const state = () => page.evaluate(() => ({ length: history.length, lms: history.state?.lms ?? null, path: location.pathname }))
  const settle = () => page.waitForTimeout(150)
  const panelHeader = page.locator('.adm-header')
  // Volta para a tela do aluno pelo cantinho.
  const backToStudent = async () => {
    await page.locator('.adm-corner-toggle').click()
    await page.locator('.adm-corner .adm-btn').click()
  }
  const onDashboard = () => page.getByRole('button', { name: 'Painel admin' }).waitFor({ timeout: 3000 })
  const initial = await state()
  // O dock do administrador só existe no dashboard.
  const noDock = async () => assert.equal(await page.getByRole('region', { name: 'Modo administrador' }).count(), 0)

  // 1 e 2. Relatório: cria entrada no mesmo endereço; Voltar leva ao dashboard sem recarregar.
  await page.getByRole('button', { name: 'Relatório', exact: true }).click()
  await page.getByRole('button', { name: 'Voltar', exact: true }).waitFor({ timeout: 3000 })
  let now = await state()
  assert.deepEqual([now.length, now.lms, now.path], [initial.length + 1, 'report', initial.path])
  await noDock()
  await page.goBack()
  await onDashboard()
  assert.equal(await page.evaluate(() => window.sameDocument), true)
  console.log('PASS: relatório cria entrada e o Voltar do navegador leva ao dashboard')

  // Painel admin: o mesmo.
  await page.getByRole('button', { name: 'Painel admin' }).click()
  await panelHeader.waitFor({ timeout: 3000 })
  now = await state()
  assert.deepEqual([now.length, now.lms, now.path], [initial.length + 1, 'admin', initial.path])
  await noDock()
  await page.goBack()
  await onDashboard()
  assert.equal(await page.evaluate(() => window.sameDocument), true)
  console.log('PASS: painel admin cria entrada e o Voltar do navegador leva ao dashboard')

  // Curso: o mesmo (o conteúdo SCORM fictício pode dar erro; a tela do curso continua sendo "player").
  // O curso é aberto pela "Minha jornada", que tem a própria entrada: são duas acima da inicial.
  await page.getByRole('button', { name: 'Minha jornada' }).click()
  await page.getByRole('button', { name: 'Iniciar' }).click()
  await page.getByRole('button', { name: 'Abrir menu da plataforma' }).waitFor({ timeout: 3000 })
  now = await state()
  assert.deepEqual([now.length, now.lms, now.path], [initial.length + 2, 'player', initial.path])
  await noDock()
  await page.goBack()
  await onDashboard()
  await page.getByRole('heading', { name: 'Minha jornada' }).waitFor({ timeout: 3000 })
  assert.equal(await page.evaluate(() => window.sameDocument), true)
  console.log('PASS: curso cria entrada e o Voltar do navegador leva ao dashboard')
  await page.goBack()
  await page.getByRole('heading', { name: 'Últimos acessos' }).waitFor({ timeout: 3000 })
  assert.equal((await state()).lms, null)

  // 3. Sair pelo app: a entrada é desfeita e o próximo Voltar sai da plataforma (não é "Voltar que não faz nada").
  await page.getByRole('button', { name: 'Painel admin' }).click()
  await panelHeader.waitFor({ timeout: 3000 })
  await backToStudent()
  await onDashboard()
  await settle()
  now = await state()
  assert.deepEqual([now.length, now.lms], [initial.length + 1, null])
  console.log('PASS: sair pelo botão do painel deixa o histórico sem entrada sobrando no topo')

  // 4. Avançar até a entrada antiga do painel não abre a tela e não trava.
  await page.getByRole('button', { name: 'Painel admin' }).click()
  await panelHeader.waitFor({ timeout: 3000 })
  await page.goBack()
  await onDashboard()
  await page.goForward()
  await settle()
  assert.equal(await panelHeader.count(), 0)
  await onDashboard()
  assert.equal(await page.evaluate(() => window.sameDocument), true)
  // A navegação continua funcionando depois do avanço ignorado.
  await page.getByRole('button', { name: 'Relatório', exact: true }).click()
  await page.getByRole('button', { name: 'Voltar', exact: true }).waitFor({ timeout: 3000 })
  await page.goBack()
  await onDashboard()
  console.log('PASS: avançar para entrada antiga não abre a tela nem trava a navegação')

  // Na tela inicial da plataforma, o Voltar ainda sai do site (volta ao documento anterior).
  await settle()
  await page.goBack()
  await page.waitForURL('about:blank', { timeout: 3000 })
  console.log('PASS: no dashboard o Voltar sai da plataforma como antes')

  // A aba de onde se entrou na "Minha jornada" continua valendo depois de recarregar e de abrir um curso.
  await page.goto(fixture, { waitUntil: 'domcontentloaded' })
  const activeTab = () => page.locator('.lms-nav-tab.is-active').innerText()
  const journeyTitle = page.getByRole('heading', { name: 'Minha jornada' })
  await page.getByRole('button', { name: 'Cursos', exact: true }).click()
  await page.getByRole('button', { name: 'Minha jornada' }).click()
  await journeyTitle.waitFor({ timeout: 5000 })
  await page.reload({ waitUntil: 'domcontentloaded' })
  await journeyTitle.waitFor({ timeout: 5000 })
  await page.getByRole('button', { name: 'Iniciar' }).click()
  await page.getByRole('button', { name: 'Abrir menu da plataforma' }).waitFor({ timeout: 5000 })
  await page.goBack()
  await journeyTitle.waitFor({ timeout: 5000 })
  await settle()
  await page.goBack()
  await journeyTitle.waitFor({ state: 'detached', timeout: 3000 })
  assert.equal(await activeTab(), 'Cursos')
  console.log('PASS: depois de F5 e de abrir um curso, o Voltar da jornada leva à aba de origem')

  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
