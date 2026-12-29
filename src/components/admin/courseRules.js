// Regras de tela dos dados de curso, sem React: o aviso de arquivo e o que impede o envio.

export const COURSE_FILES_DENIED = 'Só o administrador mestre envia ou troca arquivo de curso.'

/** Motivo para não enviar os dados de um curso, ou texto vazio. */
export function courseFieldsRefusal(form) {
  if (!form.title.trim()) return 'Informe o nome do curso'
  if (String(form.passing_score) === '') return 'Informe a nota mínima'
  const score = Number(form.passing_score)
  if (!Number.isFinite(score) || score < 0 || score > 100) return 'Informe uma nota entre 0 e 100.'
  const hours = Number(form.duration_hours)
  if (form.duration_hours !== '' && (!Number.isInteger(hours) || hours < 1)) {
    return 'Informe uma quantidade inteira de horas maior que zero.'
  }
  if (form.chapters?.some(title => !title.trim())) return 'Informe o nome de cada capítulo.'
  return ''
}

/** Exigência que vale só ao criar curso: capítulos (curso antigo não os tem e segue editável). */
export function newCourseRefusal(form) {
  if (form.duration_hours === '' && form.chapters.length === 0) return 'Informe a carga horária ou os capítulos'
  if (form.chapters.length === 0) return 'Adicione pelo menos um capítulo'
  return ''
}

/**
 * Ferramenta escolhida ao abrir a edição: o código do catálogo, `''` sem ferramenta ou `null` para
 * manter o que há (mais de um vínculo, ou só o texto antigo do curso).
 * @param {string[]} linked códigos ligados ao curso
 * @param {?string} text `Course.tool`
 */
export function initialToolChoice(linked, text) {
  if (linked.length === 1) return linked[0]
  return linked.length === 0 && !text ? '' : null
}

/** Corpo de `PUT /courses/{code}/content` de um curso recém-criado; capítulos são obrigatórios. */
export function newCourseContent(form) {
  return {
    chapters: form.chapters.map(title => title.trim()),
    ...(form.tool_code && { tool: form.tool_code }),
    ...(!form.event_id && form.tracks.length > 0 && { tracks: form.tracks }),
  }
}

/**
 * Corpo de `PUT /courses/{code}/content` com o que mudou, ou null. Campo ausente no formulário
 * (a janela não o carregou ou não o oferece) não vai.
 * @param {{chapters?: string[], tool_code?: ?string, tracks?: string[]}} form
 * @param {{chapters?: string[], tool_code?: ?string, tracks?: string[]}} initial como a edição abriu
 */
export function contentChanges(form, initial) {
  const content = {}
  const chapters = form.chapters?.map(title => title.trim())
  if (chapters && JSON.stringify(chapters) !== JSON.stringify(initial.chapters)) content.chapters = chapters
  if (typeof form.tool_code === 'string' && form.tool_code !== initial.tool_code) content.tool = form.tool_code
  if (form.tracks && JSON.stringify([...form.tracks].sort()) !== JSON.stringify([...initial.tracks ?? []].sort())) {
    content.tracks = form.tracks
  }
  return Object.keys(content).length > 0 ? content : null
}

/**
 * Corpo de `POST /courses/pending`: o item do catálogo com o que o formulário mudou. Os capítulos
 * são renumerados na ordem da tela.
 * @param {object} form formulário de um item lido por `readCourseBatch`
 * @param {Array<{id: number, name: string, slug?: string}>} events eventos oferecidos
 */
export function pendingCourseBody(form, events) {
  const event = events.find(item => String(item.id) === String(form.event_id))
  return {
    ...form.catalog,
    name: form.title.trim(),
    short_description: form.short_description.trim(),
    duration_minutes: form.duration_hours === '' ? null : Number(form.duration_hours) * 60,
    chapters: form.chapters.map((name, index) => ({ number: index + 1, name: name.trim() })),
    event: event ? event.slug || event.name : null,
    course_code: form.course_code.trim() || null,
    color_primary: form.color_primary,
    passing_score: Number(form.passing_score),
  }
}

/**
 * Código sugerido pelo nome (curso ou trilha): sem acento nem espaço, até 100 caracteres, com `-2`,
 * `-3`... quando já usado. Vazio se o nome não sobra nada.
 * @param {string} title
 * @param {string[]} taken códigos que não podem se repetir
 */
export function suggestCode(title, taken) {
  const base = title
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

  if (!base) return ''

  let candidate = base.slice(0, 100)
  let suffix = 2
  while (taken.includes(candidate)) {
    const ending = `-${suffix}`
    candidate = `${base.slice(0, 100 - ending.length)}${ending}`
    suffix++
  }
  return candidate
}
