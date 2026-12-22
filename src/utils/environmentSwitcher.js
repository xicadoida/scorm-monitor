// Regras puras da bolinha de ambientes da tela de login: quem aparece, em que ordem e quando o ícone gira.
// Nao toca em React nem no DOM; o desenho fica em components/EnvironmentSwitcher.jsx.

import { LOGIN_NAVY, safeLoginColor } from './loginTheme.js'

/** Intervalo, em milissegundos, entre uma troca de ícone e a próxima na bolinha. */
export const ROTATION_INTERVAL_MS = 3000

/**
 * Tira da lista pública o ambiente em que a pessoa está, mantendo a ordem recebida.
 * @param {Array<{kind: string, slug: string|null}>} environments lista de `normalizeEnvironments`
 * @param {string | null | undefined} currentSlug slug do evento atual; vazio significa que o atual é o IAClube
 * @returns {Array<object>} os outros ambientes (lista vazia se não sobrar nenhum)
 */
export function otherEnvironments(environments, currentSlug) {
  if (!Array.isArray(environments)) return []
  const current = String(currentSlug ?? '').trim().toLowerCase()
  return environments.filter(item => {
    if (!item) return false
    if (!current) return item.kind !== 'platform'
    return !(item.kind === 'event' && String(item.slug ?? '').toLowerCase() === current)
  })
}

/**
 * Próxima posição do rodízio de ícones, em ciclo fechado.
 * @param {number} index posição atual
 * @param {number} count quantidade de ambientes no rodízio
 * @returns {number} `(index + 1) % count`, ou 0 se `count` for 0 ou 1
 */
export function nextRotationIndex(index, count) {
  if (!(count > 1)) return 0
  return (index + 1) % count
}

/**
 * Diz se o ícone da bolinha deve girar: só com 2 ou mais ambientes, lista fechada
 * e sem preferência por menos movimento.
 */
export function shouldRotate({ count, open, reducedMotion }) {
  return count >= 2 && !open && !reducedMotion
}

/** Cor do ambiente na borda do círculo: azul-escuro do IAClube ou a cor primária (validada) do evento. */
export function environmentColor(environment) {
  return environment.kind === 'platform' ? LOGIN_NAVY : safeLoginColor(environment.color_primary)
}

/** Chave estável de um ambiente na lista: `platform` ou o `slug` do evento. */
export function environmentKey(environment) {
  return environment.kind === 'platform' ? 'platform' : environment.slug
}
