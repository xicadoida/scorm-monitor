import "./journey.css"

const TABS = [
  { id: "tudo", label: "Tudo" },
  { id: "trilhas", label: "Trilhas" },
  { id: "cursos", label: "Cursos" }
]

/**
 * Abas G2 "Sublinhado" da jornada. Controlado: não guarda a aba nem filtra. Seta para a esquerda ou
 * direita (Home e End) muda a aba e leva o foco junto; só a aba ativa entra na ordem do Tab.
 * @param {object} props
 * @param {"tudo" | "trilhas" | "cursos"} props.value aba ativa
 * @param {{tudo: number, trilhas: number, cursos: number}} props.counts saída de `tabCounts`
 * @param {(value: "tudo" | "trilhas" | "cursos") => void} props.onChange
 */
export function JourneyTabs({ value, counts, onChange }) {
  function handleKey(event) {
    const current = TABS.findIndex(tab => tab.id === value)
    const next = {
      ArrowLeft: (current + TABS.length - 1) % TABS.length,
      ArrowRight: (current + 1) % TABS.length,
      Home: 0,
      End: TABS.length - 1
    }[event.key]
    if (next === undefined) return
    event.preventDefault()
    event.currentTarget.querySelectorAll('[role="tab"]')[next].focus()
    onChange(TABS[next].id)
  }

  return (
    <div className="journey-tabs" role="tablist" aria-label="Tipo" onKeyDown={handleKey}>
      {TABS.map(tab => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          className="journey-tab"
          aria-selected={tab.id === value}
          tabIndex={tab.id === value ? 0 : -1}
          onClick={() => onChange(tab.id)}
        >
          {tab.label} <span className="journey-tab-count">{counts[tab.id]}</span>
        </button>
      ))}
    </div>
  )
}
