// Agrupamento das aulas por dia e por mês do calendário de frequência.
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  formatDate, groupByDay, groupByMonth, initialMonth, isoDate, monthCells, splitByDate, stepMonth, todayIso,
} from '../../src/utils/attendanceCalendar.js'

const lessons = [
  { id: 3, label: 'C', date: '2027-01-05' },
  { id: 1, label: 'A', date: '2026-12-04' },
  { id: 2, label: 'B', date: '2026-12-04' },
  { id: 4, label: 'Sem data', date: null },
]
const ids = list => list.map(item => item.id)

test('aulas sem data ficam à parte e as outras vêm em ordem de data', () => {
  const { dated, undated } = splitByDate(lessons)
  assert.deepEqual(ids(dated), [1, 2, 3])
  assert.deepEqual(ids(undated), [4])
})

test('agrupa por dia e por mês', () => {
  const days = groupByDay(lessons)
  assert.deepEqual([...days.keys()].sort(), ['2026-12-04', '2027-01-05'])
  assert.deepEqual(ids(days.get('2026-12-04')), [1, 2])
  const months = groupByMonth(lessons)
  assert.deepEqual([...months.keys()], ['2026-12', '2027-01'])
  assert.deepEqual(ids(months.get('2026-12')), [1, 2])
})

test('a grade do mês começa no domingo e marca o dia certo', () => {
  // 1º de dezembro de 2026 é uma terça.
  const cells = monthCells(2026, 11, lessons)
  assert.deepEqual(cells.slice(0, 2), [null, null])
  assert.equal(cells.length, 2 + 31)
  assert.deepEqual(cells.filter(cell => cell?.lessons.length).map(cell => [cell.day, ids(cell.lessons)]), [[4, [1, 2]]])
})

test('anda de mês virando o ano', () => {
  assert.deepEqual(stepMonth({ year: 2026, month: 11 }, 1), { year: 2027, month: 0 })
  assert.deepEqual(stepMonth({ year: 2027, month: 0 }, -1), { year: 2026, month: 11 })
})

test('abre no mês de hoje, no da próxima aula ou no da última', () => {
  assert.deepEqual(initialMonth(lessons, '2026-12-30'), { year: 2026, month: 11 })
  assert.deepEqual(initialMonth(lessons, '2026-10-01'), { year: 2026, month: 11 })
  assert.deepEqual(initialMonth(lessons, '2027-03-01'), { year: 2027, month: 0 })
  assert.deepEqual(initialMonth([], '2027-03-01'), { year: 2027, month: 2 })
})

test('datas sem fuso', () => {
  assert.equal(isoDate(2026, 0, 3), '2026-01-03')
  assert.equal(todayIso(new Date(2026, 11, 31, 23, 59)), '2026-12-31')
  assert.equal(formatDate('2026-12-04'), '04/12/2026')
  assert.equal(formatDate(null), 'Sem data')
})
