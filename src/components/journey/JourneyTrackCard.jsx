import { RestrictedBadge, RestrictedButton } from "../catalog/CatalogCard"
import { CatalogTitle } from "../catalog/CatalogTitle"
import { buildTrackCard } from "../../utils/catalogCards"
import { actionLabel, journeyPathPoints } from "../../utils/journey"
import { colors } from "../../styles/theme"
import { ProgressRing } from "./ProgressRing"
import "../catalog/catalog.css"
import "./journey.css"

/** "N cursos" na capa. */
const showCourseCount = true

/** Estrela cheia, na cor do texto. */
function StarIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4L2.8 9.5l6.4-.8z"
        fill="currentColor"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/**
 * Cartão de trilha da jornada (T1 "Caminho"): capa com o código, a estrela da favorita, "N cursos", o
 * caminho de pontos e o anel da trilha; sem fichas abaixo do título. O caminho tem um ponto por unidade (o par Essentials e
 * Hands On vale um), no máximo `JOURNEY_PATH_LIMIT`. Os pontos só mostram a rota (todos amarelos, o
 * último maior), não a conclusão: quem diz o andamento é o anel. Só apresenta: não busca nem navega. É um
 * item de lista (`role="listitem"`).
 * @param {object} props
 * @param {{code?: string, name?: string, courses_count?: number, progress?: number, status?: string,
 *   favorite?: boolean, courses?: Array<{course_code: string, pair_key?: string | null}>}} props.track item de `tracks` em
 *   `GET /students/{código}/journey`; `courses` na ordem da trilha; `favorite` põe a estrela na capa
 * @param {(track: object) => void} [props.onOpen] clique do botão: abrir a trilha é de quem usa
 * @param {boolean} [props.canEnter] administrador: abre mesmo a trilha de acesso restrito
 */
export function JourneyTrackCard({ track, onOpen, canEnter = false }) {
  const { title, code, coursesLabel, restricted } = buildTrackCard(track)
  const points = journeyPathPoints(track.courses ?? [])
  // Intervalos entre os pontos desenhados; o CSS usa para dimensionar o caminho (mínimo 1, para não dividir por zero).
  const steps = Math.max(points.length - 1, 1)
  // Ponto e a ligação anterior andam juntos, para trilha longa passar à linha de baixo sem separá-los.
  const path = points.map((point, index) => (
    <span key={point.course_code} className="journey-step">
      {index > 0 && <b className="catalog-path-line" />}
      <i
        className={index === points.length - 1
          ? "catalog-path-dot journey-dot journey-dot-end"
          : "catalog-path-dot journey-dot"}
      />
    </span>
  ))
  // Os dois últimos quebram de linha juntos, para o ponto final não ficar sozinho.
  const tail = path.length > 2 ? path.splice(-2) : null

  return (
    <article className="catalog-card journey-track-card" role="listitem" style={{ "--journey-yellow": colors.yellow }}>
      <div className="catalog-cover catalog-cover-fallback catalog-cover-track">
        {/* Código e estrela num grupo só: a capa separa os filhos, e a estrela fica junto do código. */}
        <span className="journey-track-id">
          {code && <span className="catalog-label">{code}</span>}
          {track.favorite && (
            <span className="journey-favorite" role="img" aria-label="Favorita" title="Favorita"><StarIcon /></span>
          )}
        </span>
        {showCourseCount && coursesLabel && <span className="catalog-count">{coursesLabel}</span>}

        {points.length > 0 && (
          // Enfeite, como no protótipo: a contagem já está na ficha "N cursos".
          <div className="journey-path" aria-hidden="true" style={{ "--journey-steps": steps }}>
            {path}
            {tail && <span className="journey-tail">{tail}</span>}
          </div>
        )}

        <div className="journey-track-ring"><ProgressRing value={track.progress} /></div>
      </div>

      <div className="catalog-body">
        <CatalogTitle title={title} />
        {/* No corpo, não na capa: em trilha longa o caminho quebra em duas linhas e ocupa o meio dela. */}
        {restricted && <RestrictedBadge variant="inline" />}
        {restricted && !canEnter ? <RestrictedButton /> : (
          <button type="button" className="catalog-button" onClick={() => onOpen?.(track)}>
            {actionLabel(track)}
          </button>
        )}
      </div>
    </article>
  )
}
