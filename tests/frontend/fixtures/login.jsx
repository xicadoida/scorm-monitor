import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import LoginPage from '/src/pages/LoginPage.jsx'

const mode = new URLSearchParams(location.search).get('mode') || 'legacy'
const fixtureLogo = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="250" height="56"><text x="125" y="34" text-anchor="middle" font-family="Arial" font-weight="bold" font-size="22" fill="#152a47">Evento fictício</text></svg>')
// Não há API, armazenamento real de usuários nem envio de e-mail neste fixture.
window.fetch = async (url, options) => {
  const body = JSON.parse(options.body)
  document.getElementById('qa-result').textContent = JSON.stringify({ url, body })
  if (url.endsWith('/auth/login')) {
    if (mode === 'invalid') return Response.json({ success: false, message: 'E-mail ou senha inválidos.' })
    if (mode === 'confirmed') return Response.json({ success: true, access_token: 'fixture-only', student: { name: 'Conta fictícia' } })
    return Response.json({ success: false,
      message: 'Confirme seu e-mail antes de entrar. Use a opcao de reenviar confirmacao se necessario.',
      ...(mode === 'current' ? { requires_email_verification: true } : {}) })
  }
  if (mode === 'limited') return Response.json({ success: false }, { status: 429, headers: { 'Retry-After': '90' } })
  return Response.json({ success: true, message: 'Se houver uma conta elegível, enviaremos as instruções.' })
}

// `?envs=1|2|3` liga a bolinha de ambientes com esse número de outros ambientes (padrão: sem bolinha).
// A escolha só é registrada em #qa-selected (sem navegar); escolher o IAClube repete o que o App faz:
// mostra o login do IAClube sem recarregar e leva o endereço a "/".
const envCount = Number(new URLSearchParams(location.search).get('envs') || 0)
const fixtureEnvironments = [
  { kind: 'platform', name: 'IAClube', slug: null, icon_url: null, color_primary: null },
  { kind: 'event', name: 'Arctel', slug: 'arctel', icon_url: null, color_primary: '#112233' },
  { kind: 'event', name: 'Beta Summit', slug: 'beta', icon_url: null, color_primary: '#63BF7F' }
].slice(0, envCount)
const fixtureEvent = { name: 'Evento fictício', slug: 'fixture-event', color_primary: '#60bd86', logo_url: fixtureLogo }

export default function Fixture() {
  const [loggedIn, setLoggedIn] = useState(false)
  const [event, setEvent] = useState(fixtureEvent)
  const selectEnvironment = environment => {
    document.getElementById('qa-selected').textContent = environment.kind === 'platform' ? 'platform' : environment.slug
    if (environment.kind === 'platform') {
      setEvent(null)
      history.replaceState({}, '', '/')
    }
  }
  return loggedIn ? <p>Sessão fictícia iniciada</p> : <LoginPage
    API_URL="/fixture-api"
    event={event}
    otherEnvironments={fixtureEnvironments}
    onSelectEnvironment={selectEnvironment}
    onLogin={() => setLoggedIn(true)}
  />
}

createRoot(document.getElementById('root')).render(<Fixture />)
