import test from 'node:test'
import assert from 'node:assert/strict'
import {
  MASTER, PERMISSION_COLUMNS, cascade, cellText, countPowers, offColumns, powerView, toRequestBody, withOff,
} from '../../src/utils/permissions.js'
import { permissionRole } from './fixtures/permissions-matrix.js'

const COLUMNS = ['painel', 'editar', 'scorm', 'contas', 'freq', 'lanca', 'pessoal', 'coment', 'conceder']

test('test_columns_follow_the_screen_order_and_mark_personal_data', () => {
  assert.deepEqual(PERMISSION_COLUMNS.map(column => column.key), COLUMNS)
  assert.deepEqual(PERMISSION_COLUMNS.filter(column => column.personalData).map(column => column.key), ['pessoal'])
})

test('test_turning_off_a_required_column_turns_off_its_dependents', () => {
  assert.deepEqual(cascade([], 'painel', false), ['painel', 'editar', 'contas'])
  assert.deepEqual(cascade(['coment'], 'freq', false), ['freq', 'lanca', 'coment'])
  assert.deepEqual(cascade([], 'lanca', false), ['lanca'])
})

test('test_turning_on_a_dependent_turns_on_what_it_requires', () => {
  const all = ['painel', 'editar', 'contas', 'freq', 'lanca']
  assert.deepEqual(cascade(all, 'editar', true), ['contas', 'freq', 'lanca'])
  assert.deepEqual(cascade(all, 'contas', true), ['editar', 'freq', 'lanca'])
  assert.deepEqual(cascade(all, 'lanca', true), ['painel', 'editar', 'contas'])
  // Ligar a exigida não religa quem depende dela.
  assert.deepEqual(cascade(all, 'painel', true), ['editar', 'contas', 'freq', 'lanca'])
})

test('test_request_body_keeps_only_columns_within_the_ceiling', () => {
  const event = permissionRole('admin_evento')
  assert.deepEqual(toRequestBody(cascade([], 'painel', false), event.cells), { off: ['painel', 'editar'] })
  const viewer = permissionRole('consulta')
  assert.deepEqual(toRequestBody(cascade([], 'painel', false), viewer.cells), { off: ['painel'] })
  assert.deepEqual(toRequestBody(cascade([], 'freq', false), viewer.cells), { off: ['freq'] })
  assert.deepEqual(toRequestBody(['coment', 'painel', 'coment'], event.cells), { off: ['painel', 'coment'] })
  assert.deepEqual(toRequestBody([], event.cells), { off: [] })
})

test('test_counter_counts_only_switches', () => {
  const totals = { admin_delegado: 7, admin_evento: 6, consulta: 2, professor: 3, empresa: 1 }
  for (const [role, total] of Object.entries(totals)) assert.deepEqual(countPowers(permissionRole(role)), { on: total, total }, role)
  assert.deepEqual(countPowers(permissionRole('admin_evento', ['painel', 'editar'])), { on: 4, total: 6 })
})

test('test_with_off_changes_only_the_ceiling_and_keeps_the_original', () => {
  const role = permissionRole('professor')
  const next = withOff(role, ['freq', 'lanca'])
  assert.deepEqual(offColumns(next.cells), ['freq', 'lanca'])
  assert.deepEqual(next.cells.painel, { editable: false, on: false })
  assert.deepEqual(offColumns(role.cells), [])
  assert.deepEqual(next, permissionRole('professor', ['freq', 'lanca']))
})

// Uma linha por cargo, na ordem das colunas.
const TABLE = {
  master: ['Sim', 'Sim', 'Sim', 'Sim', 'Sim', 'Sim', 'Sim', 'Moderar', 'Sim'],
  admin_delegado: ['Sim', 'Sim', 'Não', 'Menos contas protegidas', 'Sim', 'Sim', 'Sim', 'Moderar', 'Não'],
  admin_evento: ['Só dos seus eventos', 'Só dos seus eventos', 'Não', 'Não', 'Só dos seus eventos', 'Só dos seus eventos', 'Só dos seus eventos', 'Moderar', 'Não'],
  consulta: ['Sem Acessos e perfis', 'Não', 'Não', 'Não', 'Sim', 'Não', 'Só o nome', 'Não', 'Não'],
  professor: ['Não', 'Não', 'Não', 'Não', 'Do seu evento', 'Se o mestre liberar', 'Só o nome', 'Escrever', 'Não'],
  empresa: ['Não', 'Não', 'Não', 'Não', 'Do seu evento', 'Não', 'Só o nome', 'Não', 'Não'],
}

test('test_each_cell_text_of_each_role', () => {
  for (const [role, texts] of Object.entries(TABLE)) {
    const cells = role === MASTER ? {} : permissionRole(role).cells
    assert.deepEqual(COLUMNS.map(column => cellText(role, column, cells[column])), texts, role)
  }
})

test('test_removed_power_shows_as_off_and_fixed_texts_have_no_switch', () => {
  const { cells } = permissionRole('consulta', ['freq'])
  assert.equal(cellText('consulta', 'freq', cells.freq), 'Desligado')
  assert.deepEqual(powerView('consulta', 'pessoal', cells.pessoal), { kind: 'fixed', text: 'Só o nome' })
  assert.deepEqual(powerView('consulta', 'editar', cells.editar), { kind: 'locked', text: 'Não' })
  assert.deepEqual(powerView('consulta', 'freq', cells.freq), { kind: 'switch', text: 'Sim' })
  assert.deepEqual(powerView(MASTER, 'painel'), { kind: 'fixed', text: 'Sim' })
})
