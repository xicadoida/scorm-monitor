import test from 'node:test'
import assert from 'node:assert/strict'
import {
  HOME_LATEST_LIMIT,
  HOME_OTHERS_LIMIT,
  HOME_PATH_LIMIT,
  buildEventSummary,
  buildHomeSummary,
  buildHomeTrack,
  buildLatestAccess,
  buildOtherCourses,
  buildOtherEventModules,
  estimateProgress,
  formatHours,
  mergeCovers,
  shuffleWithSeed,
  sortByLastAccess,
  splitFeatured,
  sumStudyHours,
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

test('buildLatestAccess limita a 3 cursos', () => {
  const courses = Array.from({ length: 9 }, (_, i) => course(`c${i}`, `Curso ${i}`))
  const progress = Object.fromEntries(
    courses.map((c, i) => [c.course_code, { last_access_at: `2026-01-0${i + 1}T00:00:00Z` }])
  )
  const result = buildLatestAccess(courses, progress)
  assert.equal(HOME_LATEST_LIMIT, 3)
  assert.equal(result.length, 3)
  assert.equal(result[0].course_code, 'c8')
})

test('buildOtherCourses devolve só os sem inscrição, até 4, e vazio quando não há', () => {
  const all = Array.from({ length: 10 }, (_, i) => course(`c${i}`, `Curso ${i}`))
  const enrolled = new Set(['c0', 'c1'])
  const others = buildOtherCourses(all, enrolled)
  assert.equal(HOME_OTHERS_LIMIT, 4)
  assert.equal(others.length, 4)
  assert.ok(others.every(c => !enrolled.has(c.course_code)))
  assert.deepEqual(others.map(c => c.course_code), ['c2', 'c3', 'c4', 'c5'])
  assert.deepEqual(buildOtherCourses(all, new Set(all.map(c => c.course_code))), [])
})

test('splitFeatured separa o destaque dos 2 seguintes e aguenta lista curta', () => {
  const items = ['a', 'b', 'c', 'd'].map(code => course(code, code))
  const { featured, side } = splitFeatured(items)
  assert.equal(featured.course_code, 'a')
  assert.deepEqual(side.map(c => c.course_code), ['b', 'c'])
  assert.deepEqual(splitFeatured([items[0]]), { featured: items[0], side: [] })
  assert.deepEqual(splitFeatured([]), { featured: null, side: [] })
  assert.deepEqual(splitFeatured(), { featured: null, side: [] })
})

test('buildHomeSummary conta em andamento, concluídos e horas de estudo', () => {
  const courses = ['a', 'b', 'c', 'd', 'e', 'f'].map(code => course(code, code))
  const progress = {
    a: { completed: true, sessions_count: 3, total_session_time: '05:40:00' },
    b: { completed: false, sessions_count: 1, total_session_time: '0006:30:00.50' },
    c: { completed: false, sessions_count: 2, total_session_time: 'xx:00:00' },
    d: { completed: false, sessions_count: 0, total_session_time: '' },
    f: { completed: true },
    fora: { completed: true, total_session_time: '90:00:00' },
  }
  // 'e' não tem progresso; 'fora' tem progresso, mas não é curso inscrito.
  assert.deepEqual(buildHomeSummary(courses, progress), { inProgress: 2, completed: 2, hours: '12h' })
  assert.deepEqual(buildHomeSummary([], {}), { inProgress: 0, completed: 0, hours: '0h' })
  assert.deepEqual(buildHomeSummary(courses, undefined), { inProgress: 0, completed: 0, hours: '0h' })
})

test('sumStudyHours soma antes de arredondar e dá 0h a tempo inválido', () => {
  const courses = [course('a', 'A'), course('b', 'B')]
  const half = { total_session_time: '00:30:00' }
  assert.equal(sumStudyHours(courses, { a: half, b: half }), 1)
  for (const value of [null, undefined, '', '-', '3h', '00:01', '10:99:00', 'PT2H']) {
    assert.equal(sumStudyHours(courses, { a: { total_session_time: value } }), 0, String(value))
  }
})

test('buildEventSummary arredonda a frequência e usa "—" sem dado', () => {
  const courses = [course('a', 'A'), course('b', 'B')]
  const progress = { a: { completed: true }, b: { sessions_count: 1 } }
  assert.deepEqual(
    buildEventSummary(courses, progress, { stats: { frequencia: 66.6 } }),
    { inProgress: 1, completed: 1, frequencia: '67%' }
  )
  assert.equal(buildEventSummary(courses, progress, { stats: { frequencia: 0 } }).frequencia, '0%')
  for (const attendance of [null, undefined, {}, { stats: { frequencia: null } }]) {
    assert.equal(buildEventSummary(courses, progress, attendance).frequencia, '—')
  }
})

test('mergeCovers junta a capa por course_code sem alterar a entrada', () => {
  const enrolled = [{ ...course('a', 'A'), kind: 'course' }, course('b', 'B'), course('c', 'C')]
  const all = [
    { course_code: 'c', thumbnail_url: '' },
    { course_code: 'a', thumbnail_url: 'https://exemplo.test/a.png' },
    { course_code: 'z', thumbnail_url: 'https://exemplo.test/z.png' },
  ]
  const result = mergeCovers(enrolled, all)
  assert.deepEqual(result.map(c => c.thumbnail_url), ['https://exemplo.test/a.png', null, null])
  assert.equal(result[0].kind, 'course')
  assert.equal(result[0].title, 'A')
  assert.ok(enrolled.every(c => !('thumbnail_url' in c)))
  assert.deepEqual(mergeCovers(enrolled).map(c => c.thumbnail_url), [null, null, null])
})

test('shuffleWithSeed é determinístico, varia com a semente e preserva os itens', () => {
  const items = Array.from({ length: 10 }, (_, i) => i)
  const first = shuffleWithSeed(items, 42)
  assert.deepEqual(shuffleWithSeed(items, 42), first)
  assert.notDeepEqual(shuffleWithSeed(items, 43), first)
  assert.deepEqual([...first].sort((a, b) => a - b), items)
  assert.deepEqual(items, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9])
  assert.deepEqual(shuffleWithSeed([], 1), [])
})

test('buildOtherEventModules exclui inscritos, limita a 4 e repete a ordem da semente', () => {
  const all = Array.from({ length: 10 }, (_, i) => course(`c${i}`, `Módulo ${i}`))
  const enrolled = new Set(['c0', 'c1'])
  const codes = seed => buildOtherEventModules(all, enrolled, seed).map(c => c.course_code)
  assert.equal(codes(7).length, 4)
  assert.deepEqual(codes(7), codes(7))
  assert.ok(codes(7).every(code => !enrolled.has(code)))
  // O embaralhamento vale para todos os disponíveis, não só para os 4 primeiros.
  const seen = new Set(Array.from({ length: 50 }, (_, seed) => codes(seed)).flat())
  assert.equal(seen.size, 8)
  assert.deepEqual(buildOtherEventModules(all.slice(0, 3), enrolled, 7).map(c => c.course_code), ['c2'])
  assert.deepEqual(buildOtherEventModules([], enrolled, 7), [])
})

test('splitFeatured com trilha deixa um curso a menos ao lado; o destaque continua curso', () => {
  const items = [course('A', 'A'), course('B', 'B'), course('C', 'C')]
  assert.deepEqual(splitFeatured(items, { code: 'T1' }), { featured: items[0], side: [items[1]] })
  assert.deepEqual(splitFeatured([items[0]], { code: 'T1' }), { featured: items[0], side: [] })
  assert.deepEqual(splitFeatured([], { code: 'T1' }), { featured: null, side: [] })
  assert.deepEqual(splitFeatured(items, null).side, [items[1], items[2]])
})

test('buildHomeTrack monta contagem, parte concluída e pontos do caminho', () => {
  const track = extra => ({ track: { code: 'T1', name: 'Fundamentos', courses_count: 4, completed_courses: 1, ...extra } })
  assert.deepEqual(buildHomeTrack(track()), { code: 'T1', name: 'Fundamentos', countLabel: '1 de 4 cursos', percent: 25, pathCount: 4 })
  assert.equal(buildHomeTrack(track({ courses_count: 1, completed_courses: 0 })).countLabel, '0 de 1 curso')
  assert.equal(buildHomeTrack(track({ courses_count: 3, completed_courses: 2 })).percent, 67)
  assert.equal(buildHomeTrack(track({ courses_count: 20 })).pathCount, HOME_PATH_LIMIT)
})

test('buildHomeTrack devolve null sem trilha utilizável', () => {
  for (const payload of [null, undefined, [], {}, { track: null }, { detail: 'erro' },
    { track: { code: 'T1', courses_count: 0 } }, { track: { courses_count: 2 } }]) {
    assert.equal(buildHomeTrack(payload), null)
  }
})
