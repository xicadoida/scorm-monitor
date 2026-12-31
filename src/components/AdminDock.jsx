// Dock do administrador (estilo B8): barra fixa no pé da tela com os ambientes e os atalhos de
// relatório e painel. Só desenha e avisa por callbacks; não chama a API nem troca de ambiente.
import { useCallback, useEffect, useRef, useState } from 'react'
import './AdminDock.css'
import { colors } from '../styles/theme.js'

const THEME_VARS = { '--admin-azul': colors.navy, '--admin-vermelho': colors.orange }
// Folga mínima entre a dica da bolinha e a borda da tela, em px.
const TIP_MARGIN = 12

function Icon({ children, strokeWidth = 2.2 }) {
  return (
    <svg className="admin-dock-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  )
}

const ShieldIcon = () => <Icon><path d="M12 3l7 3v5c0 5-3.2 8.4-7 10-3.8-1.6-7-5-7-10V6l7-3z" /><path d="M9 12l2 2 4-4" /></Icon>
const ReportIcon = () => <Icon><path d="M5 20V11M12 20V4M19 20v-6" /></Icon>
const PanelIcon = () => (
  <Icon>
    <path d="M4 6h8M18 6h2M4 12h2M12 12h8M4 18h10M20 18h0" />
    <circle cx="15" cy="6" r="2.2" /><circle cx="9" cy="12" r="2.2" /><circle cx="17" cy="18" r="2.2" />
  </Icon>
)
const ChevronIcon = ({ up = false }) => <Icon strokeWidth={2.6}><path d={up ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'} /></Icon>

/** Bolinha de um ambiente: o ícone ou, sem ícone (ou se ele falhar), a inicial do nome. */
function EnvironmentCircle({ environment }) {
  const [failedSrc, setFailedSrc] = useState(null)
  const src = environment.iconSrc
  return (
    <span className="admin-dock-circle" style={{ color: environment.color }} aria-hidden="true">
      {src && failedSrc !== src
        ? <img src={src} alt="" onError={() => setFailedSrc(src)} />
        : environment.initial}
    </span>
  )
}

/** Desloca a dica para dentro da tela quando o nome é longo e a bolinha está perto da borda. */
function keepInsideScreen(element) {
  if (!element) return
  element.style.marginLeft = '0px'
  // Nome mais largo que a tela quebra em linhas em vez de sair pela borda.
  element.style.maxWidth = `${document.documentElement.clientWidth - 2 * TIP_MARGIN}px`
  const { left, right } = element.getBoundingClientRect()
  const limit = document.documentElement.clientWidth - TIP_MARGIN
  const shift = left < TIP_MARGIN ? TIP_MARGIN - left : Math.min(0, limit - right)
  element.style.marginLeft = `${shift}px`
}

/**
 * Barra flutuante do modo administrador. Começa aberta; o recolhimento é estado interno e não persiste.
 * @param {object} props
 * @param {Array<object>} props.environments saída de `buildAdminDockEnvironments`
 * @param {boolean} [props.switching] troca em andamento: desabilita as bolinhas
 * @param {{title: string, detail: string} | null} [props.error] saída de `buildSwitchErrorView`
 * @param {(value: string) => void} props.onSwitch recebe o slug ('' no IAClube); não é chamado para o atual
 * @param {() => void} props.onOpenReport
 * @param {() => void} props.onOpenAdmin
 * @param {(px: number) => void} [props.onErrorSpace] altura que o aviso soma ao dock (0 sem aviso),
 *   para a página reservar o mesmo no fim; precisa ser estável entre renderizações
 */
function AdminDock({ environments, switching = false, error = null, onSwitch, onOpenReport, onOpenAdmin, onErrorSpace }) {
  const [collapsed, setCollapsed] = useState(false)
  // A dica fica fora da faixa rolável porque `overflow-x: auto` a cortaria.
  const [tip, setTip] = useState(null)
  const rootRef = useRef(null)
  const toggleRef = useRef(null)
  const toggledRef = useRef(false)
  // Bolinha acionada pelo teclado, para receber o foco de volta depois da troca.
  const refocusRef = useRef(null)
  const current = environments.find(environment => environment.current)

  // O botão clicado sai da tela ao alternar; o foco segue para o botão que desfaz a ação.
  useEffect(() => {
    if (toggledRef.current) toggleRef.current?.focus()
  }, [collapsed])

  // A bolinha fica desabilitada durante a troca e o navegador tira o foco dela.
  useEffect(() => {
    if (switching) return
    const button = refocusRef.current
    refocusRef.current = null
    if (button && document.activeElement === document.body) button.focus()
  }, [switching])

  // Observa o aviso porque a altura dele muda com a quebra do texto em cada largura de tela.
  const watchError = useCallback(element => {
    const observer = new ResizeObserver(() => {
      onErrorSpace?.(element.offsetHeight + parseFloat(getComputedStyle(element.parentElement).rowGap))
    })
    observer.observe(element)
    return () => {
      observer.disconnect()
      onErrorSpace?.(0)
    }
  }, [onErrorSpace])

  const toggle = () => {
    toggledRef.current = true
    setTip(null)
    setCollapsed(value => !value)
  }

  const showTip = (name, button) => {
    const root = rootRef.current.getBoundingClientRect()
    const target = button.getBoundingClientRect()
    setTip({ name, left: target.left + target.width / 2 - root.left, bottom: root.bottom - target.top + 12 })
  }
  const hideTip = () => setTip(null)
  // O foco por Tab rola a faixa depois de abrir a dica: ela acompanha a bolinha focada em vez de sumir.
  // Se a rolagem tira a bolinha da faixa, a dica some.
  const handleScroll = event => {
    const strip = event.currentTarget.getBoundingClientRect()
    const focused = event.currentTarget.querySelector('.admin-dock-env:focus-visible')
    const box = focused?.getBoundingClientRect()
    if (box && box.left >= strip.left && box.right <= strip.right) showTip(focused.getAttribute('aria-label'), focused)
    else hideTip()
  }

  return (
    <div className="admin-dock" ref={rootRef} style={THEME_VARS} role="region" aria-label="Modo administrador">
      {error && (
        <div className="admin-dock-error" role="alert" ref={watchError}>
          <span className="admin-dock-error-icon" aria-hidden="true">!</span>
          <span className="admin-dock-error-text">
            <strong>{error.title}</strong>
            <small>{error.detail}</small>
          </span>
        </div>
      )}

      {/* Ref em linha de propósito: roda a cada render e recalcula quando a dica muda de bolinha sem fechar. */}
      {tip && !switching && (
        <span className="admin-dock-tip" ref={element => { keepInsideScreen(element) }} style={{ left: tip.left, bottom: tip.bottom }} aria-hidden="true">
          {tip.name}
        </span>
      )}

      {collapsed ? (
        <button ref={toggleRef} type="button" className="admin-dock-mini" aria-expanded="false" onClick={toggle}>
          <span className="admin-dock-mini-shield"><ShieldIcon /></span>
          <span className="admin-dock-mini-text">Admin · {current?.name}</span>
          <ChevronIcon up />
        </button>
      ) : (
        <div className="admin-dock-bar">
          <span className="admin-dock-seal">
            <ShieldIcon />
            <span className="admin-dock-seal-text">Admin</span>
          </span>

          <div className="admin-dock-environments" role="group" aria-label="Ambiente">
            <div className="admin-dock-scroll" onScroll={handleScroll}>
              {environments.map(environment => (
                <button
                  key={environment.value}
                  type="button"
                  className={`admin-dock-env${environment.current ? ' is-current' : ''}`}
                  aria-label={environment.name}
                  aria-pressed={environment.current}
                  disabled={switching}
                  onClick={event => {
                    if (environment.current) return
                    // Só no teclado: devolver o foco depois de um clique deixaria a dica presa na tela.
                    refocusRef.current = event.currentTarget.matches(':focus-visible') ? event.currentTarget : null
                    onSwitch(environment.value)
                  }}
                  onMouseEnter={event => showTip(environment.name, event.currentTarget)}
                  onMouseLeave={hideTip}
                  onFocus={event => showTip(environment.name, event.currentTarget)}
                  onBlur={hideTip}
                >
                  <EnvironmentCircle environment={environment} />
                </button>
              ))}
            </div>
            <span className="admin-dock-name">
              {switching ? 'Trocando…' : <>{current?.name}<small>{current?.type}</small></>}
            </span>
          </div>

          <button type="button" className="admin-dock-action" aria-label="Relatório" onClick={onOpenReport}>
            <ReportIcon />
            <span>Relatório</span>
          </button>
          <button type="button" className="admin-dock-action is-panel" aria-label="Painel admin" onClick={onOpenAdmin}>
            <PanelIcon />
            <span>Painel admin</span>
          </button>
          <button ref={toggleRef} type="button" className="admin-dock-collapse" aria-label="Recolher a barra" aria-expanded="true" onClick={toggle}>
            <ChevronIcon />
          </button>
        </div>
      )}
    </div>
  )
}

export default AdminDock
