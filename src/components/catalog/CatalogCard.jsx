import { Fragment, useState } from "react"
import { CatalogTitle } from "./CatalogTitle"
import { RESTRICTED_LABEL } from "../../utils/catalogCards"
import { breakTitle } from "../../utils/titleBreak"
import "./catalog.css"

/**
 * Etiqueta de vitrine (cadeado e "Acesso restrito"). Sem `variant`, fica no canto da capa, de altura
 * fixa, para o cartão restrito não mudar de tamanho.
 * @param {object} props
 * @param {"inline" | "icon"} [props.variant] `inline`: no fluxo do texto; `icon`: só o cadeado, para
 *   capa pequena em que o texto não cabe (quem usa mostra "Acesso restrito" por outro meio)
 */
export function RestrictedBadge({ variant }) {
  const iconOnly = variant === "icon"
  return (
    <span
      className={variant ? `catalog-restricted catalog-restricted--${variant}` : "catalog-restricted"}
      aria-hidden={iconOnly ? "true" : undefined}
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
        <rect x="4" y="11" width="16" height="10" rx="2" />
        <path d="M8 11V7a4 4 0 0 1 8 0v4" />
      </svg>
      {!iconOnly && RESTRICTED_LABEL}
    </span>
  )
}

/**
 * Botão da vitrine, sem ação. Usa `aria-disabled` em vez de `disabled` para continuar alcançável pelo
 * teclado, com o foco visível.
 */
export function RestrictedButton() {
  return (
    <button type="button" className="catalog-button" aria-disabled="true">
      {RESTRICTED_LABEL}
    </button>
  )
}

/**
 * Botão que vai dentro do título de um cartão e abre o pop-up de detalhes. A área de clique cobre o
 * cartão inteiro, que precisa da classe `card-clickable` (regras em `catalog.css`).
 * @param {object} props
 * @param {() => void} props.onClick
 * @param {import("react").ReactNode} props.children texto do título
 */
export function CardOpenButton({ onClick, children }) {
  return (
    <button type="button" className="card-open" onClick={onClick}>
      <span className="card-open-text">{children}</span>
    </button>
  )
}

/**
 * Cartão com capa (estilo N2) do catálogo de CURSOS. Só apresenta: não busca nem navega.
 * Sem etiqueta de ferramenta, área, perfil ou horas. (Trilha usa `CatalogTrackCard`.)
 * @param {object} props
 * @param {string} props.title título do cartão (quebrado em linhas por `breakTitle`)
 * @param {string | null} [props.imageUrl] capa; sem ela (ou se falhar ao carregar) vale o degradê navy para laranja
 * @param {string} [props.actionLabel] texto do botão laranja; sem ele o botão não aparece
 * @param {() => void} [props.onAction] clique do botão
 * @param {boolean} [props.disabled] desativa o botão (ex.: inscrição em andamento)
 * @param {import("react").ReactNode} [props.footer] região livre abaixo do título, antes do botão
 * @param {boolean} [props.restricted] vitrine: cadeado na capa e botão "Acesso restrito" no lugar da
 *   ação (`actionLabel`, `onAction` e `disabled` são ignorados)
 * @param {boolean} [props.canEnter] administrador: com `restricted`, mantém o cadeado mas a ação
 *   continua valendo
 * @param {() => void} [props.onOpenDetail] com ele, o título vira botão e o clique em qualquer ponto do
 *   cartão, menos no botão de ação, abre os detalhes
 */
export function CatalogCard({ title, imageUrl, actionLabel, onAction, disabled = false, footer, restricted = false, canEnter = false, onOpenDetail }) {
  // Guarda a URL que falhou (e não um booleano): outra URL volta a ser tentada sem precisar de efeito.
  const [failedUrl, setFailedUrl] = useState(null)
  const showImage = Boolean(imageUrl) && failedUrl !== imageUrl

  return (
    <article className={onOpenDetail ? "catalog-card card-clickable" : "catalog-card"} role="listitem">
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
        {restricted && <RestrictedBadge />}
      </div>

      <div className="catalog-body">
        {onOpenDetail ? (
          <h3 className="catalog-card-title">
            <CardOpenButton onClick={onOpenDetail}>
              {/* As mesmas linhas do `CatalogTitle`. */}
              {breakTitle(title).map((line, index) => (
                <Fragment key={index}>
                  {index > 0 && <br />}
                  {line}
                </Fragment>
              ))}
            </CardOpenButton>
          </h3>
        ) : <CatalogTitle title={title} />}

        {footer}

        {restricted && !canEnter ? <RestrictedButton /> : actionLabel && (
          <button type="button" className="catalog-button" onClick={onAction} disabled={disabled}>
            {actionLabel}
          </button>
        )}
      </div>
    </article>
  )
}
