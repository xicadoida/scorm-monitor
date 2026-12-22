// Regras puras do catálogo (telas "Todos os cursos" e "Todas as trilhas"): monta o que o cartão N2
// mostra, filtra por título e pagina. Sem React nem DOM, para testar com Node. Não busca dados.
import { formatHours } from "./homeCourses.js"

/** Cartões por página no catálogo (fixo, não varia com a largura da tela). */
export const CATALOG_PER_PAGE = 8

/** Texto limpo ou "" quando o valor não é texto utilizável. */
function cleanText(value) {
  return typeof value === "string" ? value.trim() : ""
}

/** Primeiro item de uma lista como texto limpo; "" se a lista faltar (resposta antiga da API) ou estiver vazia. */
function firstOf(list) {
  return Array.isArray(list) && list.length > 0 ? cleanText(list[0]) : ""
}

/**
 * Horas do curso como "3h". Vazio quando o curso não informa duração.
 * `duration_hours` é inteiro; `formatHours` espera "HH:MM:SS", por isso a conversão.
 * Duração 0 é tratada como não informada (um "0h" não diz nada ao aluno).
 */
function courseHoursLabel(durationHours) {
  const hours = Number(durationHours)
  if (durationHours === null || durationHours === undefined || !Number.isFinite(hours) || hours <= 0) return ""
  return formatHours(`${Math.trunc(hours)}:00:00`)
}

/**
 * Dados do cartão de um curso do catálogo (item de `GET /courses/public`).
 * @param {object} course curso; campos ausentes são tolerados
 * @returns {{key: string, title: string, label: string, imageUrl: string | null, tags: string[]}}
 *   `label` é a ferramenta (`tool` ou a primeira de `tools`); `tags` = área, perfil e horas, sem vazios.
 */
export function buildCourseCard(course) {
  const safe = course ?? {}
  const imageUrl = cleanText(safe.thumbnail_url)

  return {
    key: String(safe.course_code ?? safe.id ?? ""),
    title: cleanText(safe.title),
    label: cleanText(safe.tool) || firstOf(safe.tools),
    imageUrl: imageUrl || null,
    tags: [firstOf(safe.areas), firstOf(safe.profiles), courseHoursLabel(safe.duration_hours)].filter(Boolean)
  }
}

/** "1 curso" ou "N cursos"; vazio se a contagem não for um número. */
function coursesCountLabel(count) {
  if (count === null || count === undefined || !Number.isFinite(Number(count))) return ""
  const total = Number(count)
  return total === 1 ? "1 curso" : `${total} cursos`
}

/**
 * Dados do cartão de uma trilha (item de `GET /tracks`). Trilha não tem capa: `imageUrl` é sempre null.
 * @param {object} track trilha; campos ausentes são tolerados
 * @returns {{key: string, title: string, label: string, imageUrl: null, tags: string[]}}
 *   `label` é o `code` da trilha; `tags` = área, perfil e "N cursos", sem vazios.
 */
export function buildTrackCard(track) {
  const safe = track ?? {}

  return {
    key: String(safe.id ?? safe.code ?? ""),
    title: cleanText(safe.name),
    label: cleanText(safe.code),
    imageUrl: null,
    tags: [firstOf(safe.areas), firstOf(safe.profiles), coursesCountLabel(safe.courses_count)].filter(Boolean)
  }
}

/** Minúsculas e sem acentos, para comparar texto na busca. */
function normalizeSearch(text) {
  return String(text ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
}

/**
 * Filtra cartões cujo título contém a consulta, sem diferenciar maiúsculas nem acentos.
 * @param {Array<{title: string}>} cards
 * @param {string} query consulta vazia (ou só espaços) devolve todos os cartões
 * @returns {Array} nova lista, na ordem original
 */
export function filterByTitle(cards, query) {
  const needle = normalizeSearch(query)
  if (!needle) return [...cards]
  return cards.filter(card => normalizeSearch(card.title).includes(needle))
}

/**
 * Texto do estado vazio do catálogo; `null` quando há itens para mostrar.
 * @param {number} visibleCount itens que sobraram depois da busca
 * @param {string} query texto digitado na busca
 * @param {string} itemSingularLower nome do item em minúsculas ("curso", "módulo")
 * @returns {string | null} busca sem resultado: "Nenhum X encontrado."; catálogo vazio: "Nenhum X disponível no momento."
 */
export function catalogEmptyMessage(visibleCount, query, itemSingularLower) {
  if (visibleCount > 0) return null
  return normalizeSearch(query)
    ? `Nenhum ${itemSingularLower} encontrado.`
    : `Nenhum ${itemSingularLower} disponível no momento.`
}

/**
 * Recorta uma página de uma lista.
 * @param {Array} items lista completa
 * @param {number} page página pedida, a partir de 1; fora do intervalo vai para a mais próxima válida
 * @param {number} [perPage]
 * @returns {{items: Array, page: number, totalPages: number}} `page` já corrigida; `totalPages` mínimo 1
 */
export function paginate(items, page, perPage = CATALOG_PER_PAGE) {
  const totalPages = Math.max(1, Math.ceil(items.length / perPage))
  const requested = Number.isFinite(Number(page)) ? Math.trunc(Number(page)) : 1
  const current = Math.min(Math.max(requested, 1), totalPages)
  const start = (current - 1) * perPage

  return { items: items.slice(start, start + perPage), page: current, totalPages }
}
