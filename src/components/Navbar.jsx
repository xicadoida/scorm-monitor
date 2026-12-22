import {
  navbar,
  navbarLogo,
  navbarBare,
  navbarBareLogo,
  navPillBase,
  navPillActive,
  navPillEvent,
  navPillEventActive,
  logoutButton
} from '../styles/theme'

const DEFAULT_TABS = [
  { key: "todos-cursos", label: "Todos os Cursos" },
  { key: "meus-cursos", label: "Meus Cursos" },
  { key: "conta", label: "Conta" }
]

/**
 * Barra de navegação com os botões de aba e o de sair.
 * `tabs` troca a lista de abas (padrão: Todos os Cursos, Meus Cursos, Conta);
 * `lmsFont` aplica a fonte `--lms-font` (só nas telas novas);
 * `bare` é o topo da home de evento: sem barra de fundo, pílulas na cor primária e, sem
 * `logoUrl`, o espaço da logo fica vazio (a logo do IAClube só aparece fora desse modo).
 */
function Navbar({ activeTab, onTabChange, onLogout, logoUrl, tabLabels, tabs: customTabs, lmsFont = false, bare = false }) {
  const tabs = (customTabs || DEFAULT_TABS).map(tab => ({
    ...tab,
    label: tabLabels?.[tab.key] || tab.label
  }))
  const fontStyle = lmsFont ? { fontFamily: "var(--lms-font)" } : {}

  return (
    <nav style={{ ...(bare ? navbarBare : navbar), ...fontStyle }}>
      {bare ? (
        logoUrl ? <img src={logoUrl} alt="Logo" style={navbarBareLogo} /> : <div aria-hidden="true" />
      ) : (
        <img
          src={logoUrl || "/logo-iaclube.png"}
          alt="Logo"
          style={navbarLogo}
        />
      )}

      <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
        {tabs.map(tab => (
          <button
            key={tab.key}
            type="button"
            onClick={() => onTabChange(tab.key)}
            style={{
              ...(bare
                ? (activeTab === tab.key ? navPillEventActive : navPillEvent)
                : (activeTab === tab.key ? navPillActive : navPillBase)),
              ...fontStyle
            }}
          >
            {tab.label}
          </button>
        ))}

        <button
          type="button"
          onClick={onLogout}
          style={{ ...logoutButton, color: bare ? "var(--lms-navy, #0F3B6F)" : "white" }}
          title="Sair"
          aria-label="Sair"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <polyline points="16 17 21 12 16 7" />
            <line x1="21" y1="12" x2="9" y2="12" />
          </svg>
        </button>
      </div>
    </nav>
  )
}

export default Navbar