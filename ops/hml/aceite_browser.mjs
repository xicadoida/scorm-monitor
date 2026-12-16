// Aceite da HML real. Nao instala navegador, nao usa contas reais e nao acessa producao.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile, writeFile, lstat } from 'node:fs/promises'
import { resolve } from 'node:path'
import process from 'node:process'
import { pathToFileURL } from 'node:url'
import { resolveProtectedLaunch, SCORM_PROTOCOL } from '../../src/utils/scormIsolation.js'

const HML = ['https://hml.iaclube.help', 'https://api-hml.iaclube.help', 'https://scorm-hml.iaclube.help']
const CHECK_IDS = ['B01_SCORM12', 'B02_SCORM2004', 'B03_ORIGENS', 'B04_SESSAO_COOKIES',
  'B05_RECURSOS_ENTRE_CURSOS', 'B06_BRIDGE', 'B07_REPLAY_REVOGACAO', 'B08_REDE_RESTRITA']

export function validateContext(config, fixtureLocal = false) {
  assert.equal(config.schema, 1, 'schema')
  assert.match(config.run_id, /^[a-f0-9]{32}$/, 'run_id')
  const origins = ['lms_origin', 'api_origin', 'gateway_origin'].map(key => {
    const url = new URL(config[key])
    assert.equal(url.href, url.origin + '/', 'origem com caminho, query ou credencial')
    assert.equal(config[key], url.origin, 'origem deve ser canonica, sem barra final')
    assert.equal(url.username + url.password, '', 'credencial em URL')
    if (fixtureLocal) {
      assert.ok(['http:', 'https:'].includes(url.protocol), 'protocolo local')
      assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) || url.hostname.endsWith('.localhost'), 'host fora de loopback')
    } else assert.ok(HML.includes(url.origin), 'origem fora da HML')
    return url.origin
  })
  assert.equal(new Set(origins).size, 3, 'origens repetidas')
  if (!fixtureLocal) assert.deepEqual(origins, HML, 'papel da origem HML')
  assert.ok(new URL(origins[2]).hostname.endsWith(fixtureLocal ? '.localhost' : '.iaclube.help'), 'base wildcard')
  assert.ok(config.student && typeof config.student.password === 'string' && config.student.password.length >= 8, 'conta sintetica')
  assert.match(config.student.email, /^[^\s@]+@tests\.invalid$/, 'email deve ser sintetico')
  assert.ok(typeof config.student.student_code === 'string' && config.student.student_code.includes(config.run_id), 'aluno fora da execucao')
  assert.equal(config.courses?.length, 2, 'exatamente dois cursos sinteticos')
  for (const [index, version] of ['1.2', '2004'].entries()) {
    const course = config.courses.find(item => item.version === version)
    const suffix = index === 0 ? 'a' : 'b'
    assert.ok(course, 'versao SCORM ausente')
    assert.equal(course.course_code, `aceite-${config.run_id}-${suffix}`, 'curso fora da execucao')
    assert.equal(course.marker, `aceite:${config.run_id}:${suffix}`, 'marcador sintetico')
    assert.equal(course.resource_path, 'probe.txt', 'recurso de teste')
    assert.equal(course.expected_location, `aceite-${suffix}`, 'progresso sintetico')
  }
  return { origins, courses: ['1.2', '2004'].map(version => config.courses.find(item => item.version === version)) }
}

export function permittedUrl(value, config) {
  try {
    const url = new URL(value)
    if (url.username || url.password) return false
    if (url.origin === config.lms_origin || url.origin === config.api_origin) return true
    const base = new URL(config.gateway_origin)
    return url.protocol === base.protocol && url.port === base.port &&
      new RegExp(`^[a-f0-9]{32}\\.${base.hostname.replaceAll('.', '\\.')}$`).test(url.hostname)
  } catch { return false }
}

export function newResult(config, raw, fixtureLocal) {
  return { schema: 1, run_id: /^[a-f0-9]{32}$/.test(config?.run_id || '') ? config.run_id : null,
    context_sha256: createHash('sha256').update(raw).digest('hex'),
    environment: fixtureLocal ? 'LOCAL_FIXTURE' : 'HML', started_at: new Date().toISOString(),
    checks: CHECK_IDS.map(id => ({ id, status: 'NOT_RUN' })), successful: false }
}

export function assertBridgePrivacy(messages, token, student, setStep, options = {}) {
  setStep('BRIDGE_CAPTURE')
  assert.ok(Array.isArray(messages) && messages.length > 0 && messages.every(message =>
    message && typeof message === 'object' && !Array.isArray(message) && message.protocol === SCORM_PROTOCOL
  ), 'captura da bridge ausente ou invalida')
  const serialized = JSON.stringify(messages)
  assert.equal(typeof serialized, 'string', 'captura da bridge nao serializavel')

  setStep('BRIDGE_TOKEN_REFERENCE')
  assert.ok(typeof token === 'string' && token.trim().length > 0, 'referencia do token ausente ou vazia')

  setStep('BRIDGE_PRIVACY')
  const items = JSON.parse(serialized).map(message => {
    const raw = JSON.stringify(message)
    const normalized = JSON.parse(raw)
    // Na fixture o codigo do aluno e prefixo do codigo publico do curso.
    // Excluir somente os trechos estruturais comprovadamente do curso esperado,
    // sem dispensar token/email ou outros campos da verificacao.
    if (normalized.scope?.courseCode === options.courseCode && options.courseCode) {
      normalized.scope.courseCode = ''
    }
    if (normalized.type === 'init' && typeof options.launchUrl === 'string' &&
        normalized.launchUrl === options.launchUrl && options.courseCode) {
      const pathPrefix = `/scorm/${options.courseCode}/`
      const url = new URL(normalized.launchUrl)
      if (url.pathname.startsWith(pathPrefix)) {
        normalized.launchUrl = normalized.launchUrl.replace(pathPrefix, '/scorm/[public-course]/')
      }
    }
    const checked = JSON.stringify(normalized)
    return {
      type: ['ready', 'call', 'hello', 'init'].includes(message.type) ? message.type : 'other',
      auth_token_match: raw.includes(token),
      student_email_match: raw.includes(student.email),
      student_code_match: raw.includes(student.student_code),
      student_code_sensitive_match: checked.includes(student.student_code),
    }
  })
  const diagnostic = { message_count: items.length, direction: options.direction || 'unknown',
    source_role: options.sourceRole || 'unknown', destination_role: options.destinationRole || 'unknown',
    scorm_accessible: 'unknown', messages: items }
  if (options.onDiagnostic) options.onDiagnostic(diagnostic)
  assert.ok(items.every(item => !item.auth_token_match && !item.student_email_match && !item.student_code_sensitive_match),
    'bridge sem credenciais/identidade privada')
}

export async function runBrowser(config, result, chromium, options = {}) {
  const { courses } = validateContext(config, options.fixtureLocal)
  const browser = await chromium.launch({ headless: true,
    ...(options.channel ? { channel: options.channel } : process.platform === 'win32' ? { channel: 'msedge' } : {}),
    ...(options.fixtureLocal ? { args: [`--host-resolver-rules=MAP *.${new URL(config.gateway_origin).hostname} 127.0.0.1`] } : {}),
  })
  let current = null
  let diagnosticStep = 'SETUP'
  const pass = (id, evidence = {}) => {
    Object.assign(result.checks.find(check => check.id === id), { status: 'PASS', ...evidence })
  }
  const phase = id => { current = id; diagnosticStep = id }
  const violations = []
  const unexpectedErrors = []
  const crossResponses = []
  const pages = []
  let token = ''
  let context
  const insideCourse = (frame, code) => {
    try { return new URL(frame.url()).pathname.startsWith(`/scorm/${code}/`) } catch { return false }
  }
  const attachGuard = async target => {
    await target.route('**/*', async route => {
      try {
      const request = route.request()
      const headers = await request.allHeaders()
      const url = new URL(request.url())
      const outside = !permittedUrl(url.href, config)
      const leaked = url.origin !== config.api_origin && (headers.authorization ||
        token && [url.href, request.postData() || '', ...Object.values(headers)].some(value => value.includes(token)))
      if (outside || leaked) {
        violations.push(outside ? 'outside_hml' : 'bearer_outside_api')
        await route.abort()
        return
      }
      let sourceOrigin = null
      try { sourceOrigin = new URL(request.frame().url()).origin } catch { /* navigation initiale */ }
      const crossProbe = sourceOrigin && sourceOrigin !== url.origin &&
        sourceOrigin !== config.lms_origin && /\/probe\.(?:txt|js)$/.test(url.pathname)
      if (crossProbe) {
        // Preservar os headers reais do navegador e observar o status do servidor,
        // mesmo quando CORS ocultaria essa resposta do JavaScript do pacote.
        let forward = {}
        if (options.fixtureLocal) {
          const local = new URL(url)
          local.hostname = '127.0.0.1'
          forward = { url: local.href, headers: { ...headers, host: url.host } }
        }
        try {
          const response = await route.fetch({ ...forward, maxRedirects: 0 })
          crossResponses.push({ kind: url.pathname.endsWith('.js') ? 'script' : 'fetch', status: response.status(),
            cors_allow_origin_present: Boolean(response.headers()['access-control-allow-origin']) })
          await route.fulfill({ response })
        } catch {
          violations.push('cross_probe_transport_failure')
          await route.abort()
        }
        return
      }
      await route.continue()
      } catch {
        violations.push('request_guard_failure')
        try { await route.abort() } catch { /* pagina fechada durante cleanup */ }
      }
    })
    target.on('page', page => page.on('pageerror', error => {
      // Bloqueio de navegacao por CSP e esperado somente nos ataques deliberados.
      if (!/Blocked a frame|Unsafe attempt to initiate navigation/.test(error.message)) unexpectedErrors.push('pageerror')
    }))
  }
  try {
    phase('B01_SCORM12')
    context = await browser.newContext({ serviceWorkers: 'block', acceptDownloads: false })
    await attachGuard(context)
    const login = await context.request.post(config.api_origin + '/auth/login', {
      data: { email: config.student.email, password: config.student.password }, maxRedirects: 0,
    })
    diagnosticStep = 'LOGIN_RESPONSE'
    assert.equal(login.status(), 200, 'login HTTP')
    const account = await login.json()
    assert.ok(account.success && typeof account.access_token === 'string', 'login sintetico')
    assert.equal(account.student?.student_code, config.student.student_code, 'identidade do aluno')
    assert.equal(account.student?.email, config.student.email, 'email do aluno')
    assert.equal(account.student?.is_admin, false, 'aluno nao pode ser administrador')
    assert.equal(account.student?.event, null, 'teste usa conta sintetica da plataforma padrao')
    token = account.access_token
    // Somente constantes publicas no initScript: ele tambem roda nos subframes.
    // O bearer e inserido depois, por evaluate apenas na origem LMS conferida.
    await context.addInitScript(({ origin, protocol }) => {
      window.__aceiteMessages = []
      window.__aceitePrivateInit = []
      window.addEventListener('message', event => {
        if (event.data?.protocol !== protocol) return
        if (location.origin === origin) window.__aceiteMessages.push(event.data)
        else if (event.origin === origin && event.data.type === 'init') window.__aceitePrivateInit.push(event.data)
      })
    }, { origin: config.lms_origin, protocol: SCORM_PROTOCOL })
    const bootstrap = await context.newPage()
    pages.push(bootstrap)
    diagnosticStep = 'BOOTSTRAP_LMS'
    await bootstrap.goto(config.lms_origin + '/', { waitUntil: 'domcontentloaded' })
    assert.equal(new URL(bootstrap.url()).origin, config.lms_origin, 'bootstrap na origem LMS')
    await bootstrap.evaluate(({ student, accessToken }) => {
      localStorage.setItem('loggedStudent', JSON.stringify(student))
      localStorage.setItem('accessToken', accessToken)
    }, { student: account.student, accessToken: token })
    await bootstrap.close()

    const progress = async course => {
      const response = await context.request.get(`${config.api_origin}/progress/${encodeURIComponent(config.student.student_code)}/${encodeURIComponent(course.course_code)}`,
        { headers: { Authorization: `Bearer ${token}` }, maxRedirects: 0 })
      assert.equal(response.status(), 200, 'progresso HTTP')
      return response.json()
    }
    const waitProgress = async course => {
      for (let attempt = 0; attempt < 100; attempt++) {
        const value = await progress(course)
        if (value.lesson_location === course.expected_location &&
            value.suspend_data === (course.version === '1.2' ? 'fixture-updated' : 'fixture-2004-updated')) return value
        await new Promise(resolveWait => setTimeout(resolveWait, 100))
      }
      throw new Error('progresso nao persistido')
    }
    const open = async course => {
      diagnosticStep = 'PROGRESS_BEFORE'
      const before = await progress(course)
      const page = await context.newPage()
      pages.push(page)
      let grant = null
      let sessionId = null
      let invalidGrant = false
      page.on('response', async response => {
        try {
          const url = new URL(response.url())
          if (url.origin !== config.api_origin || response.request().method() !== 'POST' || response.status() !== 200) return
          if (url.pathname === '/scorm/launches') {
            const data = await response.json()
            resolveProtectedLaunch(data, { gatewayOrigin: config.gateway_origin, appUrl: config.lms_origin,
              apiUrl: config.api_origin, courseCode: course.course_code })
            grant = data
          }
          if (url.pathname === '/sessions/start') sessionId = (await response.json()).session_id
        } catch { invalidGrant = true }
      })
      diagnosticStep = 'OPEN_LMS_COURSE'
      await page.goto(`${config.lms_origin}/?curso=${encodeURIComponent(course.course_code)}`, { waitUntil: 'domcontentloaded' })
      for (let attempt = 0; attempt < 150 && !grant && !invalidGrant; attempt++) await page.waitForTimeout(100)
      assert.ok(grant && !invalidGrant, 'frontend precisa usar gateway autorizado')
      diagnosticStep = 'FIND_COURSE_FRAME'
      let frame
      for (let attempt = 0; attempt < 150; attempt++) {
        frame = page.frames().find(candidate =>
          insideCourse(candidate, course.course_code) &&
          new URL(candidate.url()).pathname.endsWith(
            course.version === '1.2'
              ? '/nested.html'
              : '/scormdriver/indexAPI.html'
          )
        )
        if (frame) break
        await page.waitForTimeout(100)
      }
      assert.ok(frame, 'SCO precisa abrir')
      diagnosticStep = 'COURSE_PROTOCOL_RESULT'
      await frame.waitForFunction(() => document.querySelector('#result')?.textContent.startsWith('{'), null, { timeout: 15000 })
      const data = JSON.parse(await frame.locator('#result').textContent())
      Object.assign(result.checks.find(check => check.id === current), { protocol_result: {
        initialize: data.init === 'true', commit: data.commit === 'true', terminate: data.finish === 'true',
        resume_match: data.resume === (before.suspend_data || ''),
        location_match: data.location === (before.lesson_location || ''), referrer_empty: data.referrer === '',
      } })
      assert.equal(data.init, 'true', 'Initialize')
      assert.equal(data.commit, 'true', 'Commit')
      assert.equal(data.finish, 'true', 'Terminate')
      assert.equal(data.resume, before.suspend_data || '', 'retomada do curso')
      assert.equal(data.location, before.lesson_location || '', 'localizacao anterior')
      assert.equal(data.referrer, '', 'referrer privado')
      diagnosticStep = 'PERSISTED_PROGRESS'
      const persisted = await waitProgress(course)
      assert.equal(persisted.suspend_data, course.version === '1.2' ? 'fixture-updated' : 'fixture-2004-updated', 'suspend data')
      assert.ok(Number.isInteger(sessionId) && sessionId > 0, 'sessao iniciada')
      return { page, frame, grant, course, sessionId }
    }
    const a = await open(courses[0])
    pass('B01_SCORM12', { initialized: true, committed: true, nested_frame: true, progress_persisted: true })
    phase('B02_SCORM2004')
    const b = await open(courses[1])
    pass('B02_SCORM2004', { initialized: true, committed: true, progress_persisted: true })

    phase('B03_ORIGENS')
    assert.notEqual(a.grant.player_origin, b.grant.player_origin, 'origens por lancamento')
    assert.equal(new URL(a.frame.url()).origin, a.grant.player_origin, 'origem de A')
    assert.equal(new URL(b.frame.url()).origin, b.grant.player_origin, 'origem de B')
    assert.notEqual(a.grant.player_origin, config.lms_origin, 'origem do LMS')
    assert.notEqual(a.grant.player_origin, config.api_origin, 'origem da API')
    pass('B03_ORIGENS', { exclusive_launch_origins: true })

        phase('B04_SESSAO_COOKIES')
        for (const [index, opened] of [a, b].entries()) {
          const label = index === 0 ? 'SCORM12' : 'SCORM2004'

          diagnosticStep = `B04_${label}_COOKIE`
          const cookie = (await context.cookies(opened.grant.player_origin))
            .find(item => item.name === '__Host-scorm_access')
          assert.ok(cookie?.secure && cookie.httpOnly && cookie.sameSite === 'None', 'cookie protegido')

          diagnosticStep = `B04_${label}_COOKIE_DOMAIN`
          assert.equal(cookie.domain, new URL(opened.grant.player_origin).hostname, 'cookie host-only')

          diagnosticStep = `B04_${label}_LMS_PRIVACY`
          const privacy = await opened.frame.evaluate(() => {
            const read = action => {
              try { action(); return 'readable' }
              catch { return 'blocked' }
            }
            return {
              token: read(() => window.top.localStorage.getItem('accessToken')),
              dom: read(() => window.top.document.body.innerHTML),
              cookie: document.cookie.includes('scorm_access'),
              ownToken: localStorage.getItem('accessToken')
            }
          })
          assert.deepEqual(
            privacy,
            { token: 'blocked', dom: 'blocked', cookie: false, ownToken: null },
            'dados LMS inacessiveis'
          )

          diagnosticStep = `B04_${label}_BRIDGE_CAPTURE`
          const messages = await opened.page.evaluate(() => window.__aceiteMessages)
          const recordDiagnostic = kind => diagnostic => {
            const check = result.checks.find(item => item.id === 'B04_SESSAO_COOKIES')
            check.bridge_diagnostics ||= {}
            check.bridge_diagnostics[`${label}_${kind}`] = diagnostic
          }
          assertBridgePrivacy(messages, token, config.student, step => {
            diagnosticStep = `B04_${label}_${step}`
          }, { courseCode: opened.course.course_code, direction: 'to_lms', destinationRole: 'lms',
            onDiagnostic: recordDiagnostic('received_by_lms') })

          diagnosticStep = `B04_${label}_WRAPPER`
          const wrapper = opened.page.frames().find(frame => {
            try {
              return new URL(frame.url()).origin === opened.grant.player_origin &&
                new URL(frame.url()).pathname === '/scorm-player.html'
            } catch { return false }
          })
          assert.ok(wrapper, 'wrapper autenticado')

          diagnosticStep = `B04_${label}_PRIVATE_INIT`
          const sent = await wrapper.evaluate(() => window.__aceitePrivateInit)
          assertBridgePrivacy(sent, token, config.student, () => {}, {
            courseCode: opened.course.course_code, launchUrl: opened.grant.launch_url,
            direction: 'to_wrapper', sourceRole: 'lms_origin', destinationRole: 'wrapper',
            onDiagnostic: recordDiagnostic('received_by_wrapper')
          })
        }
        pass('B04_SESSAO_COOKIES', {
          bearer_and_lms_dom_denied: true,
          host_only_httponly_secure_cookie: true
        })
    phase('B05_RECURSOS_ENTRE_CURSOS')
    const bPath = `/scorm/${b.course.course_code}/probe.txt`
    const own = await b.frame.evaluate(async path => {
      const response = await fetch(path)
      return { status: response.status, text: await response.text(), headers: Object.fromEntries(response.headers) }
    }, bPath)
    diagnosticStep = 'OWN_RESOURCE_STATUS'
    assert.equal(own.status, 200, 'recurso B autorizado')
    assert.equal(own.text, b.course.marker, 'marcador de B')
    diagnosticStep = 'OWN_RESOURCE_SECURITY_HEADERS'
    assert.ok(own.headers['cache-control']?.includes('no-store'), 'sem cache compartilhado')
    assert.equal(own.headers['cross-origin-resource-policy'], 'same-origin', 'CORP')
    assert.equal(own.headers['origin-agent-cluster'], '?1', 'OAC')
    assert.ok(own.headers['content-security-policy']?.includes("frame-src 'self'"), 'CSP do gateway')
    const wrong = await a.frame.evaluate(async path => {
      const response = await fetch(path)
      return { status: response.status, text: await response.text() }
    }, bPath)
    diagnosticStep = 'CROSS_COURSE_PATH'
    assert.equal(wrong.status, 403, 'A nao autoriza diretorio B')
    assert.ok(!wrong.text.includes(b.course.marker), 'sem bytes B')
    const bResource = b.grant.player_origin + bPath
    const cross = await a.frame.evaluate(async url => {
      try { const response = await fetch(url, { credentials: 'include' }); return response.status }
      catch { return 'blocked' }
    }, bResource)
    diagnosticStep = 'CROSS_FETCH_BROWSER'
    // A interceptacao de resposta CDP pode tornar o 403 legivel ao JS. Isso nao
    // libera bytes do curso: o aceite exige o 403 efetivo, sem depender de CORS.
    assert.ok(cross === 'blocked' || cross === 403, 'fetch B sem acesso aos bytes')
    await a.frame.evaluate(async origin => {
      const script = document.createElement('script')
      const finished = new Promise(resolveDone => { script.onload = resolveDone; script.onerror = resolveDone })
      script.src = origin
      document.body.append(script)
      await Promise.race([finished, new Promise(resolveDone => setTimeout(resolveDone, 5000))])
    }, bResource.replace(/probe\.txt$/, 'probe.js'))
    diagnosticStep = 'CROSS_SCRIPT_BROWSER'
    assert.equal(await a.frame.evaluate(() => window.__aceiteCrossExecuted), undefined, 'script B nao executou')
    diagnosticStep = 'CROSS_SERVER_DENIALS'
    Object.assign(result.checks.find(check => check.id === current), { observed_cross_statuses: crossResponses })
    assert.ok(crossResponses.some(row => row.kind === 'fetch' && row.status === 403), '403 servidor alem CORS')
    assert.ok(crossResponses.some(row => row.kind === 'script' && row.status === 403), '403 script no-cors')
    assert.ok(crossResponses.every(row => !row.cors_allow_origin_present), 'gateway nao libera CORS entre lancamentos')
    const anonymous = await browser.newContext({ serviceWorkers: 'block' })
    diagnosticStep = 'ANONYMOUS_DIRECT_ACCESS'
    try {
      await attachGuard(anonymous)
      const page = await anonymous.newPage()
      const direct = await page.goto(bResource, { waitUntil: 'domcontentloaded' })
      assert.equal(direct.status(), 403, 'URL direta sem cookie')
      assert.ok(!(await direct.text()).includes(b.course.marker), 'URL direta sem bytes')
    } finally { await anonymous.close() }
    pass('B05_RECURSOS_ENTRE_CURSOS', { own_resource_ok: true, cross_path_denied: true,
      cross_origin_fetch_and_script_server_status: 403, anonymous_direct_status: 403,
      gateway_headers_present: true, server_response_observed_with_browser_request_headers: true })

    phase('B06_BRIDGE')
    const message = await a.page.evaluate(() => window.__aceiteMessages.find(item => item.type === 'call' && item.method === 'LMSSetValue'))
    assert.ok(message?.scope, 'mensagem legitima observada')
    const wrapper = a.page.frames().find(frame => {
      try { const url = new URL(frame.url()); return url.origin === a.grant.player_origin && url.pathname === '/scorm-player.html' } catch { return false }
    })
    assert.ok(wrapper, 'wrapper')
    const forged = `forged-${config.run_id}`
    await wrapper.evaluate(({ value, origin, course, wrongGrant, forgedLocation }) => {
      const send = patch => window.parent.postMessage({ ...value, ...patch }, origin)
      const args = ['cmi.core.lesson_location', forgedLocation]
      send({ scope: { launchId: wrongGrant, courseCode: course }, args })
      send({ scope: { ...value.scope, courseCode: course }, args })
      send({ method: 'fetch', args: ['/admin', forgedLocation] })
      send({ documentId: 'wrong-document-identifier', args })
      send({ channel: '00000000-0000-4000-8000-000000000000', args })
    }, { value: message, origin: config.lms_origin, course: b.course.course_code, wrongGrant: b.grant.grant_id, forgedLocation: forged })
    await a.frame.evaluate(({ value, origin, forgedLocation }) => {
      window.top.postMessage({ ...value, args: ['cmi.core.lesson_location', forgedLocation] }, origin)
    }, { value: message, origin: config.lms_origin, forgedLocation: forged })
    await a.page.evaluate(({ value, origin, forgedLocation }) => {
      window.dispatchEvent(new MessageEvent('message', { source: document.querySelector('iframe[title=SCORM]').contentWindow,
        origin, data: { ...value, args: ['cmi.core.lesson_location', forgedLocation] } }))
    }, { value: message, origin: b.grant.player_origin, forgedLocation: forged })
    await a.page.waitForTimeout(350)
    assert.equal((await progress(a.course)).lesson_location, a.course.expected_location, 'bridge manteve A')
    assert.equal((await progress(b.course)).lesson_location, b.course.expected_location, 'bridge manteve B')
    pass('B06_BRIDGE', { wrong_origin_source_document_channel_scope_operation_denied: true })

    phase('B07_REPLAY_REVOGACAO')
    // APIRequest usa TLS/DNS real na HML; o modo local usa navegador para resolver wildcard.
    const replayPage = await context.newPage()
    diagnosticStep = 'BOOTSTRAP_REPLAY'
    const replay = await replayPage.goto(a.grant.src, { waitUntil: 'domcontentloaded' })
    Object.assign(result.checks.find(check => check.id === current), { observed_replay_status: replay.status() })
    assert.equal(replay.status(), 403, 'ticket de bootstrap nao pode ser repetido')
    await replayPage.close()
    diagnosticStep = 'REVOKE_API'
    const revoke = await context.request.post(`${config.api_origin}/scorm/launches/${a.grant.grant_id}/revoke`,
      { headers: { Authorization: `Bearer ${token}` }, maxRedirects: 0 })
    Object.assign(result.checks.find(check => check.id === current), { observed_revoke_status: revoke.status() })
    assert.equal(revoke.status(), 200, 'revogacao')
    diagnosticStep = 'RESOURCE_AFTER_REVOKE'
    Object.assign(result.checks.find(check => check.id === current), { frame_detached_before_revoked_read: a.frame.isDetached() })
    const revoked = await a.frame.evaluate(async path => {
      try { return { status: (await fetch(path)).status } }
      catch (error) { return { failure_type: error.name } }
    }, `/scorm/${a.course.course_code}/probe.txt`)
    Object.assign(result.checks.find(check => check.id === current), { observed_revoked_read: revoked })
    assert.equal(revoked.status, 403, 'novas leituras apos revogacao')
    pass('B07_REPLAY_REVOGACAO', { bootstrap_replay_status: 403, revoked_resource_status: 403 })

    phase('B08_REDE_RESTRITA')
    assert.deepEqual(violations, [], 'rede fora da HML ou vazamento de bearer')
    assert.deepEqual(unexpectedErrors, [], 'erro JavaScript inesperado')
    pass('B08_REDE_RESTRITA', { only_authorized_origins: true, bearer_outside_api: false, unexpected_page_errors: 0 })
    result.successful = result.checks.every(check => check.status === 'PASS')
  } catch {
    if (current) Object.assign(result.checks.find(check => check.id === current), { status: 'FAIL', reason: 'ASSERTION_OR_RUNTIME_FAILURE', step: diagnosticStep })
    result.successful = false
  } finally {
    // Dados brutos de login/launch/cookies nao sao salvos, nem mesmo em falha.
    for (const page of pages) { try { await page.close() } catch { /* browser cleanup */ } }
    try { await context?.close() } catch { /* browser cleanup */ }
    await browser.close()
    result.finished_at = new Date().toISOString()
  }
  return result
}

export async function main(args = process.argv.slice(2)) {
  const values = {}
  for (let index = 0; index < args.length; index++) {
    const option = args[index]
    if (option === '--fixture-local') values.fixtureLocal = true
    else if (['--config', '--output', '--playwright-core', '--channel'].includes(option) && args[index + 1]) values[option.slice(2)] = args[++index]
    else throw new Error('argumentos invalidos')
  }
  assert.ok(values.config && values.output && values['playwright-core'], 'config/output/playwright-core obrigatorios')
  assert.notEqual(resolve(values.config), resolve(values.output), 'preservar contexto privado')
  const info = await lstat(values.config)
  assert.ok(info.isFile() && !info.isSymbolicLink(), 'contexto deve ser arquivo regular')
  if (process.platform !== 'win32') assert.equal(info.mode & 0o077, 0, 'contexto privado 0600/0400')
  const raw = await readFile(values.config)
  const config = JSON.parse(raw.toString('utf8'))
  const result = newResult(config, raw, values.fixtureLocal)
  try {
    validateContext(config, values.fixtureLocal)
    const { chromium } = await import(pathToFileURL(resolve(values['playwright-core'])).href)
    await runBrowser(config, result, chromium, { fixtureLocal: values.fixtureLocal, channel: values.channel })
  } catch {
    result.successful = false
    result.checks[0] = { id: CHECK_IDS[0], status: 'FAIL', reason: 'CONFIG_DEPENDENCY_OR_BROWSER_FAILURE' }
    result.finished_at = new Date().toISOString()
  }
  await writeFile(values.output, JSON.stringify(result, null, 2) + '\n', { flag: 'wx', mode: 0o600 })
  console.log(JSON.stringify({ environment: result.environment, successful: result.successful,
    passed: result.checks.filter(check => check.status === 'PASS').length,
    failed: result.checks.filter(check => check.status === 'FAIL').length,
    not_run: result.checks.filter(check => check.status === 'NOT_RUN').length }))
  return result.successful ? 0 : 1
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  main().then(code => { process.exitCode = code }).catch(() => {
    console.error('FAIL: argumentos, arquivo privado ou gravacao de evidencia invalida; nenhum segredo foi impresso.')
    process.exitCode = 1
  })
}
