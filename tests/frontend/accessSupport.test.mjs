import test from 'node:test'
import assert from 'node:assert/strict'
import { requiresEmailVerification, studentEventAssociations, hasConfirmedEvent } from '../../src/utils/accessSupport.js'

test('confirmação pendente funciona com API atual e mensagem da API anterior', () => {
  assert.equal(requiresEmailVerification({ success: false, requires_email_verification: true }), true)
  assert.equal(requiresEmailVerification({ success: false, message: 'Confirme seu e-mail antes de entrar. Use a opcao de reenviar confirmacao se necessario.' }), true)
  assert.equal(requiresEmailVerification({ success: false, message: 'E-mail ou senha inválidos.' }), false)
  assert.equal(requiresEmailVerification({ success: true, requires_email_verification: true }), false)
})

test('aluna de vários eventos entra em todas as contagens sem duplicar convites', () => {
  const student = { event: null, events: [{ id: 1 }, { id: 2 }], event_invitations: [{ id: '1' }, { id: 3 }] }
  assert.equal(studentEventAssociations(student).length, 3)
  assert.equal(hasConfirmedEvent(student, '2'), true)
  assert.equal(hasConfirmedEvent(student, 3), false)
})

test('convite pendente é associação administrativa e não acesso confirmado', () => {
  const student = { events: [], event_invitations: [{ id: 7 }] }
  assert.equal(studentEventAssociations(student)[0].id, 7)
  assert.equal(hasConfirmedEvent(student, 7), false)
  assert.deepEqual(studentEventAssociations({ events: [] }), [])
})

test('lista vazia prevalece sobre campo antigo e API legada tem compatibilidade', () => {
  assert.equal(hasConfirmedEvent({ event: { id: 4 } }, 4), true)
  assert.deepEqual(studentEventAssociations({ events: [], event: { id: 4 } }), [])
})
