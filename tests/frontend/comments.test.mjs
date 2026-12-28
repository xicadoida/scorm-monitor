// Regra de tela dos comentários (utils/comments.js): cada critério do menu Filtrar, combinados e
// limpos; professor sem "Ocultos"; formulário novo, data e texto de recusa. E as regras do pop-up do
// curso: juntar as duas versões, quem vê o balão, contagem das opções e onde o professor grava.
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  ABOUT_LABELS,
  EMPTY_COMMENT_FILTERS,
  NEW_COMMENT,
  apiErrorMessage,
  audienceOptions,
  commentAuthors,
  countFilterOption,
  filterComments,
  formatCommentDate,
  mergeCourseComments,
  showsCommentBubble,
  writeAboutOptions,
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

// Respostas de `GET /courses/{código}/comments` para cada papel, como o backend as monta.
const answer = (course_code, access, comments) => ({ course_code, data: comments && { can_write: false, can_moderate: false, ...access, comments } })
const item = (id, created_at, extra = {}) => ({ id, created_at, updated_at: created_at, author_name: 'Ana', about: 'curso', body: 'Texto', is_mine: false, ...extra })
const student = comments => mergeCourseComments([answer('C1', {}, comments)])
const teacher = comments => mergeCourseComments([answer('C1', { can_write: true }, comments)])
const admin = comments => mergeCourseComments([answer('C1', { can_moderate: true }, comments)])

test('balão do aluno: só com comentário público, e com o número deles', () => {
  // A API já entrega ao aluno só os públicos: lista vazia é "sem comentário público".
  assert.equal(showsCommentBubble(student([])), false)
  const merged = student([item(1, '2026-12-27T10:00:00'), item(2, '2026-12-27T11:00:00')])
  assert.equal(showsCommentBubble(merged), true)
  assert.equal(merged.comments.length, 2)
  assert.deepEqual([merged.writableCodes, merged.moderatedCodes], [[], []])
})

test('balão do professor e do administrador: aparece mesmo sem comentário, e eles têm o menu Filtrar', () => {
  for (const merged of [teacher([]), admin([])]) {
    assert.equal(showsCommentBubble(merged), true)
    // O menu Filtrar aparece para quem escreve ou modera.
    assert.equal(merged.writableCodes.length + merged.moderatedCodes.length, 1)
  }
  assert.deepEqual(teacher([]).writableCodes, ['C1'])
  assert.deepEqual(admin([]).moderatedCodes, ['C1'])
})

test('balão: não aparece enquanto carrega, com 403 ou com falha de rede', () => {
  assert.equal(showsCommentBubble(null), false)
  const denied = mergeCourseComments([answer('C1', {}, null), answer('C2', {}, null)])
  assert.equal(denied.loaded, false)
  assert.equal(showsCommentBubble(denied), false)
})

test('par: junta as duas versões por data, do mais novo ao mais antigo, e soma a contagem', () => {
  const merged = mergeCourseComments([
    answer('E1', { can_write: true }, [item(3, '2026-12-27T12:00:00'), item(1, '2026-12-25T09:00:00')]),
    answer('H1', { can_moderate: true }, [item(4, '2026-12-27T12:00:00'), item(2, '2026-12-26T09:00:00Z')]),
  ])
  // Mesma data: o de maior id primeiro. Data com e sem fuso no texto são comparáveis.
  assert.deepEqual(merged.comments.map(comment => [comment.id, comment.course_code]), [[4, 'H1'], [3, 'E1'], [2, 'H1'], [1, 'E1']])
  assert.deepEqual([merged.writableCodes, merged.moderatedCodes], [['E1'], ['H1']])
})

test('par: versão que responde 403 é ignorada; a outra segue valendo', () => {
  const merged = mergeCourseComments([answer('E1', {}, null), answer('H1', {}, [item(1, '2026-12-27T10:00:00')])])
  assert.equal(showsCommentBubble(merged), true)
  assert.deepEqual(merged.comments.map(comment => comment.course_code), ['H1'])
})

test('contagem das opções do menu: aplica os outros critérios e ignora o próprio', () => {
  const filters = { ...EMPTY_COMMENT_FILTERS, audience: 'public', author: 'Ana' }
  // Entre os públicos: 2 de qualquer autor, 1 da Ana, 1 da Bruna.
  assert.equal(countFilterOption(LIST, filters, 'author', ''), 2)
  assert.equal(countFilterOption(LIST, filters, 'author', 'Ana'), 1)
  assert.equal(countFilterOption(LIST, filters, 'author', 'Bruna'), 1)
  // Entre os da Ana: 3 ao todo, 2 ocultos, 1 público.
  assert.equal(countFilterOption(LIST, filters, 'audience', ''), 3)
  assert.equal(countFilterOption(LIST, filters, 'audience', 'hidden'), 2)
  assert.equal(countFilterOption(LIST, filters, 'about', 'hands_on'), 0)
})

test('onde o professor grava: "Curso todo" na primeira versão em que escreve, cada versão no seu curso', () => {
  const pair = [{ course_code: 'E1', pair_role: 'essentials' }, { course_code: 'H1', pair_role: 'hands_on' }]
  assert.deepEqual(writeAboutOptions(pair, ['E1', 'H1']), [
    { about: 'curso', course_code: 'E1' },
    { about: 'essentials', course_code: 'E1' },
    { about: 'hands_on', course_code: 'H1' },
  ])
  // Só escreve na Hands On: "Essentials" não é oferecido e "Curso todo" vai para ela.
  assert.deepEqual(writeAboutOptions(pair, ['H1']), [
    { about: 'curso', course_code: 'H1' },
    { about: 'hands_on', course_code: 'H1' },
  ])
  // Curso sem par: um código só, sem versão a escolher.
  assert.deepEqual(writeAboutOptions([{ course_code: 'C1', pair_role: null }], ['C1']), [{ about: 'curso', course_code: 'C1' }])
  assert.deepEqual(writeAboutOptions(pair, []), [])
  // Toda opção tem rótulo.
  for (const option of writeAboutOptions(pair, ['E1', 'H1'])) assert.ok(ABOUT_LABELS[option.about])
})
