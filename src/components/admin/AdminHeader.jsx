// Barra do modo administrador: logo, grupos com os menus das abas e o botão de sair. Não sabe o que
// cada aba mostra nem quem pode vê-la: recebe as abas permitidas e avisa a escolhida.
import { useEffect, useRef, useState } from 'react'
import { ADMIN_TAB_LABELS, adminNavGroups } from './adminNav.js'

/**
 * Mostra a barra do painel. Um menu aberto fecha ao escolher a aba, com Esc, com clique fora ou quando
 * o foco sai dele.
 * @param {object} props
 * @param {string[]} props.tabs abas permitidas (`panelAccess().tabs`)
 * @param {string} props.currentTab chave da aba aberta
 * @param {(tab: string) => void} props.onTabChange
 * @param {() => void} props.onLogout encerra a sessão
 */
function AdminHeader({ tabs, currentTab, onTabChange, onLogout }) {
  const [openKey, setOpenKey] = useState(null)
  const openGroupRef = useRef(null)

  useEffect(() => {
    if (!openKey) return undefined
    const group = openGroupRef.current
    function closeOutside(event) {
      if (!group.contains(event.target)) setOpenKey(null)
    }
    function closeOnEscape(event) {
      if (event.key !== 'Escape') return
      setOpenKey(null)
      group.querySelector('.adm-nav-btn').focus()
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('focusin', closeOutside)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('focusin', closeOutside)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [openKey])

  function choose(event, tab) {
    // O item some junto com o menu; o foco volta ao grupo para não se perder.
    event.currentTarget.closest('.adm-nav-group').querySelector('.adm-nav-btn').focus({ preventScroll: true })
    setOpenKey(null)
    onTabChange(tab)
  }

  return (
    <header className="adm-header">
      {/* Arquivo com margem vazia: o tamanho e a margem negativa estão em `.adm-logo`. */}
      <img className="adm-logo" src="/logo-iaclube_menos.svg" alt="IAClube" />

      <nav className="adm-nav" aria-label="Seções do painel">
        {adminNavGroups(tabs).map(group => {
          if (group.direct) {
            const [tab] = group.tabs
            return (
              <button
                key={group.key}
                type="button"
                data-tab={tab}
                className={tab === currentTab ? 'adm-nav-btn is-active' : 'adm-nav-btn'}
                aria-current={tab === currentTab ? 'page' : undefined}
                onClick={() => { setOpenKey(null); onTabChange(tab) }}
              >
                {group.label}
              </button>
            )
          }
          const open = openKey === group.key
          const menuId = `adm-menu-${group.key}`
          return (
            <div key={group.key} className="adm-nav-group" ref={open ? openGroupRef : undefined}>
              <button
                type="button"
                className={group.tabs.includes(currentTab) ? 'adm-nav-btn is-active' : 'adm-nav-btn'}
                aria-expanded={open}
                aria-controls={menuId}
                onClick={() => setOpenKey(key => (key === group.key ? null : group.key))}
              >
                {group.label}
                <span aria-hidden="true">▾</span>
              </button>
              <ul id={menuId} className="adm-menu" hidden={!open}>
                {group.tabs.map(tab => (
                  <li key={tab}>
                    <button
                      type="button"
                      data-tab={tab}
                      className={tab === currentTab ? 'adm-menu-item is-active' : 'adm-menu-item'}
                      aria-current={tab === currentTab ? 'page' : undefined}
                      onClick={event => choose(event, tab)}
                    >
                      {ADMIN_TAB_LABELS[tab]}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )
        })}
      </nav>

      <button type="button" className="adm-logout" onClick={onLogout} title="Sair" aria-label="Sair">
        {/* Mesmo desenho do `.lms-nav-logout` da plataforma (components/Navbar.jsx). */}
        <svg viewBox="0 0 36.981 37.0192" fill="none" stroke="currentColor" strokeWidth="3.8922" strokeLinecap="round" aria-hidden="true">
          <path d="M12.844 18.7258H34.2944M30.4887 22.5748L34.2944 18.7258L30.4887 14.5741" />
          <path d="M19.0718 1.9461H5.62207C3.35158 2.75115 2.39443 3.56891 1.9461 6.487V30.3592C2.67799 33.7059 3.74228 34.6058 6.40051 35.0731H19.0718" />
        </svg>
      </button>
    </header>
  )
}

export default AdminHeader
