import test from 'node:test'
import assert from 'node:assert/strict'
import {
  CATALOG_PER_PAGE,
  buildCourseCard,
  buildTrackCard,
  catalogEmptyMessage,
  isRestricted,
  paginate,
  paginationWindow,
} from '../../src/utils/catalogCards.js'
import { searchItems } from '../../src/utils/search.js'

test('CATALOG_PER_PAGE vale 8', () => {
  assert.equal(CATALOG_PER_PAGE, 8)
})

test('buildCourseCard devolve só título, código, capa e as listas de área e perfil, sem label nem tags', () => {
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
    code: 'c1',
    imageUrl: 'https://x.test/a.png',
    areas: ['Dados', 'Gestão'],
    profiles: ['Iniciante', 'Líder'],
    restricted: false,
  })
  assert.equal('label' in card, false)
  assert.equal('tags' in card, false)
})

test('buildCourseCard tolera resposta antiga da API (campos ausentes)', () => {
  const card = buildCourseCard({ course_code: 'old', title: 'Antigo' })
  assert.deepEqual(card, { key: 'old', title: 'Antigo', code: 'old', imageUrl: null, areas: [], profiles: [], restricted: false })
  assert.doesNotThrow(() => buildCourseCard(null))
  assert.doesNotThrow(() => buildCourseCard({ course_code: 'x', areas: null, profiles: 'texto', tools: 5 }))
})

test('buildCourseCard descarta áreas e perfis vazios ou repetidos', () => {
  const card = buildCourseCard({ course_code: 'c', title: 'C', areas: [], profiles: ['  ', 'Líder', 'Líder', 7] })
  assert.deepEqual(card.areas, [])
  assert.deepEqual(card.profiles, ['Líder'])
})

test('buildTrackCard monta código, "N cursos", área única, listas e pontos do caminho', () => {
  const card = buildTrackCard({
    id: 7, code: 'T1', name: 'Trilha de Dados', courses_count: 4, area: 'Dados', areas: ['Dados', 'Gestão'], profiles: ['Analista'],
  })
  assert.deepEqual(card, {
    key: '7',
    title: 'Trilha de Dados',
    code: 'T1',
    coursesLabel: '4 cursos',
    area: 'Dados',
    areas: ['Dados', 'Gestão'],
    profiles: ['Analista'],
    pathCount: 4,
    restricted: false,
  })
  assert.equal('label' in card, false)
  assert.equal('tags' in card, false)
})

test('buildTrackCard: singular, no máximo 8 pontos (texto com o número real) e campos ausentes', () => {
  const one = buildTrackCard({ id: 1, code: 'T', name: 'N', courses_count: 1 })
  assert.equal(one.coursesLabel, '1 curso')
  assert.equal(one.pathCount, 1)
  const many = buildTrackCard({ id: 3, code: 'T', name: 'N', courses_count: 12 })
  assert.equal(many.coursesLabel, '12 cursos')
  assert.equal(many.pathCount, 8)
  const bare = buildTrackCard({ id: 2, code: 'T2', name: 'Sem dados' })
  assert.deepEqual(bare, {
    key: '2', title: 'Sem dados', code: 'T2', coursesLabel: '', area: '', areas: [], profiles: [], pathCount: 0, restricted: false,
  })
  assert.doesNotThrow(() => buildTrackCard(undefined))
})

test('isRestricted: só closed e paid restringem; ausente e desconhecido contam como open', () => {
  assert.equal(isRestricted({ access: 'closed' }), true)
  assert.equal(isRestricted({ access: 'paid' }), true)
  for (const item of [{ access: 'open' }, {}, { access: null }, { access: 'vip' }, { access: 'CLOSED' }, null, undefined]) {
    assert.equal(isRestricted(item), false, JSON.stringify(item))
  }
})

test('isRestricted: com evento não há vitrine (módulo de evento gravado como closed segue aberto)', () => {
  assert.equal(isRestricted({ access: 'closed', event_id: 3 }), false)
  assert.equal(isRestricted({ access: 'paid', event_id: 0 }), false)
  assert.equal(isRestricted({ access: 'closed', event_id: null }), true)
})

test('buildCourseCard e buildTrackCard marcam `restricted`', () => {
  assert.equal(buildCourseCard({ course_code: 'a', title: 'A', access: 'paid', event_id: null }).restricted, true)
  assert.equal(buildCourseCard({ course_code: 'b', title: 'B', access: 'closed', event_id: 2 }).restricted, false)
  assert.equal(buildTrackCard({ id: 1, code: 'T', name: 'N', access: 'closed' }).restricted, true)
  assert.equal(buildTrackCard({ id: 2, code: 'U', name: 'M', access: 'open' }).restricted, false)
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
  const found = searchItems(cards, 'GESTAO AGIL')
  assert.equal(found.length, 1)
  assert.equal(paginate(found, 2).page, 1)
})

test('catalogEmptyMessage: filtro de área/perfil sem resultado diz "encontrado", não "disponível"', () => {
  assert.equal(catalogEmptyMessage(0, '', 'módulo', true), 'Nenhum módulo encontrado.')
  assert.equal(catalogEmptyMessage(0, '', 'módulo', false), 'Nenhum módulo disponível no momento.')
})

test('cursos: busca, depois filtros, depois paginação (10 cursos, 9 na área, 8+1)', async () => {
  const { applyCatalogFilters, countByOption } = await import('../../src/utils/catalogFilters.js')
  const courses = Array.from({ length: 10 }, (_, i) => buildCourseCard({
    course_code: `c${i}`,
    title: `Gestão ${i}`,
    areas: i === 9 ? ['Dados'] : ['Negócios'],
    profiles: i === 9 ? ['Analista'] : ['Gestor']
  }))
  const searched = searchItems(courses, 'gestao')
  const filtered = applyCatalogFilters(searched, { areas: ['Negócios'], profiles: [] })
  assert.equal(filtered.length, 9)
  assert.equal(paginate(filtered, 1).items.length, 8)
  assert.equal(paginate(filtered, 2).items.length, 1)
  const counts = countByOption(searched, { areas: ['Negócios'], profiles: [] })
  assert.equal(counts.allAreas, 10)
  assert.equal(counts.areas['Negócios'], 9)
  assert.equal(counts.profiles['Gestor'], 9)
  assert.equal(applyCatalogFilters(searched, { areas: ['Dados'], profiles: ['Gestor'] }).length, 0)
  courses.forEach(card => assert.equal('tags' in card || 'label' in card, false))
})

test('paginationWindow: primeira, última e atual com vizinhas; reticências só em buraco de 2 ou mais', () => {
  const cases = [
    [7, 1, [1, 2, 'ellipsis', 7]],
    // 7/4 e 8/5: buraco de uma página mostra o número, como a função `janela` do protótipo.
    [7, 4, [1, 2, 3, 4, 5, 6, 7]],
    [7, 7, [1, 'ellipsis', 6, 7]],
    [5, 3, [1, 2, 3, 4, 5]],
    [2, 1, [1, 2]],
    [2, 2, [1, 2]],
    [1, 1, [1]],
    [8, 2, [1, 2, 3, 'ellipsis', 8]],
    [8, 5, [1, 'ellipsis', 4, 5, 6, 7, 8]],
    [9, 5, [1, 'ellipsis', 4, 5, 6, 'ellipsis', 9]],
  ]
  for (const [total, current, expected] of cases) {
    assert.deepEqual(paginationWindow(total, current), expected, `total ${total}, atual ${current}`)
  }
})

test('paginationWindow limita a página atual à faixa e trata total inválido como 1', () => {
  assert.deepEqual(paginationWindow(7, 0), paginationWindow(7, 1))
  assert.deepEqual(paginationWindow(7, -3), paginationWindow(7, 1))
  assert.deepEqual(paginationWindow(7, 99), paginationWindow(7, 7))
  for (const current of [undefined, Number.NaN, 'x']) {
    assert.deepEqual(paginationWindow(7, current), paginationWindow(7, 1), String(current))
  }
  for (const total of [0, -5, undefined, null, Number.NaN, Number.POSITIVE_INFINITY, 'x']) {
    assert.deepEqual(paginationWindow(total, 3), [1], String(total))
  }
  assert.deepEqual(paginationWindow(), [1])
})

test('paginationWindow: páginas em ordem, sem repetir, e sem duas reticências seguidas', () => {
  for (let total = 1; total <= 30; total += 1) {
    for (let current = -1; current <= total + 2; current += 1) {
      const shown = paginationWindow(total, current)
      const pages = shown.filter(item => item !== 'ellipsis')
      const context = `total ${total}, atual ${current}`
      assert.equal(pages[0], 1, context)
      assert.equal(pages.at(-1), total, context)
      assert.deepEqual(pages, [...new Set(pages)].sort((a, b) => a - b), context)
      shown.forEach((item, index) => {
        if (item !== 'ellipsis') return
        // Reticências ficam entre dois números e escondem pelo menos duas páginas.
        assert.equal(typeof shown[index - 1], 'number', context)
        assert.equal(typeof shown[index + 1], 'number', context)
        assert.ok(shown[index + 1] - shown[index - 1] >= 3, context)
      })
    }
  }
})
