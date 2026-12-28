// Filtros de área e perfil (menus D4) das telas "Todos os cursos" e "Todas as trilhas", e a escolha
// preferida do aluno (aba "Conta"), que usa os mesmos menus. Puro: sem React nem DOM, para testar com Node.
// O vínculo "perfil pertence a qual área" vem da API (`GET /catalog/filters`, itens `{ name, area }`);
// aqui ele só é recebido, nunca inventado.

/**
 * Filtro vazio: nenhuma área nem perfil escolhidos. Um filtro do catálogo é sempre `{ areas, profiles }`,
 * duas listas de nomes; lista vazia = sem filtro naquele menu.
 */
export const EMPTY_CATALOG_FILTERS = { areas: [], profiles: [] }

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
 * Aplica os filtros de área e de perfil. Lista vazia = sem filtro. Dentro de cada lista basta um nome casar
 * ("ou"); entre as duas, o cartão precisa casar com ambas ("e").
 * Cartão sem área (ou sem perfil) some quando esse filtro está ligado.
 * @param {Array<{area?: string, areas?: string[], profiles?: string[]}>} cards
 * @param {{areas?: string[], profiles?: string[]}} [filters]
 * @returns {Array} nova lista, na ordem original
 */
export function applyCatalogFilters(cards, { areas = [], profiles = [] } = {}) {
  const matches = (wanted, names) => wanted.length === 0 || names.some(name => wanted.includes(name))
  return cards.filter(card => matches(areas, cardAreas(card)) && matches(profiles, cardProfiles(card)))
}

/**
 * Diz se há algum filtro ligado. Existe porque lista vazia é verdadeira em JavaScript: `filters.areas ||
 * filters.profiles` daria sempre "há filtro".
 * @param {{areas?: string[], profiles?: string[]}} [filters]
 * @returns {boolean}
 */
export function hasCatalogFilters({ areas = [], profiles = [] } = {}) {
  return areas.length > 0 || profiles.length > 0
}

/**
 * Quantos cartões cada opção traria, considerando o OUTRO filtro já escolhido (com vários nomes, a união).
 * Contagem de área aplica só os perfis; a de perfil aplica só as áreas. Cartão com várias áreas conta em cada uma.
 * @param {Array} cards
 * @param {{areas?: string[], profiles?: string[]}} [filters]
 * @returns {{areas: Record<string, number>, profiles: Record<string, number>, allAreas: number, allProfiles: number}}
 *   `allAreas` é a contagem de "Todas as áreas" e `allProfiles` a de "Todos os perfis".
 */
export function countByOption(cards, { areas: chosenAreas = [], profiles: chosenProfiles = [] } = {}) {
  const forAreas = applyCatalogFilters(cards, { profiles: chosenProfiles })
  const forProfiles = applyCatalogFilters(cards, { areas: chosenAreas })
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
 * Novo filtro depois de escolher uma opção no menu Área ("" = todas). O menu passa a ter essa área só,
 * mesmo que antes viessem várias da preferência; ficam os perfis que pertencem a ela.
 * @param {{areas: string[], profiles: string[]}} current
 * @param {string} area
 * @param {Array<{name: string, area?: string | null}>} profileOptions
 * @returns {{areas: string[], profiles: string[]}}
 */
export function chooseArea(current, area, profileOptions) {
  if (!area) return { areas: [], profiles: current.profiles }
  const ownerOf = name => profileOptions?.find(option => option.name === name)?.area
  return { areas: [area], profiles: current.profiles.filter(name => ownerOf(name) === area) }
}

/**
 * Novo filtro depois de escolher uma opção no menu Perfil ("" = todos). O menu passa a ter esse perfil só.
 * Com no máximo uma área marcada, a área do perfil é marcada junto; com várias, as áreas ficam como estão,
 * porque o perfil escolhido já é de uma delas. Limpar o perfil mantém as áreas.
 * @param {{areas: string[], profiles: string[]}} current
 * @param {string} profile
 * @param {Array<{name: string, area?: string | null}>} profileOptions
 * @returns {{areas: string[], profiles: string[]}}
 */
export function chooseProfile(current, profile, profileOptions) {
  if (!profile) return { areas: current.areas, profiles: [] }
  const owner = profileOptions?.find(option => option.name === profile)?.area
  const areas = current.areas.length <= 1 && owner ? [owner] : current.areas
  return { areas, profiles: [profile] }
}

/**
 * Corpo do `PUT /students/{código}/preferences`. As quatro chaves vão sempre. `areas` e `profiles` são a
 * escolha inteira; `area` e `profile` repetem um nome só para a API que ainda não lê listas: ela ignora
 * chaves desconhecidas, e um corpo só com listas apagaria a preferência respondendo 200.
 * @param {{areas?: string[], profiles?: string[]}} [choice] áreas e perfis marcados
 * @param {Array<{name: string, area?: string | null}>} [profileOptions] perfis com a área a que pertencem
 * @returns {{areas: string[], profiles: string[], area: string | null, profile: string | null}} `area` é a
 *   primeira área e `profile` o primeiro perfil dela (sem área marcada, o primeiro perfil); `null` se não há
 */
export function preferencesBody({ areas = [], profiles = [] } = {}, profileOptions = []) {
  const area = areas[0] ?? null
  const ownerOf = name => profileOptions.find(option => option.name === name)?.area
  const profile = area ? profiles.find(name => ownerOf(name) === area) : profiles[0]
  return { areas: [...areas], profiles: [...profiles], area, profile: profile ?? null }
}

/**
 * Lê a resposta do `GET` ou do `PUT /students/{código}/preferences`.
 * Resposta antiga (só `area` e `profile`) vira listas de um item.
 * @param {unknown} data corpo JSON já interpretado
 * @returns {{areas: string[], profiles: string[]} | null} a escolha inteira (listas vazias = sem
 *   preferência). `null` se o corpo não for uma preferência, para não passar por "sem preferência"
 */
export function readPreferences(data) {
  if (!data || typeof data !== "object") return null
  const names = list => list.filter(name => typeof name === "string" && name)
  if (Array.isArray(data.areas) && Array.isArray(data.profiles)) {
    return { areas: names(data.areas), profiles: names(data.profiles) }
  }
  if (!("area" in data) || !("profile" in data)) return null
  return { areas: names([data.area]), profiles: names([data.profile]) }
}

/**
 * Filtro com que as abas do catálogo abrem: todas as áreas e perfis da preferência gravada, sem os nomes
 * que não estão nas opções. Cada nome é conferido sozinho, então uma área que saiu do catálogo não leva
 * junto um perfil válido.
 * @param {{areas: string[], profiles: string[]} | null} preferences `null` = sem preferência ou ainda não lida
 * @param {{areas: Array<{name: string}>, profiles: Array<{name: string}>}} options opções de `GET /catalog/filters`;
 *   enquanto não chegam, nada é marcado
 * @returns {{areas: string[], profiles: string[]}}
 */
export function initialCatalogFilters(preferences, options) {
  const known = (list, names) => (names ?? []).filter(name => list?.some(option => option.name === name))
  return {
    areas: known(options?.areas, preferences?.areas),
    profiles: known(options?.profiles, preferences?.profiles)
  }
}

/** Primeiro texto da linha abaixo dos filtros. */
export const PREFERENCE_NOTE = "Vindo da sua preferência. Para mudar de vez, use a aba Conta."

/** Compara duas listas de nomes sem olhar a ordem. */
function sameNames(a, b) {
  return a.length === b.length && a.every(name => b.includes(name))
}

/**
 * Textos da linha abaixo dos menus de uma aba do catálogo.
 * @param {object} state
 * @param {{areas: string[], profiles: string[]}} state.filters filtro marcado nos menus
 * @param {{areas: string[], profiles: string[]}} state.initial filtro que veio da preferência (`initialCatalogFilters`)
 * @param {number} state.shown cartões depois dos filtros e da busca
 * @param {number} state.total cartões da aba antes dos filtros
 * @param {string} state.singular palavra para um cartão ("curso", "trilha")
 * @param {string} state.plural palavra para vários
 * @returns {{note: string, count: string} | null} `null` sem filtro marcado ou com a aba vazia (não há
 *   linha); `note` é "" quando o filtro deixou de ser o da preferência
 */
export function catalogFilterSummary({ filters, initial, shown, total, singular, plural }) {
  if (!hasCatalogFilters(filters) || !total) return null
  const fromPreference = sameNames(filters.areas, initial.areas) && sameNames(filters.profiles, initial.profiles)
  return {
    note: fromPreference ? PREFERENCE_NOTE : "",
    count: `Mostrando ${shown} de ${total} ${total === 1 ? singular : plural}.`
  }
}
