import test from 'node:test'
import assert from 'node:assert/strict'
import {
  actionLabel,
  buildSummary,
  completedLast,
  countByStatus,
  favoritesFirst,
  filterJourney,
  JOURNEY_PATH_LIMIT,
  journeyEmptyMessage,
  journeyPathPoints,
  journeyStatus,
  journeyUnits,
  sortByLastAccess,
  tabCounts,
} from '../../src/utils/journey.js'

const course = (title, progress, lastAccess = null) =>
  ({ course_code: title, title, progress, last_access_at: lastAccess })
const track = (name, progress, lastAccess = null) =>
  ({ code: name, name, progress, last_access_at: lastAccess })
const names = items => items.map(item => item.title ?? item.name)

const LIMITS = [
  [0, 'nao', 'Iniciar'],
  [1, 'and', 'Continuar'],
  [99, 'and', 'Continuar'],
  [100, 'con', 'Revisar'],
  [-5, 'nao', 'Iniciar'],
  [150, 'con', 'Revisar'],
  [undefined, 'nao', 'Iniciar'],
  [null, 'nao', 'Iniciar'],
  ['abc', 'nao', 'Iniciar'],
]

test('journeyStatus e actionLabel respondem nos limites, fora da faixa e sem valor', () => {
  for (const [progress, status, label] of LIMITS) {
    assert.equal(journeyStatus({ progress }), status, `status de ${progress}`)
    assert.equal(actionLabel({ progress }), label, `botão de ${progress}`)
  }
})

test('o status da API manda sobre o percentual na situação, no botão, no filtro e nas contagens', () => {
  const opened = { ...course('Aberto em zero', 0, '2026-12-02T10:00:00Z'), status: 'in_progress' }
  const done = { ...course('Concluído', 100), status: 'completed' }
  const untouched = { ...course('Nunca aberto', 0), status: 'not_started' }
  const items = [done, opened, untouched]

  assert.deepEqual(items.map(journeyStatus), ['con', 'and', 'nao'])
  assert.deepEqual(items.map(actionLabel), ['Revisar', 'Continuar', 'Iniciar'])
  assert.deepEqual(names(filterJourney(items, { status: 'and' })), ['Aberto em zero'])
  assert.deepEqual(countByStatus(items), { todas: 3, and: 1, nao: 1, con: 1 })
  assert.equal(buildSummary(items, [], 0).featured, opened)
  assert.equal(buildSummary(items, [], 0).inProgress, 1)
  assert.deepEqual(names(completedLast(items)), ['Aberto em zero', 'Nunca aberto', 'Concluído'])
  // Valor desconhecido não inventa situação: volta ao percentual.
  assert.equal(journeyStatus({ status: 'outro', progress: 40 }), 'and')
  assert.equal(journeyStatus({ status: 'toString', progress: 0 }), 'nao')
})

test('buildSummary escolhe o item em andamento de acesso mais recente entre cursos e trilhas', () => {
  const courses = [
    course('Antigo', 50, '2026-12-01T10:00:00Z'),
    course('Concluído depois', 100, '2026-12-20T10:00:00Z'),
    course('Nunca aberto', 0),
    course('Recente', 50, '2026-12-10T10:00:00.123456Z'),
  ]
  const tracks = [track('Trilha mais nova', 25, '2026-12-15T10:00:00Z'), track('Trilha pronta', 100)]

  const summary = buildSummary(courses, tracks, 12)

  assert.equal(summary.featured, tracks[0])
  assert.equal(summary.inProgress, 3)
  assert.equal(summary.completed, 2)
  assert.equal(summary.hoursStudied, 12)
  assert.equal(buildSummary(courses, [], 12).featured, courses[3])
})

test('favoritesFirst põe as favoritas na frente e mantém a ordem dentro de cada grupo', () => {
  const tracks = [
    track('A', 0, '2026-12-20T10:00:00Z'),
    { ...track('B', 0, '2026-12-10T10:00:00Z'), favorite: true },
    { ...track('C', 0), favorite: false },
    { ...track('D', 0), favorite: true },
  ]
  const copy = [...tracks]

  const ordered = favoritesFirst(sortByLastAccess(tracks))

  assert.deepEqual(names(ordered), ['B', 'D', 'A', 'C'])
  assert.deepEqual(tracks, copy)
  assert.equal(ordered[0], tracks[1])
  // Sem favorita, a ordem não muda.
  assert.deepEqual(names(favoritesFirst([tracks[0], tracks[2]])), ['A', 'C'])
  assert.deepEqual(favoritesFirst([]), [])
})

test('buildSummary em empate de acesso destaca o curso e não a trilha', () => {
  const at = '2026-12-10T10:00:00Z'
  const courses = [course('Curso', 50, at)]

  assert.equal(buildSummary(courses, [track('Trilha', 50, at)], 0).featured, courses[0])
})

test('buildSummary destaca item em andamento mesmo sem data de acesso', () => {
  const courses = [course('Sem data', 50), course('Pronto', 100, '2026-12-10T10:00:00Z')]

  assert.equal(buildSummary(courses, [], 0).featured, courses[0])
})

test('buildSummary devolve featured null só com concluídos, só com não iniciados e sem itens', () => {
  const at = '2026-12-10T10:00:00Z'

  assert.equal(buildSummary([course('A', 100, at)], [track('B', 100, at)], 3).featured, null)
  assert.equal(buildSummary([course('A', 0, at)], [track('B', 0, at)], 0).featured, null)
  assert.deepEqual(buildSummary([], [], 0), { inProgress: 0, completed: 0, hoursStudied: 0, featured: null })
  assert.deepEqual(buildSummary(), { inProgress: 0, completed: 0, hoursStudied: undefined, featured: null })
})

test('sortByLastAccess põe o mais recente primeiro e não altera a lista recebida', () => {
  const items = [
    course('Meio', 50, '2026-12-05T10:00:00Z'),
    track('Novo', 50, '2026-12-09T10:00:00Z'),
    course('Velho', 50, '2026-11-01T10:00:00Z'),
  ]

  assert.deepEqual(names(sortByLastAccess(items)), ['Novo', 'Meio', 'Velho'])
  assert.deepEqual(names(items), ['Meio', 'Novo', 'Velho'])
})

test('sortByLastAccess mantém a ordem de entrada quando o acesso empata', () => {
  const at = '2026-12-05T10:00:00Z'
  const items = [course('Zeta', 50, at), course('Alfa', 50, at), track('Meio', 50, at)]

  assert.deepEqual(names(sortByLastAccess(items)), ['Zeta', 'Alfa', 'Meio'])
})

test('sortByLastAccess manda para o fim, por nome, quem não tem acesso ou tem data inválida', () => {
  const items = [
    course('Zebra', 0),
    { code: 'u', name: 'Úlcera' },
    course('Com acesso', 50, '2026-12-05T10:00:00Z'),
    course('Data ruim', 50, 'ontem'),
    track('Álgebra', 0),
  ]

  assert.deepEqual(names(sortByLastAccess(items)), ['Com acesso', 'Álgebra', 'Data ruim', 'Úlcera', 'Zebra'])
})

const FILTER_ITEMS = [
  course('Cálculo I', 50),
  course('Calculo financeiro', 0),
  track('CÁLCULO avançado', 100),
  course('Excel', 100),
  { code: 'sem', name: 'Sem progresso' },
]

test('filterJourney filtra por situação', () => {
  assert.deepEqual(names(filterJourney(FILTER_ITEMS, { status: 'and' })), ['Cálculo I'])
  assert.deepEqual(names(filterJourney(FILTER_ITEMS, { status: 'nao' })), ['Calculo financeiro', 'Sem progresso'])
  assert.deepEqual(names(filterJourney(FILTER_ITEMS, { status: 'con' })), ['CÁLCULO avançado', 'Excel'])
  assert.deepEqual(filterJourney(FILTER_ITEMS, { status: 'todas' }), FILTER_ITEMS)
})

test('filterJourney busca por nome ignorando acento e maiúscula, nos dois sentidos', () => {
  const expected = ['Cálculo I', 'Calculo financeiro', 'CÁLCULO avançado']

  assert.deepEqual(names(filterJourney(FILTER_ITEMS, { query: 'calculo' })), expected)
  assert.deepEqual(names(filterJourney(FILTER_ITEMS, { query: '  cálculo ' })), expected)
  assert.deepEqual(filterJourney(FILTER_ITEMS, { query: 'python' }), [])
})

test('filterJourney combina situação e busca', () => {
  assert.deepEqual(names(filterJourney(FILTER_ITEMS, { status: 'con', query: 'calculo' })), ['CÁLCULO avançado'])
  assert.deepEqual(filterJourney(FILTER_ITEMS, { status: 'nao', query: 'excel' }), [])
})

test('filterJourney sem filtros ou com busca vazia devolve os mesmos itens em outra lista', () => {
  for (const result of [filterJourney(FILTER_ITEMS), filterJourney(FILTER_ITEMS, { query: '   ' })]) {
    assert.deepEqual(result, FILTER_ITEMS)
    assert.notEqual(result, FILTER_ITEMS)
    assert.equal(result[0], FILTER_ITEMS[0])
  }
})

test('countByStatus conta cada situação e o total', () => {
  assert.deepEqual(countByStatus(FILTER_ITEMS), { todas: 5, and: 1, nao: 2, con: 2 })
  assert.deepEqual(countByStatus([]), { todas: 0, and: 0, nao: 0, con: 0 })
})

test('tabCounts soma cursos e trilhas na aba Tudo', () => {
  assert.deepEqual(tabCounts([course('A', 0), course('B', 0)], [track('T', 0)]), { tudo: 3, trilhas: 1, cursos: 2 })
  assert.deepEqual(tabCounts(), { tudo: 0, trilhas: 0, cursos: 0 })
})

test('journeyEmptyMessage cobre sem itens, busca sem resultado e sem mensagem', () => {
  const nothing = 'Você ainda não começou nenhum curso ou trilha.'

  assert.equal(journeyEmptyMessage({ hasAny: false, hasQuery: false }), nothing)
  assert.equal(journeyEmptyMessage({ hasAny: false, hasQuery: true }), nothing)
  assert.equal(journeyEmptyMessage({ hasAny: true, hasQuery: true }), 'Nenhum resultado para esta busca.')
  assert.equal(journeyEmptyMessage({ hasAny: true, hasQuery: false }), null)
})

test('journeyEmptyMessage tem um texto para cada aba sem itens', () => {
  const empty = tab => journeyEmptyMessage({ tab, hasAny: false, hasQuery: false })

  assert.equal(empty('tudo'), 'Você ainda não começou nenhum curso ou trilha.')
  assert.equal(empty('trilhas'), 'Nenhuma trilha por aqui. Abra uma trilha ou marque como favorita.')
  assert.equal(empty('cursos'), 'Você ainda não começou nenhum curso.')
  assert.equal(journeyEmptyMessage({ tab: 'trilhas', hasAny: true, hasQuery: true }), 'Nenhum resultado para esta busca.')
})

test('completedLast joga os concluídos para o fim, sem mudar a ordem de cada grupo nem a entrada', () => {
  const items = [
    course('Pronto recente', 100, '2026-12-20T10:00:00Z'),
    course('Andando', 50, '2026-12-10T10:00:00Z'),
    course('Pronto antigo', 100, '2026-12-05T10:00:00Z'),
    course('Nunca aberto', 0),
  ]
  const copy = [...items]

  assert.deepEqual(names(completedLast(items)), ['Andando', 'Nunca aberto', 'Pronto recente', 'Pronto antigo'])
  assert.deepEqual(items, copy)
  assert.deepEqual(names(completedLast([items[0], items[2]])), ['Pronto recente', 'Pronto antigo'])
  assert.deepEqual(completedLast([]), [])
  assert.deepEqual(names(completedLast(items, item => item.title === 'Andando')),
    ['Pronto recente', 'Pronto antigo', 'Nunca aberto', 'Andando'])
})

const pathCourses = total => Array.from({ length: total }, (_, index) => ({ course_code: `C${index}`, pair_key: null }))

test('unidades: o par vale um ponto, na posição do primeiro dos dois; curso sem par fica sozinho', () => {
  const courses = [
    { course_code: 'A', pair_key: null },
    { course_code: 'B', pair_key: 'ia', pair_role: 'essentials' },
    { course_code: 'C' },
    { course_code: 'D', pair_key: 'ia', pair_role: 'hands_on' },
    { course_code: 'E', pair_key: 'dados', pair_role: 'hands_on' },
    { course_code: 'F', pair_key: 'dados', pair_role: 'essentials' },
  ]
  const units = journeyUnits(courses)
  assert.deepEqual(units.map(unit => unit.course_code), ['A', 'B', 'C', 'E'])
  assert.equal(units[1], courses[1])
  assert.equal(courses.length, 6)
  // O título não decide: sem `pair_key`, "Essentials" e "Hands On" são dois pontos.
  assert.equal(journeyUnits([{ course_code: 'X', title: 'IA - Essentials' }, { course_code: 'Y', title: 'IA - Hands On' }]).length, 2)
  assert.deepEqual(journeyUnits(), [])
})

test('caminho: no máximo 10 pontos, contados por unidade', () => {
  assert.equal(JOURNEY_PATH_LIMIT, 10)
  for (const [total, drawn] of [[0, 0], [3, 3], [10, 10], [11, 10], [16, 10]]) {
    assert.equal(journeyPathPoints(pathCourses(total)).length, drawn, `com ${total}`)
  }
  assert.deepEqual(journeyPathPoints(pathCourses(16)).map(point => point.course_code), pathCourses(10).map(point => point.course_code))
  assert.deepEqual(journeyPathPoints(), [])
  // 16 cursos em 8 pares são 8 unidades: abaixo do limite, nada é cortado.
  const pairs = pathCourses(16).map((course, index) => ({ ...course, pair_key: `par-${Math.floor(index / 2)}` }))
  assert.deepEqual(journeyPathPoints(pairs).map(point => point.course_code), ['C0', 'C2', 'C4', 'C6', 'C8', 'C10', 'C12', 'C14'])
  // O limite vale sobre as unidades: 11 pares mais 1 curso solto são 12 unidades e 10 pontos.
  const many = [...pathCourses(22).map((course, index) => ({ ...course, pair_key: `par-${Math.floor(index / 2)}` })), { course_code: 'Z' }]
  assert.equal(journeyPathPoints(many).length, 10)
})
