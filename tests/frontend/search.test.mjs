import test from 'node:test'
import assert from 'node:assert/strict'
import { buildCourseCard, buildTrackCard } from '../../src/utils/catalogCards.js'
import { normalizeSearch, searchItems } from '../../src/utils/search.js'
import { filterJourney } from '../../src/utils/journey.js'

const titles = items => items.map(item => item.title ?? item.name)
const codes = items => items.map(item => item.code ?? item.course_code)

const TRACKS = [
  { id: 1, code: 'T1', name: 'Primeiros passos em IA' },
  { id: 4, code: 'T4', name: 'IA para gestores' },
  { id: 10, code: 'T10', name: 'Indústria 4.0 e dados' },
].map(buildTrackCard)

const COURSES = [
  { course_code: 'curso_001', title: 'Ética e privacidade com IA' },
  { course_code: 'curso_002', title: 'NotebookLM Essentials' },
  { course_code: 'curso_003', title: 'Introdução à Programação' },
  { course_code: 'GESTAO', title: 'Excel Avançado' },
].map(buildCourseCard)

test('t4, T4 e "T 4" acham a trilha T4 em primeiro lugar', () => {
  for (const query of ['t4', 'T4', 'T 4', '  t4  ']) {
    assert.equal(searchItems(TRACKS, query)[0].code, 'T4', query)
  }
  assert.deepEqual(codes(searchItems(TRACKS, 't4')), ['T4'])
})

test('palavras soltas em qualquer ordem e sem acento acham o curso', () => {
  for (const query of ['ia ética', 'IA ETICA', 'privacidade  ética', 'ética ia']) {
    assert.deepEqual(titles(searchItems(COURSES, query)), ['Ética e privacidade com IA'], query)
  }
  assert.deepEqual(searchItems(COURSES, 'ética excel'), [], 'todas as palavras precisam aparecer')
})

test('acento e maiúscula não atrapalham, na consulta e no título', () => {
  assert.deepEqual(titles(searchItems(COURSES, 'introducao')), ['Introdução à Programação'])
  assert.deepEqual(titles(searchItems(COURSES, 'AVANÇADO')), ['Excel Avançado'])
  assert.equal(normalizeSearch('  Ética   E\tIA '), 'etica e ia')
  assert.equal(normalizeSearch(undefined), '')
})

test('o código do curso conta como título, inteiro ou em parte', () => {
  assert.deepEqual(codes(searchItems(COURSES, 'CURSO_002')), ['curso_002'])
  assert.deepEqual(codes(searchItems(COURSES, 'curso_00')), ['curso_001', 'curso_002', 'curso_003'])
})

test('consulta vazia devolve tudo, na ordem recebida e em outra lista', () => {
  for (const query of ['', '   ', undefined]) {
    const result = searchItems(COURSES, query)
    assert.deepEqual(result, COURSES)
    assert.notEqual(result, COURSES)
  }
})

test('consulta sem resultado devolve lista vazia', () => {
  assert.deepEqual(searchItems(COURSES, 'zzz'), [])
  assert.deepEqual(searchItems([], 't4'), [])
})

test('relevância: código exato, nome que começa, nome que contém; no grupo vale a ordem recebida', () => {
  const items = [
    { title: 'Avançado em excel', code: 'a' },
    { title: 'Planilhas', code: 'excel2' },
    { title: 'Excel básico', code: 'b' },
    { title: 'Outro', code: 'EXCEL' },
    { title: 'Excel de novo', code: 'c' },
  ]
  assert.deepEqual(codes(searchItems(items, 'excel')), ['EXCEL', 'b', 'c', 'a', 'excel2'])
  assert.deepEqual(codes(items), ['a', 'excel2', 'b', 'EXCEL', 'c'], 'a lista recebida não muda')
})

test('item sem código ou sem nome é tolerado', () => {
  assert.deepEqual(searchItems([{ title: 'Só nome' }, { code: 'X1' }, {}], 'x1'), [{ code: 'X1' }])
})

const JOURNEY_TRACKS = [
  { code: 'T1', name: 'Primeiros passos', progress: 0, courses: [{ course_code: 'C9' }] },
  { code: 'T4', name: 'IA para gestores', progress: 50, courses: [{ course_code: 'C2' }, { course_code: 'C3' }] },
]
const JOURNEY_COURSES = [
  { course_code: 'C1', title: 'Guia do t4 na prática', progress: 0 },
  { course_code: 'C2', title: 'Deep Research', progress: 100 },
  { course_code: 'C3', title: 'Prompts eficazes', progress: 0 },
  { course_code: 'C9', title: 'Fundamentos', progress: 0 },
]
const all = [...JOURNEY_TRACKS, ...JOURNEY_COURSES]

test('jornada, aba Tudo: T4 devolve a trilha, os cursos dela e depois os demais acertos', () => {
  for (const query of ['T4', 't4', 't 4']) {
    assert.deepEqual(
      titles(filterJourney(all, { query, tracks: JOURNEY_TRACKS })).slice(0, 3),
      ['IA para gestores', 'Deep Research', 'Prompts eficazes'], query)
  }
  assert.deepEqual(titles(filterJourney(all, { query: 'T4', tracks: JOURNEY_TRACKS })),
    ['IA para gestores', 'Deep Research', 'Prompts eficazes', 'Guia do t4 na prática'])
  assert.deepEqual(titles(filterJourney(JOURNEY_COURSES, { query: 'T4', tracks: JOURNEY_TRACKS })),
    ['Deep Research', 'Prompts eficazes', 'Guia do t4 na prática'])
})

test('jornada: só o código inteiro da trilha traz os cursos dela', () => {
  assert.deepEqual(titles(filterJourney(JOURNEY_COURSES, { query: 't', tracks: JOURNEY_TRACKS })),
    titles(filterJourney(JOURNEY_COURSES, { query: 't' })))
  assert.deepEqual(filterJourney(JOURNEY_COURSES, { query: 'gestores', tracks: JOURNEY_TRACKS }), [])
})

test('jornada: a situação continua valendo sobre os cursos trazidos pela trilha', () => {
  assert.deepEqual(titles(filterJourney(JOURNEY_COURSES, { status: 'con', query: 'T4', tracks: JOURNEY_TRACKS })),
    ['Deep Research'])
})

test('jornada, abas Trilhas e Cursos: só o tipo da aba, sem olhar os cursos da trilha', () => {
  assert.deepEqual(titles(filterJourney(JOURNEY_TRACKS, { query: 'T4' })), ['IA para gestores'])
  assert.deepEqual(titles(filterJourney(JOURNEY_COURSES, { query: 'T4' })), ['Guia do t4 na prática'])
  assert.deepEqual(titles(filterJourney(JOURNEY_COURSES, { query: 'c3' })), ['Prompts eficazes'])
})
