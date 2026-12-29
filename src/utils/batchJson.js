// Leitura do JSON colado no `Adicionar em lote` do modo admin. Não envia nada, não toca em React
// nem no DOM, e não decide se o item já existe na plataforma (isso é conferido no envio).
import { normalizeSearch } from './search.js'

const EMAIL = /^[^\s@]+@[^\s@]+$/

/**
 * Lê um objeto ou uma lista de objetos. Qualquer erro descarta a leitura inteira; chave que não
 * está em `fields` só gera aviso.
 *
 * @param {string} text JSON colado
 * @param {Record<string, {required?: boolean, json?: boolean, ignored?: string,
 *   read?: (value: any) => unknown}>} fields chaves aceitas. São de texto: `read` recebe o texto
 *   sem espaços nas pontas e devolve o valor final, ou lança `Error` com o motivo da recusa. Com
 *   `json`, a chave aceita qualquer tipo e `read` é obrigatório e recebe o valor como veio. Chave
 *   com `ignored` não é lida e gera um aviso com esse motivo
 * @returns {{items: Array<{values: object, warnings: string[]}>, errors: string[]}} com erros,
 *   `items` vem vazio; em `values`, chave ausente, nula ou vazia não aparece
 */
export function readBatch(text, fields) {
  const fail = message => ({ items: [], errors: [message] })
  let data
  try {
    data = JSON.parse(text)
  } catch (error) {
    return fail(`O texto não é um JSON válido (${error.message}).`)
  }
  const list = Array.isArray(data) ? data : [data]
  if (list.length === 0) return fail('A lista está vazia.')

  const errors = []
  const items = list.map((raw, index) => {
    const values = {}
    const warnings = []
    const refuse = (key, reason) => errors.push(`Item ${index + 1}, chave "${key}": ${reason}`)
    if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
      errors.push(`Item ${index + 1}: precisa ser um objeto, como { "chave": "valor" }.`)
      return { values, warnings }
    }
    for (const key of Object.keys(raw)) {
      if (!Object.hasOwn(fields, key)) warnings.push(`Chave desconhecida "${key}": foi ignorada.`)
    }
    for (const [key, field] of Object.entries(fields)) {
      const value = Object.hasOwn(raw, key) ? raw[key] : null
      if (field.ignored) {
        if (Object.hasOwn(raw, key)) warnings.push(`Chave "${key}" ignorada: ${field.ignored}`)
        continue
      }
      if (!field.json && value !== null && typeof value !== 'string') {
        refuse(key, 'precisa ser um texto entre aspas.')
        continue
      }
      const trimmed = typeof value === 'string' ? value.trim() : value ?? ''
      if (trimmed === '') {
        if (field.required) refuse(key, 'é obrigatória.')
        continue
      }
      try {
        values[key] = field.read ? field.read(trimmed) : trimmed
      } catch (error) {
        refuse(key, error.message)
      }
    }
    return { values, warnings }
  })

  return errors.length ? { items: [], errors } : { items, errors }
}

/** Código `aluno_xxxxxx` fora de `taken`; a API ainda recusa o repetido. */
export function newStudentCode(taken) {
  const used = new Set(taken)
  let code
  do code = `aluno_${Math.random().toString(36).slice(2, 8).padEnd(6, '0')}`
  while (used.has(code))
  return code
}

/** Acha o evento pelo slug ou, na falta, pelo nome, sem diferenciar maiúsculas nem acentos. */
function findEvent(events, text) {
  const wanted = normalizeSearch(text)
  const found = events.find(event => normalizeSearch(event.slug) === wanted)
    || events.find(event => normalizeSearch(event.name) === wanted)
  if (!found) throw new Error(`o evento "${text}" não existe ou não está aberto para cadastro.`)
  return found.id
}

/**
 * Lê alunos nas chaves `name`, `email`, `event` (slug ou nome, opcional) e `code` (opcional).
 *
 * @param {string} text JSON colado
 * @param {{events: Array<{id: number, name: string, slug?: string}>,
 *   students: Array<{student_code: string}>}} context `events` são os que aceitam vínculo;
 *   `students`, as contas já cadastradas, para o código gerado não repetir
 * @returns {{items: Array<{form: {student_code: string, name: string, email: string,
 *   events: number[]}, warnings: string[]}>, errors: string[]}} `form` no formato da janela
 *   `Novo aluno`
 */
export function readStudentBatch(text, { events, students }) {
  const { items, errors } = readBatch(text, {
    name: { required: true },
    email: {
      required: true,
      read: value => {
        if (!EMAIL.test(value)) throw new Error(`"${value}" não é um e-mail válido.`)
        return value
      },
    },
    event: { read: value => findEvent(events, value) },
    code: {},
  })
  const taken = [...students.map(student => student.student_code), ...items.map(item => item.values.code)]

  return {
    errors,
    items: items.map(({ values, warnings }) => {
      const code = values.code || newStudentCode(taken)
      taken.push(code)
      return {
        form: { student_code: code, name: values.name, email: values.email, events: values.event === undefined ? [] : [values.event] },
        warnings,
      }
    }),
  }
}

/**
 * JSON de exemplo do botão `Copiar modelo`, aceito por `readStudentBatch` com os mesmos eventos.
 *
 * @param {Array<{name: string, slug?: string}>} events sem nenhum, o exemplo sai sem `event`
 * @returns {string}
 */
export function studentTemplate(events) {
  const event = events[0] && (events[0].slug || events[0].name)
  return JSON.stringify([
    { name: 'Maria Exemplo', email: 'maria@exemplo.com', ...(event && { event }), code: 'aluno_exemplo' },
    { name: 'João Exemplo', email: 'joao@exemplo.com' },
  ], null, 2)
}

const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value)
const filled = value => typeof value === 'string' && value.trim() !== ''

/** Leitor de texto com tamanho máximo. */
const upTo = size => value => {
  if (value.length > size) throw new Error(`passa de ${size} caracteres.`)
  return value
}

const oneOf = options => value => {
  if (!options.includes(value)) throw new Error(`use ${options.map(option => `"${option}"`).join(', ')}.`)
  return value
}

const matching = (pattern, reason) => value => {
  if (!pattern.test(value)) throw new Error(reason)
  return value
}

/** Lista de textos, sem espaços nas pontas; com `unique`, sem repetição. */
const textList = ({ unique = false } = {}) => value => {
  if (!Array.isArray(value) || !value.every(filled)) throw new Error('precisa ser uma lista de textos.')
  const list = value.map(item => item.trim())
  if (unique && new Set(list).size !== list.length) throw new Error('tem item repetido.')
  return list
}

/** `chapters` do catálogo para os nomes na ordem de `number`. */
function chapterNames(value) {
  if (!Array.isArray(value)) throw new Error('precisa ser uma lista de capítulos.')
  const numbers = new Set()
  for (const chapter of value) {
    if (!isObject(chapter) || !Number.isInteger(chapter.number) || chapter.number < 1 || !filled(chapter.name)) {
      throw new Error('cada capítulo precisa de "number" (inteiro a partir de 1) e "name".')
    }
    if (numbers.has(chapter.number)) throw new Error(`o número ${chapter.number} se repete.`)
    numbers.add(chapter.number)
  }
  return [...value].sort((a, b) => a.number - b.number).map(chapter => chapter.name.trim())
}

/** `tools` do catálogo, só com `name` e `slug`. */
function namedTools(value) {
  const valid = tool => isObject(tool) && filled(tool.name) && tool.name.trim().length <= 100
    && (tool.slug === undefined || tool.slug === null || (typeof tool.slug === 'string' && tool.slug.length <= 100))
  if (!Array.isArray(value) || !value.every(valid)) {
    throw new Error('cada ferramenta precisa de "name" (até 100 caracteres) e, se houver, "slug" em texto.')
  }
  return value.map(tool => ({ name: tool.name.trim(), slug: tool.slug?.trim() || null }))
}

/**
 * Minutos em horas inteiras com a mesma conta do importador (mais próximo, empate no par, mínimo
 * 1), para o formulário mostrar o que será gravado.
 */
function wholeHours(minutes) {
  if (!Number.isInteger(minutes) || minutes < 1) throw new Error('precisa ser um número inteiro de minutos, maior que zero.')
  const hours = minutes / 60
  const rounded = Math.round(hours)
  return Math.max(1, rounded - hours === 0.5 && rounded % 2 ? rounded - 1 : rounded)
}

const SLUG = /^[A-Za-z0-9_-]{1,100}$/
const ACCESS = ['open', 'closed', 'paid']
const NEW_ITEM_PENDING = { ignored: 'todo item novo nasce pendente.' }

/**
 * Lê cursos nas chaves de `courses_merge.json`.
 *
 * @param {string} text JSON colado
 * @param {{events: Array<{id: number, name: string, slug?: string}>}} context eventos que o curso
 *   pode receber
 * @returns {{items: Array<{form: object, warnings: string[]}>, errors: string[]}} `form` no formato
 *   da janela `Novo curso`; o que o formulário não edita vai em `form.catalog` (`slug`,
 *   `description`, `type`, `access` e `tools`)
 */
export function readCourseBatch(text, { events }) {
  const { items, errors } = readBatch(text, {
    slug: { required: true, read: matching(SLUG, 'use até 100 letras, números, _ ou -.') },
    name: { required: true, read: upTo(255) },
    description: {},
    short_description: { read: upTo(500) },
    duration_minutes: { json: true, read: wholeHours },
    chapters: { json: true, read: chapterNames },
    tools: { json: true, read: namedTools },
    type: { read: oneOf(['theoretical', 'workshop']) },
    access: { read: oneOf(ACCESS) },
    event: { read: value => findEvent(events, value) },
    publication: NEW_ITEM_PENDING,
  })

  return {
    errors,
    items: items.map(({ values, warnings }) => ({
      warnings,
      form: {
        title: values.name,
        // Vazio: a API gera o código do nome.
        course_code: '',
        file: null,
        event_id: values.event ?? '',
        color_primary: '#152A47',
        passing_score: 80,
        tool: '',
        duration_hours: values.duration_minutes ?? '',
        short_description: values.short_description ?? '',
        chapters: values.chapters ?? [],
        tracks: [],
        catalog: {
          slug: values.slug,
          description: values.description ?? '',
          type: values.type ?? null,
          access: values.access ?? 'open',
          tools: values.tools ?? [],
        },
      },
    })),
  }
}

/** JSON de exemplo de curso, aceito por `readCourseBatch` com os mesmos eventos. */
export function courseTemplate(events) {
  const event = events[0] && (events[0].slug || events[0].name)
  return JSON.stringify([{
    slug: 'curso-exemplo-essentials',
    name: 'Curso de exemplo - Essentials',
    description: 'Parágrafo sobre o curso.',
    short_description: 'Frase curta sobre o curso.',
    duration_minutes: 240,
    chapters: [{ number: 1, name: 'Preparação' }, { number: 2, name: 'Prática' }],
    tools: [{ name: 'ChatGPT' }],
    type: 'theoretical',
    access: 'open',
    event: event || null,
  }], null, 2)
}

/**
 * Lê trilhas nas chaves de `trails.json`.
 *
 * @param {string} text JSON colado
 * @param {{courses: Array<{course_code: string, slug?: string}>}} context cursos que a API aceita
 *   numa trilha
 * @returns {{items: Array<{form: object, warnings: string[]}>, errors: string[]}} `form` no formato
 *   da janela `Nova trilha`, sem área nem perfis (o arquivo não os tem); o que o formulário não
 *   edita vai em `form.extra`
 */
export function readTrackBatch(text, { courses }) {
  const codes = new Map(courses.map(course => [course.slug || course.course_code, course.course_code]))
  const { items, errors } = readBatch(text, {
    code: { required: true, read: matching(SLUG, 'use até 100 letras, números, _ ou -.') },
    name: { required: true, read: upTo(255) },
    summary: { read: upTo(500) },
    description: {},
    theme: { read: upTo(255) },
    access: { read: oneOf(ACCESS) },
    event: { read: () => { throw new Error('trilhas existem só no IAClube; deixe null.') } },
    competencies: { json: true, read: textList() },
    courses: {
      json: true,
      read: value => textList({ unique: true })(value).map(slug => {
        if (!codes.has(slug)) throw new Error(`o curso "${slug}" não existe, está arquivado ou é de evento.`)
        return codes.get(slug)
      }),
    },
    planned_courses: { json: true, read: textList() },
    publication: NEW_ITEM_PENDING,
  })

  return {
    errors,
    items: items.map(({ values, warnings }) => ({
      warnings,
      form: {
        code: values.code,
        name: values.name,
        area: '',
        profiles: [],
        course_relation: 'free',
        description: values.description ?? '',
        image_url: '',
        courses: values.courses ?? [],
        extra: Object.fromEntries(['summary', 'theme', 'access', 'competencies', 'planned_courses']
          .filter(key => values[key]?.length)
          .map(key => [key, values[key]])),
      },
    })),
  }
}

/**
 * JSON de exemplo de trilha, aceito por `readTrackBatch` com os mesmos cursos.
 *
 * @param {Array<{course_code: string, slug?: string}>} courses sem nenhum, `courses` sai vazia
 */
export function trackTemplate(courses) {
  return JSON.stringify([{
    code: 'X1',
    name: 'Trilha de exemplo',
    summary: 'Frase curta sobre a trilha.',
    description: 'Parágrafo sobre a trilha.',
    theme: null,
    access: 'open',
    event: null,
    competencies: ['Fazer a primeira coisa', 'Conferir o resultado'],
    courses: courses.slice(0, 2).map(course => course.slug || course.course_code),
    planned_courses: ['Curso que ainda não existe'],
  }], null, 2)
}
