// Rótulos do pop-up de um curso. Sem React nem DOM, para testar com Node. Não busca dados.

const COURSE_TYPE_LABELS = { theoretical: "Teórico", workshop: "Prático" }

/**
 * Traduz o `course_type` da API para o rótulo da tela.
 * @param {string | null | undefined} type "theoretical" ou "workshop"
 * @returns {string | null} `null` se o curso não tem tipo conhecido
 */
export function courseTypeLabel(type) {
  return Object.hasOwn(COURSE_TYPE_LABELS, type) ? COURSE_TYPE_LABELS[type] : null
}

/**
 * Formata a carga horária do curso (`duration_hours`), ex.: 3 → "3h".
 * @param {number | string | null | undefined} hours horas; vazio, zero ou inválido conta como ausente
 * @returns {string | null}
 */
export function formatHours(hours) {
  const value = Number(hours)
  return Number.isFinite(value) && value > 0 ? `${value.toLocaleString("pt-BR")}h` : null
}
