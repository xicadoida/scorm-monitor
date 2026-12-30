import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildEnvironmentOptions,
  pathForEvent,
  requestEventSwitch,
  applyEventSession,
  withFreshEvent,
} from '../../src/utils/switchEvent.js'

const eventA = { id: 1, name: 'Evento A', slug: 'a', active: true, archived_at: null }

function jsonResponse(status, body) {
  return { status, ok: status >= 200 && status < 300, json: async () => body }
}

test('opcoes: plataforma padrao primeiro e so eventos ativos, nao arquivados e com slug', () => {
  const options = buildEnvironmentOptions([
    eventA,
    { id: 2, name: 'Inativo', slug: 'inativo', active: false, archived_at: null },
    { id: 3, name: 'Arquivado', slug: 'arq', active: true, archived_at: '2026-01-01T00:00:00' },
    { id: 4, name: 'Sem slug', slug: null, active: true, archived_at: null },
    { id: 5, name: 'Slug vazio', slug: '', active: true, archived_at: null },
  ])
  assert.deepEqual(options, [
    { value: '', label: 'Plataforma padrão' },
    { value: 'a', label: 'Evento A' },
  ])
})

test('opcoes: entrada invalida ainda oferece a plataforma padrao', () => {
  assert.deepEqual(buildEnvironmentOptions(undefined), [{ value: '', label: 'Plataforma padrão' }])
  assert.deepEqual(buildEnvironmentOptions({ erro: true }).length, 1)
})

test('endereco: /<slug> para evento e / para plataforma padrao', () => {
  assert.equal(pathForEvent('test'), '/test')
  assert.equal(pathForEvent(''), '/')
  assert.equal(pathForEvent(undefined), '/')
})

test('troca envia slug no corpo e devolve token e aluno', async () => {
  const calls = []
  const student = { student_code: 'S1', is_admin: true, event: eventA }
  const session = await requestEventSwitch({
    apiUrl: 'https://api.exemplo.invalid',
    eventSlug: 'a',
    fetchFn: async (url, options) => {
      calls.push({ url, options })
      return jsonResponse(200, { success: true, access_token: 'tok', student })
    },
  })
  assert.equal(calls[0].url, 'https://api.exemplo.invalid/auth/switch-event')
  assert.equal(calls[0].options.method, 'POST')
  assert.deepEqual(JSON.parse(calls[0].options.body), { event_slug: 'a' })
  assert.deepEqual(session, { student, accessToken: 'tok' })
})

test('plataforma padrao envia event_slug nulo', async () => {
  let body
  await requestEventSwitch({
    apiUrl: '',
    eventSlug: '',
    fetchFn: async (_url, options) => {
      body = JSON.parse(options.body)
      return jsonResponse(200, { success: true, access_token: 'tok', student: { event: null } })
    },
  })
  assert.deepEqual(body, { event_slug: null })
})

test('erros de rede, 403 e evento indisponivel viram mensagem curta', async () => {
  await assert.rejects(
    requestEventSwitch({ apiUrl: '', eventSlug: 'a', fetchFn: async () => { throw new TypeError('falha') } }),
    /Não foi possível falar com o servidor\./,
  )
  await assert.rejects(
    requestEventSwitch({ apiUrl: '', eventSlug: 'a', fetchFn: async () => jsonResponse(403, { detail: 'x' }) }),
    /administradores/,
  )
  await assert.rejects(
    requestEventSwitch({
      apiUrl: '',
      eventSlug: 'a',
      fetchFn: async () => jsonResponse(404, { success: false, message: 'Ambiente nao encontrado ou indisponivel.' }),
    }),
    /Ambiente nao encontrado/,
  )
  await assert.rejects(
    requestEventSwitch({
      apiUrl: '',
      eventSlug: 'a',
      fetchFn: async () => ({ status: 502, ok: false, json: async () => { throw new SyntaxError('html') } }),
    }),
    /O servidor não respondeu\./,
  )
  // 5xx não repassa o texto do corpo; 200 ilegível também é falha do servidor.
  for (const fetchFn of [
    async () => jsonResponse(500, { success: false, message: 'Traceback' }),
    async () => ({ status: 200, ok: true, json: async () => { throw new SyntaxError('html') } }),
  ]) {
    await assert.rejects(requestEventSwitch({ apiUrl: '', eventSlug: 'a', fetchFn }), /^Error: Algo deu errado do nosso lado\./)
  }
})

test('resposta ok sem token nao e aceita', async () => {
  await assert.rejects(
    requestEventSwitch({ apiUrl: '', eventSlug: 'a', fetchFn: async () => jsonResponse(200, { success: true, student: {} }) }),
    /Não foi possível trocar/,
  )
})

test('aplicar sessao grava token, aluno e endereco do ambiente', () => {
  const stored = {}
  const pushed = []
  const storage = { setItem: (key, value) => { stored[key] = value } }
  const history = { pushState: (...args) => pushed.push(args) }

  applyEventSession({ storage, history, session: { student: { event: eventA }, accessToken: 'tok-a' } })
  assert.equal(stored.accessToken, 'tok-a')
  assert.deepEqual(JSON.parse(stored.loggedStudent).event, eventA)
  assert.equal(pushed.at(-1)[2], '/a')

  applyEventSession({ storage, history, session: { student: { event: null }, accessToken: 'tok-b' } })
  assert.equal(stored.accessToken, 'tok-b')
  assert.equal(pushed.at(-1)[2], '/')
})

test('evento da sessao e atualizado pelo id, sem mexer em outra sessao', () => {
  const student = { student_code: 'A', event: { id: 1, show_footer: false } }
  const updated = withFreshEvent(student, [{ id: 2 }, { id: 1, show_footer: true }])
  assert.equal(updated.event.show_footer, true)
  assert.equal(updated.student_code, 'A')
  assert.equal(withFreshEvent(student, [{ id: 2 }]), student)
  assert.equal(withFreshEvent(student, { detail: 'erro' }), student)
  const platform = { student_code: 'A' }
  assert.equal(withFreshEvent(platform, [{ id: 1 }]), platform)
})
