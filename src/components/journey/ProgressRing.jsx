import { colors } from "../../styles/theme"
import "./journey.css"

const RADIUS = 27
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

/**
 * Desenha o anel de progresso de 64 px com "NN%" no centro, direto sobre a capa em degradê: arco
 * amarelo, trilho branco a 30 % e número branco. Em 0 % sobra um ponto no topo, como no protótipo.
 * @param {object} props
 * @param {number} [props.value] percentual de 0 a 100; fora da faixa é limitado, ausente vale 0 e a
 *   fração é descartada (99,6 não vira "100%")
 */
export function ProgressRing({ value }) {
  const percent = Math.floor(Math.min(Math.max(Number(value) || 0, 0), 100))

  return (
    <svg className="journey-ring" width="64" height="64" viewBox="0 0 64 64" role="img" aria-label={`${percent} por cento concluído`} style={{ "--journey-yellow": colors.yellow }}>
      <circle className="journey-ring-track" cx="32" cy="32" r={RADIUS} />
      <circle
        className="journey-ring-fill"
        cx="32"
        cy="32"
        r={RADIUS}
        strokeDasharray={`${(CIRCUMFERENCE * percent) / 100} ${CIRCUMFERENCE}`}
        transform="rotate(-90 32 32)"
      />
      <text className="journey-ring-text" x="32" y="37" textAnchor="middle">{percent}%</text>
    </svg>
  )
}
