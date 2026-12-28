import { CardOpenButton, RestrictedBadge } from "../catalog/CatalogCard"
import { HomeButton, HomeCardInfo, HomeCover } from "./HomeParts"
import './Home.css'

/**
 * Cartão grande da home (último acesso): capa à esquerda, chamada, título, barra ou status e botão.
 * Só apresenta: não busca nem navega. Para as duas colunas, vai dentro de `.home-highlight`, com os
 * `HomeSideCard` em `.home-highlight-side`.
 * @param {object} props
 * @param {string} props.title
 * @param {string | null} [props.imageUrl] capa; sem ela vale o degradê do ambiente
 * @param {number | null} [props.percent] 0 a 100; null esconde a barra
 * @param {string | null} [props.status] status do módulo (evento); quando presente, substitui a barra
 * @param {string | null} [props.score] nota já formatada; só aparece com `status`
 * @param {boolean} [props.isEvent] true na home de evento (botão na cor primária)
 * @param {string} [props.eyebrow] chamada acima do título
 * @param {string} [props.actionLabel] texto do botão
 * @param {() => void} props.onAction clique do botão
 * @param {import("react").ReactNode} [props.footer] região livre entre o título e a barra
 * @param {boolean} [props.restricted] vitrine: cadeado na capa e botão "Acesso restrito" sem ação
 * @param {boolean} [props.canEnter] administrador: com `restricted`, a ação continua valendo
 * @param {() => void} [props.onOpenDetail] com ele, o título vira botão e o clique em qualquer ponto do
 *   cartão, menos no botão de ação, abre os detalhes
 */
export function HomeFeatured({
  title,
  imageUrl,
  percent,
  status,
  score,
  isEvent = false,
  eyebrow = "Continue de onde parou",
  actionLabel = "Continuar",
  onAction,
  footer,
  restricted = false,
  canEnter = false,
  onOpenDetail
}) {
  return (
    <article className={onOpenDetail ? "home-featured card-clickable" : "home-featured"}>
      <HomeCover imageUrl={imageUrl} className="home-featured-cover">
        {restricted && <RestrictedBadge />}
      </HomeCover>

      <div className="home-featured-body">
        <p className="home-eyebrow">{eyebrow}</p>
        <h3 className="home-featured-title">
          {onOpenDetail ? <CardOpenButton onClick={onOpenDetail}>{title}</CardOpenButton> : title}
        </h3>
        {footer}
        <HomeCardInfo percent={percent} status={status} score={score} label={`Progresso de ${title}`} />
        <HomeButton isEvent={isEvent} onClick={onAction} locked={restricted && !canEnter}>{actionLabel}</HomeButton>
      </div>
    </article>
  )
}
