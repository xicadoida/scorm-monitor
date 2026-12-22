import { useState } from "react"
import "./catalog.css"

/** Máximo de tags no corpo do cartão. */
const MAX_TAGS = 3

/**
 * Cartão com capa (estilo N2) do catálogo de cursos e de trilhas. Só apresenta: não busca nem navega.
 * @param {object} props
 * @param {string} props.title título do cartão
 * @param {string} [props.label] etiqueta no canto da capa (ferramenta do curso, código da trilha); some se vazia
 * @param {string | null} [props.imageUrl] capa; sem ela (ou se falhar ao carregar) vale o degradê navy para laranja
 * @param {string[]} [props.tags] até 3 são mostradas, na ordem recebida; vazias são ignoradas
 * @param {string} [props.actionLabel] texto do botão laranja; sem ele o botão não aparece
 * @param {() => void} [props.onAction] clique do botão
 * @param {boolean} [props.disabled] desativa o botão (ex.: inscrição em andamento)
 * @param {import("react").ReactNode} [props.footer] região livre abaixo das tags, antes do botão
 */
export function CatalogCard({ title, label, imageUrl, tags = [], actionLabel, onAction, disabled = false, footer }) {
  // Guarda a URL que falhou (e não um booleano): outra URL volta a ser tentada sem precisar de efeito.
  const [failedUrl, setFailedUrl] = useState(null)
  const showImage = Boolean(imageUrl) && failedUrl !== imageUrl
  const visibleTags = tags.filter(Boolean).slice(0, MAX_TAGS)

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
        {label && <span className="catalog-label">{label}</span>}
      </div>

      <div className="catalog-body">
        <h3 className="catalog-card-title">{title}</h3>

        {visibleTags.length > 0 && (
          <ul className="catalog-tags">
            {visibleTags.map((tag, index) => (
              <li key={`${index}-${tag}`} className="catalog-tag">{tag}</li>
            ))}
          </ul>
        )}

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
