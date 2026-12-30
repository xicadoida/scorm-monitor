import ReactDOM from 'react-dom/client'
import '@fontsource-variable/montserrat'
import './styles/lmsFont.css'
import App from './App.jsx'
import ErrorBoundary from './components/ErrorBoundary'
import { createAuthenticatedFetch } from './utils/authenticatedFetch'

// Todas as chamadas ao backend recebem a sessão atual automaticamente. Assim
// componentes não precisam duplicar o cabeçalho Authorization em cada fetch.
const nativeFetch = window.fetch.bind(window)
const apiBaseUrl = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'

window.fetch = createAuthenticatedFetch({
  nativeFetch,
  apiBaseUrl,
  baseUrl: document.baseURI,
  getAccessToken: () => localStorage.getItem('accessToken'),
  onUnauthorized: () => {
    localStorage.removeItem('loggedStudent')
    localStorage.removeItem('accessToken')
    window.dispatchEvent(new Event('lms-session-expired'))
  },
})

ReactDOM.createRoot(document.getElementById('root')).render(
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
)
