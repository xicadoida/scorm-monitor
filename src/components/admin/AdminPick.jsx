// Campo de pesquisar e escolher do modo admin. Não guarda a escolha: avisa quem usa e se esvazia.
import { useId, useRef, useState } from 'react'
import { normalizeSearch } from '../../utils/search'

/**
 * A lista abre no campo e fecha ao escolher, com Esc ou quando o foco sai.
 * @param {object} props
 * @param {string} props.label rótulo do campo
 * @param {string} props.placeholder
 * @param {Array<{value: string|number, label: string}>} props.options só o que ainda pode ser escolhido
 * @param {(value: string|number) => void} props.onPick
 * @param {boolean} [props.disabled]
 */
function AdminPick({ label, placeholder, options, onPick, disabled = false }) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const field = useRef(null)
  const needle = normalizeSearch(query)
  const found = options.filter(option => normalizeSearch(option.label).includes(needle))

  return (
    <div
      className="adm-field adm-pick"
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false) }}
      onKeyDown={event => {
        if (event.key !== 'Escape' || !open) return
        // Só a lista fecha; sem isso o Esc fecharia a janela inteira.
        event.stopPropagation()
        // Antes de fechar: o foco no campo reabre a lista, e a opção com o foco vai sumir.
        field.current.focus()
        setOpen(false)
      }}
    >
      <label htmlFor={id}>{label}</label>
      <input
        ref={field}
        id={id}
        className="adm-input"
        autoComplete="off"
        placeholder={placeholder}
        disabled={disabled}
        value={query}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onChange={event => { setQuery(event.target.value); setOpen(true) }}
        // Enter na busca não pode enviar o formulário em volta.
        onKeyDown={event => { if (event.key === 'Enter') event.preventDefault() }}
      />
      {open && !disabled && (
        <ul className="adm-pick-list">
          {found.length === 0 && <li className="adm-pick-none">Nada encontrado.</li>}
          {found.map(option => (
            <li key={option.value}>
              <button
                type="button"
                className="adm-pick-item"
                // O clique não pode tirar o foco do campo antes de chegar à opção.
                onMouseDown={event => event.preventDefault()}
                onClick={() => { setOpen(false); setQuery(''); onPick(option.value) }}
              >
                {option.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default AdminPick
