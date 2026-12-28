// Casca do modo admin: fundo, largura da plataforma, barra, título da tela com o selo de perfil e o
// cantinho. O conteúdo de cada aba vem pronto de quem usa.
import '@fontsource/ubuntu/latin-700.css'
import '@fontsource/ubuntu/latin-ext-700.css'
import './admin.css'
import { colors, pageBackground } from '../../styles/theme.js'
import AdminBadge from './AdminBadge'
import AdminHeader from './AdminHeader'
import StudentViewCorner from './StudentViewCorner'
import { ADMIN_TAB_LABELS, PROFILE_LABELS } from './adminNav.js'

// Cores do tema como variáveis para o admin.css; as cores de evento não entram no painel.
const THEME_VARS = {
  '--adm-navy': colors.navy,
  '--adm-orange': colors.orange,
  '--adm-orange-hover': colors.orangeHover,
  '--adm-yellow': colors.yellow,
  '--adm-white': colors.white,
}

/**
 * Envolve o painel. `admin-page` continua na raiz porque os estilos do conteúdo das abas dependem dela.
 * @param {object} props
 * @param {string[]} props.tabs abas permitidas (`panelAccess().tabs`)
 * @param {string} props.currentTab aba aberta; dá o título da tela
 * @param {(tab: string) => void} props.onTabChange
 * @param {'master'|'delegate'|'eventAdmin'|'viewer'} props.profile `panelAccess().profile`
 * @param {() => void} props.onLogout encerra a sessão
 * @param {() => void} props.onBack volta para a tela do aluno
 * @param {import('react').ReactNode} props.children conteúdo da aba
 */
function AdminShell({ tabs, currentTab, onTabChange, profile, onLogout, onBack, children }) {
  return (
    <div className="admin-page adm" style={{ ...THEME_VARS, background: pageBackground.background }}>
      <div className="lms-page">
        <AdminHeader tabs={tabs} currentTab={currentTab} onTabChange={onTabChange} onLogout={onLogout} />
        <main>
          <div className="adm-title-row">
            <h1 className="adm-title">{ADMIN_TAB_LABELS[currentTab]}</h1>
            <AdminBadge tone="solid">Perfil: {PROFILE_LABELS[profile]}</AdminBadge>
          </div>
          {children}
        </main>
      </div>
      <StudentViewCorner onBack={onBack} />
    </div>
  )
}

export default AdminShell
