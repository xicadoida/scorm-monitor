import { colors } from "../../styles/theme"
import { isRestricted } from "../../utils/catalogCards"
import { RestrictedBadge, RestrictedButton } from "../catalog/CatalogCard"
import "../catalog/catalog.css"
import "./journey.css"

/**
 * Painel P3 "Faixa": o item em andamento de acesso mais recente, com barra e "Continuar", e os três
 * números da jornada. Só apresenta: não calcula nem navega.
 * @param {object} props
 * @param {{inProgress: number, completed: number, hoursStudied?: number,
 *   featured: {title?: string, name?: string, progress?: number} | null}} props.summary saída de
 *   `buildSummary`
 * @param {(item: object) => void} [props.onContinue] clique em "Continuar", com o curso ou a trilha
 * @param {boolean} [props.canEnter] administrador: continua mesmo em item de acesso restrito
 */
export function JourneyPanel({ summary, onContinue, canEnter = false }) {
  const { inProgress, completed, hoursStudied, featured } = summary
  const name = featured ? featured.title ?? featured.name : "Nada em andamento"
  const percent = Math.floor(Number(featured?.progress) || 0)
  const restricted = isRestricted(featured)

  return (
    <section className="journey-panel" aria-label="Resumo da jornada" style={{ "--journey-yellow": colors.yellow }}>
      <div className={featured ? "journey-panel-row" : undefined}>
        <div>
          <span className="journey-panel-label">Continue de onde parou</span>
          <b className="journey-panel-name">{name}</b>
          {restricted && <RestrictedBadge variant="inline" />}
        </div>

        {featured && (
          <>
            <div className="journey-panel-progress">
              <div
                className="journey-bar"
                role="progressbar"
                aria-label={`Progresso de ${name}`}
                aria-valuenow={percent}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <i style={{ width: `${percent}%` }} />
              </div>
              <span>{percent}%</span>
            </div>
            {restricted && !canEnter ? <RestrictedButton /> : (
              <button type="button" className="catalog-button" onClick={() => onContinue?.(featured)}>
                Continuar
              </button>
            )}
          </>
        )}
      </div>

      <div className="journey-panel-totals">
        <span><b>{inProgress}</b> em andamento</span>
        <span><b>{completed}</b> {completed === 1 ? "concluído" : "concluídos"}</span>
        <span><b>{hoursStudied ?? 0}h</b> estudadas</span>
      </div>
    </section>
  )
}
