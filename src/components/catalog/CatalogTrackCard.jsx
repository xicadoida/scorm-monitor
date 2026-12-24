import { Fragment } from "react"
import { RestrictedBadge, RestrictedButton } from "./CatalogCard"
import { CatalogTitle } from "./CatalogTitle"
import "./catalog.css"

/**
 * Cartão de trilha T5 "Caminho com área" (estilo N2). Só apresenta: não busca nem navega.
 * Capa em degradê com o código da trilha, "N cursos" e um caminho de pontos (um por curso); corpo com o
 * título e, na linha do botão, uma única etiqueta de área no canto inferior esquerdo.
 * @param {object} props
 * @param {string} props.title título da trilha (quebrado em linhas por `breakTitle`)
 * @param {string} [props.code] código da trilha (T1, T2...); a insígnia some se vazio
 * @param {string} [props.coursesLabel] "N cursos" (de `buildTrackCard`); a insígnia some se vazio
 * @param {string} [props.area] área única da trilha; vazia deixa o espaço da etiqueta vazio
 * @param {number} [props.pathCount] pontos do caminho (já limitados a 8 por `buildTrackCard`); 0 = sem caminho
 * @param {string} [props.actionLabel] texto do botão; sem ele o botão não aparece
 * @param {() => void} [props.onAction] clique do botão
 * @param {boolean} [props.disabled] desativa o botão
 * @param {boolean} [props.restricted] vitrine: cadeado na capa e botão "Acesso restrito" no lugar da
 *   ação (`actionLabel`, `onAction` e `disabled` são ignorados)
 * @param {boolean} [props.canEnter] administrador: com `restricted`, mantém o cadeado mas a ação
 *   continua valendo
 */
export function CatalogTrackCard({ title, code, coursesLabel, area, pathCount = 0, actionLabel, onAction, disabled = false, restricted = false, canEnter = false }) {
  const points = Math.max(0, Math.trunc(pathCount))

  return (
    <article className="catalog-card catalog-track-card" role="listitem">
      <div className="catalog-cover catalog-cover-fallback catalog-cover-track">
        {code && <span className="catalog-label">{code}</span>}
        {coursesLabel && <span className="catalog-count">{coursesLabel}</span>}
        {restricted && <RestrictedBadge />}

        {points > 0 && (
          <div className="catalog-path" aria-hidden="true">
            {Array.from({ length: points }, (_, index) => (
              <Fragment key={index}>
                {index > 0 && <b className="catalog-path-line" />}
                <i className={index === points - 1 ? "catalog-path-dot catalog-path-end" : "catalog-path-dot"} />
              </Fragment>
            ))}
          </div>
        )}
      </div>

      <div className="catalog-body">
        <CatalogTitle title={title} />

        <div className="catalog-track-foot">
          {area ? <span className="catalog-area-tag">{area}</span> : <span />}

          {restricted && !canEnter ? <RestrictedButton /> : actionLabel && (
            <button type="button" className="catalog-button" onClick={onAction} disabled={disabled}>
              {actionLabel}
            </button>
          )}
        </div>
      </div>
    </article>
  )
}
