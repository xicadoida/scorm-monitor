import assert from 'node:assert/strict'
import test from 'node:test'

import {
  EMPTY_GRANT, GRANT_ROLES, changeGrant, grantProblem, grantSubtitle, grantSuccess, searchCourses,
} from '../../src/utils/grantForm.js'
import { ROLE_LABELS, buildGrantRequest } from '../../src/utils/roles.js'

const form = changes => ({ ...EMPTY_GRANT, person: 'ana@exemplo.invalid', ...changes })

test('oferece os cinco cargos na ordem da tela, sem o mestre', () => {
  assert.deepEqual(GRANT_ROLES.map(role => ROLE_LABELS[role]),
    ['Administrador delegado', 'Administrador de evento', 'Consulta', 'Professor', 'Empresa'])
})

test('subtítulo traz o alcance com a primeira letra maiúscula', () => {
  const tail = ' O mestre não entra aqui: ele vem da configuração do servidor.'
  assert.equal(grantSubtitle('admin_delegado'), `Plataforma.${tail}`)
  assert.equal(grantSubtitle('professor'), `Um evento por concessão.${tail}`)
  assert.equal(grantSubtitle('consulta'), `Plataforma, só leitura.${tail}`)
})

test('valida pessoa, evento e curso do professor', () => {
  assert.equal(grantProblem(form({ person: '   ' })), 'Informe o e-mail ou o código da pessoa.')
  assert.equal(grantProblem(form({ role: 'empresa' })), 'Selecione o evento do cargo.')
  assert.equal(grantProblem(form({ role: 'professor', event_id: '7' })), 'Escolha ao menos um curso para o professor.')
  assert.equal(grantProblem(form({ role: 'professor', event_id: '7', course_codes: ['C1'] })), '')
  assert.equal(grantProblem(form({ role: 'consulta' })), '')
})

test('busca de cursos ignora acento e caixa e não repete o escolhido', () => {
  const courses = [{ course_code: 'E1', title: 'Ética em IA' }, { course_code: 'P1', title: 'Introdução à Programação' }]
  const codes = (query, chosen = []) => searchCourses(courses, query, chosen).map(course => course.course_code)
  assert.deepEqual(codes('etica'), ['E1'])
  assert.deepEqual(codes('ÉTICA'), ['E1'])
  assert.deepEqual(codes('PROGRAMACAO'), ['P1'])
  assert.deepEqual(codes('introducao a'), ['P1'])
  assert.deepEqual(codes('etica', ['E1']), [])
  assert.deepEqual(codes('   '), [])
})

test('trocar cargo ou evento limpa os cursos escolhidos', () => {
  const teacher = form({ role: 'professor', event_id: '7', can_mark_attendance: true, course_codes: ['E1'] })
  const otherEvent = changeGrant(teacher, { event_id: '8' })
  assert.deepEqual([otherEvent.course_codes, otherEvent.can_mark_attendance], [[], true])
  const otherRole = changeGrant(teacher, { role: 'empresa' })
  assert.deepEqual([otherRole.course_codes, otherRole.can_mark_attendance, otherRole.event_id], [[], false, '7'])
  assert.deepEqual(changeGrant(teacher, { person: 'ALU1' }).course_codes, ['E1'])
})

test('corpo do pedido traz só o que o cargo aceita', () => {
  // Evento, frequência e cursos sobram no formulário de propósito: não podem ir no corpo.
  const leftover = { event_id: '7', can_mark_attendance: true, course_codes: ['E1'] }
  for (const role of ['admin_delegado', 'consulta']) {
    assert.deepEqual(buildGrantRequest(form({ role, ...leftover })), { role, email: 'ana@exemplo.invalid' })
  }
  for (const role of ['admin_evento', 'empresa']) {
    assert.deepEqual(buildGrantRequest(form({ role, ...leftover })), { role, email: 'ana@exemplo.invalid', event_id: 7 })
  }
  assert.deepEqual(buildGrantRequest(form({ person: ' ALU1 ', role: 'professor', ...leftover })),
    { role: 'professor', student_code: 'ALU1', event_id: 7, can_mark_attendance: true, course_codes: ['E1'] })
})

test('mensagem de sucesso diz o cargo e a pessoa', () => {
  assert.equal(grantSuccess('professor', 'Ana Teste'), 'Professor concedido a Ana Teste.')
})
