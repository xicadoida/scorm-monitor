import assert from 'node:assert/strict'
import test from 'node:test'
import { mkdtemp, readFile, writeFile, unlink, rmdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { validateContext, permittedUrl, newResult, main, assertBridgePrivacy } from './aceite_browser.mjs'
import { connectScormBridge } from '../../src/utils/scormIsolation.js'

const runId = 'a'.repeat(32)
const makeConfig = () => ({ schema: 1, run_id: runId,
  lms_origin: 'https://hml.iaclube.help', api_origin: 'https://api-hml.iaclube.help', gateway_origin: 'https://scorm-hml.iaclube.help',
  student: { email: `aceite-${runId}@tests.invalid`, password: 'synthetic-password-only', student_code: `aceite-${runId}-student` },
  courses: ['a', 'b'].map((suffix, index) => ({ course_code: `aceite-${runId}-${suffix}`, title: `Aceite ${suffix}`,
    version: index === 0 ? '1.2' : '2004', marker: `aceite:${runId}:${suffix}`, resource_path: 'probe.txt', expected_location: `aceite-${suffix}` })) })

test('aceita somente as tres origens HML e dados sinteticos desta execucao', () => {
  assert.equal(validateContext(makeConfig()).courses.length, 2)
  for (const key of ['lms_origin', 'api_origin', 'gateway_origin']) {
    for (const value of ['https://lms.iaclube.help', 'https://api.iaclube.help', 'http://127.0.0.1:8000', 'https://user:password@hml.iaclube.help', 'https://hml.iaclube.help/path']) {
      const config = makeConfig()
      config[key] = value
      assert.throws(() => validateContext(config))
    }
  }
  for (const patch of [{ email: 'real.person@example.com' }, { student_code: 'old-student' }]) {
    const config = makeConfig()
    Object.assign(config.student, patch)
    assert.throws(() => validateContext(config))
  }
})

test('fixture explicita continua confinada a loopback e nunca autoriza producao', () => {
  const config = makeConfig()
  Object.assign(config, { lms_origin: 'http://localhost:9000', api_origin: 'http://127.0.0.1:9001', gateway_origin: 'http://scorm.localhost:9002' })
  assert.throws(() => validateContext(config))
  assert.equal(validateContext(config, true).courses.length, 2)
  config.api_origin = 'https://api.iaclube.help'
  assert.throws(() => validateContext(config, true))
})

test('guarda da rede compara origem exata e label wildcard sem credencial', () => {
  const config = makeConfig()
  assert.equal(permittedUrl(config.api_origin + '/auth/login', config), true)
  assert.equal(permittedUrl(`https://${'b'.repeat(32)}.scorm-hml.iaclube.help/scorm/x`, config), true)
  for (const value of ['https://api-hml.iaclube.help.evil.test/', 'https://api.iaclube.help/',
    'https://scorm-hml.iaclube.help/scorm/x', 'https://short.scorm-hml.iaclube.help/',
    `https://${'b'.repeat(32)}.scorm-hml.iaclube.help:444/`, 'https://user:pass@api-hml.iaclube.help/']) {
    assert.equal(permittedUrl(value, config), false)
  }
})

test('resultado inicial nao aprova testes ausentes nem inclui credenciais', () => {
  const config = makeConfig()
  const raw = Buffer.from(JSON.stringify(config))
  const result = newResult(config, raw, false)
  assert.equal(result.successful, false)
  assert.equal(result.checks.length, 8)
  assert.ok(result.checks.every(check => check.status === 'NOT_RUN'))
  const serialized = JSON.stringify(result)
  assert.equal(serialized.includes(config.student.password), false)
  assert.equal(serialized.includes(config.student.email), false)
  assert.equal(serialized.includes(config.api_origin), false)
  assert.match(result.context_sha256, /^[a-f0-9]{64}$/)
})

test('bridge distingue codigo publico do curso e vazamento privado nos dois sentidos', () => {
  const student = { email: `aceite-${runId}@tests.invalid`, student_code: `aceite-${runId}` }
  const courseCode = `aceite-${runId}-a`
  const launchUrl = `https://${'b'.repeat(32)}.scorm-hml.iaclube.help/scorm/${courseCode}/index.html`
  const token = 'synthetic-bearer-token'
  const message = type => ({ protocol: 'iaclube-scorm-v1', type, scope: { courseCode },
    ...(type === 'init' ? { launchUrl, resume: { suspend_data: 'safe' } } : { args: ['safe'] }) })
  const run = (value, overrides = {}) => {
    let step
    let diagnostic
    const inspect = () => assertBridgePrivacy([value], token, student, current => { step = current }, {
      courseCode, launchUrl, onDiagnostic: data => { diagnostic = data }, ...overrides,
    })
    return { inspect, state: () => ({ step, diagnostic }) }
  }
  for (const type of ['call', 'init']) {
    const safe = run(message(type))
    assert.doesNotThrow(safe.inspect)
    const entry = safe.state().diagnostic.messages[0]
    assert.equal(entry.student_code_match, true)
    assert.equal(entry.student_code_sensitive_match, false)
    assert.equal(entry.auth_token_match, false)
    assert.equal(entry.student_email_match, false)
    for (const secret of [token, student.email, student.student_code]) {
      for (const field of ['extra', 'scope', 'value']) {
        const leaked = message(type)
        if (field === 'scope') leaked.scope.extra = secret
        else if (field === 'value') leaked[type === 'init' ? 'resume' : 'args'] = `prefix-${secret}-suffix`
        else leaked.extra = secret
        const check = run(leaked)
        assert.throws(check.inspect)
        assert.equal(check.state().step, 'BRIDGE_PRIVACY')
        const evidence = JSON.stringify(check.state().diagnostic)
        for (const privateValue of [token, student.email, student.student_code, launchUrl]) {
          assert.equal(evidence.includes(privateValue), false)
        }
      }
    }
  }
  const wrongScope = run({ ...message('call'), scope: { courseCode: `${courseCode}-${student.student_code}` } })
  assert.throws(wrongScope.inspect)
  const wrongUrl = run({ ...message('init'), launchUrl: `${launchUrl}?value=${student.student_code}` })
  assert.throws(wrongUrl.inspect)
  const secretInUrl = run({ ...message('init'), launchUrl: `${launchUrl}?value=${student.student_code}` },
    { launchUrl: `${launchUrl}?value=${student.student_code}` })
  assert.throws(secretInUrl.inspect)
})

test('bridge reprova captura ausente ou token invalido sem passar na privacidade', () => {
  const student = makeConfig().student
  let step
  const setStep = value => { step = value }
  for (const invalid of [undefined, null, [], [{}]]) {
    assert.throws(() => assertBridgePrivacy(invalid, 'fixture-token', student, setStep))
    assert.equal(step, 'BRIDGE_CAPTURE')
  }
  for (const invalid of [undefined, '', '   ']) {
    assert.throws(() => assertBridgePrivacy([{ protocol: 'iaclube-scorm-v1', type: 'call' }], invalid, student, setStep))
    assert.equal(step, 'BRIDGE_TOKEN_REFERENCE')
  }
})

test('init produzido pela bridge real passa apenas com retomada sem dados privados', async () => {
  const student = { email: `aceite-${runId}@tests.invalid`, student_code: `aceite-${runId}` }
  const courseCode = `aceite-${runId}-a`
  const launchUrl = `https://${'b'.repeat(32)}.scorm-hml.iaclube.help/scorm/${courseCode}/index.html`
  const token = 'synthetic-bearer-token'
  for (const resumeValue of ['safe', token, student.email, student.student_code]) {
    const sent = []
    let receive
    const wrapper = { postMessage: value => sent.push(value) }
    const hostWindow = { crypto: { randomUUID: () => 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' },
      addEventListener: (_type, listener) => { receive = listener }, removeEventListener: () => {} }
    const iframe = { contentWindow: wrapper, addEventListener: () => {}, removeEventListener: () => {} }
    const playerOrigin = new URL(launchUrl).origin
    const dispose = connectScormBridge({ iframe, hostWindow, api12: {}, api2004: {},
      launch: { playerOrigin, launchUrl, scope: { launchId: 'b'.repeat(32), courseCode } },
      getResume: async () => ({ suspend_data: resumeValue, lesson_location: '' }) })
    await receive({ source: wrapper, origin: playerOrigin,
      data: { protocol: 'iaclube-scorm-v1', type: 'ready', documentId: 'a'.repeat(32) } })
    const init = sent.find(value => value.type === 'init')
    assert.ok(init)
    const check = () => assertBridgePrivacy([init], token, student, () => {}, { courseCode, launchUrl })
    if (resumeValue === 'safe') assert.doesNotThrow(check)
    else assert.throws(check)
    dispose()
  }
})

test('dependencia ausente reprova sem rede, preserva NOT_RUN e nao sobrescreve evidencia', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'iaclube-browser-guard-'))
  const configFile = join(directory, 'context.json')
  const outputFile = join(directory, 'results.json')
  try {
    const config = makeConfig()
    await writeFile(configFile, JSON.stringify(config), { mode: 0o600 })
    const args = ['--config', configFile, '--output', outputFile, '--playwright-core', join(directory, 'absent.mjs')]
    assert.equal(await main(args), 1)
    const raw = await readFile(outputFile, 'utf8')
    const result = JSON.parse(raw)
    assert.equal(result.successful, false)
    assert.equal(result.checks[0].status, 'FAIL')
    assert.ok(result.checks.slice(1).every(check => check.status === 'NOT_RUN'))
    assert.equal(raw.includes(config.student.password), false)
    assert.equal(raw.includes(config.student.email), false)
    await assert.rejects(main(args), { code: 'EEXIST' })
    assert.equal(await readFile(outputFile, 'utf8'), raw)
  } finally {
    for (const file of [configFile, outputFile]) { try { await unlink(file) } catch { /* arquivo ainda nao criado */ } }
    await rmdir(directory)
  }
})
