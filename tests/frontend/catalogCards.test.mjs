import test from 'node:test'
import assert from 'node:assert/strict'
import {
  CATALOG_PER_PAGE,
  buildCourseCard,
  buildTrackCard,
  catalogEmptyMessage,
  filterByTitle,
  paginate,
} from '../../src/utils/catalogCards.js'

test('CATALOG_PER_PAGE vale 8', () => {
  assert.equal(CATALOG_PER_PAGE, 8)
})

test('buildCourseCard monta título, ferramenta, capa e tags', () => {
  const card = buildCourseCard({
    course_code: 'c1',
    title: 'Excel Básico',
    tool: 'Excel',
    tools: ['Word'],
    thumbnail_url: 'https://x.test/a.png',
    areas: ['Dados', 'Gestão'],
    profiles: ['Iniciante', 'Líder'],
    duration_hours: 3,
  })
  assert.deepEqual(card, {
    key: 'c1',
    title: 'Excel Básico',
    label: 'Excel',
    imageUrl: 'https://x.test/a.png',
    tags: ['Dados', 'Iniciante', '3h'],
  })
})

test('buildCourseCard sem tool usa a primeira de tools; sem ferramenta nenhuma, label vazio', () => {
  assert.equal(buildCourseCard({ course_code: 'a', title: 'A', tool: '', tools: ['Power BI', 'Excel'] }).label, 'Power BI')
  assert.equal(buildCourseCard({ course_code: 'a', title: 'A', tool: null, tools: ['Word'] }).label, 'Word')
  assert.equal(buildCourseCard({ course_code: 'a', title: 'A', tool: null, tools: [] }).label, '')
})

test('buildCourseCard tolera resposta antiga da API (campos ausentes)', () => {
  const card = buildCourseCard({ course_code: 'old', title: 'Antigo' })
  assert.deepEqual(card, { key: 'old', title: 'Antigo', label: '', imageUrl: null, tags: [] })
  assert.doesNotThrow(() => buildCourseCard(null))
  assert.doesNotThrow(() => buildCourseCard({ course_code: 'x', areas: null, profiles: 'texto', tools: 5 }))
})

test('buildCourseCard descarta tags vazias e duração não informada', () => {
  const card = buildCourseCard({
    course_code: 'c', title: 'C', areas: [], profiles: ['  '], duration_hours: null,
  })
  assert.deepEqual(card.tags, [])
  assert.deepEqual(buildCourseCard({ course_code: 'c', title: 'C', duration_hours: 0 }).tags, [])
  assert.deepEqual(buildCourseCard({ course_code: 'c', title: 'C', areas: ['Dados'], duration_hours: 12 }).tags, ['Dados', '12h'])
})

test('buildTrackCard usa code como etiqueta e N cursos como tag', () => {
  const card = buildTrackCard({
    id: 7, code: 'TR-01', name: 'Trilha de Dados', courses_count: 4, areas: ['Dados'], profiles: ['Analista'],
  })
  assert.deepEqual(card, {
    key: '7',
    title: 'Trilha de Dados',
    label: 'TR-01',
    imageUrl: null,
    tags: ['Dados', 'Analista', '4 cursos'],
  })
})

test('buildTrackCard usa singular para 1 curso e tolera campos ausentes', () => {
  assert.deepEqual(buildTrackCard({ id: 1, code: 'T', name: 'N', courses_count: 1 }).tags, ['1 curso'])
  const bare = buildTrackCard({ id: 2, code: 'T2', name: 'Sem dados' })
  assert.deepEqual(bare.tags, [])
  assert.equal(bare.imageUrl, null)
  assert.doesNotThrow(() => buildTrackCard(undefined))
})

test('filterByTitle ignora maiúsculas e acentos e devolve tudo com consulta vazia', () => {
  const cards = [{ title: 'Introdução à Programação' }, { title: 'Excel Avançado' }, { title: 'GESTÃO de projetos' }]
  assert.deepEqual(filterByTitle(cards, 'introducao').map(c => c.title), ['Introdução à Programação'])
  assert.deepEqual(filterByTitle(cards, 'gestao').map(c => c.title), ['GESTÃO de projetos'])
  assert.deepEqual(filterByTitle(cards, 'EXCEL').map(c => c.title), ['Excel Avançado'])
  assert.deepEqual(filterByTitle(cards, 'ão').map(c => c.title), ['Introdução à Programação', 'GESTÃO de projetos'])
  assert.equal(filterByTitle(cards, '').length, 3)
  assert.equal(filterByTitle(cards, '   ').length, 3)
  assert.equal(filterByTitle(cards, 'zzz').length, 0)
  assert.equal(filterByTitle(cards, undefined).length, 3)
})

test('paginate recorta 8 por página e limita a página ao intervalo válido', () => {
  const items = Array.from({ length: 20 }, (_, i) => i + 1)
  const first = paginate(items, 1)
  assert.deepEqual(first.items, [1, 2, 3, 4, 5, 6, 7, 8])
  assert.equal(first.totalPages, 3)
  assert.deepEqual(paginate(items, 3).items, [17, 18, 19, 20])
  assert.equal(paginate(items, 99).page, 3)
  assert.deepEqual(paginate(items, 99).items, [17, 18, 19, 20])
  assert.equal(paginate(items, 0).page, 1)
  assert.equal(paginate(items, -4).page, 1)
  assert.equal(paginate(items, Number.NaN).page, 1)
  assert.deepEqual(paginate(items, 2, 5).items, [6, 7, 8, 9, 10])
})

test('paginate com lista vazia ou exata mantém totalPages mínimo 1', () => {
  assert.deepEqual(paginate([], 5), { items: [], page: 1, totalPages: 1 })
  assert.equal(paginate(Array(8).fill(0), 1).totalPages, 1)
  assert.equal(paginate(Array(9).fill(0), 1).totalPages, 2)
})

test('catalogEmptyMessage: com itens não há mensagem', () => {
  assert.equal(catalogEmptyMessage(3, '', 'curso'), null)
  assert.equal(catalogEmptyMessage(1, 'exc', 'curso'), null)
})

test('catalogEmptyMessage: busca sem resultado e catálogo vazio, com o nome do item do evento', () => {
  assert.equal(catalogEmptyMessage(0, 'xyz', 'curso'), 'Nenhum curso encontrado.')
  assert.equal(catalogEmptyMessage(0, 'xyz', 'módulo'), 'Nenhum módulo encontrado.')
  assert.equal(catalogEmptyMessage(0, '', 'curso'), 'Nenhum curso disponível no momento.')
  assert.equal(catalogEmptyMessage(0, '   ', 'módulo'), 'Nenhum módulo disponível no momento.')
})

test('9 cursos: página 1 com 8 cartões e página 2 com 1; busca sem acento reduz a lista', () => {
  const cards = Array.from({ length: 9 }, (_, i) =>
    buildCourseCard({ course_code: `c${i}`, title: i === 4 ? 'Gestão Ágil' : `Curso ${i}` })
  )
  assert.equal(paginate(cards, 1).items.length, 8)
  assert.equal(paginate(cards, 2).items.length, 1)
  assert.equal(paginate(cards, 2).totalPages, 2)
  const found = filterByTitle(cards, 'GESTAO AGIL')
  assert.equal(found.length, 1)
  assert.equal(paginate(found, 2).page, 1)
})
