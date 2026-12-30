// Regras puras da tela "Minha jornada": status, resumo, ordenação, filtro, busca e contagens sobre os
// cursos e trilhas de `GET /students/{código}/journey`. Sem React nem DOM, para testar com Node. Não
// busca dados nem pagina (paginação: `paginate`, em `catalogCards.js`).
//
// Situação de um item (também o filtro do menu): "nao" não iniciado, "and" em andamento, "con" concluído.
// Ela sai do `status` que a API manda; só o item sem `status` (API antiga) é julgado pelo `progress`.

import { searchItems } from "./search.js"

const ACTION_LABELS = { nao: "Iniciar", and: "Continuar", con: "Revisar" }

// Valores de `status` da API (`backend/journey.py`) na situação usada pela tela.
const API_STATUS = { not_started: "nao", in_progress: "and", completed: "con" }

// Texto de cada aba quando ela não tem nada, sem busca nem filtro.
const EMPTY_MESSAGES = {
  tudo: "Você ainda não começou nenhum curso ou trilha.",
  trilhas: "Nenhuma trilha por aqui. Abra uma trilha ou marque como favorita.",
  cursos: "Você ainda não começou nenhum curso."
}

/** Percentual limitado a 0–100; ausente ou não numérico vale 0. */
function clampProgress(progress) {
  const value = Number(progress)
  return Number.isNaN(value) ? 0 : Math.min(Math.max(value, 0), 100)
}

/** Nome do item: curso traz `title`, trilha traz `name`. */
function itemName(item) {
  return String(item.title ?? item.name ?? "")
}

/** Instante (ms) de `last_access_at`, ou null se ausente ou inválido. */
function accessTime(item) {
  const time = Date.parse(item.last_access_at)
  return Number.isNaN(time) ? null : time
}

/**
 * Devolve a situação do item. O `status` da API manda: curso aberto em 0% está em andamento. Sem ele,
 * ou com valor desconhecido, vale o percentual.
 * @param {{status?: "not_started" | "in_progress" | "completed", progress?: number}} item curso ou
 *   trilha; `progress` de 0 a 100, fora da faixa é limitado, ausente vale 0
 * @returns {"nao" | "and" | "con"}
 */
export function journeyStatus(item) {
  if (Object.hasOwn(API_STATUS, item.status)) return API_STATUS[item.status]
  const value = clampProgress(item.progress)
  if (value >= 100) return "con"
  if (value <= 0) return "nao"
  return "and"
}

/**
 * Devolve o texto do botão do cartão: "Iniciar", "Continuar" ou "Revisar".
 * @param {{status?: string, progress?: number}} item mesmo formato de `journeyStatus`
 * @returns {string}
 */
export function actionLabel(item) {
  return ACTION_LABELS[journeyStatus(item)]
}

/**
 * Ordena do último acesso mais recente ao mais antigo, sem alterar a lista recebida.
 * Acessos iguais mantêm a ordem de entrada; itens sem acesso vão para o fim, por nome.
 * @param {Array<{title?: string, name?: string, last_access_at?: string | null}>} items
 * @returns {Array} nova lista com os mesmos objetos
 */
export function sortByLastAccess(items) {
  return [...items].sort((a, b) => {
    const timeA = accessTime(a)
    const timeB = accessTime(b)
    if (timeA !== null && timeB !== null) return timeB - timeA
    if (timeA !== null) return -1
    if (timeB !== null) return 1
    return itemName(a).localeCompare(itemName(b), "pt-BR")
  })
}

/**
 * Joga os concluídos para o fim da fila de cursos, sem alterar a lista recebida. Concluídos e demais
 * mantêm, cada grupo, a ordem de entrada.
 * @param {Array} items fila já ordenada
 * @param {(item: any) => boolean} [isCompleted] onde a tela lê a conclusão (padrão: `journeyStatus`)
 * @returns {Array} nova lista com os mesmos objetos
 */
export function completedLast(items, isCompleted = item => journeyStatus(item) === "con") {
  return [...items.filter(item => !isCompleted(item)), ...items.filter(item => isCompleted(item))]
}

/**
 * Põe as trilhas favoritas na frente, sem alterar a lista recebida. Entre as favoritas, e entre as
 * demais, vale a ordem de entrada.
 * @param {Array<{favorite?: boolean}>} tracks `tracks` de `GET /students/{código}/journey`
 * @returns {Array} nova lista com os mesmos objetos
 */
export function favoritesFirst(tracks) {
  return [...tracks.filter(track => track.favorite), ...tracks.filter(track => !track.favorite)]
}

/** Códigos das trilhas de cada curso, por `course_code`. */
function trackCodesByCourse(tracks) {
  const codes = new Map()
  for (const track of tracks) {
    for (const course of track.courses ?? []) {
      codes.set(course.course_code, [...(codes.get(course.course_code) ?? []), track.code])
    }
  }
  return codes
}

/**
 * Filtra por situação e pela busca (nome e código; regras e ordem em `searchItems`).
 * @param {Array<{title?: string, name?: string, course_code?: string, code?: string, status?: string,
 *   progress?: number}>} items
 *   cursos (`title`, `course_code`) e trilhas (`name`, `code`)
 * @param {{status?: "todas" | "nao" | "and" | "con", query?: string, tracks?: Array}} [filters] busca vazia
 *   não filtra. `tracks` são as trilhas da jornada: passadas, o código de uma trilha traz também os
 *   cursos dela (aba Tudo); sem elas, cada item só responde pelo próprio nome e código
 * @returns {Array} nova lista com os mesmos objetos; sem busca, na ordem original
 */
export function filterJourney(items, { status = "todas", query = "", tracks = [] } = {}) {
  const byStatus = status === "todas" ? items : items.filter(item => journeyStatus(item) === status)
  const trackCodes = trackCodesByCourse(tracks)
  return searchItems(byStatus, query, item => ({
    name: itemName(item),
    code: item.course_code ?? item.code,
    parentCodes: trackCodes.get(item.course_code)
  }))
}

/** Pontos do caminho no cartão de trilha da jornada: mais que isso pesa na capa. */
export const JOURNEY_PATH_LIMIT = 10

/**
 * Agrupa os cursos da trilha em unidades: o par Essentials e Hands On vale uma, o curso sem par vale outra.
 * O par é reconhecido só pelo `pair_key` que a API manda, nunca pelo título.
 * @param {Array<{course_code: string, pair_key?: string | null}>} [courses] na ordem da trilha
 * @returns {Array} o primeiro curso de cada unidade, na ordem da trilha (o par fica na posição do primeiro
 *   dos dois)
 */
export function journeyUnits(courses = []) {
  const seen = new Set()
  return courses.filter(course => {
    if (!course.pair_key) return true
    if (seen.has(course.pair_key)) return false
    seen.add(course.pair_key)
    return true
  })
}

/**
 * Devolve os pontos do caminho do cartão: um por unidade, no máximo `JOURNEY_PATH_LIMIT`.
 * Os pontos só mostram a rota, então a trilha longa é cortada no fim, sem mapear progresso.
 * @param {Array<{course_code: string, pair_key?: string | null}>} [courses] na ordem da trilha
 * @returns {Array} o primeiro curso de cada unidade desenhada
 */
export function journeyPathPoints(courses = []) {
  return journeyUnits(courses).slice(0, JOURNEY_PATH_LIMIT)
}

/**
 * Conta os itens por situação, para o menu "Situação".
 * @param {Array<{status?: string, progress?: number}>} items
 * @returns {{todas: number, and: number, nao: number, con: number}}
 */
export function countByStatus(items) {
  const counts = { todas: items.length, and: 0, nao: 0, con: 0 }
  for (const item of items) counts[journeyStatus(item)] += 1
  return counts
}

/**
 * Conta os itens de cada aba (Tudo, Trilhas, Cursos).
 * @param {Array} [courses]
 * @param {Array} [tracks]
 * @returns {{tudo: number, trilhas: number, cursos: number}}
 */
export function tabCounts(courses = [], tracks = []) {
  return { tudo: courses.length + tracks.length, trilhas: tracks.length, cursos: courses.length }
}

/**
 * Monta o painel "Continue de onde parou" e os números do resumo.
 * @param {Array} [courses] `courses` da resposta da API
 * @param {Array} [tracks] `tracks` da resposta da API
 * @param {number} [hoursConverted] `summary.hours_converted` da API, repassado sem cálculo
 * @returns {{inProgress: number, completed: number, hoursStudied: number | undefined, featured: object | null}}
 *   `inProgress` e `completed` somam trilhas e cursos (os contadores da API contam só cursos);
 *   `featured` é o item em andamento de acesso mais recente (em empate, o curso vem antes da trilha),
 *   ou null sem nada em andamento
 */
export function buildSummary(courses = [], tracks = [], hoursConverted) {
  const items = [...courses, ...tracks]
  const counts = countByStatus(items)

  return {
    inProgress: counts.and,
    completed: counts.con,
    hoursStudied: hoursConverted,
    featured: sortByLastAccess(filterJourney(items, { status: "and" }))[0] ?? null
  }
}

/**
 * Texto do estado vazio; chame quando a lista visível estiver vazia.
 * @param {{tab?: "tudo" | "trilhas" | "cursos", hasAny: boolean, hasQuery: boolean}} state `tab`: aba aberta;
 *   `hasAny`: a aba tem algum item antes da busca e da Situação; `hasQuery`: há busca ou Situação escolhida
 * @returns {string | null} null quando há itens e não há busca
 */
export function journeyEmptyMessage({ tab = "tudo", hasAny, hasQuery }) {
  if (!hasAny) return EMPTY_MESSAGES[tab]
  return hasQuery ? "Nenhum resultado para esta busca." : null
}
