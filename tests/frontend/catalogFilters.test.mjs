import test from 'node:test'
import assert from 'node:assert/strict'
import {
  PREFERENCE_NOTE,
  applyCatalogFilters,
  catalogFilterSummary,
  chooseArea,
  chooseProfile,
  countByOption,
  groupProfilesByArea,
  initialCatalogFilters,
  preferencesBody,
  readPreferences,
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

test('preferencesBody leva sempre as duas chaves: escolha completa, só área e vazia', () => {
  assert.deepEqual(preferencesBody({ area: 'Dados', profile: 'Analista' }), { area: 'Dados', profile: 'Analista' })
  assert.deepEqual(preferencesBody({ area: 'Dados', profile: '' }), { area: 'Dados', profile: null })
  assert.deepEqual(preferencesBody({ area: '', profile: '' }), { area: null, profile: null })
  assert.deepEqual(preferencesBody(), { area: null, profile: null })
  // `JSON.stringify` não pode engolir uma chave: a API trata a ausente como nula.
  assert.equal(JSON.stringify(preferencesBody({})), '{"area":null,"profile":null}')
})

test('readPreferences: nulos viram "" e corpo que não é preferência vira null', () => {
  assert.deepEqual(readPreferences({ area: 'Dados', profile: 'Analista' }), { area: 'Dados', profile: 'Analista' })
  assert.deepEqual(readPreferences({ area: 'Dados', profile: null }), { area: 'Dados', profile: '' })
  assert.deepEqual(readPreferences({ area: null, profile: null }), { area: '', profile: '' })
  for (const invalid of [null, undefined, [], {}, 'ok', { detail: 'erro' }, { area: 'Dados' }]) {
    assert.equal(readPreferences(invalid), null, JSON.stringify(invalid))
  }
})

test('na preferência, escolher outra área limpa o perfil que não é dela e o corpo vai sem ele', () => {
  const saved = readPreferences({ area: 'Dados', profile: 'Analista' })
  assert.deepEqual(preferencesBody(chooseArea(saved, 'Gestão', profileOptions)), { area: 'Gestão', profile: null })
  assert.deepEqual(preferencesBody(chooseArea(saved, 'Dados', profileOptions)), { area: 'Dados', profile: 'Analista' })
})

const catalogOptions = {
  areas: [{ name: 'Dados' }, { name: 'Gestão' }],
  profiles: profileOptions,
}

test('filtro inicial: preferência válida, só área, só perfil e vazia', () => {
  const initial = preference => initialCatalogFilters(preference, catalogOptions)
  assert.deepEqual(initial({ area: 'Dados', profile: 'Analista' }), { area: 'Dados', profile: 'Analista' })
  assert.deepEqual(initial({ area: 'Dados', profile: '' }), { area: 'Dados', profile: '' })
  assert.deepEqual(initial({ area: '', profile: 'Líder' }), { area: '', profile: 'Líder' })
  assert.deepEqual(initial({ area: '', profile: '' }), { area: '', profile: '' })
  assert.deepEqual(initial(null), { area: '', profile: '' })
})

test('filtro inicial: nome que não existe mais é ignorado campo a campo, e sem opções nada é marcado', () => {
  assert.deepEqual(initialCatalogFilters({ area: 'Turismo', profile: 'Líder' }, catalogOptions), { area: '', profile: 'Líder' })
  assert.deepEqual(initialCatalogFilters({ area: 'Dados', profile: 'Extinto' }, catalogOptions), { area: 'Dados', profile: '' })
  assert.deepEqual(initialCatalogFilters({ area: 'Turismo', profile: 'Extinto' }, catalogOptions), { area: '', profile: '' })
  assert.deepEqual(initialCatalogFilters({ area: 'Dados', profile: 'Analista' }, { areas: [], profiles: [] }), { area: '', profile: '' })
})

const summaryOf = (filters, initial, shown = 2, total = 5) =>
  catalogFilterSummary({ filters, initial, shown, total, singular: 'curso', plural: 'cursos' })

test('linha abaixo dos filtros: o primeiro texto só vale enquanto o filtro é o da preferência', () => {
  const initial = { area: 'Dados', profile: 'Analista' }
  assert.deepEqual(summaryOf({ ...initial }, initial), { note: PREFERENCE_NOTE, count: 'Mostrando 2 de 5 cursos.' })
  assert.equal(PREFERENCE_NOTE, 'Vindo da sua preferência. Para mudar de vez, use a aba Conta.')
  for (const changed of [{ area: 'Dados', profile: '' }, { area: '', profile: 'Analista' }, { area: 'Gestão', profile: '' }]) {
    assert.deepEqual(summaryOf(changed, initial), { note: '', count: 'Mostrando 2 de 5 cursos.' }, JSON.stringify(changed))
  }
  // Sem preferência, um filtro escolhido na hora só mostra a contagem.
  assert.equal(summaryOf({ area: 'Dados', profile: '' }, { area: '', profile: '' }).note, '')
})

test('linha abaixo dos filtros: some sem filtro ou com a aba vazia; singular com um só cartão', () => {
  const none = { area: '', profile: '' }
  assert.equal(summaryOf(none, { area: 'Dados', profile: '' }), null)
  assert.equal(summaryOf(none, none), null)
  assert.equal(summaryOf({ area: 'Dados', profile: '' }, none, 0, 0), null)
  assert.equal(summaryOf({ area: 'Dados', profile: '' }, none, 0, 5).count, 'Mostrando 0 de 5 cursos.')
  assert.equal(summaryOf({ area: 'Dados', profile: '' }, none, 1, 1).count, 'Mostrando 1 de 1 curso.')
})

test('com o filtro inicial, a lista e as contagens seguem as regras de sempre', () => {
  const initial = initialCatalogFilters({ area: 'Dados', profile: 'Analista' }, catalogOptions)
  assert.deepEqual(applyCatalogFilters(cards, initial), applyCatalogFilters(cards, { area: 'Dados', profile: 'Analista' }))
  const counts = countByOption(cards, initial)
  assert.equal(counts.areas.Dados ?? 0, applyCatalogFilters(cards, initial).length)
  assert.equal(counts.profiles.Analista ?? 0, applyCatalogFilters(cards, initial).length)
  assert.equal(counts.allAreas, applyCatalogFilters(cards, { profile: 'Analista' }).length)
  assert.equal(counts.allProfiles, applyCatalogFilters(cards, { area: 'Dados' }).length)
})
