import ErrorScreen from "../ErrorScreen"
import { HomeButton } from "./HomeParts"
import '../catalog/catalog.css'
import './Home.css'

const GRID_SKELETONS = 4
const SIDE_SKELETONS = 2

/** Esqueleto com o desenho, a altura e a quantidade dos cartões finais, para a página não saltar. */
function HomeSkeleton({ variant, count }) {
  const isGrid = variant === "grid"
  const total = count ?? (isGrid ? GRID_SKELETONS : SIDE_SKELETONS)

  return (
    <div
      className={isGrid ? "catalog-grid" : "home-highlight"}
      role="status"
      aria-label="Carregando"
      aria-busy="true"
    >
      {isGrid ? (
        Array.from({ length: total }, (_, i) => (
          <div key={i} className="home-sk home-sk--card" aria-hidden="true" />
        ))
      ) : (
        <>
          <div className="home-sk home-sk--featured" aria-hidden="true" />
          {/* Sem laterais não há coluna: vazia, ela ainda somaria o espaçamento quando empilhada. */}
          {total > 0 && (
            <div className="home-highlight-side" aria-hidden="true">
              {Array.from({ length: total }, (_, i) => (
                <div key={i} className="home-sk home-sk--side" />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}

/**
 * Aviso no lugar de uma lista da home: carregando, vazio ou erro.
 * @param {object} props
 * @param {"loading" | "empty" | "error"} props.state
 * @param {"featured" | "grid"} [props.variant] só no carregando: desenho do destaque com laterais
 *   ou da grade de cartões do catálogo
 * @param {number} [props.count] só no carregando: quantas laterais (destaque) ou cartões (grade);
 *   ausente quando ainda não se sabe
 * @param {string} [props.message] só no vazio: frase
 * @param {string | null} [props.actionLabel] só no vazio: texto do botão; sem ele não há botão
 * @param {() => void} [props.onAction] só no vazio: clique do botão
 * @param {ReturnType<typeof import("../../utils/serverErrors").describeFailure>} [props.failure] só no
 *   erro: a falha da lista
 * @param {() => void} [props.onRetry] só no erro: clique de "Tentar de novo"
 * @param {boolean} [props.isEvent] só no vazio: true na home de evento (botão na cor primária)
 */
export function HomeNotice({
  state,
  variant = "featured",
  count,
  message,
  actionLabel,
  onAction,
  failure,
  onRetry,
  isEvent = false
}) {
  if (state === "loading") return <HomeSkeleton variant={variant} count={count} />

  if (state === "error") {
    // Sem status de erro (rede, resposta ilegível) não há código para destacar.
    return (
      <ErrorScreen
        compact
        {...failure}
        code={failure.status >= 400 ? failure.status : null}
        actionLabel="Tentar de novo"
        onAction={onRetry}
      />
    )
  }

  return (
    <div className="home-empty">
      <p>{message}</p>
      {actionLabel && <HomeButton isEvent={isEvent} onClick={onAction}>{actionLabel}</HomeButton>}
    </div>
  )
}
