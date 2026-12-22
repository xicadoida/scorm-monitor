import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import { breakTitle } from '../../src/utils/titleBreak.js'

const PROTOTYPE = new URL('../../_plan/Implementacao/Bloco_05/modelos/catalogo.html', import.meta.url)
const hasPrototype = fs.existsSync(PROTOTYPE)

/** Verdade para as duas propriedades gerais: nenhuma palavra perdida e nenhuma linha acima do limite. */
function assertValid(title, lines, limit) {
  assert.equal(lines.join(' '), title.split(/\s+/).filter(Boolean).join(' '), `perdeu palavras: ${title}`)
  for (const line of lines) {
    assert.ok(line.length <= limit || !line.includes(' '), `linha acima de ${limit}: "${line}" em "${title}"`)
  }
}

test('título curto fica em uma linha', () => {
  assert.deepEqual(breakTitle('Claude Chat - Essentials'), ['Claude Chat - Essentials'])
})

test('título com exatamente 25 caracteres cabe em uma linha', () => {
  const title = 'abcdefghij abcdefghij abc'
  assert.equal(title.length, 25)
  assert.deepEqual(breakTitle(title), [title])
})

test('título com 26 caracteres manda a palavra final para a linha de baixo', () => {
  const title = 'abcdefghij abcdefghij abcd'
  assert.equal(title.length, 26)
  const lines = breakTitle(title)
  assert.equal(lines.length, 2)
  assert.ok(lines[1].endsWith('abcd'))
  assertValid(title, lines, 25)
})

test('o espaço onde a linha quebra conta no limite', () => {
  const sameLimit = { baseLimit: 25, maxLimit: 25 }
  // 12 + 1 + 12 = 25: cabe só quando é a última linha (sem espaço no fim).
  assert.deepEqual(breakTitle('aaaaaaaaaaaa bbbbbbbbbbbb', sameLimit), ['aaaaaaaaaaaa bbbbbbbbbbbb'])
  assert.deepEqual(breakTitle('aaaaaaaaaaaa bbbbbbbbbbbb c', sameLimit), ['aaaaaaaaaaaa', 'bbbbbbbbbbbb c'])
})

test('fecha em 2 linhas deixando a linha crescer até 35 quando 25 dá 3', () => {
  const title = 'Dados, evidências e análise de impacto regulatório'
  assert.equal(breakTitle(title, { baseLimit: 25, maxLimit: 25 }).length, 3)
  const lines = breakTitle(title)
  assert.deepEqual(lines, ['Dados, evidências e análise', 'de impacto regulatório'])
  assertValid(title, lines, 35)
})

test('só fecha em 3 linhas com limite até 35', () => {
  const title = Array(6).fill('abcdefghijkl').join(' ')
  assert.ok(breakTitle(title, { baseLimit: 25, maxLimit: 25 }).length > 3)
  const lines = breakTitle(title)
  assert.equal(lines.length, 3)
  assertValid(title, lines, 35)
})

test('quando nada cabe fica com a quebra de 25', () => {
  const title = Array(5).fill('abcdefghijklmnopqrst').join(' ')
  const lines = breakTitle(title)
  assert.deepEqual(lines, Array(5).fill('abcdefghijklmnopqrst'))
  assert.deepEqual(lines, breakTitle(title, { baseLimit: 25, maxLimit: 25 }))
})

test('balanceia as linhas em vez de deixar palavra solta no fim', () => {
  const title = 'Vibe Coding: do zero ao app'
  const lines = breakTitle(title)
  assert.equal(lines.length, 2)
  assert.ok(Math.abs(lines[0].length - lines[1].length) <= 8, `linhas desiguais: ${JSON.stringify(lines)}`)
  assertValid(title, lines, 25)
  // Quebra gulosa deixaria "app" sozinha: "Vibe Coding: do zero ao" / "app".
  assert.notDeepEqual(lines, ['Vibe Coding: do zero ao', 'app'])
})

test('palavra maior que o limite fica sozinha na linha, sem hífen', () => {
  const huge = 'x'.repeat(40)
  const lines = breakTitle(`${huge} curto`)
  assert.deepEqual(lines, [huge, 'curto'])
})

test('entrada vazia, só espaços ou não texto devolve lista vazia', () => {
  assert.deepEqual(breakTitle(''), [])
  assert.deepEqual(breakTitle('   \t '), [])
  assert.deepEqual(breakTitle(null), [])
  assert.deepEqual(breakTitle(undefined), [])
  assert.deepEqual(breakTitle(42), [])
  assert.deepEqual(breakTitle({}), [])
})

test('espaços repetidos viram um só e acentos contam como um caractere', () => {
  assert.deepEqual(breakTitle('  Curso   de    IA  '), ['Curso de IA'])
  const title = 'Ação ética é útil à gestão pública'
  assertValid(title, breakTitle(title), 25)
})

test('limites personalizados são respeitados', () => {
  const title = 'um dois tres quatro cinco seis sete oito'
  const lines = breakTitle(title, { baseLimit: 10, maxLimit: 10 })
  assertValid(title, lines, 10)
})

/** Títulos de curso e de trilha do protótipo (DADOS do catalogo.html). */
function prototypeData() {
  const html = fs.readFileSync(PROTOTYPE, 'utf8')
  const dados = JSON.parse(html.match(/var DADOS = (\{.*\});/)[1])
  const start = html.indexOf('function quebra(t) {')
  const end = html.indexOf('function cardTrilhaN2')
  const sandbox = {}
  vm.runInNewContext(`${html.slice(start, end)}; this.quebra = quebra`, sandbox)
  const titles = [...dados.cursos.map((c) => c[1]), ...dados.trilhas.map((t) => t[1])]
  return { titles, quebra: sandbox.quebra, courses: dados.cursos.length }
}

test('todos os títulos do protótipo: sem perder palavras, dentro do limite e sem mais linhas que a quebra de 25', { skip: !hasPrototype && 'protótipo ausente' }, () => {
  const { titles, courses } = prototypeData()
  assert.equal(courses, 80)
  assert.ok(titles.length > 80)
  for (const title of titles) {
    const lines = breakTitle(title)
    const simple = breakTitle(title, { baseLimit: 25, maxLimit: 25 })
    assertValid(title, lines, 35)
    assert.ok(lines.length <= simple.length, `mais linhas que a quebra de 25: ${title}`)
  }
})

test('breakTitle dá o mesmo resultado que quebra() do protótipo para todos os títulos', { skip: !hasPrototype && 'protótipo ausente' }, () => {
  const { titles, quebra } = prototypeData()
  for (const title of titles) {
    assert.deepEqual(breakTitle(title), quebra(title).split('<br>'), title)
  }
})
