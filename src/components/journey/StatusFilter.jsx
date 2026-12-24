import { useEffect, useRef, useState } from "react"
import { colors } from "../../styles/theme"
import "../catalog/catalog.css"
import "./journey.css"

const OPTIONS = [
  { value: "todas", name: "Todas as situações" },
  { value: "and", name: "Em andamento", summary: "Você já começou" },
  { value: "nao", name: "Não iniciado", summary: "Ainda não abriu" },
  { value: "con", name: "Concluído", summary: "Chegou a 100 %" }
]

/**
 * Menu D4 "Situação": pílula com funil que abre um cartão com as quatro situações. Mesmo desenho e
 * mesmas teclas dos menus do catálogo (setas, Home, End, Enter, Espaço; Esc e clique fora fecham).
 * Controlado: não filtra (use `filterJourney`). No celular o painel ocupa a largura do contêiner
 * posicionado, então deixe o menu dentro de `.catalog-tools`, como os do catálogo.
 * @param {object} props
 * @param {"todas" | "nao" | "and" | "con"} props.value situação escolhida
 * @param {{todas: number, and: number, nao: number, con: number}} props.counts saída de `countByStatus`
 * @param {(value: "todas" | "nao" | "and" | "con") => void} props.onChange
 * @param {boolean} [props.defaultOpen] começa aberto
 */
export function StatusFilter({ value, counts, onChange, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen)
  const rootRef = useRef(null)
  const triggerRef = useRef(null)
  const panelRef = useRef(null)
  const filtered = value !== "todas"

  useEffect(() => {
    if (!open) return undefined
    function handlePointer(event) {
      if (rootRef.current && !rootRef.current.contains(event.target)) setOpen(false)
    }
    function handleKey(event) {
      if (event.key === "Escape") {
        setOpen(false)
        triggerRef.current?.focus()
      }
    }
    document.addEventListener("mousedown", handlePointer)
    document.addEventListener("keydown", handleKey)
    return () => {
      document.removeEventListener("mousedown", handlePointer)
      document.removeEventListener("keydown", handleKey)
    }
  }, [open])

  // Ao abrir, o foco vai para a opção escolhida.
  useEffect(() => {
    if (!open) return
    panelRef.current?.querySelector('[aria-selected="true"]')?.focus()
  }, [open])

  function choose(next) {
    setOpen(false)
    onChange(next)
    triggerRef.current?.focus()
  }

  function handleTriggerKey(event) {
    if (event.key !== "ArrowDown") return
    event.preventDefault()
    setOpen(true)
  }

  function handleOptionKey(event, next) {
    const options = [...panelRef.current.querySelectorAll('[role="option"]')]
    const index = options.indexOf(event.currentTarget)
    const target = {
      ArrowDown: Math.min(options.length - 1, index + 1),
      ArrowUp: Math.max(0, index - 1),
      Home: 0,
      End: options.length - 1
    }[event.key]
    if (target !== undefined) {
      event.preventDefault()
      options[target].focus()
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault()
      choose(next)
    }
  }

  const className = ["catalog-dd", "journey-status", filtered ? "on" : "", open ? "open" : ""].filter(Boolean).join(" ")

  return (
    <div className={className} ref={rootRef} style={{ "--journey-yellow": colors.yellow, "--journey-muted": colors.textMuted }}>
      <button
        type="button"
        ref={triggerRef}
        className="catalog-dd-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen(current => !current)}
        onKeyDown={handleTriggerKey}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 6h16M7 12h10M10 18h4" />
        </svg>
        <span>{filtered ? OPTIONS.find(option => option.value === value)?.name : "Situação"}</span>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      {open && (
        <ul className="catalog-dd-panel" role="listbox" aria-label="Situação" ref={panelRef}>
          <li className="catalog-dd-title" role="presentation">Filtrar por situação</li>
          {OPTIONS.map(option => (
            <li key={option.value} role="presentation">
              <div
                role="option"
                tabIndex={-1}
                aria-selected={value === option.value}
                className="catalog-dd-option"
                onClick={() => choose(option.value)}
                onKeyDown={event => handleOptionKey(event, option.value)}
              >
                {option.summary && <span className={`catalog-dd-dot journey-status-dot-${option.value}`} />}
                <span className="catalog-dd-text">
                  <b>{option.name}</b>
                  {option.summary && <small>{option.summary}</small>}
                </span>
                <span className="catalog-dd-count">{counts[option.value]}</span>
                <svg className="catalog-dd-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 13l4 4L19 7" />
                </svg>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
