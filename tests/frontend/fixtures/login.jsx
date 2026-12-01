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
    if (mode === 'confirmed') return Response.json({ success: true, access_token: 'fixture-only', student: { name: 'Conta fictícia' } })
    return Response.json({ success: false,
      message: 'Confirme seu e-mail antes de entrar. Use a opcao de reenviar confirmacao se necessario.',
      ...(mode === 'current' ? { requires_email_verification: true } : {}) })
  }
  if (mode === 'limited') return Response.json({ success: false }, { status: 429, headers: { 'Retry-After': '90' } })
  return Response.json({ success: true, message: 'Se houver uma conta elegível, enviaremos as instruções.' })
}

export default function Fixture() {
  const [loggedIn, setLoggedIn] = useState(false)
  return loggedIn ? <p>Sessão fictícia iniciada</p> : <LoginPage
    API_URL="/fixture-api"
    event={{ name: 'Evento fictício', slug: 'fixture-event', color_primary: '#60bd86', logo_url: fixtureLogo }}
    onLogin={() => setLoggedIn(true)}
  />
}

createRoot(document.getElementById('root')).render(<Fixture />)
