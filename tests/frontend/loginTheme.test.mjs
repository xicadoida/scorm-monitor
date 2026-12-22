import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  contrastRatio,
  discColors,
  LOGIN_BLACK,
  LOGIN_NAVY,
  LOGIN_WHITE,
  readableInk,
  safeLoginColor,
} from '../../src/utils/loginTheme.js'

const VERDE = '#63BF7F'
const LARANJA = '#FFA200'
const CIANO = '#00E1FF'

test('constantes da marca têm os valores fixos', () => {
  assert.equal(LOGIN_NAVY, '#152A47')
  assert.equal(LOGIN_WHITE, '#FFFFFF')
  assert.equal(LOGIN_BLACK, '#000000')
})

test('o módulo não importa React nem usa document/window', () => {
  const source = readFileSync(new URL('../../src/utils/loginTheme.js', import.meta.url), 'utf8')
  assert.doesNotMatch(source, /^\s*import\s/m)
  assert.doesNotMatch(source, /\b(document|window)\b/)
})

test('safeLoginColor expande #RGB e padroniza para #RRGGBB em maiúsculas', () => {
  assert.equal(safeLoginColor('#abc'), '#AABBCC')
  assert.equal(safeLoginColor('#63bf7f'), '#63BF7F')
  assert.equal(safeLoginColor('#63BF7F'), '#63BF7F')
})

test('safeLoginColor devolve o fallback para valor inválido', () => {
  for (const ruim of [null, undefined, '', 'verde', '#12', '#12345', '#GGGGGG', 123]) {
    assert.equal(safeLoginColor(ruim), LOGIN_NAVY)
    assert.equal(safeLoginColor(ruim, '#FF0000'), '#FF0000')
  }
})

test('contrastRatio bate com os valores de referência', () => {
  const navy = contrastRatio('#FFFFFF', '#152A47')
  assert.ok(navy > 14 && navy < 15, `branco/azul-escuro = ${navy}`)
  const verde = contrastRatio('#FFFFFF', VERDE)
  assert.ok(verde > 2.2 && verde < 2.4, `branco/verde = ${verde}`)
  assert.ok(Math.abs(contrastRatio(LOGIN_BLACK, VERDE) - 9.3) < 0.1)
  assert.ok(Math.abs(contrastRatio('#FFFFFF', LARANJA) - 2.0) < 0.1)
  assert.ok(Math.abs(contrastRatio(LOGIN_BLACK, LARANJA) - 10.4) < 0.1)
  assert.ok(Math.abs(contrastRatio('#FFFFFF', CIANO) - 1.6) < 0.1)
  assert.ok(Math.abs(contrastRatio(LOGIN_BLACK, CIANO) - 13.2) < 0.1)
  assert.ok(Math.abs(contrastRatio(LOGIN_BLACK, LOGIN_NAVY) - 1.5) < 0.1)
})

test('contrastRatio é simétrico e vale 21 entre preto e branco', () => {
  assert.equal(contrastRatio(LOGIN_WHITE, LOGIN_BLACK), 21)
  assert.equal(contrastRatio(LOGIN_BLACK, LOGIN_WHITE), 21)
  assert.equal(contrastRatio(VERDE, VERDE), 1)
})

test('readableInk escolhe branco no azul-escuro e azul-escuro nas cores claras da marca', () => {
  assert.equal(readableInk(LOGIN_NAVY), LOGIN_WHITE)
  for (const fundo of [VERDE, LARANJA, CIANO]) {
    assert.equal(readableInk(fundo), LOGIN_NAVY)
    assert.ok(contrastRatio(LOGIN_NAVY, fundo) >= 4.5)
  }
})

test('readableInk cai para preto quando branco e azul-escuro não chegam a 4,5', () => {
  const cinza = '#808080'
  assert.ok(contrastRatio(LOGIN_WHITE, cinza) < 4.5)
  assert.ok(contrastRatio(LOGIN_NAVY, cinza) < 4.5)
  assert.equal(readableInk(cinza), LOGIN_BLACK)
})

test('readableInk sempre devolve uma das três cores da marca com contraste legível', () => {
  for (const fundo of ['#000000', '#FFFFFF', '#FF0000', '#00FF00', '#0000FF', '#777777', '#999999']) {
    const tinta = readableInk(fundo)
    assert.ok([LOGIN_WHITE, LOGIN_NAVY, LOGIN_BLACK].includes(tinta))
    assert.ok(contrastRatio(tinta, fundo) >= 4.5, `${fundo} -> ${tinta}`)
  }
})

test('discColors usa disco branco em fundo escuro e preto em fundo claro', () => {
  assert.deepEqual(discColors(LOGIN_NAVY), { fill: LOGIN_WHITE, letter: LOGIN_BLACK })
  assert.deepEqual(discColors(VERDE), { fill: LOGIN_BLACK, letter: LOGIN_WHITE })
  assert.deepEqual(discColors(LARANJA), { fill: LOGIN_BLACK, letter: LOGIN_WHITE })
  assert.deepEqual(discColors(CIANO), { fill: LOGIN_BLACK, letter: LOGIN_WHITE })
})

test('discColors em fundo preto e branco', () => {
  assert.equal(discColors(LOGIN_BLACK).fill, LOGIN_WHITE)
  assert.equal(discColors(LOGIN_WHITE).fill, LOGIN_BLACK)
})
