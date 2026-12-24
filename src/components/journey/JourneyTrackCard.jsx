import { RestrictedBadge, RestrictedButton } from "../catalog/CatalogCard"
import { CatalogTitle } from "../catalog/CatalogTitle"
import { buildTrackCard } from "../../utils/catalogCards"
import { actionLabel } from "../../utils/journey"
import { colors } from "../../styles/theme"
import { ProgressRing } from "./ProgressRing"
import "../catalog/catalog.css"
import "./journey.css"

/** "N cursos" na capa. */
const showCourseCount = true

/**
 * Cartão de trilha da jornada (T1 "Caminho"): capa com o código, "N cursos", um ponto por curso e o
 * anel da trilha; sem fichas abaixo do título. Os pontos só mostram a rota (todos amarelos, o último
 * maior), não a conclusão: quem diz o andamento é o anel. Só apresenta: não busca nem navega. É um
 * item de lista (`role="listitem"`).
 * @param {object} props
 * @param {{code?: string, name?: string, courses_count?: number, progress?: number,
 *   courses?: Array<{course_code: string}>}} props.track item de `tracks` em
 *   `GET /students/{código}/journey`; `courses` na ordem da trilha
 * @param {(track: object) => void} [props.onOpen] clique do botão: abrir a trilha é de quem usa
 * @param {boolean} [props.canEnter] administrador: abre mesmo a trilha de acesso restrito
 */
export function JourneyTrackCard({ track, onOpen, canEnter = false }) {
  const { title, code, coursesLabel, restricted } = buildTrackCard(track)
  const courses = track.courses ?? []
  // Intervalos entre os pontos; o CSS usa para dimensionar o caminho (mínimo 1, para não dividir por zero).
  const steps = Math.max(courses.length - 1, 1)
  // Ponto e a ligação anterior andam juntos, para trilha longa passar à linha de baixo sem separá-los.
  const path = courses.map((course, index) => (
    <span key={course.course_code} className="journey-step">
      {index > 0 && <b className="catalog-path-line" />}
      <i
        className={index === courses.length - 1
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
        {code && <span className="catalog-label">{code}</span>}
        {showCourseCount && coursesLabel && <span className="catalog-count">{coursesLabel}</span>}

        {courses.length > 0 && (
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
            {actionLabel(track.progress)}
          </button>
        )}
      </div>
    </article>
  )
}
