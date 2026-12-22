// Regras puras do catálogo (telas "Todos os cursos" e "Todas as trilhas"): monta o que o cartão N2
// mostra, filtra por título e pagina (filtros de área e perfil: `catalogFilters.js`). Sem React nem DOM, para testar com Node. Não busca dados.

/** Cartões por página no catálogo (fixo, não varia com a largura da tela). */
export const CATALOG_PER_PAGE = 8

/** Texto limpo ou "" quando o valor não é texto utilizável. */
function cleanText(value) {
  return typeof value === "string" ? value.trim() : ""
}

/** Lista de textos limpos, sem vazios e sem repetidos; [] se o valor não for lista (resposta antiga da API). */
function listOf(list) {
  if (!Array.isArray(list)) return []
  return [...new Set(list.map(cleanText).filter(Boolean))]
}

/**
 * Dados do cartão de um curso do catálogo (item de `GET /courses/public`).
 * O cartão de curso não mostra etiqueta alguma (nem ferramenta, área, perfil ou horas): `areas` e
 * `profiles` seguem completas só para os filtros da tela.
 * @param {object} course curso; campos ausentes são tolerados
 * @returns {{key: string, title: string, imageUrl: string | null, areas: string[], profiles: string[]}}
 */
export function buildCourseCard(course) {
  const safe = course ?? {}
  const imageUrl = cleanText(safe.thumbnail_url)

  return {
    key: String(safe.course_code ?? safe.id ?? ""),
    title: cleanText(safe.title),
    imageUrl: imageUrl || null,
    areas: listOf(safe.areas),
    profiles: listOf(safe.profiles)
  }
}

/** "1 curso" ou "N cursos"; vazio se a contagem não for um número. */
function coursesCountLabel(count) {
  if (count === null || count === undefined || !Number.isFinite(Number(count))) return ""
  const total = Number(count)
  return total === 1 ? "1 curso" : `${total} cursos`
}

/** Pontos do caminho da trilha no cartão T5: um por curso, no máximo 8 (o número escrito é o real). */
const MAX_PATH_POINTS = 8

/**
 * Dados do cartão de uma trilha (item de `GET /tracks`). Trilha não tem capa: o cartão T5 desenha a sua.
 * @param {object} track trilha; campos ausentes são tolerados
 * @returns {{key: string, title: string, code: string, coursesLabel: string, area: string, areas: string[],
 *   profiles: string[], pathCount: number}}
 *   `area` é a área única da trilha ("" se não tiver); `areas`/`profiles` seguem completas para os filtros;
 *   `coursesLabel` é "N cursos"; `pathCount` é o nº de pontos do caminho (0 a 8).
 */
export function buildTrackCard(track) {
  const safe = track ?? {}
  const total = Number(safe.courses_count)
  const hasCount = safe.courses_count !== null && safe.courses_count !== undefined && Number.isFinite(total)

  return {
    key: String(safe.id ?? safe.code ?? ""),
    title: cleanText(safe.name),
    code: cleanText(safe.code),
    coursesLabel: coursesCountLabel(safe.courses_count),
    area: cleanText(safe.area),
    areas: listOf(safe.areas),
    profiles: listOf(safe.profiles),
    pathCount: hasCount ? Math.min(Math.max(Math.trunc(total), 0), MAX_PATH_POINTS) : 0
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
 * @param {boolean} [filtersActive] há filtro de área ou perfil ligado (conta como busca sem resultado)
 * @returns {string | null} busca ou filtro sem resultado: "Nenhum X encontrado."; catálogo vazio: "Nenhum X disponível no momento."
 */
export function catalogEmptyMessage(visibleCount, query, itemSingularLower, filtersActive = false) {
  if (visibleCount > 0) return null
  return normalizeSearch(query) || filtersActive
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
