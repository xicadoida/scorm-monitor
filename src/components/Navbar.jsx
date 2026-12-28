// Cabeçalho do dashboard (Figma 1608:303 no IAClube, 1608:735 no evento). Medidas, cores e quebras
// por largura ficam nas classes `.lms-nav*` de styles/lmsFont.css; aqui não há navegação, só o aviso
// de qual aba foi clicada.

const DEFAULT_TABS = [
  { key: "todos-cursos", label: "Todos os Cursos" },
  { key: "meus-cursos", label: "Meus Cursos" },
  { key: "conta", label: "Conta" }
]

/**
 * Mostra a logo, os botões de aba e o de sair.
 * `tabs` troca a lista de abas (padrão: Todos os Cursos, Meus Cursos, Conta) e `tabLabels`
 * troca rótulos por chave. `eventMode` é o cabeçalho de evento: barra branca com a cor primária
 * nas abas e, sem `logoUrl`, o espaço da logo fica vazio (a logo do IAClube só aparece fora desse
 * modo).
 */
function Navbar({ activeTab, onTabChange, onLogout, logoUrl, tabLabels, tabs: customTabs, eventMode = false }) {
  const tabs = (customTabs || DEFAULT_TABS).map(tab => ({
    ...tab,
    label: tabLabels?.[tab.key] || tab.label
  }))

  return (
    <nav className={eventMode ? "lms-nav lms-nav--event" : "lms-nav"}>
      {eventMode && !logoUrl ? (
        <div aria-hidden="true" />
      ) : (
        <img className="lms-nav-logo" src={logoUrl || "/logo-iaclube_menos.svg"} alt="Logo" />
      )}

      <div className="lms-nav-items">
        {tabs.map(tab => (
          <button
            key={tab.key}
            type="button"
            data-tab={tab.key}
            className={activeTab === tab.key ? "lms-nav-tab is-active" : "lms-nav-tab"}
            aria-current={activeTab === tab.key ? "page" : undefined}
            onClick={() => onTabChange(tab.key)}
          >
            {tab.label}
          </button>
        ))}

        <button
          type="button"
          className="lms-nav-logout"
          onClick={onLogout}
          title="Sair"
          aria-label="Sair"
        >
          {/* Desenho do Figma: o traço passa um pouco da caixa do botão. */}
          <svg viewBox="0 0 36.981 37.0192" fill="none" stroke="currentColor" strokeWidth="3.8922" strokeLinecap="round" aria-hidden="true">
            <path d="M12.844 18.7258H34.2944M30.4887 22.5748L34.2944 18.7258L30.4887 14.5741" />
            <path d="M19.0718 1.9461H5.62207C3.35158 2.75115 2.39443 3.56891 1.9461 6.487V30.3592C2.67799 33.7059 3.74228 34.6058 6.40051 35.0731H19.0718" />
          </svg>
        </button>
      </div>
    </nav>
  )
}

export default Navbar
