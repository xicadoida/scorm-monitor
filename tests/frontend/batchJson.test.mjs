import test from 'node:test'
import assert from 'node:assert/strict'
import {
  courseTemplate, newStudentCode, readBatch, readCourseBatch, readStudentBatch, readTrackBatch, studentTemplate, trackTemplate,
} from '../../src/utils/batchJson.js'
import { courseFieldsRefusal, newCourseRefusal, pendingCourseBody } from '../../src/components/admin/courseRules.js'
import { trackForm, trackPayload, trackRefusal } from '../../src/components/admin/trackRules.js'

const events = [
  { id: 7, name: 'Evento Um', slug: 'um' },
  { id: 8, name: 'Lideranças', slug: 'lideres-2026' },
]
const students = [{ student_code: 'ALU1', email: 'ana@exemplo.invalid' }]
const read = data => readStudentBatch(typeof data === 'string' ? data : JSON.stringify(data), { events, students })
const davi = { name: 'Davi', email: 'davi@exemplo.invalid' }

test('objeto único vira um item, sem espaços nas pontas', () => {
  const { items, errors } = read({ name: ' Davi ', email: ' davi@exemplo.invalid ', event: 'um', code: 'D1' })
  assert.deepEqual(errors, [])
  assert.deepEqual(items, [{ form: { student_code: 'D1', name: 'Davi', email: 'davi@exemplo.invalid', events: [7] }, warnings: [] }])
})

test('lista vira um item por posição, na ordem, com evento por slug ou por nome', () => {
  const { items } = read([{ ...davi, event: 'liderancas' }, { name: 'Eva', email: 'eva@exemplo.invalid', event: 'LIDERES-2026' }, davi])
  assert.deepEqual(items.map(item => item.form.name), ['Davi', 'Eva', 'Davi'])
  assert.deepEqual(items.map(item => item.form.events), [[8], [8], []])
})

test('JSON inválido, lista vazia e item que não é objeto são recusados', () => {
  assert.match(read('name: Davi').errors[0], /não é um JSON válido/)
  assert.match(read([]).errors[0], /lista está vazia/)
  assert.match(read([davi, 'Eva']).errors[0], /^Item 2: precisa ser um objeto/)
  assert.deepEqual(read('name: Davi').items, [])
})

test('erro diz qual item e qual chave, e nenhum item entra', () => {
  const { items, errors } = read([davi, { email: 'sem-arroba', code: 10 }])
  assert.deepEqual(items, [])
  assert.deepEqual(errors, [
    'Item 2, chave "name": é obrigatória.',
    'Item 2, chave "email": "sem-arroba" não é um e-mail válido.',
    'Item 2, chave "code": precisa ser um texto entre aspas.',
  ])
})

test('chave desconhecida vira aviso no item e não impede a leitura', () => {
  const { items, errors } = read([davi, { ...davi, telefone: '1', constructor: 'x' }])
  assert.deepEqual(errors, [])
  assert.deepEqual(items[0].warnings, [])
  assert.deepEqual(items[1].warnings, [
    'Chave desconhecida "telefone": foi ignorada.',
    'Chave desconhecida "constructor": foi ignorada.',
  ])
})

test('evento inexistente é erro com item e chave', () => {
  assert.deepEqual(read([davi, { ...davi, event: 'nao-ha' }]).errors, [
    'Item 2, chave "event": o evento "nao-ha" não existe ou não está aberto para cadastro.',
  ])
})

test('sem code o sistema gera um código diferente para cada item', () => {
  const { items } = read([davi, { ...davi, code: null }, { ...davi, code: '  ' }])
  const codes = items.map(item => item.form.student_code)
  for (const code of codes) assert.match(code, /^aluno_[a-z0-9]{6}$/)
  assert.equal(new Set(codes).size, 3)
})

test('código gerado evita os já usados', () => {
  const original = Math.random
  const draws = [0.5, 0.25]
  Math.random = () => draws.shift()
  try {
    assert.equal(newStudentCode(['aluno_i00000']), 'aluno_900000')
  } finally {
    Math.random = original
  }
})

test('o modelo copiado é aceito pelo próprio leitor, com e sem evento', () => {
  for (const list of [events, [{ id: 9, name: 'Sem slug' }], []]) {
    const { items, errors } = readStudentBatch(studentTemplate(list), { events: list, students })
    assert.deepEqual(errors, [])
    assert.equal(items.length, 2)
    assert.deepEqual(items.flatMap(item => item.warnings), [])
    assert.deepEqual(items[0].form.events, list.length ? [list[0].id] : [])
  }
})

test('o leitor genérico aceita outro conjunto de chaves', () => {
  const { items } = readBatch('{"title":"Curso","x":1}', { title: { required: true } })
  assert.deepEqual(items, [{ values: { title: 'Curso' }, warnings: ['Chave desconhecida "x": foi ignorada.'] }])
})

const catalog = [
  { course_code: 'claude-chat', slug: 'claude-chat-essentials' },
  { course_code: 'curso-plataforma' },
]
const course = data => readCourseBatch(JSON.stringify(data), { events })
const track = data => readTrackBatch(JSON.stringify(data), { courses: catalog })

test('o modelo de curso é aceito pelo próprio leitor e pelo formulário, com e sem evento', () => {
  for (const list of [events, []]) {
    const { items, errors } = readCourseBatch(courseTemplate(list), { events: list })
    assert.deepEqual(errors, [])
    assert.deepEqual(items.flatMap(item => item.warnings), [])
    assert.equal(courseFieldsRefusal(items[0].form), '')
    assert.equal(newCourseRefusal(items[0].form), '')
    assert.equal(items[0].form.event_id, list.length ? list[0].id : '')
  }
})

test('o modelo de trilha é aceito pelo próprio leitor, com e sem cursos', () => {
  for (const list of [catalog, []]) {
    const { items, errors } = readTrackBatch(trackTemplate(list), { courses: list })
    assert.deepEqual(errors, [])
    assert.deepEqual(items.flatMap(item => item.warnings), [])
    assert.deepEqual(items[0].form.courses, list.map(item => item.course_code))
  }
})

test('curso nas chaves do catálogo vira o formulário e o corpo do envio', () => {
  const { items, errors } = course({
    slug: 'agentes', name: ' Agentes ', description: 'Longo', short_description: 'Curto', duration_minutes: 240,
    chapters: [{ number: 2, name: 'Prática', description: 'x' }, { number: 1, name: 'Preparação' }],
    tools: [{ name: 'LLMs', slug: null, status: 'unpaired' }], type: 'workshop', access: 'paid', event: 'um',
    publication: 'published', company: 'iaclube',
  })
  assert.deepEqual(errors, [])
  assert.deepEqual(items[0].warnings, [
    'Chave desconhecida "company": foi ignorada.',
    'Chave "publication" ignorada: todo item novo nasce pendente.',
  ])
  assert.deepEqual(pendingCourseBody(items[0].form, events), {
    slug: 'agentes', name: 'Agentes', description: 'Longo', short_description: 'Curto', duration_minutes: 240,
    chapters: [{ number: 1, name: 'Preparação' }, { number: 2, name: 'Prática' }],
    tools: [{ name: 'LLMs', slug: null }], type: 'workshop', access: 'paid', event: 'um',
    course_code: null, color_primary: '#152A47', passing_score: 80,
  })
})

test('a carga horária segue o arredondamento do importador', () => {
  const hours = minutes => course({ slug: 'a', name: 'A', duration_minutes: minutes }).items[0].form.duration_hours
  assert.deepEqual([10, 90, 150, 200, 240].map(hours), [1, 2, 2, 3, 4])
  assert.equal(pendingCourseBody(course({ slug: 'a', name: 'A' }).items[0].form, []).duration_minutes, null)
})

test('erro de curso diz o item e a chave, e nenhum item entra', () => {
  const { items, errors } = course([
    { slug: 'ok', name: 'Ok' },
    {
      slug: 'com espaço', duration_minutes: '240', chapters: [{ number: 1, name: 'A' }, { number: 1, name: 'B' }],
      tools: ['x'], type: 'y', access: 'z', event: 'nao-ha',
    },
  ])
  assert.deepEqual(items, [])
  assert.deepEqual(errors.map(error => error.split(':')[0]), [
    'slug', 'name', 'duration_minutes', 'chapters', 'tools', 'type', 'access', 'event',
  ].map(key => `Item 2, chave "${key}"`))
})

test('trilha troca slug por código e leva no envio o que o formulário não edita', () => {
  const { items, errors } = track({
    code: 'X1', name: 'Nova', summary: 'Resumo', description: 'Texto', theme: null, access: 'closed', event: null,
    publication: 'published', competencies: ['Fazer'], courses: ['claude-chat-essentials', 'curso-plataforma'],
    planned_courses: [],
  })
  assert.deepEqual(errors, [])
  assert.deepEqual(items[0].warnings, ['Chave "publication" ignorada: todo item novo nasce pendente.'])
  // Área e perfis não estão no arquivo: o formulário os pede antes de enviar.
  assert.match(trackRefusal(items[0].form, { initial: null }), /área/)
  const form = { ...items[0].form, area: 'area-1', profiles: ['perfil-1'] }
  assert.deepEqual(trackPayload(form, null), {
    code: 'X1', name: 'Nova', area: 'area-1', profiles: ['perfil-1'], course_relation: 'free', description: 'Texto',
    courses: ['claude-chat', 'curso-plataforma'], summary: 'Resumo', access: 'closed', competencies: ['Fazer'],
  })
  assert.ok(!('extra' in trackPayload(trackForm(null, []), null)))
})

test('erro de trilha diz o item e a chave', () => {
  const { errors } = track([{
    code: 'a b', name: 'N', event: 'um', competencies: 'x', courses: ['nao-ha'], planned_courses: [1],
  }])
  assert.deepEqual(errors.map(error => error.split(':')[0]), [
    'code', 'event', 'competencies', 'courses', 'planned_courses',
  ].map(key => `Item 1, chave "${key}"`))
  assert.match(errors[3], /o curso "nao-ha" não existe/)
})
