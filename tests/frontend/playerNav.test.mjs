import test from 'node:test'
import assert from 'node:assert/strict'
import {
  IACLUBE_LOGO_SRC,
  PLAYER_HINT_STORAGE_KEY,
  buildPlayerNavItems,
  markPlayerHintSeen,
  playerLogoSrc,
  shouldShowPlayerHint,
} from '../../src/utils/playerNav.js'
import { buildEventTabs } from '../../src/utils/homeEvent.js'
import { IACLUBE_TABS } from '../../src/utils/homeCourses.js'

test('buildPlayerNavItems no IAClube lista Início, Cursos, Trilhas, Minha jornada e Conta', () => {
  for (const event of [null, undefined]) {
    const items = buildPlayerNavItems(event)
    assert.deepEqual(items.map(i => i.label), ['Início', 'Cursos', 'Trilhas', 'Minha jornada', 'Conta'])
    assert.deepEqual(items.map(i => i.key), ['inicio', 'todos-cursos', 'trilhas', 'meus-cursos', 'conta'])
  }
})

test('IACLUBE_TABS traz Trilhas e Minha jornada entre Cursos e Conta', () => {
  assert.deepEqual(IACLUBE_TABS.map(t => t.key), ['inicio', 'todos-cursos', 'trilhas', 'meus-cursos', 'conta'])
  assert.equal(IACLUBE_TABS.find(t => t.key === 'trilhas').label, 'Trilhas')
})

test('buildPlayerNavItems em evento usa item_name nos rótulos', () => {
  const items = buildPlayerNavItems({ item_name: 'Módulo' })
  assert.deepEqual(items.map(i => i.label), ['Início', 'Meus Módulos', 'Todos os Módulos', 'Conta'])
  assert.deepEqual(items.map(i => i.key), ['inicio', 'meus-cursos', 'todos-cursos', 'conta'])
  assert.deepEqual(
    buildPlayerNavItems({ item_name: null }).map(i => i.label),
    ['Início', 'Meus Cursos', 'Todos os Cursos', 'Conta']
  )
})

test('buildPlayerNavItems em evento não tem Trilhas, só o IAClube', () => {
  assert.ok(buildPlayerNavItems(null).some(i => i.key === 'trilhas'))
  assert.ok(!buildPlayerNavItems({ item_name: 'Curso' }).some(i => i.key === 'trilhas'))
  assert.ok(!buildEventTabs('Curso').some(i => i.key === 'trilhas'))
})

test('playerLogoSrc usa a logo do IAClube só sem evento e deixa evento sem logo vazio', () => {
  assert.equal(playerLogoSrc(null), IACLUBE_LOGO_SRC)
  assert.equal(IACLUBE_LOGO_SRC, '/logo-iaclube_menos.svg')
  assert.equal(playerLogoSrc({ logo_url: 'https://x.test/logo.png' }), 'https://x.test/logo.png')
  assert.equal(playerLogoSrc({ logo_url: null }), null)
  assert.equal(playerLogoSrc({ logo_url: '' }), null)
  assert.equal(playerLogoSrc({}), null)
})

/** localStorage mínimo em memória. */
function fakeStorage() {
  const data = new Map()
  return {
    data,
    getItem: key => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
  }
}

test('a dica do menu aparece na primeira abertura e não na segunda', () => {
  const storage = fakeStorage()
  assert.equal(PLAYER_HINT_STORAGE_KEY, 'lms_player_hint_seen')
  assert.equal(shouldShowPlayerHint(storage), true)
  markPlayerHintSeen(storage)
  assert.equal(shouldShowPlayerHint(storage), false)
  // Só o sinalizador é gravado: nenhum dado pessoal.
  assert.deepEqual([...storage.data.keys()], ['lms_player_hint_seen'])
})

test('a dica do menu não aparece sem armazenamento utilizável', () => {
  const broken = {
    getItem() { throw new Error('bloqueado') },
    setItem() { throw new Error('bloqueado') },
  }
  assert.equal(shouldShowPlayerHint(null), false)
  assert.equal(shouldShowPlayerHint(broken), false)
  assert.doesNotThrow(() => markPlayerHintSeen(broken))
  assert.doesNotThrow(() => markPlayerHintSeen(null))
})
