// Regras do Início e da busca do painel (utils/adminHome.js) e o que a aba desenha.
import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import { attentionItems, canRemind, countStaleSessions, coursesWithoutTrack, fetchHomeData, newMenuItems, runAccessReminder, searchPanel, seesTracks } from '../../src/utils/adminHome.js'
import { panelAccess } from '../../src/utils/roles.js'

let server
let InicioTab
before(async () => {
  server = await createServer({ appType: 'custom', server: { middlewareMode: true }, logLevel: 'error' })
  InicioTab = (await server.ssrLoadModule('/src/pages/admin/InicioTab.jsx')).default
})
after(async () => {
  await server?.close()
})

const NOW = Date.parse('2026-12-29T12:00:00Z')
const OLD = '2026-12-01T12:00:00'
const RECENT = '2026-12-20T12:00:00'
const course = (course_code, extra = {}) => ({ course_code, title: `Curso ${course_code}`, active: true, event_id: null, publication: 'published', ...extra })
const master = panelAccess({ is_master: true, roles: [] })
const delegate = panelAccess({ roles: [{ role: 'admin_delegado' }] })
const eventAdmin = panelAccess({ roles: [{ role: 'admin_evento', event_id: 7 }] })
const viewer = panelAccess({ roles: [{ role: 'consulta' }] })

test('sessão parada há mais de 14 dias conta; concluída, recente e sem data não', () => {
  const sessions = [
    { status: 'incomplete', updated_at: OLD },
    { status: 'not_attempted', updated_at: OLD },
    { status: 'passed', updated_at: OLD },
    { status: 'completed', updated_at: OLD },
    { status: 'incomplete', updated_at: RECENT },
    { status: 'incomplete', updated_at: null },
  ]
  assert.equal(countStaleSessions(sessions, NOW), 2)
  // O horário sem fuso é UTC: um minuto além de 14 dias conta, um minuto aquém não.
  assert.equal(countStaleSessions([{ status: 'incomplete', updated_at: '2026-12-15T11:59:00' }], NOW), 1)
  assert.equal(countStaleSessions([{ status: 'incomplete', updated_at: '2026-12-15T12:01:00' }], NOW), 0)
})

test('curso sem trilha listado; arquivado, de evento, com trilha e não publicado (consulta) não', () => {
  const courses = [
    course('B'), course('A', { publication: 'draft' }), course('C'),
    course('D', { active: false }), course('E', { archived_at: OLD }), course('F', { event_id: 7 }),
  ]
  const tracked = new Set(['C'])
  assert.deepEqual(coursesWithoutTrack(courses, tracked).map(item => item.course_code), ['A', 'B'])
  assert.deepEqual(coursesWithoutTrack(courses, tracked, true).map(item => item.course_code), ['B'])
})

test('atenção: textos, ações, sem trilha só com as trilhas em mãos e lista vazia', () => {
  const sessions = [{ status: 'incomplete', updated_at: OLD }]
  const items = attentionItems({ sessions, courses: [course('A')], trackedCodes: new Set(), now: NOW })
  assert.deepEqual(items.map(item => [item.text, item.action, item.tab]), [
    ['1 sessão parada há mais de 14 dias', 'Ver alunos', 'alunos'],
    ['Curso Curso A sem trilha', 'Ver curso', 'cursos'],
  ])
  assert.equal(attentionItems({ sessions: [...sessions, ...sessions], courses: [], trackedCodes: null, now: NOW })[0].text, '2 sessões paradas há mais de 14 dias')
  assert.deepEqual(attentionItems({ sessions: [], courses: [course('A')], trackedCodes: null, now: NOW }), [])
  assert.deepEqual(attentionItems({ sessions: null, courses: [], trackedCodes: new Set(), now: NOW }), [])
})

test('+ Novo só oferece o que o cargo cria', () => {
  const labels = access => newMenuItems(access).map(item => item.label)
  assert.deepEqual(labels(master), ['Aluno', 'Curso', 'Trilha', 'Evento'])
  assert.deepEqual(labels(delegate), ['Aluno', 'Trilha', 'Evento'])
  assert.deepEqual(labels(eventAdmin), [])
  assert.deepEqual(labels(viewer), [])
})

test('Início desenhado: sem itens no + Novo não há botão; sem atenção, o aviso', () => {
  const render = props => renderToStaticMarkup(createElement(InicioTab, {
    newItems: [], stats: [{ value: 1, one: 'curso cadastrado', many: 'cursos cadastrados' }], attention: [], failed: [],
    onOpenTab: () => {}, onAttention: () => {}, ...props,
  }))
  const empty = render({})
  assert.doesNotMatch(empty, /<button/)
  assert.match(empty, /Nada pede atenção agora\./)
  assert.match(empty, /curso cadastrado</)
  const delegated = render({ newItems: newMenuItems(delegate) })
  assert.match(delegated, /\+ Novo/)
  assert.doesNotMatch(delegated, />Curso</)
  assert.match(render({ attention: null }), /Carregando/)
  const failed = render({ failed: ['sessões'] })
  assert.match(failed, /Não foi possível carregar: (<!-- -->)?sessões/)
  assert.doesNotMatch(failed, /Nada pede atenção/)
})

test('busca acha aluno, curso e trilha pelo nome, sem acento, e diz a aba', () => {
  const lists = {
    students: [{ student_code: 'ALU1', name: 'João Sílva' }, { student_code: 'ALU1', name: 'João Sílva' }],
    courses: [{ course_code: 'C1', title: 'Ética com IA', active: true }, { course_code: 'C2', title: 'Ética antiga', active: false }],
    tracks: [{ code: 'T1', name: 'Trilha da Ética' }],
  }
  assert.deepEqual(searchPanel('silva', lists).map(item => [item.label, item.tab]), [['Aluno: João Sílva', 'alunos']])
  assert.deepEqual(searchPanel('etica', lists).map(item => [item.label, item.tab]), [
    ['Curso: Ética com IA', 'cursos'], ['Curso: Ética antiga (arquivado)', 'cursos'], ['Trilha: Trilha da Ética', 'trilhas'],
  ])
  assert.deepEqual(searchPanel('  ', lists), [])
  assert.deepEqual(searchPanel('xyz', { ...lists, tracks: null }), [])
})

const REMINDER = '/email-rules/lembrete_acesso/send'
const NOBODY = { count: 0, will_send: 0, remaining: 0 }
const api = responses => {
  const paths = []
  return {
    paths,
    fetchFn: async path => {
      paths.push(path)
      return path in responses ? { ok: true, json: async () => responses[path] } : { ok: false, json: async () => ({}) }
    },
  }
}

test('fetchHomeData junta os cursos das trilhas e não conclui nada com ficha faltando', async () => {
  const base = { '/sessions': [], '/courses/retention': { drops: [] }, '/tracks': { tracks: [{ code: 'T1' }, { code: 'T2' }] }, '/tracks/T1': { courses: [{ course_code: 'A' }] }, [REMINDER]: NOBODY }
  const full = await fetchHomeData({ ...api({ ...base, '/tracks/T2': { courses: [{ course_code: 'B' }] } }), apiUrl: '', access: master })
  assert.deepEqual([[...full.trackedCodes], full.tracks.length, full.failed], [['A', 'B'], 2, []])
  const partial = await fetchHomeData({ ...api(base), apiUrl: '', access: master })
  assert.deepEqual([partial.trackedCodes, partial.failed], [null, ['cursos das trilhas']])
  const none = await fetchHomeData({ ...api({}), apiUrl: '', access: master })
  assert.deepEqual([none.sessions, none.drops, none.tracks, none.neverAccessed, none.failed], [null, null, null, null, ['sessões', 'retenção dos cursos', 'trilhas', 'cadastros que nunca acessaram']])
})

test('fetchHomeData: quem não vê conteúdo da plataforma não pede trilhas; consulta usa /views', async () => {
  const scoped = api({ '/sessions': [], '/courses/retention': { drops: [] } })
  const data = await fetchHomeData({ fetchFn: scoped.fetchFn, apiUrl: '', access: eventAdmin })
  assert.deepEqual([scoped.paths, data.tracks, data.failed], [['/sessions', '/courses/retention'], null, []])
  const view = api({ '/views/sessions': [], '/courses/retention': { drops: [] }, '/tracks': { tracks: [] } })
  await fetchHomeData({ fetchFn: view.fetchFn, apiUrl: '', access: viewer })
  assert.deepEqual(view.paths, ['/views/sessions', '/courses/retention', '/tracks'])
})

test('em ambiente de evento não pede trilhas nem acusa curso sem trilha', async () => {
  assert.equal(seesTracks(master, false), true)
  assert.equal(seesTracks(master, true), false)
  assert.equal(seesTracks(eventAdmin, false), false)
  for (const access of [master, delegate]) {
    const event = api({ '/sessions': [], '/courses/retention': { drops: [] }, '/tracks': { tracks: [] }, [REMINDER]: NOBODY })
    const data = await fetchHomeData({ fetchFn: event.fetchFn, apiUrl: '', access, inEvent: true })
    assert.deepEqual([event.paths, data.tracks, data.trackedCodes, data.failed], [['/sessions', '/courses/retention', REMINDER], null, null, []])
    assert.deepEqual(attentionItems({ ...data, courses: [course('A')], now: NOW }), [])
  }
})

test('cadastros que nunca acessaram: primeira linha, com a quantidade e sem dado de pessoa', () => {
  const sessions = [{ status: 'incomplete', updated_at: OLD, student_name: 'Ana', student_email: 'ana@x.invalid' }]
  const data = { sessions, courses: [], trackedCodes: null, now: NOW, canSend: true }
  const [first, second] = attentionItems({ ...data, neverAccessed: 23 })
  assert.deepEqual([first.text, first.action, first.remind, second.key], ['23 cadastros nunca acessaram', 'Enviar lembrete', true, 'sessions'])
  assert.equal(attentionItems({ ...data, neverAccessed: 1 })[0].text, '1 cadastro nunca acessou')
  for (const neverAccessed of [0, null, undefined]) {
    assert.deepEqual(attentionItems({ ...data, neverAccessed }).map(item => item.key), ['sessions'])
  }
  assert.doesNotMatch(JSON.stringify([first, second]), /Ana|@/)
})

test('quem não envia vê a linha sem o botão; o botão desliga durante o envio', () => {
  assert.deepEqual([master, delegate, eventAdmin, viewer].map(canRemind), [true, true, false, false])
  const render = (canSend, sending) => renderToStaticMarkup(createElement(InicioTab, {
    newItems: [], stats: [], failed: [], sending, onOpenTab: () => {}, onAttention: () => {},
    attention: attentionItems({ sessions: null, courses: [], trackedCodes: null, neverAccessed: 4, canSend }),
  }))
  assert.match(render(true, false), />Enviar lembrete<\/button>/)
  assert.match(render(true, true), /disabled=""[^>]*>Aguarde\.\.\.<\/button>/)
  assert.match(render(false, false), /4 cadastros nunca acessaram/)
  assert.doesNotMatch(render(false, false), /<button/)
})

test('curso sem trilha ganha Vincular; a consulta continua com Ver curso', () => {
  const data = { sessions: [], courses: [course('A')], trackedCodes: new Set() }
  const [linkable] = attentionItems({ ...data, canLink: true })
  assert.deepEqual([linkable.action, linkable.tab, linkable.linkTrack, linkable.course.course_code], ['Vincular', 'cursos', true, 'A'])
  const [readOnly] = attentionItems({ ...data, canLink: false })
  assert.deepEqual([readOnly.action, readOnly.linkTrack], ['Ver curso', false])
  assert.deepEqual(attentionItems({ ...data, trackedCodes: new Set(['A']), canLink: true }), [])
})

test('contagem do lembrete: só mestre e delegado pedem, sem confirm; 403 não é falha de carga', async () => {
  const calls = []
  const answer = response => async (path, options) => {
    if (path !== REMINDER) return { ok: true, json: async () => (path === '/tracks' ? { tracks: [] } : path === '/courses/retention' ? { drops: [] } : []) }
    calls.push([options.method, JSON.parse(options.body)])
    return response
  }
  const counted = { ok: true, status: 200, json: async () => ({ count: 7, will_send: 7, remaining: 0 }) }
  for (const access of [master, delegate]) {
    const data = await fetchHomeData({ fetchFn: answer(counted), apiUrl: '', access })
    assert.deepEqual([data.neverAccessed, data.failed], [7, []])
  }
  assert.deepEqual(calls, Array(2).fill(['POST', { audience: 'never', confirm: false }]))
  for (const access of [eventAdmin, viewer]) {
    const data = await fetchHomeData({ fetchFn: answer(counted), apiUrl: '', access })
    assert.equal(data.neverAccessed, null)
  }
  assert.equal(calls.length, 2)
  const denied = await fetchHomeData({ fetchFn: answer({ ok: false, status: 403, json: async () => ({}) }), apiUrl: '', access: delegate })
  assert.deepEqual([denied.neverAccessed, denied.failed], [null, []])
  const broken = await fetchHomeData({ fetchFn: answer({ ok: false, status: 500, json: async () => ({}) }), apiUrl: '', access: master })
  assert.deepEqual([broken.neverAccessed, broken.failed], [null, ['cadastros que nunca acessaram']])
})

/** API do lembrete: `counts` responde às contagens, em ordem; `sends` guarda o `confirm` de cada pedido. */
function reminderApi({ counts, result = { sent: 3, failed: 0, skipped: 0 }, status = 200 }) {
  const sends = []
  const queue = [...counts]
  return {
    sends,
    fetchFn: async (path, options) => {
      assert.equal(path, `/api${REMINDER}`)
      const { audience, confirm } = JSON.parse(options.body)
      assert.equal(audience, 'never')
      sends.push(confirm)
      const data = confirm ? result : queue.shift()
      const code = confirm ? status : 200
      return { ok: code === 200, status: code, json: async () => data }
    },
  }
}
const remind = async (server, accept) => {
  const asked = []
  const told = []
  const left = await runAccessReminder({
    fetchFn: server.fetchFn, apiUrl: '/api',
    confirmFn: message => { asked.push(message); return accept },
    notify: message => told.push(message),
  })
  return { left, asked, told }
}
const three = { count: 3, will_send: 3, remaining: 0 }

test('Enviar lembrete pede confirmação com a quantidade e cancelar não envia', async () => {
  const server = reminderApi({ counts: [three] })
  const { left, asked, told } = await remind(server, false)
  assert.deepEqual(asked, ['Enviar o lembrete de acesso para 3 pessoas?'])
  assert.deepEqual(server.sends, [false])
  assert.deepEqual([left, told], [3, []])
})

test('confirmado, envia uma vez, avisa o resultado e conta de novo', async () => {
  const server = reminderApi({ counts: [three, NOBODY] })
  const { left, told } = await remind(server, true)
  assert.deepEqual(server.sends, [false, true, false])
  assert.deepEqual([left, told], [0, ['Lembrete enviado para 3 pessoas.']])
  const partial = reminderApi({ counts: [{ count: 250, will_send: 200, remaining: 50 }, { count: 51 }], result: { sent: 199, failed: 1, skipped: 50 } })
  const second = await remind(partial, true)
  assert.deepEqual(second.asked, ['Enviar o lembrete de acesso para 200 pessoas? Outras 50 ficam para um próximo envio.'])
  assert.deepEqual([second.left, second.told], [51, ['Lembrete enviado para 199 pessoas. Envios com falha: 1.']])
})

test('sem ninguém a lembrar ou com recusa, nada é enviado sem aviso', async () => {
  const empty = reminderApi({ counts: [NOBODY] })
  const nobody = await remind(empty, true)
  assert.deepEqual([nobody.left, nobody.asked, empty.sends], [0, [], [false]])
  assert.equal(nobody.told.length, 1)
  const refused = reminderApi({ counts: [three], result: { detail: 'Acesso negado.' }, status: 403 })
  assert.deepEqual((await remind(refused, true)).told, ['Acesso negado.'])
  const offline = await remind({ fetchFn: async () => { throw new Error('rede') } }, true)
  assert.deepEqual([offline.left, offline.asked], [null, []])
  assert.equal(offline.told.length, 1)
})

test('a linha da queda de retenção só aparece quando a API aponta a queda de um curso ativo', () => {
  const data = { sessions: [], courses: [course('A'), course('B'), course('C', { active: false })], trackedCodes: new Set(['A', 'B']), now: NOW }
  assert.deepEqual(attentionItems({ ...data, drops: [] }), [])
  assert.deepEqual(attentionItems({ ...data, drops: null }), [])
  // Curso arquivado e curso que o cargo não recebe não geram linha.
  const drops = [{ course_code: 'B', chapter: 2, points: 19 }, { course_code: 'C', chapter: 3, points: 40 }, { course_code: 'X', chapter: 2, points: 30 }]
  const items = attentionItems({ ...data, drops })
  assert.deepEqual(items.map(item => item.text), ['Curso B perde 19 pontos no capítulo 2'])
  assert.deepEqual([items[0].action, items[0].tab, items[0].course.course_code, items[0].linkTrack], ['Ver curso', 'cursos', 'B', undefined])
  // Vale também para quem não vê trilhas, e vem antes do curso sem trilha.
  assert.equal(attentionItems({ ...data, drops, trackedCodes: null }).length, 1)
  assert.deepEqual(attentionItems({ ...data, drops, trackedCodes: new Set() }).map(item => item.key), ['drop-B', 'course-A', 'course-B'])
})
