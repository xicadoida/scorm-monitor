// Regras puras da home (Dashboard): progresso aproximado, horas e as duas listas
// "Últimos acessos" e "Outros cursos". Sem React nem DOM, para testar com Node.
// Compartilhado pelas homes do IAClube e de evento (a de evento é outra fase).

/**
 * Abas do menu da home do IAClube. "Meus Cursos" não é aba: abre pelo link da home.
 * "Trilhas" só existe no IAClube (evento não tem trilha): a lista de evento é `buildEventTabs`.
 */
export const IACLUBE_TABS = [
  { key: "inicio", label: "Início" },
  { key: "todos-cursos", label: "Cursos" },
  { key: "trilhas", label: "Trilhas" },
  { key: "conta", label: "Conta" }
]

/** Máximo de cartões por seção da home. */
export const HOME_SECTION_LIMIT = 6

/**
 * Estima a porcentagem de progresso a partir do status e do número de sessões.
 * Ainda não há % real no backend; quando houver, troque só esta função.
 * @param {{completed?: boolean, sessions_count?: number} | null | undefined} progress
 * @returns {number} 0, 50 ou 100
 */
export function estimateProgress(progress) {
  if (!progress) return 0
  if (progress.completed) return 100
  if (progress.sessions_count > 0) return 50
  return 0
}

/**
 * Formata o tempo total de sessão ("HH:MM:SS") como horas inteiras, ex.: "3h".
 * @param {string | null | undefined} totalSessionTime
 * @returns {string} "0h" quando vazio ou inválido
 */
export function formatHours(totalSessionTime) {
  if (!totalSessionTime) return "0h"

  const [hh] = totalSessionTime.split(":")
  const hours = parseInt(hh, 10)

  return Number.isNaN(hours) ? "0h" : `${hours}h`
}

/** Instante (ms) de `last_access_at` ou null se ausente ou inválido. */
function accessTime(progress) {
  const value = progress?.last_access_at
  if (!value) return null
  const time = Date.parse(value)
  return Number.isNaN(time) ? null : time
}

/**
 * Ordena cursos inscritos do último acesso mais recente ao mais antigo.
 * Cursos nunca acessados vão por último, em ordem alfabética do título.
 * Não altera o array recebido.
 * @param {Array<{course_code: string, title: string}>} courses cursos em que a pessoa está inscrita
 * @param {Record<string, {last_access_at?: string | null}>} progressData progresso por `course_code`
 * @returns {Array} nova lista ordenada
 */
export function sortByLastAccess(courses, progressData) {
  const byTitle = (a, b) =>
    String(a.title ?? "").localeCompare(String(b.title ?? ""), "pt-BR")

  return [...courses].sort((a, b) => {
    const timeA = accessTime(progressData?.[a.course_code])
    const timeB = accessTime(progressData?.[b.course_code])
    if (timeA !== null && timeB !== null) return timeB - timeA || byTitle(a, b)
    if (timeA !== null) return -1
    if (timeB !== null) return 1
    return byTitle(a, b)
  })
}

/**
 * Cursos da seção "Últimos acessos": inscritos, por último acesso, até `limit`.
 * @param {Array} enrolledCourses cursos em que a pessoa está inscrita
 * @param {Record<string, object>} progressData progresso por `course_code`
 * @param {number} [limit]
 */
export function buildLatestAccess(enrolledCourses, progressData, limit = HOME_SECTION_LIMIT) {
  return sortByLastAccess(enrolledCourses, progressData).slice(0, limit)
}

/**
 * Cursos da seção "Outros cursos": os do ambiente sem inscrição, na ordem recebida, até `limit`.
 * @param {Array<{course_code: string}>} environmentCourses cursos do ambiente
 * @param {Set<string>} enrolledCodes `course_code` dos cursos inscritos
 * @param {number} [limit]
 */
export function buildOtherCourses(environmentCourses, enrolledCodes, limit = HOME_SECTION_LIMIT) {
  return environmentCourses
    .filter(course => !enrolledCodes.has(course.course_code))
    .slice(0, limit)
}
