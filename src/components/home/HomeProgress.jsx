import './Home.css'

/**
 * Barra de progresso da home: trilho claro, preenchimento na cor secundária do ambiente e o
 * percentual ao lado. Só apresenta: não calcula o percentual.
 * @param {object} props
 * @param {number} props.percent 0 a 100
 * @param {string} [props.label] nome acessível da barra (ex.: "Progresso de {título}")
 */
export function HomeProgress({ percent, label = "Progresso" }) {
  return (
    <div className="home-progress">
      <div
        className="home-progress-track"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
      >
        <div className="home-progress-fill" style={{ width: `${percent}%` }} />
      </div>
      {/* O leitor de tela já recebe o valor pela barra. */}
      <span className="home-progress-value" aria-hidden="true">{percent}%</span>
    </div>
  )
}
