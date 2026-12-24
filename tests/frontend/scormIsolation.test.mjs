import test from 'node:test'
import assert from 'node:assert/strict'
import {
  SCORM_PROTOCOL, SCORM_VALUE_LIMIT, resolveScormLaunch, allowedScormCall, connectScormBridge, resolveProtectedLaunch, gatewayFrameSource,
} from '../../src/utils/scormIsolation.js'

const appUrl = 'https://lms.tests.invalid/area/'
const apiUrl = 'https://api.tests.invalid'
const playerOrigin = 'https://scorm.tests.invalid'
const isolated = (extra = {}) => resolveScormLaunch({
  scormPath: '/scorm/course/index.html', appUrl, apiUrl, playerOrigin, ...extra,
})
const docA = 'document-00000000-0000-4000-8000-000000000001'
const docB = 'document-00000000-0000-4000-8000-000000000002'
const ready = documentId => ({ protocol: SCORM_PROTOCOL, type: 'ready', documentId })

function fixture(getResume = async () => ({ suspend_data: 'saved', lesson_location: 'chapter-2' }), launch = isolated(), onActivity) {
  const listeners = new Map()
  const frameListeners = new Map()
  const sent = []
  const calls = []
  const errors = []
  let sequence = 0
  let expiry = null
  const hostWindow = {
    crypto: { randomUUID: () => `channel-${++sequence}` },
    setTimeout: callback => { expiry = callback; return 1 },
    clearTimeout: () => { expiry = null },
    addEventListener: (type, callback) => listeners.set(type, callback),
    removeEventListener: (type, callback) => { if (listeners.get(type) === callback) listeners.delete(type) },
  }
  const iframe = {
    contentWindow: { postMessage: (message, origin) => sent.push({ message, origin }) },
    addEventListener: (type, callback) => frameListeners.set(type, callback),
    removeEventListener: (type, callback) => { if (frameListeners.get(type) === callback) frameListeners.delete(type) },
  }
  const api = version => Object.fromEntries(
    (version === '1.2' ? ['LMSInitialize', 'LMSFinish', 'LMSCommit', 'LMSSetValue'] : ['Initialize', 'Terminate', 'Commit', 'SetValue'])
      .map(method => [method, (...args) => { calls.push({ version, method, args }); return 'true' }]),
  )
  const dispose = connectScormBridge({
    iframe, launch, api12: api('1.2'), api2004: api('2004'),
    getResume, onError: error => errors.push(error.message), onActivity, hostWindow,
  })
  const emit = async (data, source = iframe.contentWindow, origin = playerOrigin) => {
    await listeners.get('message')?.({ data, source, origin })
  }
  return { iframe, sent, calls, errors, emit, dispose, frameListeners, expire: () => expiry?.() }
}

test('gateway valida host exclusivo, curso, prazo e bootstrap sem fallback estático', () => {
  const id = 'a'.repeat(32)
  const origin = `https://${id}.content.tests.invalid`
  const data = { grant_id: id, course_code: 'course', expires_at: Math.floor(Date.now()/1000)+300,
    player_origin: origin, src: origin + '/bootstrap?ticket=' + 'b'.repeat(43), launch_url: origin + '/scorm/course/index.html' }
  const options = { gatewayOrigin: 'https://content.tests.invalid', appUrl, apiUrl, courseCode: 'course' }
  const launch = resolveProtectedLaunch(data, options)
  assert.deepEqual(launch.scope, { launchId: id, courseCode: 'course' })
  assert.equal(gatewayFrameSource(options.gatewayOrigin, appUrl, apiUrl), 'https://*.content.tests.invalid')
  for (const changes of [{ grant_id: '../escape' }, { player_origin: appUrl }, { src: apiUrl+'/bootstrap' },
    { course_code: 'other' }, { expires_at: 1 }, { launch_url: origin+'/scorm/other/index.html' },
    { src: origin+'/bootstrap?ticket=short' }]) assert.throws(() => resolveProtectedLaunch({ ...data, ...changes }, options))
  for (const gatewayOrigin of [apiUrl, new URL(appUrl).origin, 'http://public.invalid', 'https://user:pass@content.invalid', 'https://content.invalid/path']) {
    assert.throws(() => gatewayFrameSource(gatewayOrigin, appUrl, apiUrl))
  }
})

test('bridge protegida exige o lançamento e o curso vinculados e interrompe acesso expirado', async () => {
  const scope = { launchId: 'c'.repeat(32), courseCode: 'course' }
  const bridge = fixture(undefined, { ...isolated(), scope, expiresAt: Math.floor(Date.now()/1000)+60 })
  await bridge.emit(ready(docA))
  const init = bridge.sent.at(-1).message
  assert.deepEqual(init.scope, scope)
  const call = { protocol: SCORM_PROTOCOL, type: 'call', documentId: docA, channel: init.channel,
    version: '2004', method: 'SetValue', args: ['cmi.location', 'saved'], scope }
  await bridge.emit({ ...call, scope: undefined })
  await bridge.emit({ ...call, scope: { ...scope, courseCode: 'other' } })
  await bridge.emit({ ...call, scope: { ...scope, launchId: 'd'.repeat(32) } })
  assert.equal(bridge.calls.length, 0)
  await bridge.emit(call)
  assert.equal(bridge.calls.length, 1)
  bridge.expire()
  await bridge.emit(call)
  assert.equal(bridge.calls.length, 1)
  assert.equal(bridge.errors.length, 1)
  bridge.dispose()
})

test('legado mantém URL HTTP(S) e rejeita esquemas executáveis ou credenciais', () => {
  assert.deepEqual(resolveScormLaunch({ scormPath: '/scorm/course/index.html', appUrl, apiUrl }),
    { mode: 'legacy', src: 'https://lms.tests.invalid/scorm/course/index.html' })
  for (const scormPath of ['', ' ', 'javascript:alert(1)', 'data:text/html,fixture', 'file:///fixture.html', 'https://user:password@lms.tests.invalid/scorm/course/']) {
    assert.throws(() => resolveScormLaunch({ scormPath, appUrl, apiUrl }))
  }
})

test('modo isolado preserva caminho codificado, query e fragmento na origem exclusiva', () => {
  const launch = isolated({ scormPath: '/scorm/course%20/index.html?edition=2#resume' })
  assert.deepEqual(launch, {
    mode: 'isolated', src: playerOrigin + '/scorm-player.html',
    launchUrl: playerOrigin + '/scorm/course%20/index.html?edition=2#resume', playerOrigin,
  })
  assert.equal(isolated({ scormPath: playerOrigin + '/scorm/course/index.html' }).launchUrl, playerOrigin + '/scorm/course/index.html')
  assert.equal(isolated({ playerOrigin: 'http://127.0.0.1:5179' }).playerOrigin, 'http://127.0.0.1:5179')
})

test('configuração isolada inválida falha sem fallback para LMS ou API', () => {
  for (const origin of ['https://lms.tests.invalid', apiUrl, 'http://scorm.tests.invalid', playerOrigin + '/folder', playerOrigin + '?value=1', playerOrigin + '#value', 'https://user:password@scorm.tests.invalid']) {
    assert.throws(() => isolated({ playerOrigin: origin }))
  }
  for (const scormPath of ['https://other.tests.invalid/scorm/course/', apiUrl + '/scorm/course/', '/index.html', '/scorm/../index.html', '/scorm/%2e%2e/index.html']) {
    assert.throws(() => isolated({ scormPath }))
  }
})

test('chamadas aceitam somente versões, métodos e campos SCORM persistidos com tamanho limitado', () => {
  assert.equal(allowedScormCall({ version: '1.2', method: 'LMSInitialize', args: [''] }), true)
  assert.equal(allowedScormCall({ version: '2004', method: 'Terminate', args: [''] }), true)
  assert.equal(allowedScormCall({ version: '1.2', method: 'LMSSetValue', args: ['cmi.core.lesson_location', 'chapter-2'] }), true)
  assert.equal(allowedScormCall({ version: '2004', method: 'SetValue', args: ['cmi.interactions.23.result', 'correct'] }), true)
  for (const version of ['__proto__', 'constructor', 'toString', 'unknown', new String('1.2'), null]) {
    assert.equal(allowedScormCall({ version, method: 'SetValue', args: [] }), false)
  }
  for (const call of [
    null, { version: '1.2', method: 'SetValue', args: ['cmi.suspend_data', 'x'] },
    { version: '2004', method: 'fetch', args: [apiUrl] },
    { version: '2004', method: 'constructor', args: [''] },
    { version: '2004', method: 'SetValue', args: ['session_id', 'other-session'] },
    { version: '2004', method: 'SetValue', args: ['cmi.learner_name', 'private'] },
    { version: '2004', method: 'SetValue', args: ['cmi.suspend_data', { accessToken: 'synthetic-only' }] },
    { version: '2004', method: 'SetValue', args: ['cmi.suspend_data', 'x'.repeat(SCORM_VALUE_LIMIT + 1)] },
    { version: '2004', method: 'Commit', args: ['unexpected'] },
    { version: '2004', method: 'SetValue', args: ['cmi.interactions.123456.result', 'correct'] },
  ]) assert.equal(allowedScormCall(call), false)
})

test('handshake exige frame e origem exatos e transmite apenas progresso selecionado', async () => {
  const bridge = fixture(async () => ({
    suspend_data: 'saved', lesson_location: 'chapter-2', accessToken: 'synthetic-do-not-transmit',
    student: { email: 'private@tests.invalid' }, session_id: 'private-session',
  }))
  assert.deepEqual(bridge.sent, [{ message: { protocol: SCORM_PROTOCOL, type: 'hello' }, origin: playerOrigin }])
  await bridge.emit(ready(docA), {}, playerOrigin)
  await bridge.emit(ready(docA), bridge.iframe.contentWindow, 'https://other.tests.invalid')
  await bridge.emit(ready('short'))
  assert.equal(bridge.sent.length, 1)
  await bridge.emit(ready(docA))
  const init = bridge.sent.at(-1)
  assert.equal(init.origin, playerOrigin)
  assert.deepEqual(Object.keys(init.message).sort(), ['channel', 'documentId', 'launchUrl', 'protocol', 'resume', 'type'])
  assert.deepEqual(init.message.resume, { suspend_data: 'saved', lesson_location: 'chapter-2' })
  assert.equal(JSON.stringify(init).includes('synthetic-do-not-transmit'), false)
  assert.equal(JSON.stringify(init).includes('private@tests.invalid'), false)
  const count = bridge.sent.length
  await bridge.emit(ready(docA))
  assert.equal(bridge.sent.length, count)
  bridge.dispose()
})

test('ponte recusa chamada antes do init e origem, fonte, canal, documento ou método forjados', async () => {
  const bridge = fixture()
  const call = { protocol: SCORM_PROTOCOL, type: 'call', documentId: docA, channel: 'unknown', version: '2004', method: 'SetValue', args: ['cmi.location', 'chapter-3'] }
  await bridge.emit(call)
  assert.equal(bridge.calls.length, 0)
  await bridge.emit(ready(docA))
  const authorized = { ...call, channel: bridge.sent.at(-1).message.channel }
  await bridge.emit(authorized, {}, playerOrigin)
  await bridge.emit(authorized, bridge.iframe.contentWindow, 'null')
  await bridge.emit({ ...authorized, channel: 'forged' })
  await bridge.emit({ ...authorized, documentId: docB })
  await bridge.emit({ ...authorized, method: 'fetch', args: [apiUrl] })
  await bridge.emit({ ...authorized, version: '__proto__' })
  assert.deepEqual(bridge.calls, [])
  await bridge.emit(authorized)
  await bridge.emit({ ...authorized, version: '1.2', method: 'LMSCommit', args: [''] })
  assert.deepEqual(bridge.calls, [
    { version: '2004', method: 'SetValue', args: ['cmi.location', 'chapter-3'] },
    { version: '1.2', method: 'LMSCommit', args: [''] },
  ])
  bridge.dispose()
})

test('dispose impede mensagens, novo hello e envio pendente de progresso', async () => {
  let resume
  const bridge = fixture(() => new Promise(resolve => { resume = resolve }))
  const pending = bridge.emit(ready(docA))
  bridge.dispose()
  resume({ suspend_data: 'saved', lesson_location: 'chapter-2' })
  await pending
  await bridge.emit(ready(docB))
  bridge.frameListeners.get('load')?.()
  assert.equal(bridge.sent.length, 1)
  assert.deepEqual(bridge.calls, [])
})

test('falha ou progresso incompatível impede init e informa erro controlado', async () => {
  for (const getResume of [
    async () => { throw new Error('synthetic-resume-failure') },
    async () => ({ suspend_data: 'x'.repeat(SCORM_VALUE_LIMIT + 1) }),
  ]) {
    const bridge = fixture(getResume)
    await bridge.emit(ready(docA))
    assert.equal(bridge.sent.length, 1)
    assert.equal(bridge.errors.length, 1)
    assert.deepEqual(bridge.calls, [])
    bridge.dispose()
  }
})

test('somente o último ready pode concluir init mesmo se documentId anterior for repetido', async () => {
  const pending = []
  const bridge = fixture(() => new Promise(resolve => pending.push(resolve)))
  const first = bridge.emit(ready(docA))
  const second = bridge.emit(ready(docB))
  const third = bridge.emit(ready(docA))
  pending[2]({ suspend_data: 'newest', lesson_location: 'chapter-new' })
  await third
  pending[1]({ suspend_data: 'middle', lesson_location: 'chapter-middle' })
  pending[0]({ suspend_data: 'old', lesson_location: 'chapter-old' })
  await Promise.all([first, second])
  const inits = bridge.sent.filter(item => item.message.type === 'init')
  assert.equal(inits.length, 1)
  assert.deepEqual(inits[0].message.resume, { suspend_data: 'newest', lesson_location: 'chapter-new' })
  bridge.dispose()
})

test('aviso de atividade do player só vale depois do init, com origem, canal, documento e escopo certos', async () => {
  const scope = { launchId: 'c'.repeat(32), courseCode: 'course' }
  let activities = 0
  const bridge = fixture(undefined, { ...isolated(), scope }, () => { activities += 1 })
  const activity = { protocol: SCORM_PROTOCOL, type: 'activity', documentId: docA, channel: 'unknown', scope }
  await bridge.emit(activity)
  await bridge.emit(ready(docA))
  const authorized = { ...activity, channel: bridge.sent.at(-1).message.channel }
  await bridge.emit(authorized, {}, playerOrigin)
  await bridge.emit(authorized, bridge.iframe.contentWindow, 'https://other.tests.invalid')
  await bridge.emit(activity)
  await bridge.emit({ ...authorized, documentId: docB })
  await bridge.emit({ ...authorized, scope: undefined })
  assert.equal(activities, 0)
  await bridge.emit(authorized)
  assert.equal(activities, 1)
  assert.deepEqual(bridge.calls, [])
  bridge.dispose()
  await bridge.emit(authorized)
  assert.equal(activities, 1)
})
