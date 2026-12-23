// Cabeçalho recolhível do curso: alça fixa no topo que desce o menu da plataforma por cima do
// curso. Não conhece rotas nem o player: quem o usa decide o que fazer em onNavigate e onLogout.
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import './PlayerHeader.css'
import { markPlayerHintSeen, playerLogoSrc, shouldShowPlayerHint } from '../utils/playerNav'

const FOCUSABLE = "button:not([disabled])"
// Mesma duração da pulsação em PlayerHeader.css (3 voltas de 1 s).
const PLAYER_HINT_DURATION_MS = 3000

/** localStorage, ou null quando o navegador o bloqueia (acessá-lo pode lançar erro). */
function getHintStorage() {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

/** Dois chevrons: para baixo (abrir) ou para cima (fechar). */
function DoubleChevron({ up }) {
  const points = up
    ? ["6 12 12 6 18 12", "6 19 12 13 18 19"]
    : ["6 5 12 11 18 5", "6 12 12 18 18 12"]
  return (
    <svg
      width="18"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {points.map(line => <polyline key={line} points={line} />)}
    </svg>
  )
}

/**
 * Cabeçalho do curso que desce e sobe por cima dele (position: fixed).
 * Fecha com Esc, com clique na área escura, ao escolher um item ou ao sair; o foco vai ao
 * primeiro item ao abrir e volta à alça ao fechar; Tab não escapa enquanto está aberto.
 * Na primeira vez que a pessoa vê o cabeçalho, a alça pulsa e mostra a dica "Menu da plataforma"
 * por 3 s (sinalizador `lms_player_hint_seen` no localStorage; ver playerNav.js).
 * @param {object} props
 * @param {{logo_url?: string | null} | null} [props.event] evento atual; vazio vale IAClube.
 *   Com evento a barra é branca, na cor primária dele; sem `logo_url` o espaço da logo fica vazio.
 * @param {Array<{key: string, label: string}>} props.items itens do menu (ver buildPlayerNavItems)
 * @param {(key: string) => void} props.onNavigate chamado com a chave do item escolhido
 * @param {() => void} props.onLogout chamado ao clicar no botão de sair
 * @param {boolean} [props.defaultOpen] começa aberto (para testes)
 */
function PlayerHeader({ event = null, items, onNavigate, onLogout, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen)
  const rootRef = useRef(null)
  const handleRef = useRef(null)
  const firstItemRef = useRef(null)
  const wasOpenRef = useRef(false)
  const panelId = useId()
  const logoSrc = playerLogoSrc(event)
  // Dica de primeira vez: decidida uma única vez, na montagem, a partir do localStorage.
  const [hintVisible, setHintVisible] = useState(() => shouldShowPlayerHint(getHintStorage()))

  const close = useCallback(() => setOpen(false), [])

  // A dica fica uns 3 s e some. Já nasce marcada como vista, para a segunda abertura
  // (ou um recarregamento durante os 3 s) não repeti-la.
  useEffect(() => {
    if (!hintVisible) return undefined
    markPlayerHintSeen(getHintStorage())
    const timer = setTimeout(() => setHintVisible(false), PLAYER_HINT_DURATION_MS)
    return () => clearTimeout(timer)
  }, [hintVisible])

  // Foco: primeiro item ao abrir; alça ao fechar (menos na montagem fechada).
  useEffect(() => {
    if (open) {
      firstItemRef.current?.focus()
    } else if (wasOpenRef.current) {
      handleRef.current?.focus()
    }
    wasOpenRef.current = open
  }, [open])

  // Esc fecha. O ouvinte só existe com o cabeçalho aberto.
  useEffect(() => {
    if (!open) return undefined
    function onKeyDown(keyEvent) {
      if (keyEvent.key === "Escape") close()
    }
    document.addEventListener("keydown", onKeyDown)
    return () => document.removeEventListener("keydown", onKeyDown)
  }, [open, close])

  // Mantém o Tab dentro do cabeçalho (itens, sair e alça) enquanto aberto.
  function trapTab(keyEvent) {
    if (!open || keyEvent.key !== "Tab") return
    const focusable = rootRef.current?.querySelectorAll(FOCUSABLE)
    if (!focusable || focusable.length === 0) return
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    if (keyEvent.shiftKey && document.activeElement === first) {
      keyEvent.preventDefault()
      last.focus()
    } else if (!keyEvent.shiftKey && document.activeElement === last) {
      keyEvent.preventDefault()
      first.focus()
    }
  }

  function choose(key) {
    onNavigate(key)
    close()
  }

  function logout() {
    onLogout()
    close()
  }

  return (
    <>
      {open && <div className="player-header-backdrop" onClick={close} aria-hidden="true" />}
      <div
        ref={rootRef}
        className={`player-header${event ? " player-header--event" : ""}${open ? " is-open" : ""}`}
        onKeyDown={trapTab}
      >
        <nav id={panelId} className="player-header-bar" aria-label="Menu da plataforma" inert={!open}>
          {logoSrc
            ? <img className="player-header-logo" src={logoSrc} alt="Logo" />
            : <div className="player-header-logo-empty" aria-hidden="true" />}

          <div className="player-header-menu">
            {items.map((item, index) => (
              <button
                key={item.key}
                ref={index === 0 ? firstItemRef : undefined}
                type="button"
                className="player-header-item"
                onClick={() => choose(item.key)}
              >
                {item.label}
              </button>
            ))}

            <button
              type="button"
              className="player-header-logout"
              onClick={logout}
              title="Sair"
              aria-label="Sair"
            >
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
            </button>
          </div>
        </nav>

        <button
          ref={handleRef}
          type="button"
          className="player-header-handle"
          aria-expanded={open}
          aria-controls={panelId}
          aria-label={open ? "Fechar menu da plataforma" : "Abrir menu da plataforma"}
          onClick={() => setOpen(current => !current)}
        >
          <span className={`player-header-handle-pill${hintVisible && !open ? " is-hint" : ""}`}>
            <DoubleChevron up={open} />
          </span>
        </button>

        {hintVisible && !open && (
          <span className="player-header-hint" aria-hidden="true">Menu da plataforma</span>
        )}
      </div>
    </>
  )
}

export default PlayerHeader
