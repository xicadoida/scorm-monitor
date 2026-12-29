// Lupa do painel: abre o campo e lista os resultados. Não sabe onde procurar: quem usa entrega a
// função de busca e decide o que fazer com o escolhido.
import { useEffect, useRef, useState } from 'react'

const LABEL = 'Buscar aluno, curso ou trilha'

const LOUPE = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </svg>
)

/**
 * Fecha com Esc, com o ×, com clique fora e ao escolher um resultado; fechar apaga o texto.
 * @param {object} props
 * @param {(query: string) => Array<{key: string, label: string, tab: string}>} props.search
 * @param {(result: {tab: string}) => void} props.onChoose
 */
function AdminSearch({ search, onChoose }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const rootRef = useRef(null)
  const inputRef = useRef(null)
  const buttonRef = useRef(null)
  const restoreFocus = useRef(false)

  function close(focusButton = false) {
    restoreFocus.current = focusButton
    setOpen(false)
    setQuery('')
  }

  useEffect(() => {
    if (open) inputRef.current.focus()
    else if (restoreFocus.current) {
      restoreFocus.current = false
      buttonRef.current.focus()
    }
  }, [open])

  useEffect(() => {
    if (!open) return undefined
    function closeOutside(event) {
      if (!rootRef.current.contains(event.target)) close()
    }
    function closeOnEscape(event) {
      if (event.key === 'Escape') close(true)
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('focusin', closeOutside)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('focusin', closeOutside)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [open])

  const results = open ? search(query) : []

  return (
    <div className="adm-search" ref={rootRef}>
      {!open ? (
        <button type="button" ref={buttonRef} className="adm-search-toggle" aria-label={LABEL} title="Buscar" onClick={() => setOpen(true)}>
          {LOUPE}
        </button>
      ) : (
        <div className="adm-search-box">
          {LOUPE}
          <input ref={inputRef} value={query} placeholder={LABEL} aria-label={LABEL} onChange={event => setQuery(event.target.value)} />
          <button type="button" className="adm-search-close" aria-label="Fechar busca" onClick={() => close(true)}>×</button>
        </div>
      )}
      {query.trim() && (
        <ul className="adm-search-results">
          {results.length === 0 && <li className="adm-search-none">Nada encontrado.</li>}
          {results.map(result => (
            <li key={result.key}>
              <button type="button" className="adm-search-result" onClick={() => { close(); onChoose(result) }}>
                {result.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default AdminSearch
