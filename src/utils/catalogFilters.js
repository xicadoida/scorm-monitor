// Filtros de área e perfil (menus D4) das telas "Todos os cursos" e "Todas as trilhas". Puro: sem React
// nem DOM, para testar com Node. O vínculo "perfil pertence a qual área" vem da API (`GET /catalog/filters`,
// itens `{ name, area }`); aqui ele só é recebido, nunca inventado.

/** Filtro vazio: nenhuma área nem perfil escolhidos. */
export const EMPTY_CATALOG_FILTERS = { area: "", profile: "" }

/**
 * Áreas de um cartão para fins de filtro: a área única da trilha (`area`), quando existe;
 * senão a lista `areas` (cursos).
 */
function cardAreas(card) {
  if (card && typeof card.area === "string" && card.area) return [card.area]
  return Array.isArray(card?.areas) ? card.areas : []
}

/** Perfis de um cartão (lista vazia se faltar). */
function cardProfiles(card) {
  return Array.isArray(card?.profiles) ? card.profiles : []
}

/**
 * Aplica os filtros de área e de perfil. Valor vazio = sem filtro; com os dois, o cartão precisa casar com ambos.
 * Cartão sem área (ou sem perfil) some quando esse filtro está ligado.
 * @param {Array<{area?: string, areas?: string[], profiles?: string[]}>} cards
 * @param {{area?: string, profile?: string}} [filters]
 * @returns {Array} nova lista, na ordem original
 */
export function applyCatalogFilters(cards, { area = "", profile = "" } = {}) {
  return cards.filter(card => (!area || cardAreas(card).includes(area)) && (!profile || cardProfiles(card).includes(profile)))
}

/**
 * Quantos cartões cada opção traria, considerando o OUTRO filtro já escolhido.
 * Contagem de área aplica só o perfil; a de perfil aplica só a área. Cartão com várias áreas conta em cada uma.
 * @param {Array} cards
 * @param {{area?: string, profile?: string}} [filters]
 * @returns {{areas: Record<string, number>, profiles: Record<string, number>, allAreas: number, allProfiles: number}}
 *   `allAreas` é a contagem de "Todas as áreas" e `allProfiles` a de "Todos os perfis".
 */
export function countByOption(cards, { area = "", profile = "" } = {}) {
  const forAreas = applyCatalogFilters(cards, { profile })
  const forProfiles = applyCatalogFilters(cards, { area })
  const areas = {}
  const profiles = {}

  forAreas.forEach(card => new Set(cardAreas(card)).forEach(name => { areas[name] = (areas[name] ?? 0) + 1 }))
  forProfiles.forEach(card => new Set(cardProfiles(card)).forEach(name => { profiles[name] = (profiles[name] ?? 0) + 1 }))

  return { areas, profiles, allAreas: forAreas.length, allProfiles: forProfiles.length }
}

/**
 * Agrupa os perfis por área, para o menu Perfil sem área escolhida.
 * @param {Array<{name: string, area?: string | null}>} profileOptions perfis com a área a que pertencem
 * @returns {Array<{area: string | null, profiles: Array}>} áreas na ordem em que aparecem; perfis sem área
 *   (`area` null) formam o último grupo
 */
export function groupProfilesByArea(profileOptions) {
  const groups = new Map()
  ;(profileOptions ?? []).forEach(option => {
    const area = option?.area || null
    if (!groups.has(area)) groups.set(area, [])
    groups.get(area).push(option)
  })
  const grouped = [...groups.entries()].filter(([area]) => area !== null)
  if (groups.has(null)) grouped.push([null, groups.get(null)])
  return grouped.map(([area, profiles]) => ({ area, profiles }))
}

/**
 * Novo filtro depois de escolher uma área ("" = todas). Trocar de área limpa o perfil que não pertence a ela.
 * @param {{area: string, profile: string}} current
 * @param {string} area
 * @param {Array<{name: string, area?: string | null}>} profileOptions
 */
export function chooseArea(current, area, profileOptions) {
  const owner = profileOptions?.find(option => option.name === current.profile)?.area
  const keepProfile = current.profile && (!area || owner === area)
  return { area, profile: keepProfile ? current.profile : "" }
}

/**
 * Novo filtro depois de escolher um perfil ("" = todos). Escolher um perfil marca também a área dele;
 * limpar o perfil mantém a área.
 * @param {{area: string, profile: string}} current
 * @param {string} profile
 * @param {Array<{name: string, area?: string | null}>} profileOptions
 */
export function chooseProfile(current, profile, profileOptions) {
  if (!profile) return { area: current.area, profile: "" }
  const owner = profileOptions?.find(option => option.name === profile)?.area
  return { area: owner || current.area, profile }
}
