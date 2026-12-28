import test from 'node:test'
import assert from 'node:assert/strict'
import {
  EMPTY_CATALOG_FILTERS,
  PREFERENCE_NOTE,
  applyCatalogFilters,
  catalogFilterSummary,
  chooseArea,
  chooseProfile,
  countByOption,
  groupProfilesByArea,
  hasCatalogFilters,
  initialCatalogFilters,
  preferencesBody,
  readPreferences,
} from '../../src/utils/catalogFilters.js'
import { choiceLabel } from '../../src/utils/preferenceChoices.js'

const cards = [
  { key: 'a', areas: ['Dados'], profiles: ['Analista'] },
  { key: 'b', areas: ['Dados', 'Gestão'], profiles: ['Analista', 'Líder'] },
  { key: 'c', areas: ['Gestão'], profiles: ['Líder'] },
  { key: 'd', areas: [], profiles: [] },
  { key: 'e' },
  { key: 'f', areas: ['Saúde'], profiles: ['Enfermeiro'] },
]
const profileOptions = [
  { name: 'Analista', area: 'Dados' },
  { name: 'Cientista', area: 'Dados' },
  { name: 'Líder', area: 'Gestão' },
  { name: 'Enfermeiro', area: 'Saúde' },
  { name: 'Avulso', area: null },
]
const keys = list => list.map(c => c.key)

test('sem filtro devolve tudo, inclusive itens sem área ou perfil', () => {
  assert.deepEqual(keys(applyCatalogFilters(cards)), ['a', 'b', 'c', 'd', 'e', 'f'])
  assert.deepEqual(keys(applyCatalogFilters(cards, { areas: [], profiles: [] })), ['a', 'b', 'c', 'd', 'e', 'f'])
  assert.deepEqual(keys(applyCatalogFilters(cards, EMPTY_CATALOG_FILTERS)), ['a', 'b', 'c', 'd', 'e', 'f'])
})

test('filtra só por área, só por perfil e pelos dois', () => {
  assert.deepEqual(keys(applyCatalogFilters(cards, { areas: ['Dados'] })), ['a', 'b'])
  assert.deepEqual(keys(applyCatalogFilters(cards, { profiles: ['Líder'] })), ['b', 'c'])
  assert.deepEqual(keys(applyCatalogFilters(cards, { areas: ['Gestão'], profiles: ['Analista'] })), ['b'])
  assert.deepEqual(applyCatalogFilters(cards, { areas: ['Inexistente'] }), [])
})

test('duas áreas: entram os cartões de uma e de outra, e o de uma terceira não', () => {
  assert.deepEqual(keys(applyCatalogFilters(cards, { areas: ['Dados', 'Gestão'] })), ['a', 'b', 'c'])
  assert.deepEqual(keys(applyCatalogFilters(cards, { areas: ['Gestão', 'Saúde'] })), ['b', 'c', 'f'])
})

test('áreas e perfis combinados: qualquer uma das áreas "e" qualquer um dos perfis', () => {
  assert.deepEqual(keys(applyCatalogFilters(cards, { areas: ['Dados', 'Gestão'], profiles: ['Analista', 'Líder'] })), ['a', 'b', 'c'])
  assert.deepEqual(keys(applyCatalogFilters(cards, { areas: ['Dados', 'Saúde'], profiles: ['Líder', 'Enfermeiro'] })), ['b', 'f'])
  // A área casa, mas nenhum dos perfis: fica de fora.
  assert.deepEqual(keys(applyCatalogFilters(cards, { areas: ['Dados', 'Gestão'], profiles: ['Enfermeiro'] })), [])
})

test('cartão com várias áreas entra se tiver ao menos uma das marcadas, uma vez só', () => {
  assert.deepEqual(keys(applyCatalogFilters(cards, { areas: ['Gestão', 'Saúde'] })).filter(key => key === 'b'), ['b'])
  assert.deepEqual(keys(applyCatalogFilters([cards[1]], { areas: ['Dados', 'Gestão'] })), ['b'])
  assert.deepEqual(keys(applyCatalogFilters([cards[1]], { areas: ['Saúde'] })), [])
})

test('trilha filtra pela área única (`area`) e não pela lista de áreas dos cursos', () => {
  const tracks = [
    { key: 't1', area: 'Dados', areas: ['Dados', 'Gestão'], profiles: [] },
    { key: 't2', area: '', areas: ['Gestão'], profiles: [] },
  ]
  assert.deepEqual(keys(applyCatalogFilters(tracks, { areas: ['Dados'] })), ['t1'])
  assert.deepEqual(keys(applyCatalogFilters(tracks, { areas: ['Gestão'] })), ['t2'])
  assert.deepEqual(keys(applyCatalogFilters(tracks, { areas: ['Dados', 'Gestão'] })), ['t1', 't2'])
})

test('hasCatalogFilters: lista vazia não conta como filtro', () => {
  assert.equal(hasCatalogFilters({ areas: [], profiles: [] }), false)
  assert.equal(hasCatalogFilters(EMPTY_CATALOG_FILTERS), false)
  assert.equal(hasCatalogFilters(), false)
  assert.equal(hasCatalogFilters({ areas: ['Dados'], profiles: [] }), true)
  assert.equal(hasCatalogFilters({ areas: [], profiles: ['Líder'] }), true)
})

test('countByOption conta cada área e cada perfil e devolve os totais de "todos"', () => {
  const counts = countByOption(cards)
  assert.deepEqual(counts.areas, { Dados: 2, Gestão: 2, Saúde: 1 })
  assert.deepEqual(counts.profiles, { Analista: 2, Líder: 2, Enfermeiro: 1 })
  assert.equal(counts.allAreas, 6)
  assert.equal(counts.allProfiles, 6)
})

test('countByOption considera o outro filtro: perfil restringe as áreas e área restringe os perfis', () => {
  const byProfile = countByOption(cards, { profiles: ['Líder'] })
  assert.deepEqual(byProfile.areas, { Dados: 1, Gestão: 2 })
  assert.equal(byProfile.allAreas, 2)
  const byArea = countByOption(cards, { areas: ['Dados'] })
  assert.deepEqual(byArea.profiles, { Analista: 2, Líder: 1 })
  assert.equal(byArea.allProfiles, 2)
})

test('countByOption com vários nomes no outro filtro conta sobre a união', () => {
  const counts = countByOption(cards, { areas: ['Dados', 'Saúde'], profiles: ['Líder', 'Enfermeiro'] })
  // Perfis contados nos cartões de Dados ou Saúde (a, b, f).
  assert.deepEqual(counts.profiles, { Analista: 2, Líder: 1, Enfermeiro: 1 })
  assert.equal(counts.allProfiles, 3)
  // Áreas contadas nos cartões com Líder ou Enfermeiro (b, c, f).
  assert.deepEqual(counts.areas, { Dados: 1, Gestão: 2, Saúde: 1 })
  assert.equal(counts.allAreas, 3)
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

test('escolher um perfil troca o menu para ele só e marca a área dele; limpar o perfil mantém as áreas', () => {
  assert.deepEqual(chooseProfile({ areas: [], profiles: [] }, 'Líder', profileOptions), { areas: ['Gestão'], profiles: ['Líder'] })
  assert.deepEqual(chooseProfile({ areas: ['Dados'], profiles: [] }, 'Avulso', profileOptions), { areas: ['Dados'], profiles: ['Avulso'] })
  assert.deepEqual(chooseProfile({ areas: ['Gestão'], profiles: ['Líder'] }, '', profileOptions), { areas: ['Gestão'], profiles: [] })
})

test('com várias áreas marcadas, escolher um perfil não muda as áreas', () => {
  const several = { areas: ['Dados', 'Gestão'], profiles: ['Analista', 'Líder'] }
  assert.deepEqual(chooseProfile(several, 'Líder', profileOptions), { areas: ['Dados', 'Gestão'], profiles: ['Líder'] })
  assert.deepEqual(chooseProfile(several, '', profileOptions), { areas: ['Dados', 'Gestão'], profiles: [] })
})

test('escolher uma área troca o menu para ela só e mantém só os perfis dela', () => {
  assert.deepEqual(chooseArea({ areas: ['Gestão'], profiles: ['Líder'] }, 'Dados', profileOptions), { areas: ['Dados'], profiles: [] })
  assert.deepEqual(chooseArea({ areas: ['Gestão'], profiles: ['Líder'] }, 'Gestão', profileOptions), { areas: ['Gestão'], profiles: ['Líder'] })
  assert.deepEqual(chooseArea({ areas: ['Gestão'], profiles: ['Líder'] }, '', profileOptions), { areas: [], profiles: ['Líder'] })
  assert.deepEqual(chooseArea({ areas: [], profiles: [] }, 'Dados', profileOptions), { areas: ['Dados'], profiles: [] })
  const several = { areas: ['Dados', 'Gestão'], profiles: ['Analista', 'Cientista', 'Líder'] }
  assert.deepEqual(chooseArea(several, 'Dados', profileOptions), { areas: ['Dados'], profiles: ['Analista', 'Cientista'] })
  // Nenhum perfil da área escolhida: o menu Perfil volta para "Todos os perfis".
  assert.deepEqual(chooseArea(several, 'Saúde', profileOptions), { areas: ['Saúde'], profiles: [] })
})

test('escolher nos menus não altera o filtro recebido', () => {
  const current = { areas: ['Dados', 'Gestão'], profiles: ['Analista', 'Líder'] }
  chooseArea(current, 'Dados', profileOptions)
  chooseProfile(current, 'Líder', profileOptions)
  assert.deepEqual(current, { areas: ['Dados', 'Gestão'], profiles: ['Analista', 'Líder'] })
})

test('preferencesBody leva sempre as quatro chaves: listas inteiras, primeira área e o primeiro perfil dela', () => {
  const body = choice => preferencesBody(choice, profileOptions)
  assert.deepEqual(body({ areas: ['Dados', 'Gestão'], profiles: ['Analista', 'Líder'] }),
    { areas: ['Dados', 'Gestão'], profiles: ['Analista', 'Líder'], area: 'Dados', profile: 'Analista' })
  // O perfil único é o da primeira área, mesmo que outro venha antes na lista.
  assert.deepEqual(body({ areas: ['Gestão', 'Dados'], profiles: ['Analista', 'Líder'] }).profile, 'Líder')
  assert.deepEqual(body({ areas: ['Dados', 'Gestão'], profiles: ['Líder'] }),
    { areas: ['Dados', 'Gestão'], profiles: ['Líder'], area: 'Dados', profile: null })
  assert.deepEqual(body({ areas: ['Dados'], profiles: [] }), { areas: ['Dados'], profiles: [], area: 'Dados', profile: null })
  // Perfil sem área, sem área marcada: vai como o perfil único.
  assert.deepEqual(body({ areas: [], profiles: ['Avulso'] }), { areas: [], profiles: ['Avulso'], area: null, profile: 'Avulso' })
  const empty = { areas: [], profiles: [], area: null, profile: null }
  assert.deepEqual(body({ areas: [], profiles: [] }), empty)
  assert.deepEqual(preferencesBody(), empty)
  // `JSON.stringify` não pode engolir uma chave: a API antiga só lê `area` e `profile`, e a nova, as listas.
  assert.equal(JSON.stringify(preferencesBody({})), '{"areas":[],"profiles":[],"area":null,"profile":null}')
})

test('preferencesBody não devolve as listas de quem chamou', () => {
  const choice = { areas: ['Dados'], profiles: ['Analista'] }
  const body = preferencesBody(choice, profileOptions)
  assert.notEqual(body.areas, choice.areas)
  assert.notEqual(body.profiles, choice.profiles)
})

test('readPreferences: resposta nova traz só as listas', () => {
  assert.deepEqual(
    readPreferences({ areas: ['Dados', 'Gestão'], profiles: ['Analista', 'Líder'], area: 'Dados', profile: 'Analista' }),
    { areas: ['Dados', 'Gestão'], profiles: ['Analista', 'Líder'] })
  assert.deepEqual(readPreferences({ areas: ['Dados'], profiles: [], area: 'Dados', profile: null }), { areas: ['Dados'], profiles: [] })
  assert.deepEqual(readPreferences({ areas: [], profiles: [], area: null, profile: null }), { areas: [], profiles: [] })
})

test('readPreferences: resposta antiga (só area e profile) vira listas de um item', () => {
  assert.deepEqual(readPreferences({ area: 'Dados', profile: 'Analista' }), { areas: ['Dados'], profiles: ['Analista'] })
  assert.deepEqual(readPreferences({ area: 'Dados', profile: null }), { areas: ['Dados'], profiles: [] })
  assert.deepEqual(readPreferences({ area: null, profile: null }), { areas: [], profiles: [] })
})

test('readPreferences: corpo que não é preferência vira null', () => {
  for (const invalid of [null, undefined, [], {}, 'ok', { detail: 'erro' }, { area: 'Dados' }, { areas: ['Dados'] }, { areas: 'Dados', profiles: [] }]) {
    assert.equal(readPreferences(invalid), null, JSON.stringify(invalid))
  }
})

const catalogOptions = {
  areas: [{ name: 'Dados' }, { name: 'Gestão' }, { name: 'Saúde' }],
  profiles: profileOptions,
}

test('o que readPreferences devolve abre o catálogo com todas as áreas e perfis', () => {
  const saved = readPreferences({ areas: ['Dados', 'Gestão'], profiles: ['Analista', 'Líder'], area: 'Dados', profile: 'Analista' })
  assert.deepEqual(initialCatalogFilters(saved, catalogOptions), { areas: ['Dados', 'Gestão'], profiles: ['Analista', 'Líder'] })
  // Resposta da API antiga: uma área e um perfil, como antes.
  assert.deepEqual(initialCatalogFilters(readPreferences({ area: 'Dados', profile: 'Analista' }), catalogOptions),
    { areas: ['Dados'], profiles: ['Analista'] })
})

test('filtro inicial: só áreas, só perfis, vazia e sem preferência', () => {
  const initial = preference => initialCatalogFilters(preference, catalogOptions)
  assert.deepEqual(initial({ areas: ['Dados'], profiles: [] }), { areas: ['Dados'], profiles: [] })
  assert.deepEqual(initial({ areas: [], profiles: ['Líder'] }), { areas: [], profiles: ['Líder'] })
  assert.deepEqual(initial({ areas: [], profiles: [] }), { areas: [], profiles: [] })
  assert.deepEqual(initial(null), { areas: [], profiles: [] })
  assert.equal(hasCatalogFilters(initial(null)), false)
})

test('filtro inicial: nome que saiu do catálogo é ignorado sozinho, e sem opções nada é marcado', () => {
  const initial = preference => initialCatalogFilters(preference, catalogOptions)
  // A área removida não derruba a outra área nem os perfis válidos (nem o perfil que era dela).
  assert.deepEqual(initial({ areas: ['Turismo', 'Gestão'], profiles: ['Guia', 'Líder'] }), { areas: ['Gestão'], profiles: ['Líder'] })
  assert.deepEqual(initial({ areas: ['Turismo'], profiles: ['Líder'] }), { areas: [], profiles: ['Líder'] })
  assert.deepEqual(initial({ areas: ['Dados', 'Gestão'], profiles: ['Extinto', 'Analista'] }), { areas: ['Dados', 'Gestão'], profiles: ['Analista'] })
  assert.deepEqual(initial({ areas: ['Turismo'], profiles: ['Extinto'] }), { areas: [], profiles: [] })
  assert.deepEqual(initialCatalogFilters({ areas: ['Dados'], profiles: ['Analista'] }, { areas: [], profiles: [] }), { areas: [], profiles: [] })
})

const summaryOf = (filters, initial, shown = 2, total = 5) =>
  catalogFilterSummary({ filters, initial, shown, total, singular: 'curso', plural: 'cursos' })

test('linha abaixo dos filtros: o primeiro texto só vale enquanto o filtro é o da preferência', () => {
  const initial = { areas: ['Dados', 'Gestão'], profiles: ['Analista', 'Líder'] }
  assert.deepEqual(summaryOf({ areas: [...initial.areas], profiles: [...initial.profiles] }, initial),
    { note: PREFERENCE_NOTE, count: 'Mostrando 2 de 5 cursos.' })
  // A ordem dos nomes não importa.
  assert.equal(summaryOf({ areas: ['Gestão', 'Dados'], profiles: ['Líder', 'Analista'] }, initial).note, PREFERENCE_NOTE)
  assert.equal(PREFERENCE_NOTE, 'Vindo da sua preferência. Para mudar de vez, use a aba Conta.')
  // Depois de mexer num menu (escolha única), a nota some e a contagem fica.
  const changes = [
    chooseArea(initial, 'Dados', profileOptions),
    chooseProfile(initial, 'Líder', profileOptions),
    chooseArea(initial, '', profileOptions),
    chooseProfile(initial, '', profileOptions),
    { areas: ['Dados', 'Saúde'], profiles: ['Analista', 'Líder'] },
  ]
  for (const changed of changes) {
    assert.deepEqual(summaryOf(changed, initial), { note: '', count: 'Mostrando 2 de 5 cursos.' }, JSON.stringify(changed))
  }
  // Sem preferência, um filtro escolhido na hora só mostra a contagem.
  assert.equal(summaryOf({ areas: ['Dados'], profiles: [] }, EMPTY_CATALOG_FILTERS).note, '')
})

test('linha abaixo dos filtros: some sem filtro ou com a aba vazia; singular com um só cartão', () => {
  const none = { areas: [], profiles: [] }
  const dados = { areas: ['Dados'], profiles: [] }
  assert.equal(summaryOf(none, dados), null)
  assert.equal(summaryOf(none, none), null)
  assert.equal(summaryOf(dados, none, 0, 0), null)
  assert.equal(summaryOf(dados, none, 0, 5).count, 'Mostrando 0 de 5 cursos.')
  assert.equal(summaryOf(dados, none, 1, 1).count, 'Mostrando 1 de 1 curso.')
})

test('gatilho dos menus: o nome com uma marca, "2 áreas" e "2 perfis" com várias', () => {
  assert.equal(choiceLabel(['Dados', 'Gestão'], 'Área', 'áreas'), '2 áreas')
  assert.equal(choiceLabel(['Analista', 'Líder'], 'Perfil', 'perfis'), '2 perfis')
  assert.equal(choiceLabel(['Dados'], 'Área', 'áreas'), 'Dados')
  assert.equal(choiceLabel([], 'Perfil', 'perfis'), 'Perfil')
})

test('com o filtro inicial de várias áreas, a lista e as contagens seguem as regras de sempre', () => {
  const initial = initialCatalogFilters({ areas: ['Dados', 'Gestão'], profiles: ['Analista', 'Líder'] }, catalogOptions)
  assert.deepEqual(keys(applyCatalogFilters(cards, initial)), ['a', 'b', 'c'])
  const counts = countByOption(cards, initial)
  assert.equal(counts.allAreas, applyCatalogFilters(cards, { profiles: initial.profiles }).length)
  assert.equal(counts.allProfiles, applyCatalogFilters(cards, { areas: initial.areas }).length)
  assert.deepEqual(counts.areas, { Dados: 2, Gestão: 2 })
  assert.deepEqual(counts.profiles, { Analista: 2, Líder: 2 })
})
