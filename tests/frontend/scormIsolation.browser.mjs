// Dois servidores loopback, App e runtime reais, API e cursos fictícios.
import assert from 'node:assert/strict'
import process from 'node:process'
import { pathToFileURL } from 'node:url'

const { chromium } = await import(pathToFileURL(process.argv[2]).href)

// O botão "Voltar para cursos" foi substituído pelo cabeçalho recolhível do player.
async function backToCourses(page) {
  await page.getByRole('button', { name: 'Abrir menu da plataforma', exact: true }).click()
  await page.getByRole('button', { name: 'Início', exact: true }).click()
}

// Os cursos matriculados com "Acessar" ficam em "Meus Cursos", que abre pelo link da home e não
// espera o progresso chegar.
async function seeMyCourses(page) {
  await page.getByRole('button', { name: 'Ver todos os meus cursos' }).click()
}
const lms = process.argv[3]
const content = process.argv[4]
const browser = await chromium.launch({ channel: 'msedge', headless: true })
const passed = []
try {
  const page = await browser.newPage()
  const external = []
  const errors = []
  page.on('pageerror', error => { errors.push(error.message); console.error('PAGEERROR:', error.message) })
  await page.route('**/*', async route => {
    const url = new URL(route.request().url())
    if ([lms, content].includes(url.origin) || url.protocol === 'data:') await route.continue()
    else { external.push(url.origin); await route.abort() }
  })
  const open = async (version, isolated = true) => {
    const query = isolated ? `?playerOrigin=${encodeURIComponent(content)}` : ''
    const response = await page.goto(`${lms}/tests/frontend/fixtures/scorm-isolation.html${query}`)
    assert.equal(response.headers()['content-security-policy'].includes(isolated ? `frame-src ${content}` : "frame-src 'self'"), true)
    await seeMyCourses(page)
    await page.getByText(`SCORM fictício ${version}`, { exact: true }).locator('..').getByRole('button', { name: 'Acessar', exact: true }).click()
  }
  const courseFrame = async suffix => {
    await page.waitForFunction(() => document.querySelector('iframe[title="SCORM"]'))
    for (let attempt = 0; attempt < 100; attempt++) {
      const frame = page.frames().find(frame => frame.url().endsWith(suffix))
      if (frame) return frame
      await page.waitForTimeout(50)
    }
    throw new Error(`SCO fictício não abriu: ${suffix}`)
  }
  const result = async frame => {
    await frame.waitForFunction(() => document.querySelector('#result')?.textContent.startsWith('{'), null, { timeout: 7000 })
    return JSON.parse(await frame.locator('#result').textContent())
  }
  const persisted = async location => {
    await page.waitForFunction(location => window.fixtureRequests.some(request => request.path.endsWith('/update') && request.body?.lesson_location === location), location)
    return page.evaluate(() => window.fixtureRequests.filter(request => request.path.endsWith('/update')).map(request => request.body))
  }

  await open('12')
  const nested = await courseFrame('/scorm/synthetic-12/nested.html')
  assert.equal(new URL(nested.url()).origin, content)
  assert.deepEqual(await result(nested), { init: 'true', resume: 'fixture-resume', location: 'pagina-2', commit: 'true', finish: 'true', referrer: '' })
  const updates12 = await persisted('pagina-3')
  assert.equal(updates12.some(update => update.suspend_data === 'fixture-updated'), true)
  assert.equal(updates12.some(update => update.score_raw === 90), true)
  assert.equal(updates12.some(update => update.status === 'passed'), true)
  assert.equal(await page.locator('iframe[title=SCORM]').getAttribute('referrerpolicy'), 'no-referrer')
  assert.equal(await page.evaluate(() => window.API === undefined), true)
  passed.push('PASS: SCORM 1.2 com frame aninhado retoma e grava progresso/nota pela bridge')

  await open('2004')
  const sco2004 = await courseFrame('/scorm/synthetic-2004/index.html')
  assert.deepEqual(await result(sco2004), { init: 'true', resume: 'fixture-resume', location: 'pagina-2', commit: 'true', finish: 'true', referrer: '' })
  const updates2004 = await persisted('pagina-2004')
  assert.equal(updates2004.some(update => update.score_raw === 85), true)
  assert.equal(updates2004.some(update => update.status === 'passed'), true)
  passed.push('PASS: SCORM 2004 retoma e encaminha localização/nota/conclusão sem bearer no SCO')

  await backToCourses(page)
  await seeMyCourses(page)
  await page.getByText('SCORM fictício 2004', { exact: true }).locator('..').getByRole('button', { name: 'Acessar', exact: true }).click()
  const reopened = await result(await courseFrame('/scorm/synthetic-2004/index.html'))
  assert.equal(reopened.resume, 'fixture-2004-updated')
  assert.equal(reopened.location, 'pagina-2004')
  passed.push('PASS: reabrir o mesmo objeto de curso consulta novamente a retomada gravada')

  await open('hostile')
  const hostile = await courseFrame('/scorm/synthetic-hostile/index.html')
  const attack = await result(hostile)
  assert.equal(attack.token, 'blocked')
  assert.equal(attack.document, 'blocked')
  assert.equal(attack.fetch, 'blocked')
  assert.equal(attack.otherCourse, 'synthetic-public-resource-from-other-course')
  console.log('LIMIT: outro curso público no MESMO host de conteúdo continua legível; C0-02 não está integralmente atendida')
  passed.push('PASS: origem separada nega acesso ao token/DOM/fetch do LMS')

  const hostileUpdates = await persisted('hostile-own-course')
  assert.equal(hostileUpdates.some(update => update.lesson_location === 'forged-other-session'), false)
  assert.equal(await page.evaluate(() => window.fixtureRequests.some(request => request.path.includes('999') || request.path.includes('/admin'))), false)
  passed.push('PASS: mensagem forjada pelo SCO não escolhe sessão, URL ou operação do LMS')

  await hostile.evaluate(lms => {
    const nested = document.createElement('iframe')
    nested.src = `${lms}/scorm/synthetic-hostile/legacy-copy.html`
    document.body.append(nested)
  }, lms)
  await page.waitForTimeout(300)
  assert.equal(await page.evaluate(() => window.fixtureLegacyLeak), undefined)
  passed.push('PASS: CSP dos servidores fictícios bloqueia cópia LMS aninhada sob o conteúdo')

  const ancestorNavigation = await hostile.evaluate(lms => {
    try { window.parent.location.href = `${lms}/scorm/synthetic-hostile/legacy-copy.html`; return 'requested' }
    catch (error) { return error.name }
  }, lms)
  assert.equal(ancestorNavigation, 'SecurityError')
  const wrapper = page.frames().find(frame => frame.url() === `${content}/scorm-player.html`)
  // Um pacote de mesma origem pode executar código no wrapper. Exercitar a
  // navegação a partir desse próprio contexto prova a política frame-src A.
  await wrapper.evaluate(lms => {
    try { window.location.href = `${lms}/scorm/synthetic-hostile/legacy-copy.html` }
    catch (error) { if (error.name !== 'SecurityError') throw error }
  }, lms)
  await page.waitForTimeout(300)
  assert.equal(await page.evaluate(() => window.fixtureLegacyLeak), undefined)
  passed.push('PASS: frame-src exclusivo da origem de conteúdo bloqueia retorno do wrapper ao LMS')

  await open('hostile')
  await result(await courseFrame('/scorm/synthetic-hostile/index.html'))
  await persisted('hostile-own-course')
  await page.evaluate(() => {
    window.fixtureLateSource = document.querySelector('iframe[title=SCORM]').contentWindow
    window.fixtureLateMessage = window.fixtureMessages.find(event => event.data?.method === 'LMSSetValue').data
  })
  await backToCourses(page)
  await page.getByText('SCORM fictício 12', { exact: true }).waitFor()
  const before = await page.evaluate(() => window.fixtureRequests.filter(request => request.path.endsWith('/update')).length)
  await page.evaluate(content => window.dispatchEvent(new MessageEvent('message', { origin: content, source: window.fixtureLateSource, data: window.fixtureLateMessage })), content)
  await page.waitForTimeout(100)
  assert.equal(await page.evaluate(() => window.fixtureRequests.filter(request => request.path.endsWith('/update')).length), before)
  passed.push('PASS: desmontar o player revoga mensagens do lançamento anterior')

  await open('12', false)
  const legacy = await courseFrame('/scorm/synthetic-12/nested.html')
  assert.equal(new URL(legacy.url()).origin, lms)
  assert.equal((await result(legacy)).init, 'true')
  await persisted('pagina-3')
  assert.equal(await page.locator('iframe[title=SCORM]').getAttribute('sandbox'), null)
  assert.deepEqual(external, [])
  // Violar CSP deliberadamente pode gerar eventos de erro de navegação; erros
  // de execução de JS, API ausente ou falhas React continuam proibidos.
  assert.deepEqual(errors.filter(message => !/Blocked a frame|Unsafe attempt to initiate navigation/.test(message)), [])
  passed.push('PASS: modo legado sem configuração continua executando o curso sem alterações')

  await open('2004', false)
  const legacy2004 = await result(await courseFrame('/scorm/synthetic-2004/index.html'))
  assert.equal(legacy2004.init, 'true')
  await persisted('pagina-2004')
  passed.push('PASS: modo legado SCORM 2004 mantém a API e atualização de progresso')

  // Resposta atrasada de A, B já carregado e wrapper B retido na rede local.
  // Um snapshot compartilhado sem geração enviaria a retomada A ao pacote B.
  await page.goto(`${lms}/tests/frontend/fixtures/scorm-isolation.html?playerOrigin=${encodeURIComponent(content)}&race=1`)
  await seeMyCourses(page)
  await page.getByText('SCORM fictício 12', { exact: true }).locator('..').getByRole('button', { name: 'Acessar', exact: true }).click()
  await page.waitForFunction(() => window.fixtureDelayedProgress.length >= 2)
  await backToCourses(page)
  const held = []
  let hold = true
  await page.route(`${content}/scorm-player.html`, route => {
    if (hold) held.push(route)
    else return route.continue()
  })
  await seeMyCourses(page)
  await page.getByText('SCORM fictício 2004', { exact: true }).locator('..').getByRole('button', { name: 'Acessar', exact: true }).click()
  await page.waitForFunction(() => window.fixtureRequests.some(request => request.path.endsWith('/sessions/start') && request.body.course_id === 'synthetic-2004'))
  await page.evaluate(() => window.fixtureReleaseProgress())
  await page.waitForTimeout(100)
  hold = false
  await Promise.all(held.map(route => route.continue()))
  const raced = await result(await courseFrame('/scorm/synthetic-2004/index.html'))
  assert.equal(raced.resume, 'resume-synthetic-2004')
  passed.push('PASS: resposta atrasada de outro curso não vaza sua retomada ao lançamento atual')

  for (const failure of ['403', '500', 'network']) {
    await page.goto(`${lms}/tests/frontend/fixtures/scorm-isolation.html?playerOrigin=${encodeURIComponent(content)}&sessionError=${failure}`)
    await seeMyCourses(page)
    await page.getByText('SCORM fictício 12', { exact: true }).locator('..').getByRole('button', { name: 'Acessar', exact: true }).click()
    await page.getByRole('alert').filter({ hasText: /Não foi possível iniciar/ }).waitFor()
    assert.equal(page.frames().some(frame => frame.url().includes('/scorm/synthetic-')), false)
    assert.equal(await page.evaluate(() => window.fixtureRequests.some(request => request.path.endsWith('/update'))), false)
  }
  assert.deepEqual(external, [])
  assert.deepEqual(errors.filter(message => !/Blocked a frame|Unsafe attempt to initiate navigation/.test(message)), [])
  passed.push('PASS: sessão negada ou indisponível impede abrir o SCO sem rejeição não tratada')
  console.log(passed.join('\n'))
  console.log(`TOTAL: ${passed.length} cenários aprovados`)
} finally {
  await browser.close()
}
