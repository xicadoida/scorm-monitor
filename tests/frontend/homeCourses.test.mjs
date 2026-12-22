import test from 'node:test'
import assert from 'node:assert/strict'
import {
  HOME_SECTION_LIMIT,
  buildLatestAccess,
  buildOtherCourses,
  estimateProgress,
  formatHours,
  sortByLastAccess,
} from '../../src/utils/homeCourses.js'

const course = (code, title) => ({ course_code: code, title })

test('estimateProgress e formatHours mantêm o cálculo atual', () => {
  assert.equal(estimateProgress(null), 0)
  assert.equal(estimateProgress({ completed: true }), 100)
  assert.equal(estimateProgress({ completed: false, sessions_count: 2 }), 50)
  assert.equal(estimateProgress({ completed: false, sessions_count: 0 }), 0)
  assert.equal(formatHours('03:20:10'), '3h')
  assert.equal(formatHours(''), '0h')
  assert.equal(formatHours('xx:00:00'), '0h')
})

test('sortByLastAccess ordena do mais recente ao mais antigo', () => {
  const courses = [course('a', 'A'), course('b', 'B'), course('c', 'C')]
  const progress = {
    a: { last_access_at: '2026-01-01T10:00:00Z' },
    b: { last_access_at: '2026-03-01T10:00:00Z' },
    c: { last_access_at: '2026-02-01T10:00:00Z' },
  }
  assert.deepEqual(sortByLastAccess(courses, progress).map(c => c.course_code), ['b', 'c', 'a'])
})

test('sortByLastAccess põe nunca acessados por último, em ordem alfabética', () => {
  const courses = [course('z', 'Zebra'), course('x', 'Árvore'), course('y', 'Bola'), course('w', 'Antes')]
  const progress = {
    y: { last_access_at: '2026-01-01T10:00:00Z' },
    z: { last_access_at: null },
    x: {},
  }
  assert.deepEqual(
    sortByLastAccess(courses, progress).map(c => c.course_code),
    ['y', 'w', 'x', 'z']
  )
})

test('sortByLastAccess trata data inválida como nunca acessado e não altera a entrada', () => {
  const courses = [course('a', 'B'), course('b', 'A')]
  const progress = { a: { last_access_at: 'não é data' } }
  const result = sortByLastAccess(courses, progress)
  assert.deepEqual(result.map(c => c.course_code), ['b', 'a'])
  assert.deepEqual(courses.map(c => c.course_code), ['a', 'b'])
  assert.deepEqual(sortByLastAccess([], undefined), [])
})

test('buildLatestAccess limita a 6 cursos', () => {
  const courses = Array.from({ length: 9 }, (_, i) => course(`c${i}`, `Curso ${i}`))
  const progress = Object.fromEntries(
    courses.map((c, i) => [c.course_code, { last_access_at: `2026-01-0${i + 1}T00:00:00Z` }])
  )
  const result = buildLatestAccess(courses, progress)
  assert.equal(result.length, HOME_SECTION_LIMIT)
  assert.equal(result[0].course_code, 'c8')
})

test('buildOtherCourses devolve só os sem inscrição, até 6, e vazio quando não há', () => {
  const all = Array.from({ length: 10 }, (_, i) => course(`c${i}`, `Curso ${i}`))
  const enrolled = new Set(['c0', 'c1'])
  const others = buildOtherCourses(all, enrolled)
  assert.equal(others.length, 6)
  assert.ok(others.every(c => !enrolled.has(c.course_code)))
  assert.deepEqual(others.map(c => c.course_code), ['c2', 'c3', 'c4', 'c5', 'c6', 'c7'])
  assert.deepEqual(buildOtherCourses(all, new Set(all.map(c => c.course_code))), [])
})
