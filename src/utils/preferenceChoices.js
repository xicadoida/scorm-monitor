// Escolha de várias áreas e perfis preferidos (seção "Área e perfis preferidos" da aba "Conta"): marcar,
// desmarcar, perfis oferecidos e texto do gatilho dos menus. Puro: sem React nem DOM. Não monta o corpo do
// `PUT` nem lê a resposta da API (isso é de catalogFilters.js) e não filtra o catálogo.
import { groupProfilesByArea } from "./catalogFilters.js"

/** Escolha vazia: nenhuma área nem perfil marcados. */
export const EMPTY_PREFERENCE_CHOICE = { areas: [], profiles: [] }

/**
 * Põe os nomes na ordem das opções, para a escolha não depender da ordem dos cliques (a API devolve
 * sempre na mesma ordem). Nome que não está nas opções vai para o fim.
 */
function inOptionOrder(names, options) {
  const position = name => {
    const index = (options ?? []).findIndex(option => option.name === name)
    return index === -1 ? Number.MAX_SAFE_INTEGER : index
  }
  return [...names].sort((a, b) => position(a) - position(b))
}

/**
 * Marca ou desmarca uma área. Desmarcar uma área desmarca os perfis dela.
 * @param {{areas: string[], profiles: string[]}} choice escolha atual
 * @param {string} area nome da área clicada
 * @param {{areas: Array<{name: string}>, profiles: Array<{name: string, area?: string | null}>}} options
 *   opções de `GET /catalog/filters`
 * @returns {{areas: string[], profiles: string[]}} nova escolha, na ordem das opções
 */
export function toggleArea(choice, area, options) {
  if (!choice.areas.includes(area)) {
    return { areas: inOptionOrder([...choice.areas, area], options?.areas), profiles: choice.profiles }
  }
  const owned = new Set((options?.profiles ?? []).filter(profile => profile.area === area).map(profile => profile.name))
  return {
    areas: choice.areas.filter(name => name !== area),
    profiles: choice.profiles.filter(name => !owned.has(name))
  }
}

/**
 * Marca ou desmarca um perfil. Marcar um perfil marca também a área dele; desmarcar mantém as áreas.
 * @param {{areas: string[], profiles: string[]}} choice escolha atual
 * @param {string} profile nome do perfil clicado
 * @param {{areas: Array<{name: string}>, profiles: Array<{name: string, area?: string | null}>}} options
 * @returns {{areas: string[], profiles: string[]}} nova escolha, na ordem das opções
 */
export function toggleProfile(choice, profile, options) {
  if (choice.profiles.includes(profile)) {
    return { areas: choice.areas, profiles: choice.profiles.filter(name => name !== profile) }
  }
  const owner = options?.profiles?.find(option => option.name === profile)?.area
  const areas = owner && !choice.areas.includes(owner) ? [...choice.areas, owner] : choice.areas
  return {
    areas: inOptionOrder(areas, options?.areas),
    profiles: inOptionOrder([...choice.profiles, profile], options?.profiles)
  }
}

/**
 * Perfis que o menu "Perfis" oferece, agrupados por área. Com área marcada, só os perfis das áreas
 * marcadas; sem nenhuma, todos (como no menu do catálogo).
 * @param {{areas: string[], profiles: string[]}} choice escolha atual
 * @param {Array<{name: string, area?: string | null}>} profileOptions perfis com a área a que pertencem
 * @returns {Array<{area: string | null, profiles: Array}>} grupos na ordem das opções
 */
export function offeredProfiles(choice, profileOptions) {
  if (choice.areas.length === 0) return groupProfilesByArea(profileOptions)
  // Perfil já marcado que não é de nenhuma área marcada (perfil sem área) continua à vista: senão ele
  // seria gravado sem o aluno ter como vê-lo ou desmarcá-lo.
  const offered = (profileOptions ?? []).filter(
    option => choice.areas.includes(option.area) || choice.profiles.includes(option.name)
  )
  return groupProfilesByArea(offered)
}

/**
 * Texto do gatilho de um menu de escolha múltipla.
 * @param {string[]} names nomes marcados
 * @param {string} emptyLabel texto sem nada marcado ("Áreas", "Perfis")
 * @param {string} plural palavra para vários ("áreas", "perfis")
 * @returns {string} `emptyLabel`, o nome (uma escolha) ou "N áreas" / "N perfis"
 */
export function choiceLabel(names, emptyLabel, plural) {
  if (names.length === 0) return emptyLabel
  return names.length === 1 ? names[0] : `${names.length} ${plural}`
}

/**
 * Lista nomes em texto corrido, para o resumo da seção.
 * @param {string[]} names
 * @returns {string} "A", "A e B" ou "A, B e mais N"
 */
export function joinNames(names) {
  if (names.length <= 1) return names[0] ?? ""
  if (names.length === 2) return `${names[0]} e ${names[1]}`
  return `${names[0]}, ${names[1]} e mais ${names.length - 2}`
}
