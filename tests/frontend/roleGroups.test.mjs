import assert from 'node:assert/strict'
import test from 'node:test'
import {
  changeDraft, changeMessage, draftFromGrant, grantLabel, groupByPerson, initials, patchBody, teacherDetails,
} from '../../src/utils/roleGroups.js'

const grant = (id, code, name, role, eventId = null, extra = {}) => ({
  id, student_code: code, name, email: `${code.toLowerCase()}@exemplo.invalid`, role,
  event_id: eventId, event_name: eventId ? `Evento ${eventId}` : null,
  can_mark_attendance: false, course_codes: [], ...extra,
})
const teacher = grant(5, 'ANA', 'Ana Teste', 'professor', 7, { can_mark_attendance: true, course_codes: ['C1', 'C2'] })

test('agrupa as concessões por pessoa, com vários cargos e vários eventos', () => {
  const people = groupByPerson([
    grant(1, 'BIA', 'Bia Teste', 'consulta'),
    teacher,
    grant(2, 'BIA', 'Bia Teste', 'empresa', 7),
    grant(3, 'BIA', 'Bia Teste', 'empresa', 8),
  ])
  assert.deepEqual(people.map(person => [person.student_code, person.grants.map(item => item.id), person.master]),
    [['ANA', [5], false], ['BIA', [1, 2, 3], false]])
})

test('o mestre vem primeiro, aparece sem concessão e não duplica a linha', () => {
  const master = { student_code: 'ZE', name: 'Zé Mestre', email: 'ze@exemplo.invalid' }
  const people = groupByPerson([teacher, grant(9, 'ZE', 'Zé Mestre', 'consulta')], [master])
  assert.deepEqual(people.map(person => [person.student_code, person.master, person.grants.length]),
    [['ZE', true, 1], ['ANA', false, 1]])
  assert.deepEqual(groupByPerson([], [master])[0].grants, [])
  assert.deepEqual(groupByPerson([]), [])
})

test('conta sem nome ou e-mail cai no código', () => {
  const [person] = groupByPerson([grant(1, 'X1', null, 'consulta', null, { email: null })])
  assert.deepEqual([person.name, person.email], ['X1', ''])
})

test('iniciais, etiqueta e detalhes do professor', () => {
  assert.equal(initials('ana maria de souza'), 'AS')
  assert.equal(initials('Ana'), 'A')
  assert.equal(grantLabel(teacher), 'Professor · Evento 7')
  assert.equal(grantLabel(grant(1, 'A', 'A', 'consulta')), 'Consulta')
  assert.equal(teacherDetails(teacher), 'lança frequência · 2 cursos')
  assert.equal(teacherDetails({ ...teacher, can_mark_attendance: false, course_codes: ['C1'] }), 'só vê frequência · 1 curso')
  assert.equal(teacherDetails({ ...teacher, course_codes: [] }), 'lança frequência · todos os cursos')
  assert.equal(teacherDetails(grant(1, 'A', 'A', 'empresa', 7)), '')
})

test('o PATCH leva só o que mudou', () => {
  const draft = draftFromGrant(teacher)
  assert.deepEqual(patchBody(teacher, draft), {})
  // A ordem dos cursos não é mudança.
  assert.deepEqual(patchBody(teacher, { ...draft, course_codes: ['C2', 'C1'] }), {})
  assert.deepEqual(patchBody(teacher, { ...draft, can_mark_attendance: false }), { can_mark_attendance: false })
  assert.deepEqual(patchBody(teacher, { ...draft, course_codes: ['C1'] }), { course_codes: ['C1'] })
})

test('cargo ou evento novo no PATCH leva as opções do professor e o evento quando muda', () => {
  const draft = draftFromGrant(teacher)
  assert.deepEqual(patchBody(teacher, changeDraft(teacher, draft, { role: 'empresa' })), { role: 'empresa' })
  assert.deepEqual(patchBody(teacher, changeDraft(teacher, draft, { role: 'consulta' })), { role: 'consulta', event_id: null })
  const moved = changeDraft(teacher, changeDraft(teacher, draft, { event_id: '8' }), { course_codes: ['D1'] })
  assert.deepEqual(patchBody(teacher, moved), { event_id: 8, can_mark_attendance: true, course_codes: ['D1'] })

  const viewer = grant(1, 'A', 'A', 'consulta')
  const toTeacher = changeDraft(viewer, changeDraft(viewer, draftFromGrant(viewer), { role: 'professor' }), { event_id: '7' })
  assert.deepEqual(patchBody(viewer, toTeacher), { role: 'professor', event_id: 7, can_mark_attendance: false, course_codes: [] })
})

test('voltar ao cargo e ao evento gravados traz de volta as opções', () => {
  const draft = draftFromGrant(teacher)
  const viewer = changeDraft(teacher, draft, { role: 'consulta' })
  assert.deepEqual([viewer.event_id, viewer.course_codes], ['', []])
  // De um cargo de plataforma para um de evento, o evento gravado volta.
  assert.equal(changeDraft(teacher, viewer, { role: 'empresa' }).event_id, '7')
  assert.deepEqual(changeDraft(teacher, viewer, { role: 'professor' }), draft)
  const other = changeDraft(teacher, draft, { event_id: '8' })
  assert.deepEqual(other.course_codes, [])
  assert.deepEqual(changeDraft(teacher, other, { event_id: '7' }), draft)
})

test('mensagem depois de salvar', () => {
  assert.equal(changeMessage(teacher, { ...teacher, can_mark_attendance: false }), 'Detalhes salvos.')
  assert.equal(changeMessage(teacher, { ...teacher, id: 6, role: 'empresa' }), 'Professor passa a Empresa.')
  assert.equal(changeMessage(teacher, { ...teacher, id: 6, event_id: 8, event_name: 'Evento 8' }),
    'Professor · Evento 7 passa a Professor · Evento 8.')
})
