import { createRoot } from 'react-dom/client'
import App from '/src/App.jsx'
import { createAuthenticatedFetch } from '/src/utils/authenticatedFetch.js'

// A configuração e o token são fictícios e injetados pelo processo de teste,
// não pelo servidor de arquivos, nem pelo bundle entregue ao conteúdo.
const config = window.fixtureGatewayConfig
const nativeFetch = window.fetch.bind(window)
localStorage.setItem('accessToken', config.token)
localStorage.setItem('loggedStudent', JSON.stringify(config.student))
const authenticated = createAuthenticatedFetch({ nativeFetch, apiBaseUrl: config.apiOrigin,
  baseUrl: location.href, getAccessToken: () => localStorage.getItem('accessToken'), onUnauthorized: () => {} })
window.fixtureGatewayLaunches = []
window.fixtureGatewayMessages = []
window.addEventListener('message', event => window.fixtureGatewayMessages.push(event.data))
window.fetch = async (resource, options) => {
  const source = new URL(resource, location.origin)
  const target = config.apiOrigin + source.pathname + source.search
  const response = await authenticated(target, options)
  if (source.pathname === '/scorm/launches' && response.ok) window.fixtureGatewayLaunches.push(await response.clone().json())
  if (source.pathname === '/sessions/start' && response.ok) window.fixtureGatewaySessionId = (await response.clone().json()).session_id
  return response
}
// Beacon não suporta o bearer; saída da fixture não envia a outro serviço.
Object.defineProperty(navigator, 'sendBeacon', { value: () => true, configurable: true })
createRoot(document.getElementById('root')).render(<App scormGatewayOrigin={config.gatewayOrigin} />)
