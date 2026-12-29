// Casca do modo admin: fundo, largura da plataforma, barra, título da tela com a busca e o
// cantinho. O conteúdo de cada aba vem pronto de quem usa.
import '@fontsource/ubuntu/latin-700.css'
import '@fontsource/ubuntu/latin-ext-700.css'
import './admin.css'
import { colors, pageBackground } from '../../styles/theme.js'
import AdminHeader from './AdminHeader'
import StudentViewCorner from './StudentViewCorner'
import { ADMIN_TAB_LABELS } from './adminNav.js'

// Cores do tema como variáveis para o admin.css; as cores de evento não entram no painel.
const THEME_VARS = {
  '--adm-navy': colors.navy,
  '--adm-orange': colors.orange,
  '--adm-orange-hover': colors.orangeHover,
  '--adm-yellow': colors.yellow,
  '--adm-white': colors.white,
}

/**
 * Envolve o painel. A classe `adm`, na raiz, é o escopo de todo o admin.css, inclusive das janelas.
 * @param {object} props
 * @param {string[]} props.tabs abas permitidas (`panelAccess().tabs`)
 * @param {string} props.currentTab aba aberta; dá o título da tela
 * @param {(tab: string) => void} props.onTabChange
 * @param {() => void} props.onLogout encerra a sessão
 * @param {() => void} props.onBack volta para a tela do aluno
 * @param {import('react').ReactNode} [props.search] busca, na linha do título
 * @param {import('react').ReactNode} props.children conteúdo da aba
 */
function AdminShell({ tabs, currentTab, onTabChange, onLogout, onBack, search, children }) {
  return (
    <div className="adm" style={{ ...THEME_VARS, background: pageBackground.background }}>
      <div className="lms-page">
        <AdminHeader tabs={tabs} currentTab={currentTab} onTabChange={onTabChange} onLogout={onLogout} />
        <main>
          <div className="adm-title-row">
            <h1 className="adm-title">{ADMIN_TAB_LABELS[currentTab]}</h1>
            {search}
          </div>
          {children}
        </main>
      </div>
      <StudentViewCorner onBack={onBack} />
    </div>
  )
}

export default AdminShell
