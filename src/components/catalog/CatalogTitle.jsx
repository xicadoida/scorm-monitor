import { Fragment } from "react"
import { breakTitle } from "../../utils/titleBreak"

/**
 * Título (`h3`) de um cartão do catálogo, com as linhas calculadas por `breakTitle`.
 * Cada linha é um trecho de texto separado por `<br />` (nada de HTML injetado).
 * @param {object} props
 * @param {string} props.title
 */
export function CatalogTitle({ title }) {
  const lines = breakTitle(title)

  return (
    <h3 className="catalog-card-title">
      {lines.map((line, index) => (
        <Fragment key={index}>
          {index > 0 && <br />}
          {line}
        </Fragment>
      ))}
    </h3>
  )
}
