// Executar com Vite local e playwright-core:
//   node trackExit.browser.mjs <playwright index.mjs> <origem do Vite>
// Usa a fixture course-detail (API fictícia); não acessa serviços externos.
// Sair da conta a partir de uma trilha, ou de um curso aberto por ela, não pode deixar a trilha
// para o próximo login.
import assert from 'node:assert/strict'
import process from 'node:process'
import { pathToFileURL } from 'node:url'

const { chromium } = await import(pathToFileURL(process.argv[2]).href)
const browser = await chromium.launch({ channel: 'msedge', headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.route('**/*', async route => {
    const url = new URL(route.request().url())
    if (url.hostname === '127.0.0.1' || url.hostname === 'localhost' || url.protocol === 'data:') await route.continue()
    else await route.abort()
  })
  await page.goto(`${process.argv[3]}/tests/frontend/fixtures/course-detail.html`, { waitUntil: 'domcontentloaded' })

  const courseList = page.getByRole('list', { name: 'Cursos da trilha' })
  const trackList = page.getByRole('list', { name: 'Trilhas', exact: true })
  const playerMenu = page.getByRole('button', { name: 'Abrir menu da plataforma' })
  const openTrack = async () => {
    await page.getByRole('button', { name: 'Trilhas', exact: true }).click()
    await page.getByRole('button', { name: 'Acessar', exact: true }).first().click()
    await courseList.waitFor({ timeout: 5000 })
  }
  const openCourse = async () => {
    await page.getByRole('button', { name: 'Acessar Curso matriculado' }).click()
    await page.getByRole('dialog').locator('.course-detail-go').click()
    await playerMenu.waitFor({ timeout: 5000 })
  }
  const leaveByPlayer = async () => {
    await playerMenu.click()
    await page.getByRole('button', { name: 'Sair', exact: true }).click()
  }
  // O mesmo que main.jsx faz quando a API responde 401.
  const expireSession = () => page.evaluate(() => {
    localStorage.removeItem('loggedStudent')
    localStorage.removeItem('accessToken')
    window.dispatchEvent(new Event('lms-session-expired'))
  })
  const loginAndAssertHome = async (email, label) => {
    await page.getByRole('button', { name: 'Entrar', exact: true }).waitFor({ timeout: 5000 })
    await page.waitForTimeout(200) // o back() da saída de dentro do curso é assíncrono
    await page.getByLabel('E-mail', { exact: true }).fill(email)
    await page.getByLabel('Senha', { exact: true }).fill('senha-ficticia')
    await page.getByRole('button', { name: 'Entrar', exact: true }).click()
    await page.getByRole('heading', { name: 'Últimos acessos' }).or(courseList).first().waitFor({ timeout: 5000 })
    assert.equal(await courseList.count(), 0, `${label}: o login abriu na trilha`)
    assert.equal(await page.evaluate(() => window.history.state?.lms ?? null), null, label)
  }

  await openTrack()
  await openCourse()
  await leaveByPlayer()
  await loginAndAssertHome('outra@exemplo.invalid', 'Sair do curso')
  console.log('PASS: sair pelo cabeçalho do curso aberto pela trilha e logar com outra conta abre a tela inicial')

  await openTrack()
  await openCourse()
  await expireSession()
  await loginAndAssertHome('aluno@exemplo.invalid', 'sessão expirada no curso')
  console.log('PASS: sessão expirada dentro do curso aberto pela trilha e logar de novo abre a tela inicial')

  await openTrack()
  await expireSession()
  await loginAndAssertHome('aluno@exemplo.invalid', 'sessão expirada na trilha')
  console.log('PASS: sessão expirada na tela da trilha e logar de novo abre a tela inicial')

  await openTrack()
  await page.getByRole('button', { name: 'Sair', exact: true }).click()
  await loginAndAssertHome('outra@exemplo.invalid', 'Sair da barra principal')
  console.log('PASS: sair pela barra principal na tela da trilha e logar de novo abre a tela inicial')

  // O Voltar do navegador continua: curso → trilha → lista de trilhas.
  await openTrack()
  await openCourse()
  await page.goBack()
  await courseList.waitFor({ timeout: 5000 })
  await page.goBack()
  await trackList.waitFor({ timeout: 5000 })
  assert.equal(await courseList.count(), 0)
  console.log('PASS: depois de sair e entrar, o Voltar leva do curso à trilha e da trilha à lista')

  // As horas do Início só são lidas depois de o servidor receber o último trecho do curso.
  await page.goto(`${process.argv[3]}/tests/frontend/fixtures/course-detail.html?sessao=1`, { waitUntil: 'domcontentloaded' })
  await openTrack()
  await openCourse()
  await page.waitForTimeout(500)
  const sent = () => page.evaluate(() => window.fixtureRequests)
  const studyReads = async () => (await sent()).filter(line => line === 'GET /students/S1/study-time').length
  const readsBefore = await studyReads()
  await page.evaluate(() => {
    window.heartbeatGate = new Promise(resolve => { window.releaseHeartbeat = resolve })
  })
  await playerMenu.click()
  await page.getByRole('button', { name: 'Início', exact: true }).click()
  await page.getByRole('heading', { name: 'Últimos acessos' }).waitFor({ timeout: 5000 })
  await page.waitForTimeout(500)
  assert.ok((await sent()).includes('POST /sessions/7/heartbeat'), 'o último batimento não saiu')
  assert.equal(await studyReads(), readsBefore, 'as horas foram lidas antes do último batimento')
  await page.evaluate(() => window.releaseHeartbeat())
  await page.waitForFunction(count => window.fixtureRequests
    .filter(line => line === 'GET /students/S1/study-time').length > count, readsBefore, { timeout: 5000 })
  const order = await sent()
  assert.ok(order.lastIndexOf('POST /sessions/7/finish') < order.lastIndexOf('GET /students/S1/study-time'))
  console.log('PASS: ao voltar do curso, as horas de estudo são lidas depois do último batimento')

  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
