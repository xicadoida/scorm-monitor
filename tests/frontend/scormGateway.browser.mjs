// API, SQLite e gateway reais; somente dados/hosts loopback fictícios.
import assert from 'node:assert/strict'
import process from 'node:process'
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { spawnSync } from 'node:child_process'

// O botão "Voltar para cursos" foi substituído pelo cabeçalho recolhível do player.
async function backToCourses(page) {
  await page.getByRole('button', { name: 'Abrir menu da plataforma', exact: true }).click()
  await page.getByRole('button', { name: 'Início', exact: true }).click()
}

// Os cursos matriculados ficam na aba Cursos da "Minha jornada", que abre pelo link da home e não
// espera o progresso curso a curso.
async function seeMyCourses(page) {
  await page.getByRole('button', { name: 'Ver todos os meus cursos' }).click()
}

// Botão (Iniciar, Continuar ou Revisar) do cartão do curso; o título vem quebrado em linhas.
function courseButton(page, version) {
  const heading = page.getByRole('heading', { name: new RegExp(`SCORM\\s*protegido\\s*${version}$`) })
  return page.getByRole('listitem').filter({ has: heading }).locator('.catalog-button')
}

const config = JSON.parse(await readFile(process.env.LMS_GATEWAY_CONFIG, 'utf8'))
const { chromium } = await import(pathToFileURL(process.argv[2]).href)
const browser = await chromium.launch({ channel: 'msedge', headless: true,
  args: ['--host-resolver-rules=MAP *.scorm.localhost 127.0.0.1'] })
const passed = []
try {
  const context = await browser.newContext()
  await context.addInitScript(config => { window.fixtureGatewayConfig = config }, config)
  const unexpected = []
  const errors = []
  const responses = []
  const consoleErrors = []
  const deniedCross = []
  context.on('page', page => {
    page.on('pageerror', error => errors.push(error.message))
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    page.on('response', response => {
      responses.push([response.status(), response.url().split('?')[0]])
      if (response.url().includes('secret.') && response.status() === 403) deniedCross.push(response.url())
    })
  })
  await context.route('**/*', async route => {
    const url = new URL(route.request().url())
    if (url.origin === config.apiOrigin || url.origin === config.lmsOrigin ||
        (url.hostname.endsWith('.scorm.localhost') && url.port === new URL(config.gatewayOrigin).port)) await route.continue()
    else { unexpected.push(url.origin); await route.abort() }
  })
  const open = async version => {
    const page = await context.newPage()
    await page.goto(`${config.lmsOrigin}/tests/frontend/fixtures/scorm-gateway.html?gatewayOrigin=${encodeURIComponent(config.gatewayOrigin)}`)
    await seeMyCourses(page)
    await courseButton(page, version).click()
    await page.waitForFunction(() => window.fixtureGatewayLaunches.length === 1)
    const grant = await page.evaluate(() => window.fixtureGatewayLaunches[0])
    for (let i = 0; i < 100; i++) {
      if (page.frames().some(frame => frame.url().endsWith(version === '12' ? '/nested.html' : `/synthetic-${version}/index.html`))) break
      await page.waitForTimeout(50)
    }
    const frame = page.frames().find(frame => frame.url().endsWith(version === '12' ? '/nested.html' : `/synthetic-${version}/index.html`))
    if (!frame) console.error('GATEWAY DEBUG', JSON.stringify({ frames: page.frames().map(frame => frame.url().split('?')[0]), responses: responses.slice(-18), consoleErrors, errors,
      cookies: (await context.cookies()).map(cookie => ({ name: cookie.name, domain: cookie.domain, sameSite: cookie.sameSite, secure: cookie.secure })) }))
    assert.ok(frame, await page.locator('body').innerText())
    await frame.waitForFunction(() => document.getElementById('result')?.textContent.startsWith('{'), null, { timeout: 10000 })
    return { page, grant, frame, result: JSON.parse(await frame.locator('#result').textContent()) }
  }
  const resource = async (grant, path) => {
    const url = new URL(grant.player_origin)
    const cookie = (await context.cookies(grant.player_origin)).find(cookie => cookie.name === '__Host-scorm_access')
    return context.request.get(`http://127.0.0.1:${url.port}${path}`, {
      headers: { Host: url.host, 'Sec-Fetch-Site': 'same-origin', ...(cookie ? { Cookie: `${cookie.name}=${cookie.value}` } : {}) },
    })
  }
  const progress = (page, code) => page.evaluate(async ({ origin, code }) => (await fetch(`${origin}/progress/gateway-student/${code}`)).json(), { origin: config.apiOrigin, code })
  const waitProgress = async (page, code, value) => {
    for (let i = 0; i < 50; i++) {
      if ((await progress(page, code)).lesson_location === value) return
      await page.waitForTimeout(50)
    }
    assert.equal((await progress(page, code)).lesson_location, value)
  }

  const a = await open('12')
  assert.equal(a.result.resume, 'private-resume-12')
  assert.equal(a.result.init, 'true')
  await waitProgress(a.page, 'synthetic-12', 'pagina-3')
  passed.push('PASS: gateway autorizado executa SCORM 1.2 aninhado e persiste retomada no SQLite real')

  // Mexer no curso isolado precisa chegar ao LMS, com o escopo da concessão (tempo de estudo).
  await a.page.evaluate(() => {
    window.fixtureActivity = []
    addEventListener('message', event => { if (event.data?.type === 'activity') window.fixtureActivity.push(event.data) })
  })
  // O player avisa no máximo uma vez a cada 5 s.
  await a.page.waitForTimeout(5100)
  await a.frame.locator('body').hover()
  await a.page.waitForFunction(() => window.fixtureActivity.length > 0, null, { timeout: 5000 })
  assert.equal(await a.page.evaluate(() => window.fixtureActivity[0].scope.launchId), a.grant.grant_id)

  const b = await open('2004')
  assert.notEqual(a.grant.player_origin, b.grant.player_origin)
  assert.equal(b.result.resume, 'private-resume-2004')
  assert.equal(b.result.init, 'true')
  await waitProgress(b.page, 'synthetic-2004', 'pagina-2004')
  passed.push('PASS: SCORM 2004 autorizado usa outra origem exclusiva e persiste progresso')

  const wrongPath = await a.frame.evaluate(async () => {
    const response = await fetch('/scorm/synthetic-2004/secret.txt')
    return { status: response.status, body: await response.text() }
  })
  assert.equal(wrongPath.status, 403)
  assert.equal(wrongPath.body.includes('private-course-2004-marker'), false)
  passed.push('PASS: cookie válido de A não autoriza ler diretório do curso B na mesma origem')

  const foreign = await a.frame.evaluate(async origin => {
    try { const r = await fetch(origin + '/scorm/synthetic-2004/secret.txt', { credentials: 'include' }); return r.status }
    catch { return 'blocked' }
  }, b.grant.player_origin)
  assert.equal(foreign, 'blocked')
  await a.frame.evaluate(origin => {
    const script = document.createElement('script')
    script.src = origin + '/scorm/synthetic-2004/secret.js'
    document.body.append(script)
  }, b.grant.player_origin)
  await a.page.waitForTimeout(300)
  const serverDenials = await a.page.evaluate(async api => (await fetch(api + '/__fixture/denials')).json(), config.apiOrigin)
  const cross = serverDenials.filter(item => item.host === new URL(b.grant.player_origin).host)
  assert.equal(cross.some(item => item.path.endsWith('secret.txt') && item.status === 403), true, JSON.stringify({ serverDenials, consoleErrors }))
  assert.equal(cross.some(item => item.path.endsWith('secret.js') && item.status === 403), true, JSON.stringify({ serverDenials, consoleErrors }))
  assert.equal(await a.frame.evaluate(() => window.crossCourseExecuted), undefined)
  passed.push('PASS: fetch com cookies e script no-cors entre lançamentos recebem 403 efetivo do servidor')

  const anonymous = await browser.newContext()
  const directUrl = new URL(b.grant.launch_url)
  const direct = await anonymous.request.get(`http://127.0.0.1:${directUrl.port}${directUrl.pathname}`, { headers: { Host: directUrl.host, 'Sec-Fetch-Site': 'same-origin' } })
  assert.equal(direct.status(), 403)
  assert.equal((await direct.text()).includes('private-course'), false)
  await anonymous.close()
  passed.push('PASS: URL direta de arquivo privado sem cookie é recusada, mesmo com metadados forjados')

  const cookies = await context.cookies(a.grant.player_origin)
  const cookie = cookies.find(cookie => cookie.name === '__Host-scorm_access')
  assert.ok(cookie?.httpOnly && cookie.secure && cookie.sameSite === 'None')
  assert.equal(cookie.domain, new URL(a.grant.player_origin).hostname)
  assert.equal(await a.frame.evaluate(() => document.cookie.includes('scorm_access')), false)
  assert.equal(await a.frame.evaluate(() => { try { return window.top.localStorage.getItem('accessToken') } catch { return 'blocked' } }), 'blocked')
  const own = await resource(b.grant, '/scorm/synthetic-2004/secret.txt')
  assert.equal(own.status(), 200)
  assert.equal(own.headers()['origin-agent-cluster'], '?1')
  assert.equal(await a.frame.evaluate(() => {
    const previous = document.domain
    try { document.domain = 'scorm.localhost' } catch { return true }
    return document.domain === previous
  }), true)
  passed.push('PASS: credencial do conteúdo é HttpOnly host-only e o SCO não lê bearer do LMS')

  const sessionA = await a.page.evaluate(() => window.fixtureGatewayMessages.find(message => message.type === 'call'))
  assert.equal(sessionA.scope.courseCode, 'synthetic-12')
  const mismatch = await a.page.evaluate(async ({ api, grant }) => {
    const sessions = await (await fetch(`${api}/progress/gateway-student/synthetic-12`)).json()
    // O session_id não vem do SCO: consultamos só o id capturado pelo teste.
    const result = await fetch(`${api}/sessions/${window.fixtureGatewaySessionId}/update`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Scorm-Grant': grant }, body: JSON.stringify({ lesson_location: 'cross-session-forgery' }) })
    return { status: result.status, sessions: sessions.sessions_count }
  }, { api: config.apiOrigin, grant: b.grant.grant_id })
  assert.equal(mismatch.status, 403)
  passed.push('PASS: concessão de outra sessão/curso não autoriza atualizar a sessão atual')

  const replayUrl = new URL(a.grant.src)
  const replay = await context.request.get(`http://127.0.0.1:${replayUrl.port}${replayUrl.pathname}${replayUrl.search}`, { maxRedirects: 0, headers: { Host: replayUrl.host } })
  assert.equal(replay.status(), 403)
  await backToCourses(a.page)
  for (let i = 0; i < 30; i++) {
    if ((await resource(a.grant, '/scorm/synthetic-12/index.html')).status() === 403) break
    await a.page.waitForTimeout(50)
  }
  assert.equal((await resource(a.grant, '/scorm/synthetic-12/index.html')).status(), 403)
  passed.push('PASS: ticket não pode ser repetido e sair do player revoga os arquivos imediatamente')

  const expire = spawnSync(process.env.LMS_TEST_PYTHON, ['-c', 'import sqlite3,sys,time; c=sqlite3.connect(sys.argv[1]); c.execute("UPDATE scorm_content_grants SET expires_at=? WHERE id=?",(int(time.time())-1,sys.argv[2])); c.commit()', config.database, b.grant.grant_id], { encoding: 'utf8' })
  assert.equal(expire.status, 0, expire.stderr)
  assert.equal((await resource(b.grant, '/scorm/synthetic-2004/secret.txt')).status(), 403)
  const c = await open('hostile')
  await waitProgress(c.page, 'synthetic-hostile', 'hostile-own-course')
  await c.page.evaluate(async ({ api, id }) => fetch(`${api}/scorm/launches/${id}/revoke`, { method: 'POST' }), { api: config.apiOrigin, id: c.grant.grant_id })
  await c.frame.evaluate(() => window.parent.API.LMSSetValue('cmi.core.lesson_location', 'revoked-write'))
  await c.page.getByRole('alert').waitFor()
  assert.notEqual((await progress(c.page, 'synthetic-hostile')).lesson_location, 'revoked-write')
  passed.push('PASS: expiração e revogação impedem novos arquivos e escritas pela bridge')

  const d = await open('2004')
  assert.equal((await resource(d.grant, '/scorm/synthetic-2004/secret.txt')).status(), 200)
  await d.page.evaluate(async api => fetch(`${api}/auth/logout`, { method: 'POST' }), config.apiOrigin)
  assert.equal((await resource(d.grant, '/scorm/synthetic-2004/secret.txt')).status(), 403)
  assert.deepEqual(unexpected, [])
  assert.deepEqual(errors, [])
  passed.push('PASS: logout do LMS revoga acesso do cookie de conteúdo sem expor o bearer')
  console.log(passed.join('\n'))
  console.log(`TOTAL: ${passed.length} cenários aprovados`)
} finally { await browser.close() }
