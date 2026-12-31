// Falhas de pedido em português: transforma status HTTP, corpo da resposta ou exceção do `fetch`
// em título, mensagem e categoria. Não faz pedidos, não mostra nada na tela e não toca em React
// nem no DOM.

/**
 * Dicionário das falhas. A chave é o status HTTP que dá o texto (vale também para os vizinhos,
 * ver `keyForStatus`) ou o tipo de falha sem resposta. Em `429`, `{tempo}` é trocado pela espera.
 */
export const ERROR_TEXTS = {
  400: { title: 'Pedido inválido', message: 'Não foi possível entender esse pedido.' },
  401: { title: 'Sessão expirada', message: 'Sua sessão expirou. Entre de novo para continuar.' },
  403: { title: 'Acesso negado', message: 'Você não tem permissão para fazer isso.' },
  404: { title: 'Não encontrado', message: 'Não encontramos o que você procurou.' },
  409: { title: 'Conflito', message: 'Isso entrou em conflito com algo que já existe.' },
  413: { title: 'Arquivo grande demais', message: 'O arquivo é grande demais para enviar.' },
  422: { title: 'Dados inválidos', message: 'Confira os dados informados e tente de novo.' },
  429: { title: 'Muitas tentativas', message: 'Muitas tentativas seguidas. Aguarde {tempo} e tente de novo.' },
  500: { title: 'Erro interno', message: 'Algo deu errado do nosso lado. Tente novamente em instantes.' },
  502: { title: 'Servidor sem resposta', message: 'O servidor não respondeu. Tente de novo em instantes.' },
  503: { title: 'Serviço indisponível', message: 'Estamos em manutenção. Volte a tentar em alguns minutos.' },
  offline: { title: 'Sem conexão', message: 'Sem conexão com a internet. Confira sua rede e tente de novo.' },
  unreachable: { title: 'Servidor fora do ar', message: 'Não foi possível falar com o servidor. Tente de novo em instantes.' },
  timeout: { title: 'Demorou demais', message: 'O servidor demorou a responder. Tente de novo.' },
}

const KINDS = {
  400: 'invalid',
  401: 'session',
  403: 'forbidden',
  404: 'not_found',
  409: 'conflict',
  413: 'invalid',
  422: 'invalid',
  429: 'rate_limit',
  500: 'server',
  502: 'server',
  503: 'maintenance',
  offline: 'offline',
  unreachable: 'unreachable',
  timeout: 'timeout',
}

const RETRYABLE_KINDS = ['offline', 'unreachable', 'timeout', 'rate_limit', 'server', 'maintenance']

// Status 4xx que ignoram o texto da API: o texto fixo já diz o que fazer. Os 5xx também nunca
// mostram o corpo (página de proxy, rastreio, texto em inglês), pela regra em `describeFailure`.
const FIXED_TEXT_STATUSES = [401, 413, 429]

/** Escolhe a linha do dicionário para um status de erro (4xx ou 5xx). */
function keyForStatus(status) {
  if (status === 504) return '502'
  if (Object.hasOwn(ERROR_TEXTS, status)) return String(status)
  return status >= 500 ? '500' : '400'
}

/** Escolhe a linha do dicionário para a falha, com ou sem resposta do servidor. */
function keyForFailure(status, error, online) {
  if (error?.name === 'AbortError' || error?.name === 'TimeoutError') return 'timeout'
  if (status >= 400) return keyForStatus(status)
  // Houve resposta de sucesso, mas ela não pôde ser usada (ex.: página de proxy no lugar do JSON).
  if (status) return '500'
  return (online ?? globalThis.navigator?.onLine) === false ? 'offline' : 'unreachable'
}

/** Texto próprio que a API mandou em `message` ou em `detail`; `null` quando não há. */
function apiText(data) {
  return [data?.message, data?.detail].find(value => typeof value === 'string' && value.trim()) ?? null
}

/** Lê os segundos do `Retry-After`; `null` se ausente ou sem um número positivo. */
function retrySeconds(value) {
  const seconds = Math.ceil(Number(value))
  return Number.isFinite(seconds) && seconds > 0 ? seconds : null
}

/** Escreve a espera: segundos até 90, minutos (arredondados para cima) acima disso. */
function waitText(seconds) {
  if (seconds === null) return 'um pouco'
  if (seconds > 90) return `${Math.ceil(seconds / 60)} minutos`
  return seconds === 1 ? '1 segundo' : `${seconds} segundos`
}

/**
 * Lê o corpo JSON de uma resposta sem lançar erro.
 *
 * @param {Response} response resposta ainda não lida (o corpo é consumido aqui)
 * @returns {Promise<unknown>} o JSON lido, ou `null` se o corpo não for JSON ou já tiver sido lido
 */
export async function readFailureBody(response) {
  try {
    return await response.json()
  } catch {
    return null
  }
}

/**
 * Descreve uma falha de pedido em português.
 *
 * Nos 4xx vale o texto da API, menos em 401, 413 e 429; nos 5xx, sempre o texto do dicionário.
 *
 * @param {object} [failure]
 * @param {number} [failure.status] status HTTP; ausente quando não houve resposta
 * @param {{message?: string, detail?: string|Array<object>}|null} [failure.data] corpo da resposta:
 *   `{message}`, `{detail: 'texto'}` ou `{detail: [...]}` (lista de validação, que fica com o texto
 *   fixo do status); `message` tem precedência sobre `detail`
 * @param {Error} [failure.error] exceção do `fetch`; `AbortError` e `TimeoutError` contam como
 *   tempo esgotado, então quem cancela por outro motivo não deve chamar esta função
 * @param {boolean} [failure.online] substitui `navigator.onLine`
 * @param {number|string|null} [failure.retryAfter] valor do cabeçalho `Retry-After`, em segundos
 * @returns {{
 *   kind: 'offline'|'unreachable'|'timeout'|'session'|'forbidden'|'not_found'|'conflict'|'invalid'
 *     |'rate_limit'|'server'|'maintenance',
 *   status: number|null,
 *   title: string,
 *   message: string,
 *   retryAfter: number|null,
 *   retryable: boolean
 * }}
 *
 * @example
 * describeFailure({ status: 409, data: { message: 'Esta pessoa já tem este cargo.' } }).message
 * // 'Esta pessoa já tem este cargo.'
 */
export function describeFailure({ status, data, error, online, retryAfter } = {}) {
  const key = keyForFailure(status, error, online)
  const kind = KINDS[key]
  const seconds = retrySeconds(retryAfter)
  const showsApiText = status >= 400 && status < 500 && kind !== 'timeout'
    && !FIXED_TEXT_STATUSES.includes(status)

  return {
    kind,
    status: status || null,
    title: ERROR_TEXTS[key].title,
    message: (showsApiText && apiText(data))
      || ERROR_TEXTS[key].message.replace('{tempo}', waitText(seconds)),
    retryAfter: seconds,
    retryable: RETRYABLE_KINDS.includes(kind),
  }
}

/**
 * Lê o corpo e o `Retry-After` de uma resposta com falha e a descreve.
 *
 * @param {Response} response resposta ainda não lida
 * @param {{online?: boolean}} [options]
 * @returns {Promise<ReturnType<typeof describeFailure>>}
 */
export async function describeResponse(response, { online } = {}) {
  const data = await readFailureBody(response)
  return describeFailure({
    status: response.status,
    data,
    online,
    retryAfter: response.headers.get('Retry-After'),
  })
}
