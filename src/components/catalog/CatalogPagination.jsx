import { paginationWindow } from "../../utils/catalogCards"
import "./catalog.css"

/**
 * Passador de páginas do catálogo: setas, números e reticências (regra em `paginationWindow`).
 * Componente controlado; quem guarda a página e recorta a lista é a tela.
 * @param {object} props
 * @param {number} props.page página atual, a partir de 1, já dentro da faixa (a de `paginate`)
 * @param {number} props.totalPages total de páginas; com 1 ou menos nada é desenhado
 * @param {(page: number) => void} props.onChange recebe a página escolhida
 * @param {string} [props.color] cor CSS da página atual; sem ela vale a secundária do ambiente
 */
export function CatalogPagination({ page, totalPages, onChange, color }) {
  if (!(totalPages > 1)) return null

  return (
    <nav className="catalog-pag" aria-label="Paginação" style={color ? { "--catalog-pag-accent": color } : undefined}>
      <button type="button" className="catalog-pag__btn" aria-label="Anterior" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        {/* SVG, e não o caractere do triângulo, que alguns celulares trocam por emoji. */}
        <svg viewBox="0 0 11 13" width="11" height="13" fill="currentColor" aria-hidden="true">
          <path d="M11 0v13L0 6.5z" />
        </svg>
      </button>
      {paginationWindow(totalPages, page).map((item, index) => item === "ellipsis" ? (
        <span key={`ellipsis-${index}`} className="catalog-pag__gap" aria-hidden="true">…</span>
      ) : (
        <button key={item} type="button" className="catalog-pag__btn" aria-current={item === page ? "page" : undefined} onClick={() => onChange(item)}>
          {item}
        </button>
      ))}
      <button type="button" className="catalog-pag__btn" aria-label="Próxima" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
        <svg viewBox="0 0 11 13" width="11" height="13" fill="currentColor" aria-hidden="true">
          <path d="M0 0l11 6.5L0 13z" />
        </svg>
      </button>
    </nav>
  )
}
