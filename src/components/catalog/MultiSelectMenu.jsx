// Menu em pílula de escolha múltipla, no mesmo painel dos menus D4 do catálogo (classes `catalog-dd-*`).
// Marcar não fecha o painel. Não guarda a escolha nem aplica regra entre menus: isso é de quem usa.
// O menu de escolha única do catálogo é o `FilterMenu` de CatalogFilters.jsx.
import { useEffect, useRef, useState } from "react"
import "./catalog.css"
import "./multiSelect.css"

/** Ícone de funil do gatilho. */
function FunnelIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 6h16M7 12h10M10 18h4" />
    </svg>
  )
}

/** Seta do gatilho (gira quando aberto). */
function ChevronIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 9l6 6 6-6" />
    </svg>
  )
}

/** Caixa de marcar de uma opção; a marca aparece pelo `aria-selected` da opção (multiSelect.css). */
function CheckBox() {
  return (
    <span className="catalog-multi-box" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 13l4 4L19 7" />
      </svg>
    </span>
  )
}

/**
 * Desenha um menu em pílula com caixas de marcar. Teclado: setas andam pelas opções, Espaço ou Enter
 * marca e desmarca, Escape fecha e devolve o foco ao gatilho.
 * @param {object} props
 * @param {string} props.label nome do menu, lido por leitores de tela ("Áreas", "Perfis")
 * @param {string} props.triggerLabel texto do gatilho (o nome do menu, a escolha ou "N áreas")
 * @param {string} props.title título do painel
 * @param {string[]} props.selected valores marcados
 * @param {Array<{value: string, name: string, summary?: string, group?: string}>} props.items opções na
 *   ordem; `group` (só na primeira de cada grupo) vira um cabeçalho antes dela
 * @param {string} [props.emptyText] texto do painel quando não há opções
 * @param {(value: string) => void} props.onToggle chamado com a opção clicada, marcada ou não
 * @param {() => void} props.onClear chamado pelo "Limpar" do painel (só aparece com algo marcado)
 * @param {boolean} [props.defaultOpen] se o painel já nasce aberto
 */
export function MultiSelectMenu({ label, triggerLabel, title, selected, items, emptyText = "Nenhuma opção.", onToggle, onClear, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen)
  const rootRef = useRef(null)
  const triggerRef = useRef(null)
  const listRef = useRef(null)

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

  // Ao abrir, o foco vai para a primeira opção marcada (ou a primeira).
  useEffect(() => {
    if (!open || !listRef.current) return
    const target = listRef.current.querySelector('[aria-selected="true"]') || listRef.current.querySelector('[role="option"]')
    target?.focus()
  }, [open])

  // O painel não fecha ao marcar; então fecha quando o foco do teclado sai do menu (Tab), para não
  // ficar aberto por cima do que vem depois. Sem `relatedTarget` foi clique: quem cuida é o `mousedown`.
  function handleBlur(event) {
    if (event.relatedTarget && !rootRef.current?.contains(event.relatedTarget)) setOpen(false)
  }

  function handleOptionKey(event, value) {
    const options = [...listRef.current.querySelectorAll('[role="option"]')]
    const index = options.indexOf(event.currentTarget)
    if (event.key === "ArrowDown") {
      event.preventDefault()
      options[Math.min(options.length - 1, index + 1)]?.focus()
    } else if (event.key === "ArrowUp") {
      event.preventDefault()
      options[Math.max(0, index - 1)]?.focus()
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault()
      onToggle(value)
    }
  }

  function clear() {
    onClear()
    // O botão "Limpar" some sem nada marcado: o foco volta para a lista em vez de se perder.
    listRef.current?.querySelector('[role="option"]')?.focus()
  }

  const className = ["catalog-dd", selected.length > 0 ? "on" : "", open ? "open" : ""].filter(Boolean).join(" ")

  return (
    <div className={className} ref={rootRef} onBlur={handleBlur}>
      <button
        type="button"
        ref={triggerRef}
        className="catalog-dd-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={triggerLabel === label ? undefined : `${label}: ${triggerLabel}`}
        onClick={() => setOpen(current => !current)}
      >
        <FunnelIcon />
        <span>{triggerLabel}</span>
        <ChevronIcon />
      </button>

      {open && (
        <div className="catalog-dd-panel catalog-multi-panel">
          <p className="catalog-dd-title">{title}</p>
          {items.length === 0 && <p className="catalog-multi-empty">{emptyText}</p>}
          <ul className="catalog-multi-list" role="listbox" aria-label={label} aria-multiselectable="true" ref={listRef}>
            {items.map(item => (
              <li key={`${item.group ?? ""}|${item.value}`} role="presentation" className="catalog-dd-entry">
                {item.group && <span className="catalog-dd-group">{item.group}</span>}
                <div
                  role="option"
                  tabIndex={-1}
                  aria-selected={selected.includes(item.value)}
                  className="catalog-dd-option"
                  onClick={() => onToggle(item.value)}
                  onKeyDown={event => handleOptionKey(event, item.value)}
                >
                  <CheckBox />
                  <span className="catalog-dd-text">
                    <b>{item.name}</b>
                    {item.summary && <small>{item.summary}</small>}
                  </span>
                </div>
              </li>
            ))}
          </ul>
          {selected.length > 0 && (
            <button type="button" className="catalog-dd-clear catalog-multi-clear" onClick={clear}>
              Limpar
            </button>
          )}
        </div>
      )}
    </div>
  )
}
