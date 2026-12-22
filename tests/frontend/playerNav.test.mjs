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

test('buildPlayerNavItems no IAClube lista Início, Meus Cursos, Cursos e Conta', () => {
  for (const event of [null, undefined]) {
    const items = buildPlayerNavItems(event)
    assert.deepEqual(items.map(i => i.label), ['Início', 'Meus Cursos', 'Cursos', 'Conta'])
    assert.deepEqual(items.map(i => i.key), ['inicio', 'meus-cursos', 'todos-cursos', 'conta'])
  }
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

test('buildPlayerNavItems usa as mesmas chaves nos dois ambientes', () => {
  assert.deepEqual(
    buildPlayerNavItems(null).map(i => i.key),
    buildPlayerNavItems({ item_name: 'Curso' }).map(i => i.key)
  )
})

test('playerLogoSrc usa a logo do IAClube só sem evento e deixa evento sem logo vazio', () => {
  assert.equal(playerLogoSrc(null), IACLUBE_LOGO_SRC)
  assert.equal(IACLUBE_LOGO_SRC, '/logo-iaclube.png')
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
