import test from 'node:test'
import assert from 'node:assert/strict'
import { createAuthenticatedFetch } from '../../src/utils/authenticatedFetch.js'

function fixture({ apiBaseUrl = 'https://api.iaclube.help', baseUrl = 'https://lms.iaclube.help/evento', token = 'synthetic-token', status = 200, error = null } = {}) {
  const calls = []
  const response = { status }
  let invalidations = 0
  const fetch = createAuthenticatedFetch({
    apiBaseUrl,
    baseUrl,
    getAccessToken: () => token,
    onUnauthorized: () => { invalidations += 1 },
    nativeFetch: async (resource, options) => {
      calls.push({ resource, options })
      if (error) throw error
      return response
    },
  })
  return { fetch, calls, response, invalidations: () => invalidations }
}

test('hosts parecidos, userinfo, protocolo e porta distintos nao recebem o bearer local', async () => {
  const f = fixture()
  for (const url of [
    'https://api.iaclube.help.evil.invalid/courses',
    'https://api.iaclube.help@evil.invalid/courses',
    'https://evil.invalid/?next=https://api.iaclube.help',
    'http://api.iaclube.help/courses',
    'https://api.iaclube.help:8443/courses',
    '//evil.invalid/courses',
  ]) await f.fetch(url)
  for (const call of f.calls) assert.equal(call.options.headers, undefined)
})

test('base com subcaminho exige fronteira e nao aceita prefixos ou traversal normalizado', async () => {
  const f = fixture({ apiBaseUrl: 'https://api.iaclube.help/api/v1/' })
  for (const path of ['/api/v10/courses', '/api/v1-evil', '/api/v1/../admin', '/api/v1%2Fcourses']) {
    await f.fetch(`https://api.iaclube.help${path}`)
    assert.equal(f.calls.at(-1).options.headers, undefined)
  }
  for (const path of ['/api/v1', '/api/v1/', '/api/v1/courses?active=1']) {
    await f.fetch(`https://api.iaclube.help${path}`)
    assert.equal(f.calls.at(-1).options.headers.get('Authorization'), 'Bearer synthetic-token')
  }
})

test('string da API recebe bearer sem alterar metodo, corpo, sinal ou recurso', async () => {
  const f = fixture()
  const signal = new AbortController().signal
  const options = { method: 'POST', body: '{"fixture":true}', signal, credentials: 'omit', headers: { 'Content-Type': 'application/json' } }
  const resource = 'https://api.iaclube.help/sessions/start'
  await f.fetch(resource, options)
  assert.equal(f.calls[0].resource, resource)
  assert.equal(f.calls[0].options.method, options.method)
  assert.equal(f.calls[0].options.body, options.body)
  assert.equal(f.calls[0].options.signal, signal)
  assert.equal(f.calls[0].options.credentials, 'omit')
  assert.equal(f.calls[0].options.headers.get('Content-Type'), 'application/json')
  assert.equal(f.calls[0].options.headers.get('Authorization'), 'Bearer synthetic-token')
  assert.equal(options.headers.Authorization, undefined)
})

test('Request conserva headers e corpo originais quando init nao substitui headers', async () => {
  const f = fixture()
  const resource = new Request('https://api.iaclube.help/sessions/start', {
    method: 'POST', body: 'fixture', headers: { 'X-Fixture': 'request' },
  })
  await f.fetch(resource)
  assert.equal(f.calls[0].resource, resource)
  assert.equal(f.calls[0].options.headers.get('X-Fixture'), 'request')
  assert.equal(f.calls[0].options.headers.get('Authorization'), 'Bearer synthetic-token')
  assert.equal(resource.headers.has('Authorization'), false)
  assert.equal(resource.bodyUsed, false)
})

test('headers explicitos do init substituem os do Request sem serem mutados', async () => {
  const f = fixture()
  const resource = new Request('https://api.iaclube.help/courses', { headers: { 'X-Request': 'old' } })
  const headers = new Headers({ 'X-Init': 'new', Authorization: 'older-value' })
  await f.fetch(resource, { headers })
  assert.equal(f.calls[0].options.headers.get('X-Request'), null)
  assert.equal(f.calls[0].options.headers.get('X-Init'), 'new')
  assert.equal(f.calls[0].options.headers.get('Authorization'), 'Bearer synthetic-token')
  assert.equal(headers.get('Authorization'), 'older-value')
})

test('objeto URL da API e normalizado e recebe o bearer', async () => {
  const f = fixture()
  const resource = new URL('https://API.IACLUBE.HELP:443/courses')
  await f.fetch(resource)
  assert.equal(f.calls[0].resource, resource)
  assert.equal(f.calls[0].options.headers.get('Authorization'), 'Bearer synthetic-token')
})

test('URLs relativas usam a base do documento e respeitam o subcaminho da API', async () => {
  const f = fixture({ apiBaseUrl: '/api', baseUrl: 'https://api.iaclube.help/api/page' })
  for (const url of ['courses', '/api/students', '../api/courses']) {
    await f.fetch(url)
    assert.equal(f.calls.at(-1).options.headers.get('Authorization'), 'Bearer synthetic-token')
  }
  await f.fetch('/other/courses')
  assert.equal(f.calls.at(-1).options.headers, undefined)
})

test('URL relativa do frontend nao recebe credencial da API em outra origem', async () => {
  const f = fixture()
  await f.fetch('/scorm/fixture/index.html')
  assert.equal(f.calls[0].options.headers, undefined)
})

test('sem token local encaminha opcoes intactas e nao invalida sessao por 401', async () => {
  const f = fixture({ token: null, status: 401 })
  const options = { headers: { 'X-Fixture': 'unchanged' } }
  await f.fetch('https://api.iaclube.help/courses', options)
  assert.equal(f.calls[0].options, options)
  assert.equal(f.invalidations(), 0)
})

test('401 da API autenticada invalida a sessao e preserva a resposta', async () => {
  const f = fixture({ status: 401 })
  assert.equal(await f.fetch('https://api.iaclube.help/courses'), f.response)
  assert.equal(f.invalidations(), 1)
})

test('401 de origem ou caminho fora da API nao invalida sessao nem altera headers explicitos', async () => {
  const f = fixture({ status: 401, apiBaseUrl: 'https://api.iaclube.help/api' })
  const options = { headers: { Authorization: 'explicit-remote-value' } }
  for (const url of ['https://remote.invalid/courses', 'https://api.iaclube.help/not-api']) {
    assert.equal(await f.fetch(url, options), f.response)
    assert.equal(f.calls.at(-1).options, options)
  }
  assert.equal(f.invalidations(), 0)
})

test('URL malformada continua sob responsabilidade do fetch nativo sem injetar credencial', async () => {
  const f = fixture()
  await f.fetch('https://[')
  assert.equal(f.calls[0].options.headers, undefined)
})

test('configuracao de API invalida ou com credencial embutida nao injeta bearer', async () => {
  for (const apiBaseUrl of ['https://[', 'file:///api', 'https://user:pass@api.iaclube.help']) {
    const f = fixture({ apiBaseUrl })
    await f.fetch('https://api.iaclube.help/courses')
    assert.equal(f.calls[0].options.headers, undefined)
  }
})

test('falha de rede e propagada sem ser confundida com sessao expirada', async () => {
  const error = new TypeError('Falha de rede ficticia')
  const f = fixture({ error })
  await assert.rejects(f.fetch('https://api.iaclube.help/courses'), candidate => candidate === error)
  assert.equal(f.invalidations(), 0)
})
