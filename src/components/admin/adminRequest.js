// Pedidos do painel e do relatório: faz o pedido e devolve o dado ou a falha, com o texto de
// utils/serverErrors.js. Não mostra nada na tela, não repete o pedido e não limita o tempo dele.
import { describeFailure, describeResponse, readFailureBody } from '../../utils/serverErrors.js'

/**
 * Diz se a resposta, com o corpo já lido, é uma falha.
 *
 * @param {Response} response
 * @param {unknown} data corpo JSON, ou `null` se não for JSON
 * @returns {?ReturnType<typeof describeFailure>} `null` quando deu certo; `success: false` com texto
 *   da API é uma recusa, sem status
 */
function responseFailure(response, data) {
  const { status } = response
  if (!response.ok) return describeFailure({ status, data, retryAfter: response.headers?.get('Retry-After') })
  if (data === null) return describeFailure({ status })
  if (data.success === false) return { ...describeFailure({ status: 400, data }), status: null }
  return null
}

/**
 * Faz um pedido à API; nunca lança erro.
 *
 * @param {string} url
 * @param {RequestInit} [options] as do `fetch`
 * @param {typeof fetch} [fetchFn]
 * @returns {Promise<{data: unknown} | {failure: ReturnType<typeof describeFailure>, body?: unknown}>}
 *   `body` é o JSON da resposta recusada, para quem precisa do `detail` dela
 *
 * @example
 * const { data, failure } = await adminRequest(`${API_URL}/classes`)
 */
export async function adminRequest(url, options, fetchFn = (...args) => fetch(...args)) {
  let response
  try {
    response = await (options ? fetchFn(url, options) : fetchFn(url))
  } catch (error) {
    return { failure: describeFailure({ error }) }
  }
  const data = await readFailureBody(response)
  const failure = responseFailure(response, data)
  return failure ? { failure, body: data } : { data }
}

/**
 * `fetch` que guarda a primeira falha, para as funções de `utils/` que só devolvem um texto próprio.
 *
 * @param {object} [options]
 * @param {boolean} [options.json] a resposta certa é JSON; outra coisa também conta como falha
 * @returns {{fetchFn: typeof fetch, failure: ?ReturnType<typeof describeFailure>}} `failure` é
 *   preenchido conforme os pedidos saem
 */
export function watchFailures({ json = true } = {}) {
  const watch = { failure: null }
  watch.fetchFn = async (url, options) => {
    let response
    try {
      response = await fetch(url, options)
    } catch (error) {
      watch.failure ??= describeFailure({ error })
      throw error
    }
    if (!response.ok) {
      const failure = await describeResponse(response.clone())
      watch.failure ??= failure
    } else if (json && await readFailureBody(response.clone()) === null) {
      watch.failure ??= describeFailure({ status: response.status })
    }
    return response
  }
  return watch
}
