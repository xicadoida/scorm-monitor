// Agrupamento das aulas por dia e por mês, para o calendário de frequência. Uma aula é qualquer
// objeto com `date` (`AAAA-MM-DD` ou vazio); os meses vão de 0 a 11, como no `Date`. Sem React,
// sem DOM e sem fuso: as datas são comparadas como texto.

const pad = number => String(number).padStart(2, '0')

/** `AAAA-MM-DD` de um dia do calendário. */
export function isoDate(year, month, day) {
  return `${year}-${pad(month + 1)}-${pad(day)}`
}

/** Data local de hoje em `AAAA-MM-DD`. */
export function todayIso(now = new Date()) {
  return isoDate(now.getFullYear(), now.getMonth(), now.getDate())
}

/** `AAAA-MM-DD` como `DD/MM/AAAA`; sem data, `Sem data`. */
export function formatDate(iso) {
  return iso ? iso.split('-').reverse().join('/') : 'Sem data'
}

/** Aulas com data, da mais antiga para a mais nova, e as sem data à parte, na ordem recebida. */
export function splitByDate(lessons) {
  return {
    dated: lessons.filter(lesson => lesson.date).sort((a, b) => a.date.localeCompare(b.date)),
    undated: lessons.filter(lesson => !lesson.date),
  }
}

/** Aulas por dia: `Map` de `AAAA-MM-DD` para a lista do dia. Sem data fica de fora. */
export function groupByDay(lessons) {
  const days = new Map()
  for (const lesson of lessons) {
    if (!lesson.date) continue
    if (!days.has(lesson.date)) days.set(lesson.date, [])
    days.get(lesson.date).push(lesson)
  }
  return days
}

/** Aulas por mês: `Map` de `AAAA-MM` para a lista do mês, em ordem de data. */
export function groupByMonth(lessons) {
  const months = new Map()
  for (const lesson of splitByDate(lessons).dated) {
    const key = lesson.date.slice(0, 7)
    if (!months.has(key)) months.set(key, [])
    months.get(key).push(lesson)
  }
  return months
}

/**
 * Casas do mês numa grade que começa no domingo.
 * @returns {Array<?{day: number, date: string, lessons: object[]}>} `null` antes do dia 1
 */
export function monthCells(year, month, lessons) {
  const days = groupByDay(lessons)
  const blanks = new Date(year, month, 1).getDay()
  const total = new Date(year, month + 1, 0).getDate()
  return [
    ...Array(blanks).fill(null),
    ...Array.from({ length: total }, (_, index) => {
      const date = isoDate(year, month, index + 1)
      return { day: index + 1, date, lessons: days.get(date) || [] }
    }),
  ]
}

/** `{year, month}` deslocado em `step` meses. */
export function stepMonth({ year, month }, step) {
  const date = new Date(year, month + step, 1)
  return { year: date.getFullYear(), month: date.getMonth() }
}

/**
 * Mês em que o calendário abre: o de hoje, se tiver aula; senão o da próxima aula; senão o da
 * última. Sem aula com data, o de hoje.
 * @param {object[]} lessons
 * @param {string} today `AAAA-MM-DD`
 * @returns {{year: number, month: number}}
 */
export function initialMonth(lessons, today) {
  const months = [...groupByMonth(lessons).keys()]
  const current = today.slice(0, 7)
  const key = months.find(month => month >= current) || months.at(-1) || current
  const [year, month] = key.split('-').map(Number)
  return { year, month: month - 1 }
}
