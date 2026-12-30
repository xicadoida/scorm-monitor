// Rótulos do pop-up de um curso. Sem React nem DOM, para testar com Node. Não busca dados.
import { estimateProgress } from "./homeCourses.js"
import { courseStatus } from "./homeEvent.js"

const COURSE_TYPE_LABELS = { theoretical: "Teórico", workshop: "Prático" }
// Valores de `pair_role` da API (`backend/course_pairs.py`).
const PAIR_ROLE_LABELS = { essentials: "Essentials", hands_on: "Hands On" }

/**
 * Traduz o `pair_role` da API para o nome da versão do curso.
 * @param {string | null | undefined} role "essentials" ou "hands_on"
 * @returns {string | null} `null` se o curso não é versão de um par
 */
export function pairRoleLabel(role) {
  return Object.hasOwn(PAIR_ROLE_LABELS, role) ? PAIR_ROLE_LABELS[role] : null
}

/**
 * Título do pop-up: o nome-base (`pair_name`) quando o curso é uma versão Essentials ou Hands On;
 * senão, o título do próprio curso.
 * @param {{title?: string, pair_role?: string | null, pair_name?: string | null}} course
 * @returns {string}
 */
export function courseDetailTitle(course) {
  return (pairRoleLabel(course?.pair_role) && course.pair_name) || course?.title || ""
}

/**
 * Diz o progresso de uma versão, com o status e o percentual do resto do site (`courseStatus` e
 * `estimateProgress`).
 * @param {{progress_percent?: number, completed?: boolean, sessions_count?: number} | null | undefined}
 *   progress item de `progressData`; ausente quando o aluno não está matriculado
 * @returns {string} "Concluído", "Em andamento · N%" (N pode ser 0) ou "Não iniciado"
 */
export function versionProgressLabel(progress) {
  const status = courseStatus(progress)
  return status === "Em andamento" ? `${status} · ${estimateProgress(progress)}%` : status
}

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
