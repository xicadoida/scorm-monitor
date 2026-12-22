// Regras puras do cabeçalho recolhível do curso (PlayerHeader): itens do menu, logo e dica de primeira vez.
// Sem React nem DOM, para testar com Node. Não decide rota: só devolve chaves e rótulos.
import { IACLUBE_TABS } from './homeCourses.js'
import { buildEventTabs } from './homeEvent.js'

/** Caminho da logo do IAClube, usada só quando não há evento. */
export const IACLUBE_LOGO_SRC = "/logo-iaclube.png"

/**
 * Itens (pílulas) do menu do cabeçalho do curso, sem o botão de sair.
 * IAClube (sem evento): Início, Meus Cursos, Cursos, Trilhas, Conta. Evento: Início, Meus {itens},
 * Todos os {itens}, Conta, com {itens} vindo de `item_name`. As chaves são as abas do Dashboard.
 * Os rótulos saem das mesmas listas das homes (IACLUBE_TABS e buildEventTabs), para não divergir.
 * @param {{item_name?: string | null} | null | undefined} event evento atual; vazio vale IAClube
 * @returns {Array<{key: string, label: string}>}
 */
export function buildPlayerNavItems(event) {
  if (event) return buildEventTabs(event.item_name)
  const [inicio, ...rest] = IACLUBE_TABS
  return [inicio, { key: "meus-cursos", label: "Meus Cursos" }, ...rest]
}

/** Chave do localStorage que guarda só "a dica do menu já foi mostrada" (sem dado pessoal). */
export const PLAYER_HINT_STORAGE_KEY = "lms_player_hint_seen"

/**
 * Decide se a dica "Menu da plataforma" deve aparecer: só na primeira abertura de um curso.
 * Sem armazenamento (nulo ou que lança erro), devolve false: sem como lembrar, a dica
 * apareceria em toda abertura.
 * @param {{getItem: (key: string) => string | null} | null | undefined} storage
 * @returns {boolean}
 */
export function shouldShowPlayerHint(storage) {
  if (!storage) return false
  try {
    return storage.getItem(PLAYER_HINT_STORAGE_KEY) !== "1"
  } catch {
    return false
  }
}

/**
 * Marca a dica como vista, para não aparecer de novo. Falha de armazenamento é ignorada.
 * @param {{setItem: (key: string, value: string) => void} | null | undefined} storage
 */
export function markPlayerHintSeen(storage) {
  if (!storage) return
  try {
    storage.setItem(PLAYER_HINT_STORAGE_KEY, "1")
  } catch {
    // Sem armazenamento a dica simplesmente não é lembrada (shouldShowPlayerHint já cobre).
  }
}

/**
 * Endereço da logo do cabeçalho. Evento sem logo devolve null (espaço vazio): a logo do
 * IAClube nunca aparece dentro de um evento.
 * @param {{logo_url?: string | null} | null | undefined} event evento atual; vazio vale IAClube
 * @returns {string | null}
 */
export function playerLogoSrc(event) {
  if (!event) return IACLUBE_LOGO_SRC
  return event.logo_url || null
}
