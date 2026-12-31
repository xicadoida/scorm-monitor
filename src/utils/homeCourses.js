// Regras puras da home (Dashboard): percentual de progresso, listas com destaque e capas,
// Resumo em números e "Outros módulos" do evento. Sem React nem DOM, para testar com Node.
// Compartilhado pelas homes do IAClube e de evento; não busca nem guarda dados.

import { isRestricted } from "./catalogCards.js"
import { courseStatus } from "./homeEvent.js"
import { completedLast } from "./journey.js"

/**
 * Abas do menu do IAClube, no dashboard e no cabeçalho do curso, na ordem do desenho.
 * "Minha jornada" usa a chave `meus-cursos`, a mesma da tela "Meus Cursos" do evento; no IAClube ela
 * abre a jornada (pages/Journey.jsx).
 * "Trilhas" só existe no IAClube (evento não tem trilha): a lista de evento é `buildEventTabs`.
 */
export const IACLUBE_TABS = [
  { key: "inicio", label: "Início" },
  { key: "todos-cursos", label: "Cursos" },
  { key: "trilhas", label: "Trilhas" },
  { key: "meus-cursos", label: "Minha jornada" },
  { key: "conta", label: "Conta" }
]

/** Cartões de "Últimos acessos": 1 em destaque e 2 ao lado. */
export const HOME_LATEST_LIMIT = 3

/** Cartões de "Outros cursos" e de "Outros módulos". */
export const HOME_OTHERS_LIMIT = 4

/** Pontos do mini caminho no cartão da trilha: mais que isso não cabe na capa de 84 px. */
export const HOME_PATH_LIMIT = 6

/**
 * Devolve o percentual de progresso de um curso: o medido pela API (`progress_percent`) ou, sem ele
 * (API antiga), a estimativa pelo status e pelo número de sessões.
 * O número não diz o status (curso aberto pode estar em 0%): para isso use `courseStatus`.
 * @param {{progress_percent?: number, completed?: boolean, sessions_count?: number} | null | undefined}
 *   progress resposta de `GET /progress/{student_id}/{course_id}`
 * @returns {number} de 0 a 100; a estimativa só dá 0, 50 ou 100
 */
export function estimateProgress(progress) {
  if (!progress) return 0
  if (Number.isFinite(progress.progress_percent)) return progress.progress_percent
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
 * Cursos da seção "Últimos acessos": inscritos, por último acesso e com os concluídos no fim, até `limit`.
 * A ordem vale antes do corte: um concluído só entra se sobrar lugar.
 * @param {Array} enrolledCourses cursos em que a pessoa está inscrita
 * @param {Record<string, object>} progressData progresso por `course_code`
 * @param {number} [limit]
 */
export function buildLatestAccess(enrolledCourses, progressData, limit = HOME_LATEST_LIMIT) {
  const byAccess = sortByLastAccess(enrolledCourses, progressData)
  return completedLast(byAccess, course => Boolean(progressData?.[course.course_code]?.completed)).slice(0, limit)
}

/**
 * Cursos da seção "Outros cursos": os do ambiente sem inscrição, na ordem recebida, até `limit`.
 * @param {Array<{course_code: string}>} environmentCourses cursos do ambiente
 * @param {Set<string>} enrolledCodes `course_code` dos cursos inscritos
 * @param {number} [limit]
 */
export function buildOtherCourses(environmentCourses, enrolledCodes, limit = HOME_OTHERS_LIMIT) {
  return environmentCourses
    .filter(course => !enrolledCodes.has(course.course_code))
    .slice(0, limit)
}

/**
 * Separa "Últimos acessos" no cartão em destaque e nos que vão ao lado.
 * @param {Array} [items] lista já na ordem de `buildLatestAccess` (concluídos no fim); o primeiro
 *   vira o destaque
 * @param {object | null} [track] última trilha; quando há, ela ocupa o último lugar lateral e sobra
 *   um curso a menos ao lado
 * @returns {{featured: object | null, side: Array}} `featured` é null com a lista vazia; `side` só
 *   tem cursos
 */
export function splitFeatured(items = [], track = null) {
  const end = track ? HOME_LATEST_LIMIT - 1 : HOME_LATEST_LIMIT
  return { featured: items[0] ?? null, side: items.slice(1, end) }
}

/**
 * Monta os dados do cartão da última trilha.
 * @param {{track?: {code?: string, name?: string, access?: string, courses_count?: number,
 *   completed_courses?: number} | null} | null | undefined} payload resposta de
 *   `GET /students/{código}/last-track`
 * @returns {{code: string, name: string, percent: number, pathCount: number,
 *   restricted: boolean} | null} `percent` é a parte concluída, de 0 a 100; `restricted` vem de
 *   `isRestricted`; null sem trilha utilizável
 */
export function buildHomeTrack(payload) {
  const track = payload?.track
  const total = track?.courses_count
  if (!track?.code || !(total > 0)) return null
  const completed = Math.min(track.completed_courses || 0, total)
  return {
    code: track.code,
    name: track.name,
    percent: Math.round((completed / total) * 100),
    pathCount: Math.min(total, HOME_PATH_LIMIT),
    restricted: isRestricted(track)
  }
}

/**
 * Põe a capa nos cursos inscritos, juntando com a lista pública por `course_code`:
 * só `/courses/public` traz `thumbnail_url`. Não altera as listas recebidas.
 * @param {Array<{course_code: string}>} courses cursos em que a pessoa está inscrita
 * @param {Array<{course_code: string, thumbnail_url?: string | null}>} [publicCourses]
 * @returns {Array} cópias dos cursos, com `thumbnail_url` null quando não há capa
 */
export function mergeCovers(courses, publicCourses = []) {
  const covers = new Map(publicCourses.map(c => [c.course_code, c.thumbnail_url]))
  return courses.map(course => ({
    ...course,
    thumbnail_url: covers.get(course.course_code) || null
  }))
}

/**
 * Formata segundos como horas e minutos, sem arredondar para cima: "2h 15min", "3h", "45min".
 * @param {number} totalSeconds inteiro, zero ou mais
 */
function formatDuration(totalSeconds) {
  const totalMinutes = Math.floor(totalSeconds / 60)
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  if (!hours) return `${minutes}min`
  return minutes ? `${hours}h ${minutes}min` : `${hours}h`
}

/**
 * Quantos cursos inscritos estão em andamento e quantos concluídos. Com o progresso de algum deles
 * desconhecido (`null`), qualquer contagem seria um palpite: as duas saem como "—".
 */
function countByProgress(courses, progressData) {
  if (courses.some(c => progressData?.[c.course_code] === null)) return { inProgress: "—", completed: "—" }
  const statuses = courses.map(c => courseStatus(progressData?.[c.course_code]))
  return {
    inProgress: statuses.filter(status => status === "Em andamento").length,
    completed: statuses.filter(status => status === "Concluído").length
  }
}

/**
 * Os números do Resumo da home do IAClube.
 * @param {Array<{course_code: string}>} enrolledCourses cursos em que a pessoa está inscrita
 * @param {Record<string, object>} progressData progresso por `course_code`
 * @param {{converted_hours?: number, platform_seconds?: number} | null | undefined} studyTime
 *   resposta de `GET /students/{código}/study-time`
 * @returns {{inProgress: number | "—", completed: number | "—", convertedHours: string,
 *   platformTime: string}} `convertedHours` como "12h" e `platformTime` como "2h 15min"; "—" sem o dado
 */
export function buildHomeSummary(enrolledCourses, progressData, studyTime) {
  const converted = studyTime?.converted_hours
  const seconds = studyTime?.platform_seconds
  return {
    ...countByProgress(enrolledCourses, progressData),
    convertedHours: Number.isFinite(converted) ? `${converted}h` : "—",
    platformTime: Number.isFinite(seconds) ? formatDuration(seconds) : "—"
  }
}

/**
 * Os três números do Resumo da home de evento.
 * @param {Array<{course_code: string}>} enrolledCourses módulos em que a pessoa está inscrita
 * @param {Record<string, object>} progressData progresso por `course_code`
 * @param {{stats?: {frequencia?: number | null}} | null | undefined} attendance
 *   resposta de `/attendance/students/{code}`
 * @returns {{inProgress: number | "—", completed: number | "—", frequencia: string}}
 *   `frequencia` como "80%"; "—" sem o dado
 */
export function buildEventSummary(enrolledCourses, progressData, attendance) {
  const frequencia = attendance?.stats?.frequencia
  return {
    ...countByProgress(enrolledCourses, progressData),
    frequencia: Number.isFinite(frequencia) ? `${Math.round(frequencia)}%` : "—"
  }
}

/** Gerador pseudoaleatório mulberry32: a mesma semente repete a mesma sequência em [0, 1). */
function seededRandom(seed) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6D2B79F5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Embaralha de forma determinística (Fisher-Yates). Não altera o array recebido.
 * @param {Array} items
 * @param {number} seed inteiro, ex.: `Date.now()`. Não passe `Math.random()` direto:
 *   a parte fracionária é descartada e a semente vira sempre 0.
 * @returns {Array} nova lista
 */
export function shuffleWithSeed(items, seed) {
  const random = seededRandom(seed)
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

/**
 * Módulos da seção "Outros módulos" do evento: os sem inscrição, embaralhados, até `limit`.
 * Quem chama guarda a semente, para a ordem não mudar a cada renderização.
 * @param {Array<{course_code: string}>} environmentCourses módulos do evento
 * @param {Set<string>} enrolledCodes `course_code` dos módulos inscritos
 * @param {number} seed inteiro (ver `shuffleWithSeed`)
 * @param {number} [limit]
 * @returns {Array}
 */
export function buildOtherEventModules(environmentCourses, enrolledCodes, seed, limit = HOME_OTHERS_LIMIT) {
  const available = buildOtherCourses(environmentCourses, enrolledCodes, Infinity)
  return shuffleWithSeed(available, seed).slice(0, limit)
}
