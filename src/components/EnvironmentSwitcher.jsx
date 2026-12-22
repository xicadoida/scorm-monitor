// Bolinha de ambientes no canto da tela de login: mostra o ícone de outro ambiente e, ao clicar,
// abre a lista dos demais. Só desenha e avisa a escolha; quem navega é quem a usa (`onSelect`).
import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore } from 'react'
import './EnvironmentSwitcher.css'
import { environmentIconSrc, environmentInitial } from '../utils/environmentChooser'
import {
  ROTATION_INTERVAL_MS,
  environmentColor,
  environmentKey,
  nextRotationIndex,
  shouldRotate
} from '../utils/environmentSwitcher'
import { discColors } from '../utils/loginTheme'

// Mesma duração (aproximada) da saída da lista em EnvironmentSwitcher.css.
const LEAVE_MS = 280
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'

function subscribeReducedMotion(callback) {
  if (typeof window === 'undefined' || !window.matchMedia) return () => {}
  const query = window.matchMedia(REDUCED_MOTION_QUERY)
  query.addEventListener('change', callback)
  return () => query.removeEventListener('change', callback)
}

const readReducedMotion = () =>
  typeof window !== 'undefined' && Boolean(window.matchMedia) && window.matchMedia(REDUCED_MOTION_QUERY).matches

/** Preferência do sistema por menos movimento (falsa na renderização no servidor). */
function usePrefersReducedMotion() {
  return useSyncExternalStore(subscribeReducedMotion, readReducedMotion, () => false)
}

/** Ícone de um ambiente: a imagem ou, sem imagem (ou se ela falhar), um círculo com a inicial do nome. */
function EnvironmentIcon({ environment }) {
  const src = environmentIconSrc(environment)
  const [failedSrc, setFailedSrc] = useState(null)
  if (src && failedSrc !== src) {
    return <img className="env-icon-img" src={src} alt="" aria-hidden="true" onError={() => setFailedSrc(src)} />
  }
  const disc = discColors(environmentColor(environment))
  return (
    <span className="env-disc" aria-hidden="true" style={{ background: disc.fill, color: disc.letter }}>
      {environmentInitial(environment.name)}
    </span>
  )
}

/**
 * Bolinha que troca de ambiente. Com 2 ou mais outros ambientes o ícone gira a cada 3 s
 * (pausado com a lista aberta e desligado com `prefers-reduced-motion`).
 * @param {object} props
 * @param {string} props.currentName nome do ambiente em que a pessoa está (lido por leitor de tela)
 * @param {Array<object>} props.environments os OUTROS ambientes (já sem o atual), de `normalizeEnvironments`
 * @param {(environment: object) => void} props.onSelect chamado ao escolher um ambiente da lista
 * @returns {JSX.Element | null} nada se `environments` estiver vazio
 */
function EnvironmentSwitcher({ currentName, environments, onSelect }) {
  const listId = useId()
  const rootRef = useRef(null)
  const orbRef = useRef(null)
  const leaveTimerRef = useRef(null)
  const [open, setOpen] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const [rotation, setRotation] = useState(0)
  const reducedMotion = usePrefersReducedMotion()
  const count = environments.length

  const rotating = shouldRotate({ count, open, reducedMotion })
  useEffect(() => {
    if (!rotating) return undefined
    const timer = setInterval(() => setRotation(index => nextRotationIndex(index, count)), ROTATION_INTERVAL_MS)
    return () => clearInterval(timer)
  }, [rotating, count])

  useEffect(() => () => clearTimeout(leaveTimerRef.current), [])

  const close = useCallback((returnFocus = false) => {
    if (returnFocus) orbRef.current?.focus()
    if (reducedMotion) {
      setOpen(false)
      return
    }
    setLeaving(true)
    leaveTimerRef.current = setTimeout(() => {
      setOpen(false)
      setLeaving(false)
    }, LEAVE_MS)
  }, [reducedMotion])

  const listening = open && !leaving
  useEffect(() => {
    if (!listening) return undefined
    const onKeyDown = event => {
      if (event.key === 'Escape') close(true)
    }
    const onClick = event => {
      if (rootRef.current && !rootRef.current.contains(event.target)) close()
    }
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('click', onClick)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('click', onClick)
    }
  }, [listening, close])

  if (count === 0) return null

  const shown = environments[rotation % count]
  const toggle = () => {
    if (leaving) return
    if (open) close()
    else setOpen(true)
  }
  const choose = environment => {
    clearTimeout(leaveTimerRef.current)
    setOpen(false)
    setLeaving(false)
    onSelect(environment)
  }

  return (
    <div className="env-switcher" ref={rootRef}>
      <button
        ref={orbRef}
        className="env-orb"
        type="button"
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls={listId}
        title="Trocar de ambiente"
        style={{ borderColor: environmentColor(shown) }}
        onClick={toggle}
      >
        <span className="env-orb-icon" key={environmentKey(shown)}>
          <EnvironmentIcon environment={shown} />
        </span>
        <span className="env-sr">Trocar de ambiente. Agora em {currentName}.</span>
      </button>
      <ul id={listId} className={`env-list${leaving ? ' env-list-leaving' : ''}`} role="menu" hidden={!open}>
        {environments.map((environment, index) => (
          <li key={environmentKey(environment)} role="none" style={{ '--i': index, '--dy': `-${index * 62 + 72}px` }}>
            <button className="env-item" type="button" role="menuitem" onClick={() => choose(environment)}>
              <span className="env-label">{environment.name}</span>
              <span className="env-mini" style={{ borderColor: environmentColor(environment) }}>
                <EnvironmentIcon environment={environment} />
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default EnvironmentSwitcher
