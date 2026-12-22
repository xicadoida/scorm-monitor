import test from 'node:test'
import assert from 'node:assert/strict'
import {
  applyCatalogFilters,
  chooseArea,
  chooseProfile,
  countByOption,
  groupProfilesByArea,
} from '../../src/utils/catalogFilters.js'

const cards = [
  { key: 'a', areas: ['Dados'], profiles: ['Analista'] },
  { key: 'b', areas: ['Dados', 'Gestão'], profiles: ['Analista', 'Líder'] },
  { key: 'c', areas: ['Gestão'], profiles: ['Líder'] },
  { key: 'd', areas: [], profiles: [] },
  { key: 'e' },
]
const profileOptions = [
  { name: 'Analista', area: 'Dados' },
  { name: 'Líder', area: 'Gestão' },
  { name: 'Avulso', area: null },
]
const keys = list => list.map(c => c.key)

test('sem filtro devolve tudo, inclusive itens sem área ou perfil', () => {
  assert.deepEqual(keys(applyCatalogFilters(cards)), ['a', 'b', 'c', 'd', 'e'])
  assert.deepEqual(keys(applyCatalogFilters(cards, { area: '', profile: '' })), ['a', 'b', 'c', 'd', 'e'])
})

test('filtra só por área, só por perfil e pelos dois', () => {
  assert.deepEqual(keys(applyCatalogFilters(cards, { area: 'Dados' })), ['a', 'b'])
  assert.deepEqual(keys(applyCatalogFilters(cards, { profile: 'Líder' })), ['b', 'c'])
  assert.deepEqual(keys(applyCatalogFilters(cards, { area: 'Gestão', profile: 'Analista' })), ['b'])
  assert.deepEqual(applyCatalogFilters(cards, { area: 'Inexistente' }), [])
})

test('trilha filtra pela área única (`area`) e não pela lista de áreas dos cursos', () => {
  const tracks = [
    { key: 't1', area: 'Dados', areas: ['Dados', 'Gestão'], profiles: [] },
    { key: 't2', area: '', areas: ['Gestão'], profiles: [] },
  ]
  assert.deepEqual(keys(applyCatalogFilters(tracks, { area: 'Dados' })), ['t1'])
  assert.deepEqual(keys(applyCatalogFilters(tracks, { area: 'Gestão' })), ['t2'])
})

test('countByOption conta cada área e cada perfil e devolve os totais de "todos"', () => {
  const counts = countByOption(cards)
  assert.deepEqual(counts.areas, { Dados: 2, Gestão: 2 })
  assert.deepEqual(counts.profiles, { Analista: 2, Líder: 2 })
  assert.equal(counts.allAreas, 5)
  assert.equal(counts.allProfiles, 5)
})

test('countByOption considera o outro filtro: perfil restringe as áreas e área restringe os perfis', () => {
  const byProfile = countByOption(cards, { profile: 'Líder' })
  assert.deepEqual(byProfile.areas, { Dados: 1, Gestão: 2 })
  assert.equal(byProfile.allAreas, 2)
  const byArea = countByOption(cards, { area: 'Dados' })
  assert.deepEqual(byArea.profiles, { Analista: 2, Líder: 1 })
  assert.equal(byArea.allProfiles, 2)
})

test('countByOption não conta duas vezes um nome repetido no mesmo cartão e tolera lista vazia', () => {
  assert.deepEqual(countByOption([{ areas: ['Dados', 'Dados'], profiles: [] }]).areas, { Dados: 1 })
  assert.deepEqual(countByOption([]), { areas: {}, profiles: {}, allAreas: 0, allProfiles: 0 })
})

test('groupProfilesByArea agrupa na ordem de aparição e deixa os sem área por último', () => {
  const groups = groupProfilesByArea([
    { name: 'Avulso', area: null },
    { name: 'Líder', area: 'Gestão' },
    { name: 'Analista', area: 'Dados' },
    { name: 'Gerente', area: 'Gestão' },
  ])
  assert.deepEqual(groups.map(g => [g.area, g.profiles.map(p => p.name)]), [
    ['Gestão', ['Líder', 'Gerente']],
    ['Dados', ['Analista']],
    [null, ['Avulso']],
  ])
  assert.deepEqual(groupProfilesByArea([]), [])
  assert.deepEqual(groupProfilesByArea(undefined), [])
})

test('escolher um perfil marca também a área dele; limpar o perfil mantém a área', () => {
  assert.deepEqual(chooseProfile({ area: '', profile: '' }, 'Líder', profileOptions), { area: 'Gestão', profile: 'Líder' })
  assert.deepEqual(chooseProfile({ area: 'Dados', profile: '' }, 'Avulso', profileOptions), { area: 'Dados', profile: 'Avulso' })
  assert.deepEqual(chooseProfile({ area: 'Gestão', profile: 'Líder' }, '', profileOptions), { area: 'Gestão', profile: '' })
})

test('trocar de área limpa o perfil que não pertence a ela e mantém o que pertence', () => {
  assert.deepEqual(chooseArea({ area: 'Gestão', profile: 'Líder' }, 'Dados', profileOptions), { area: 'Dados', profile: '' })
  assert.deepEqual(chooseArea({ area: 'Gestão', profile: 'Líder' }, 'Gestão', profileOptions), { area: 'Gestão', profile: 'Líder' })
  assert.deepEqual(chooseArea({ area: 'Gestão', profile: 'Líder' }, '', profileOptions), { area: '', profile: 'Líder' })
  assert.deepEqual(chooseArea({ area: '', profile: '' }, 'Dados', profileOptions), { area: 'Dados', profile: '' })
})
