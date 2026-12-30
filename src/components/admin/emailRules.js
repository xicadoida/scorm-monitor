// Regras da tela `Regras automáticas`: campos e variáveis do e-mail, recusas da API e as chamadas de
// `/email-rules`. Sem React nem DOM; os textos padrão e a montagem do e-mail são da API.
import { adminRequest } from './adminRequest.js'

/** Campos do e-mail, na ordem do formulário; `max` é o limite que a API aceita. */
export const EMAIL_FIELDS = [
  { key: 'subject', label: 'Assunto', max: 200 },
  { key: 'title', label: 'Título', max: 200 },
  { key: 'body', label: 'Texto', max: 4000, rows: 5 },
  { key: 'button', label: 'Texto do botão', max: 60 },
  { key: 'footer', label: 'Rodapé', max: 500, rows: 3 },
]

/**
 * Variáveis que a camada aceita: o IAClube não tem `{evento}` e o evento não tem `{trilha}`.
 * @param {?number} eventId nulo na regra do IAClube
 * @returns {string[]}
 */
export function layerVariables(eventId) {
  return ['{nome}', '{curso}', eventId == null ? '{trilha}' : '{evento}', '{dias}']
}

/**
 * Coloca a variável no lugar do trecho selecionado.
 * @returns {{value: string, caret: number}} `caret` é onde o cursor deve ficar
 */
export function insertVariable(value, variable, start = value.length, end = start) {
  return { value: value.slice(0, start) + variable + value.slice(end), caret: start + variable.length }
}

/** Diz se o formulário difere do texto gravado. */
export function changedFields(saved, draft) {
  return EMAIL_FIELDS.some(({ key }) => saved[key] !== draft[key])
}

/**
 * Leva a recusa da API para junto do campo. A recusa de variável vem em texto e cita os nomes; a de
 * validação vem em lista, com o campo em `loc`.
 * @param {unknown} detail `detail` da resposta
 * @param {Record<string, string>} draft textos enviados
 * @returns {{fields: Record<string, string>, message: string}} `message` é o que não tem campo
 */
export function refusalByField(detail, draft) {
  const fields = {}
  if (Array.isArray(detail)) {
    for (const item of detail) {
      // O campo é o último item de `loc`: o primeiro é sempre "body", o corpo do pedido.
      const field = EMAIL_FIELDS.find(({ key }) => item?.loc?.at(-1) === key)
      if (field) fields[field.key] = `Texto não aceito. Use até ${field.max} caracteres.`
    }
  } else if (typeof detail === 'string') {
    const names = detail.match(/\{[^{}]+\}/g) ?? []
    for (const { key } of EMAIL_FIELDS) {
      if (names.some(name => draft[key]?.includes(name))) fields[key] = detail
    }
  }
  if (Object.keys(fields).length > 0) return { fields, message: '' }
  return { fields, message: typeof detail === 'string' && detail ? detail : 'A API recusou o pedido.' }
}

/**
 * Chama uma rota de `/email-rules`.
 * @param {Function} fetchFn o fetch que já envia o bearer
 * @param {string} url
 * @param {string} [method]
 * @param {object} [body] vai como JSON
 * @returns {Promise<{data: object} | {detail: unknown, failure: object}>} `detail` é a lista de
 *   validação da API (422) ou a mensagem de `failure`, que vem de serverErrors.js
 */
export async function callEmailRules(fetchFn, url, method = 'GET', body) {
  const { data, failure, body: refused } = await adminRequest(url, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  }, fetchFn)
  if (!failure) return { data }
  // Só a lista de validação vai como veio, para `refusalByField` achar o campo.
  const list = failure.status === 422 && Array.isArray(refused?.detail)
  return { detail: list ? refused.detail : failure.message, failure }
}

/**
 * Endereço de uma regra. No `DELETE` o evento vai na URL; nas outras rotas, no corpo.
 * @param {string} apiUrl
 * @param {string} rule chave da regra
 * @param {string} [suffix] `/preview` ou `/test`
 */
export function ruleUrl(apiUrl, rule, suffix = '') {
  return `${apiUrl}/email-rules/${encodeURIComponent(rule)}${suffix}`
}
