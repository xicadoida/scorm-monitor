// Linha abaixo dos menus de Área e Perfil: de onde veio o filtro e quantos cartões sobraram. Só desenha;
// o que aparece é decidido por `catalogFilterSummary` (utils/catalogFilters.js).
import "./catalog.css"

/**
 * Desenha os dois textos nas pontas opostas; no celular eles quebram em duas linhas.
 * @param {object} props
 * @param {{note: string, count: string} | null} props.summary resultado de `catalogFilterSummary`;
 *   `null` não desenha nada
 */
export function CatalogFilterSummary({ summary }) {
  if (!summary) return null
  return (
    <div className="catalog-summary">
      {/* O `span` vazio segura a contagem à direita quando não há o primeiro texto. */}
      {summary.note ? <p className="catalog-summary-note">{summary.note}</p> : <span />}
      <p className="catalog-summary-count">{summary.count}</p>
    </div>
  )
}
