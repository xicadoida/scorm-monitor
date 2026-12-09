// O bearer so pertence a origem e ao caminho base da API configurada.
// Comparar strings com startsWith permitiria hosts como api.exemplo.evil.
export function createAuthenticatedFetch({ nativeFetch, apiBaseUrl, baseUrl, getAccessToken, onUnauthorized }) {
  let apiUrl
  try {
    apiUrl = new URL(apiBaseUrl, baseUrl)
    if (!['http:', 'https:'].includes(apiUrl.protocol) || apiUrl.username || apiUrl.password) {
      apiUrl = null
    }
  } catch {
    apiUrl = null
  }
  const apiPath = apiUrl?.pathname.replace(/\/+$/, '') || ''

  return (resource, options = {}) => {
    let requestUrl
    try {
      const value = resource instanceof Request ? resource.url : resource
      requestUrl = new URL(value, baseUrl)
    } catch {
      // O fetch nativo continua responsavel por aceitar ou rejeitar a entrada.
      return nativeFetch(resource, options)
    }

    const isApiRequest = apiUrl && requestUrl.origin === apiUrl.origin
      && !requestUrl.username && !requestUrl.password
      && (apiPath === '' || requestUrl.pathname === apiPath || requestUrl.pathname.startsWith(`${apiPath}/`))
    const token = isApiRequest ? getAccessToken() : null
    if (!token) return nativeFetch(resource, options)

    // RequestInit.headers substitui os headers do Request, como no fetch nativo.
    const headers = new Headers(options.headers === undefined
      ? resource instanceof Request ? resource.headers : undefined
      : options.headers)
    headers.set('Authorization', `Bearer ${token}`)
    return nativeFetch(resource, { ...options, headers }).then(response => {
      // Somente uma resposta da API autenticada pode invalidar a sessao local.
      if (response.status === 401) onUnauthorized()
      return response
    })
  }
}
