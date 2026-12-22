import "./catalog.css"

/**
 * Busca B5: botão redondo com lupa que se abre em caixa de texto ao clicar (ou ao receber foco).
 * Fica aberta enquanto houver texto e fecha, vazia, ao perder o foco (a abertura é CSS: `:focus-within`
 * e a classe `has-text`). Componente controlado; quem filtra é a tela.
 * @param {object} props
 * @param {string} props.value texto da busca
 * @param {(value: string) => void} props.onChange
 * @param {string} [props.placeholder]
 */
export function CatalogSearch({ value, onChange, placeholder = "Pesquise" }) {
  return (
    <label className={value ? "catalog-search-b5 has-text" : "catalog-search-b5"}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="11" cy="11" r="7" />
        <path d="M20 20l-3.5-3.5" />
      </svg>
      <input
        type="search"
        value={value}
        onChange={event => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
      />
    </label>
  )
}
