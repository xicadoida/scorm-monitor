import { useState } from "react"
import { CatalogTitle } from "./CatalogTitle"
import "./catalog.css"

/**
 * Cartão com capa (estilo N2) do catálogo de CURSOS. Só apresenta: não busca nem navega.
 * Sem etiqueta alguma: nem ferramenta, nem área, perfil ou horas. (Trilha usa `CatalogTrackCard`.)
 * @param {object} props
 * @param {string} props.title título do cartão (quebrado em linhas por `breakTitle`)
 * @param {string | null} [props.imageUrl] capa; sem ela (ou se falhar ao carregar) vale o degradê navy para laranja
 * @param {string} [props.actionLabel] texto do botão laranja; sem ele o botão não aparece
 * @param {() => void} [props.onAction] clique do botão
 * @param {boolean} [props.disabled] desativa o botão (ex.: inscrição em andamento)
 * @param {import("react").ReactNode} [props.footer] região livre abaixo do título, antes do botão
 */
export function CatalogCard({ title, imageUrl, actionLabel, onAction, disabled = false, footer }) {
  // Guarda a URL que falhou (e não um booleano): outra URL volta a ser tentada sem precisar de efeito.
  const [failedUrl, setFailedUrl] = useState(null)
  const showImage = Boolean(imageUrl) && failedUrl !== imageUrl

  return (
    <article className="catalog-card" role="listitem">
      <div className={showImage ? "catalog-cover" : "catalog-cover catalog-cover-fallback"}>
        {showImage && (
          <img
            className="catalog-cover-img"
            src={imageUrl}
            alt=""
            loading="lazy"
            onError={() => setFailedUrl(imageUrl)}
          />
        )}
      </div>

      <div className="catalog-body">
        <CatalogTitle title={title} />

        {footer}

        {actionLabel && (
          <button type="button" className="catalog-button" onClick={onAction} disabled={disabled}>
            {actionLabel}
          </button>
        )}
      </div>
    </article>
  )
}
