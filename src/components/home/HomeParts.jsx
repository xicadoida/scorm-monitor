// Peças que os cartões e o aviso da home repetem (botão, capa e barra ou status).
// Não são cartões: não desenham moldura nem título.
import { useState } from "react"
import { HomeProgress } from "./HomeProgress"
import { RESTRICTED_LABEL } from "../../utils/catalogCards"
import './Home.css'

/**
 * Botão de ação da home. Usa a cor secundária do ambiente; no evento, a primária.
 * @param {object} props
 * @param {boolean} [props.isEvent] true na home de evento
 * @param {() => void} props.onClick
 * @param {boolean} [props.locked] vitrine: "Acesso restrito", sem ação. Usa `aria-disabled`, como no
 *   catálogo, para continuar alcançável pelo teclado
 * @param {import("react").ReactNode} props.children texto do botão
 */
export function HomeButton({ isEvent = false, onClick, locked = false, children }) {
  return (
    <button
      type="button"
      className={isEvent ? "home-button home-button--event" : "home-button"}
      onClick={locked ? undefined : onClick}
      aria-disabled={locked ? "true" : undefined}
    >
      {locked ? RESTRICTED_LABEL : children}
    </button>
  )
}

/**
 * Capa decorativa de um cartão. Sem imagem, ou se ela falhar, fica o degradê das cores do ambiente.
 * @param {object} props
 * @param {string | null} [props.imageUrl]
 * @param {string} props.className classe que dá o tamanho da capa no cartão
 * @param {import("react").ReactNode} [props.children] etiqueta por cima da capa
 */
export function HomeCover({ imageUrl, className, children }) {
  // Guarda a URL que falhou (e não um booleano): outra URL volta a ser tentada sem precisar de efeito.
  const [failedUrl, setFailedUrl] = useState(null)
  const showImage = Boolean(imageUrl) && failedUrl !== imageUrl

  return (
    <div className={`home-cover ${className}`}>
      {showImage && (
        <img
          className="home-cover-img"
          src={imageUrl}
          alt=""
          loading="lazy"
          onError={() => setFailedUrl(imageUrl)}
        />
      )}
      {children}
    </div>
  )
}

/**
 * Situação do curso no cartão: status e nota (evento) ou barra de progresso (IAClube).
 * `status` tem precedência sobre `percent`; sem os dois, não desenha nada (`show_progress` falso).
 * @param {object} props
 * @param {number | null} [props.percent] 0 a 100
 * @param {string | null} [props.status] ex.: "Em andamento"
 * @param {string | null} [props.score] nota já formatada (ex.: "80/100"); só aparece com `status`
 * @param {string} [props.label] nome acessível da barra
 */
export function HomeCardInfo({ percent = null, status = null, score = null, label }) {
  if (status !== null) {
    return (
      <p className="home-status">
        <span>{status}</span>
        {score !== null && <span className="home-status-score">{score}</span>}
      </p>
    )
  }
  return percent === null ? null : <HomeProgress percent={percent} label={label} />
}
