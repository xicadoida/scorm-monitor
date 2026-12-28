// Regra de tela dos comentários (utils/comments.js): cada critério do menu Filtrar, combinados e
// limpos; professor sem "Ocultos"; formulário novo, data e texto de recusa.
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  ABOUT_LABELS,
  EMPTY_COMMENT_FILTERS,
  NEW_COMMENT,
  apiErrorMessage,
  audienceOptions,
  commentAuthors,
  filterComments,
  formatCommentDate,
} from '../../src/utils/comments.js'

const comment = (id, visibility, about, author_name, hidden = false) =>
  ({ id, visibility, about, author_name, hidden })

const LIST = [
  comment(1, 'admin', 'curso', 'Bruna'),
  comment(2, 'public', 'essentials', 'Ana'),
  comment(3, 'public', 'hands_on', 'Bruna'),
  comment(4, 'public', 'curso', 'Ana', true),
  comment(5, 'admin', 'essentials', 'Ana', true),
]
const ids = filters => filterComments(LIST, { ...EMPTY_COMMENT_FILTERS, ...filters }).map(item => item.id)

test('quem vê: todos, só administradores, públicos e ocultos', () => {
  assert.deepEqual(ids({}), [1, 2, 3, 4, 5])
  assert.deepEqual(ids({ audience: 'admin' }), [1])
  assert.deepEqual(ids({ audience: 'public' }), [2, 3])
  assert.deepEqual(ids({ audience: 'hidden' }), [4, 5])
})

test('sobre: curso todo, Essentials e Hands On', () => {
  assert.deepEqual(Object.values(ABOUT_LABELS), ['Curso todo', 'Essentials', 'Hands On'])
  assert.deepEqual(ids({ about: 'curso' }), [1, 4])
  assert.deepEqual(ids({ about: 'essentials' }), [2, 5])
  assert.deepEqual(ids({ about: 'hands_on' }), [3])
})

test('autor, com os nomes sem repetir e em ordem', () => {
  assert.deepEqual(commentAuthors(LIST), ['Ana', 'Bruna'])
  assert.deepEqual(ids({ author: 'Bruna' }), [1, 3])
})

test('os três critérios somam; limpar devolve a lista inteira', () => {
  assert.deepEqual(ids({ audience: 'public', author: 'Ana' }), [2])
  assert.deepEqual(ids({ audience: 'public', about: 'hands_on', author: 'Bruna' }), [3])
  assert.deepEqual(ids({ audience: 'hidden', about: 'essentials', author: 'Bruna' }), [])
  assert.deepEqual(filterComments(LIST, EMPTY_COMMENT_FILTERS), LIST)
})

test('professor, que não recebe o campo hidden, filtra por quem vê', () => {
  const own = [{ id: 1, visibility: 'admin' }, { id: 2, visibility: 'public' }]
  const by = audience => filterComments(own, { ...EMPTY_COMMENT_FILTERS, audience }).map(item => item.id)
  assert.deepEqual(by('admin'), [1])
  assert.deepEqual(by('public'), [2])
})

test('só quem modera tem a opção Ocultos', () => {
  assert.deepEqual(audienceOptions(false).map(option => option.label), ['Só administradores', 'Públicos'])
  assert.deepEqual(audienceOptions(true).map(option => option.label), ['Só administradores', 'Públicos', 'Ocultos'])
})

test('comentário novo começa administrativo', () => {
  assert.deepEqual(NEW_COMMENT, { body: '', about: 'curso', visibility: 'admin' })
})

test('data sem fuso é lida como UTC', () => {
  assert.equal(formatCommentDate('2026-12-27T12:00:00'), formatCommentDate('2026-12-27T12:00:00Z'))
  assert.equal(formatCommentDate('2026-12-27T09:00:00-03:00'), formatCommentDate('2026-12-27T12:00:00Z'))
  assert.equal(formatCommentDate(''), '')
})

test('texto da recusa: message, detail, validação em português ou o padrão', () => {
  assert.equal(apiErrorMessage({ message: 'Curso arquivado.' }, 'x'), 'Curso arquivado.')
  assert.equal(apiErrorMessage({ detail: 'Só o autor.' }, 'x'), 'Só o autor.')
  assert.equal(apiErrorMessage({ detail: [{ msg: 'Value error, O texto não aceita HTML.' }] }, 'x'), 'O texto não aceita HTML.')
  assert.equal(apiErrorMessage({ detail: [{ msg: 'Field required' }] }, 'x'), 'x')
  assert.equal(apiErrorMessage(null, 'x'), 'x')
})
