// Regras puras da tela de escolha de ambiente (primeira tela do site na raiz).
// Nao toca em React nem no DOM: recebe fetch e valores por parametro.

import { pathForEvent } from './switchEvent.js'

/** Ícone do IAClube, servido de public/. */
export const PLATFORM_ICON_SRC = '/icon-iaclube.png'

/** Espera máxima pela lista antes de seguir para o login, como se a API falhasse. */
export const ENVIRONMENTS_TIMEOUT_MS = 8000

/**
 * Letra mostrada no círculo de um ambiente sem ícone: a primeira do nome, em maiúscula.
 * @param {string | null | undefined} name nome do ambiente
 * @returns {string} uma letra (ou símbolo) ou '?' se o nome estiver vazio
 */
export function environmentInitial(name) {
  const first = Array.from(String(name ?? '').trim())[0]
  return first ? first.toLocaleUpperCase('pt-BR') : '?'
}

/**
 * Confere a resposta de GET /environments e devolve só itens bem formados, na ordem recebida.
 * Evento sem slug é descartado, porque a escolha leva a `/<slug>`.
 * @param {unknown} payload corpo JSON da resposta
 * @returns {Array<{kind: 'platform'|'event', name: string, slug: string|null, icon_url: string|null, color_primary: string|null}>}
 */
export function normalizeEnvironments(payload) {
  const list = payload && Array.isArray(payload.environments) ? payload.environments : []
  const result = []
  for (const item of list) {
    if (!item || typeof item.name !== 'string' || !item.name.trim()) continue
    if (item.kind === 'platform') {
      result.push({ kind: 'platform', name: item.name, slug: null, icon_url: null, color_primary: null })
    } else if (item.kind === 'event' && typeof item.slug === 'string' && item.slug.trim()) {
      result.push({
        kind: 'event',
        name: item.name,
        slug: item.slug,
        icon_url: typeof item.icon_url === 'string' && item.icon_url ? item.icon_url : null,
        color_primary: typeof item.color_primary === 'string' && item.color_primary ? item.color_primary : null,
      })
    }
  }
  return result
}

/** Verdadeiro se a lista tem ao menos um evento (só o IAClube não justifica a escolha). */
export function hasEventEnvironments(environments) {
  return Array.isArray(environments) && environments.some(item => item.kind === 'event')
}

/**
 * Diz se a escolha de ambiente pode ser oferecida neste contexto, antes de ler a lista.
 * Só vale em `/`, sem sessão salva, sem `reset_token`, sem token de confirmação de
 * e-mail e sem código de curso no endereço.
 * @param {object} context
 * @param {string} context.pathname caminho atual (`window.location.pathname`)
 * @param {boolean} context.hasSession há sessão salva (usuário e token)
 * @param {string | null} context.resetToken
 * @param {string | null} context.verificationToken
 * @param {string | null} context.courseCode código de curso do endereço (`?curso=`)
 */
export function canOfferChooser({ pathname, hasSession, resetToken, verificationToken, courseCode }) {
  const onRoot = String(pathname ?? '/').replace(/\/+$/, '') === ''
  return onRoot && !hasSession && !resetToken && !verificationToken && !courseCode
}

/** Decide se a tela de escolha aparece: contexto permitido e ao menos um evento na lista. */
export function shouldShowChooser(context, environments) {
  return canOfferChooser(context) && hasEventEnvironments(environments)
}

/**
 * Busca a lista pública de ambientes. Nunca lança: rede, erro da API, resposta
 * inválida ou demora acima do limite devolvem lista vazia, e o login abre como hoje.
 * @param {object} args
 * @param {Function} args.fetchFn fetch (o do navegador ou um dublê)
 * @param {string} args.apiUrl base da API
 * @param {number} [args.timeoutMs] espera máxima em milissegundos
 * @returns {Promise<ReturnType<typeof normalizeEnvironments>>}
 */
export async function fetchEnvironments({ fetchFn, apiUrl, timeoutMs = ENVIRONMENTS_TIMEOUT_MS }) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetchFn(`${apiUrl}/environments`, { signal: controller.signal })
    if (!response.ok) return []
    return normalizeEnvironments(await response.json())
  } catch {
    return []
  } finally {
    clearTimeout(timer)
  }
}

/**
 * Imagem do círculo de um ambiente: o ícone fixo do IAClube, o `icon_url` do evento
 * ou null (a tela mostra a inicial do nome).
 */
export function environmentIconSrc(environment) {
  if (environment.kind === 'platform') return PLATFORM_ICON_SRC
  return environment.icon_url || null
}

/** Endereço de destino de um evento: `/<slug>`. O IAClube não navega (null). */
export function environmentPath(environment) {
  return environment.kind === 'event' ? pathForEvent(environment.slug) : null
}
