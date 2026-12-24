// Regras puras do catálogo (telas "Todos os cursos" e "Todas as trilhas"): monta o que o cartão N2
// mostra e pagina (busca: `search.js`; filtros de área e perfil: `catalogFilters.js`). Sem React nem DOM, para testar com Node. Não busca dados.

import { normalizeSearch } from "./search.js"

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

/** Texto da etiqueta e do botão de curso ou trilha na vitrine (sem entrada). */
export const RESTRICTED_LABEL = "Acesso restrito"

const RESTRICTED_ACCESS = ["closed", "paid"]

/**
 * Diz se curso ou trilha está só na vitrine: `access` `closed` ou `paid` e sem evento. Ausente ou
 * desconhecido conta como `open`. Com `event_id`, quem decide a entrada é o vínculo com o evento
 * (mesma regra de `is_entry_restricted` no backend), e há módulos de evento gravados como `closed`.
 * @param {{access?: string, event_id?: number | null} | null | undefined} item curso ou trilha da API
 * @returns {boolean}
 */
export function isRestricted(item) {
  return RESTRICTED_ACCESS.includes(item?.access) && (item.event_id === null || item.event_id === undefined)
}

/**
 * Dados do cartão de um curso do catálogo (item de `GET /courses/public`).
 * O cartão de curso não mostra etiqueta de ferramenta, área, perfil ou horas: `areas` e
 * `profiles` seguem completas só para os filtros da tela. `code` (o código do curso) não aparece no
 * cartão: serve à busca.
 * @param {object} course curso; campos ausentes são tolerados
 * @returns {{key: string, title: string, code: string, imageUrl: string | null, areas: string[],
 *   profiles: string[], restricted: boolean}} `restricted` vem de `isRestricted`
 */
export function buildCourseCard(course) {
  const safe = course ?? {}
  const imageUrl = cleanText(safe.thumbnail_url)

  return {
    key: String(safe.course_code ?? safe.id ?? ""),
    title: cleanText(safe.title),
    code: cleanText(safe.course_code),
    imageUrl: imageUrl || null,
    areas: listOf(safe.areas),
    profiles: listOf(safe.profiles),
    restricted: isRestricted(safe)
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
 *   profiles: string[], pathCount: number, restricted: boolean}}
 *   `area` é a área única da trilha ("" se não tiver); `areas`/`profiles` seguem completas para os filtros;
 *   `coursesLabel` é "N cursos"; `pathCount` é o nº de pontos do caminho (0 a 8); `restricted` vem de
 *   `isRestricted`.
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
    pathCount: hasCount ? Math.min(Math.max(Math.trunc(total), 0), MAX_PATH_POINTS) : 0,
    restricted: isRestricted(safe)
  }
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

/**
 * Escolhe o que o passador de páginas mostra: a primeira, a última e a atual com uma vizinha de cada
 * lado. Buraco de uma só página mostra o número (reticências ocupariam o mesmo lugar); de duas ou
 * mais vira `'ellipsis'`.
 * @param {number} totalPages total de páginas; menor que 1 ou inválido vira 1
 * @param {number} currentPage página atual, a partir de 1; fora da faixa vai para a mais próxima
 *   válida; inválida vira 1
 * @returns {Array<number | 'ellipsis'>} na ordem de exibição: `paginationWindow(7, 1)` devolve
 *   `[1, 2, 'ellipsis', 7]`
 */
export function paginationWindow(totalPages, currentPage) {
  const total = Number.isFinite(Number(totalPages)) ? Math.max(Math.trunc(Number(totalPages)), 1) : 1
  const requested = Number.isFinite(Number(currentPage)) ? Math.trunc(Number(currentPage)) : 1
  const current = Math.min(Math.max(requested, 1), total)

  const chosen = [...new Set([1, current - 1, current, current + 1, total])]
    .filter(page => page >= 1 && page <= total)
    .sort((a, b) => a - b)

  return chosen.flatMap((page, index) => {
    const gap = index === 0 ? 0 : page - chosen[index - 1] - 1
    if (gap === 0) return [page]
    return gap === 1 ? [page - 1, page] : ['ellipsis', page]
  })
}
