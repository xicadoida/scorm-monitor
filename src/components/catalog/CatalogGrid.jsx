import "./catalog.css"

/**
 * Grade de cartões do catálogo: 4 colunas, 2 até 1099 px e 1 até 560 px (regras em `catalog.css`).
 * @param {object} props
 * @param {import("react").ReactNode} props.children os `CatalogCard`
 * @param {string} [props.label] nome da lista para leitores de tela (ex.: "Cursos")
 */
export function CatalogGrid({ children, label }) {
  return (
    <div className="catalog-grid" role="list" aria-label={label}>
      {children}
    </div>
  )
}
