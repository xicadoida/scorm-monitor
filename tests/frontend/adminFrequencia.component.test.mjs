// Frequência do modo admin: renderização no servidor por cargo e as regras do lançamento. Calendário,
// janelas e gravação dependem de navegador (adminFrequencia.browser.mjs).
import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import { panelAccess } from '../../src/utils/roles.js'
import {
  applyEmails, changedStatuses, countStatuses, isLaunched, markAll, rosterFromReport, rosterFromView, savedStatuses,
} from '../../src/components/admin/attendanceRules.js'

let server
let FrequenciaTab
let AttendancePicker
let LessonWindow
before(async () => {
  server = await createServer({ appType: 'custom', server: { middlewareMode: true }, logLevel: 'error' })
  FrequenciaTab = (await server.ssrLoadModule('/src/pages/admin/FrequenciaTab.jsx')).default
  AttendancePicker = (await server.ssrLoadModule('/src/components/admin/AttendancePicker.jsx')).default
  LessonWindow = (await server.ssrLoadModule('/src/components/admin/AttendanceForms.jsx')).LessonWindow
})
after(async () => {
  await server?.close()
})

const events = [
  { id: 7, name: 'Evento Um', active: true, archived_at: null },
  { id: 8, name: 'Evento Antigo', active: false, archived_at: '2026-01-01T00:00:00' },
]
const modules = [
  { id: 1, name: 'Módulo 1', event_id: 7, parts: [{ id: 11, module_id: 1, label: 'Parte 1', date: '2026-12-01' }] },
  { id: 2, name: 'Geral', event_id: null, parts: [] },
]
const students = [{ student_code: 'ALU1', name: 'Ana Teste', email: 'ana@exemplo.invalid', events: [{ id: 7 }] }]

const MASTER = { is_master: true, roles: [] }
const EVENT_ADMIN = { roles: [{ role: 'admin_evento', event_id: 7 }] }
const VIEWER = { roles: [{ role: 'consulta', event_id: null }] }

const render = (account, props = {}) => renderToStaticMarkup(createElement(FrequenciaTab, {
  API_URL: '/api', access: panelAccess(account), modules, events, courses: [], students, participants: [], actions: {}, ...props,
}))

test('cartões dos eventos, o da plataforma e o relatório', () => {
  const html = render(MASTER)
  assert.match(html, /Evento Um/)
  assert.match(html, /<b>1<\/b> aluno</)
  assert.match(html, /<b>1<\/b> aula</)
  assert.match(html, /Aulas sem evento/)
  assert.match(html, />Arquivado</)
  assert.match(html, /\+ Lançar frequência/)
  assert.match(html, /Relatório de presença/)
  assert.doesNotMatch(html, /simulad/i)
})

test('a tela de frequência não soma horas nos cartões dos eventos', () => {
  const timed = [{ ...modules[0], parts: [{ ...modules[0].parts[0], hours: 1.5 }] }]
  assert.doesNotMatch(render(MASTER, { modules: timed }), /1,5 h/)
})

test('o cartão do evento mostra o código e a descrição; o da plataforma, nenhum dos dois', () => {
  const described = [{ ...events[0], code: 'ev_um0001', description: 'Trilha fictícia' }, events[1]]
  const html = render(MASTER, { events: described })
  assert.match(html, /ev_um0001/)
  assert.match(html, /Trilha fictícia/)
  // Evento anterior aos campos diz que não tem descrição e não ganha código.
  assert.equal(html.match(/Sem descrição\./g).length, 1)
  assert.equal(html.match(/adm-event-codetag/g).length, 1)
  assert.equal(html.match(/adm-event-desc/g).length, 2)
})

test('a janela de lançar mostra as horas de cada aula que as tem', () => {
  const lessons = [
    { id: 11, label: 'Parte 1', moduleName: 'Módulo 1', eventId: 7, date: '2026-12-01', hours: 1.5 },
    { id: 12, label: 'Parte 2', moduleName: 'Módulo 1', eventId: 7, date: '2026-12-01', hours: null },
  ]
  const html = renderToStaticMarkup(createElement(AttendancePicker, {
    lessons, environments: [{ key: '7', name: 'Evento Um' }], environmentName: () => 'Evento Um',
    initialDate: '2026-12-01', onPick: () => {}, onClose: () => {},
  }))
  assert.match(html, /01\/12\/2026 · 1,5 h<\/small>/)
  assert.match(html, /01\/12\/2026<\/small>/)
})

test('consulta não tem lançamento nem relatório', () => {
  const html = render(VIEWER)
  assert.match(html, /Evento Um/)
  assert.doesNotMatch(html, /Lançar frequência|Relatório|@exemplo/)
})

test('administrador de evento sem módulo global não vê a plataforma', () => {
  const html = render(EVENT_ADMIN, { events: [events[0]], modules: [modules[0]] })
  assert.doesNotMatch(html, /Plataforma/)
  assert.match(html, /Relatório de presença/)
})

const view = rosterFromView({ students: [
  { student_code: 'A', name: 'Ana', parts: [{ part_id: 11, status: 'presente' }] },
  { student_code: 'B', name: 'Bia', parts: [{ part_id: 11, status: 'atividade_substitutiva' }] },
  { student_code: 'C', name: 'Caio', parts: [] },
] })

test('a situação gravada reabre por aluno e aula', () => {
  const saved = savedStatuses(view, 11)
  assert.deepEqual(saved, { A: 'presente', B: 'atividade_substitutiva', C: 'a_realizar' })
  assert.deepEqual(countStatuses(saved), { presente: 1, falta: 0, justificada: 0 })
  assert.equal(isLaunched(view, 11), true)
  assert.equal(isLaunched(view, 99), false)
})

test('o relatório dá o mesmo formato, sem conta inativa', () => {
  const roster = rosterFromReport({ students: [
    { student_code: 'A', name: 'Ana', active: true, attendance: [{ part_id: 11, status: 'falta' }] },
    { student_code: 'X', name: 'Saiu', active: false, attendance: [] },
  ] })
  assert.deepEqual(roster, [{ student_code: 'A', name: 'Ana', statuses: { 11: 'falta' } }])
})

test('grava só o que mudou e limpar não cria registro para a substitutiva', () => {
  const saved = savedStatuses(view, 11)
  assert.deepEqual(changedStatuses(saved, saved), [])
  assert.deepEqual(changedStatuses(saved, markAll(saved, ['A', 'B', 'C'], 'a_realizar')), [{ student_code: 'A', status: 'a_realizar' }])
  assert.deepEqual(changedStatuses(saved, markAll(saved, ['A', 'C'], 'justificada')), [
    { student_code: 'A', status: 'justificada' }, { student_code: 'C', status: 'justificada' },
  ])
})

test('lista de e-mails: quem está fica presente, o resto ausente, e os de fora são avisados', () => {
  const draft = savedStatuses(view, 11)
  const people = [{ student_code: 'A', email: 'ana@x.invalid' }, { student_code: 'C', email: 'Caio@x.invalid' }]
  const text = 'Participantes: Caio <caio@X.invalid>; fora@x.invalid'
  const result = applyEmails({ draft, text, people, status: 'presente', othersAbsent: true })
  assert.deepEqual(result.draft, { A: 'falta', B: 'atividade_substitutiva', C: 'presente' })
  assert.deepEqual([result.matched, result.absent, result.unknown], [1, 1, ['fora@x.invalid']])
  const only = applyEmails({ draft, text, people, status: 'justificada', othersAbsent: false })
  assert.deepEqual(only.draft, { ...draft, C: 'justificada' })
  const none = applyEmails({ draft, text: 'ninguem@x.invalid', people, status: 'presente', othersAbsent: true })
  assert.deepEqual([none.matched, none.draft], [0, draft])
})

test('a janela da aula só troca e baixa o SCORM de quem pode, e com curso vinculado', () => {
  const lesson = (allowFile, { course_code = 'C1', busy = false } = {}) => renderToStaticMarkup(createElement(LessonWindow, {
    lesson: { id: 11, module_id: 1, label: 'Parte 1', course_code }, modules,
    courses: [{ course_code: 'C1', title: 'Curso fictício', active: true, event_id: 7 }],
    allowFile, actions: { isDownloading: () => busy }, onClose() {},
  }))
  assert.match(lesson(true), /Trocar SCORM do curso vinculado[\s\S]*>Baixar SCORM<\/button>/)
  assert.match(lesson(true, { busy: true }), /<button[^>]*disabled=""[^>]*>Baixando…<\/button>/)
  assert.doesNotMatch(lesson(false), /SCORM/)
  assert.doesNotMatch(lesson(true, { course_code: null }), /SCORM/)
})
