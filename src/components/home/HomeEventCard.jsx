import './Home.css'
import {
  courseCard,
  courseCardHeader,
  courseCardTitle,
  coursePillButton
} from '../../styles/theme'

const cardStyle = {
  ...courseCard,
  borderRadius: "32px",
  padding: "24px 26px",
  minHeight: "210px",
  justifyContent: "space-between",
  fontFamily: "var(--lms-font)"
}

const chipStyle = {
  display: "inline-block",
  padding: "5px 14px",
  borderRadius: "999px",
  border: "1.5px solid rgba(255,255,255,0.85)",
  color: "#FFFFFF",
  fontSize: "12px",
  fontWeight: 700,
  whiteSpace: "nowrap"
}

const scoreStyle = {
  color: "#FFFFFF",
  fontSize: "16px",
  fontWeight: 700,
  margin: 0,
  whiteSpace: "nowrap"
}

const hoursStyle = {
  color: "#FFFFFF",
  fontSize: "16px",
  fontWeight: 500,
  margin: 0
}

/**
 * Cartão de módulo da home de evento: chip de status e nota no topo; título, horas e botão embaixo.
 * Cor do cartão e do botão vêm das variáveis do evento (`--lms-navy` e `--lms-orange`).
 * @param {object} props
 * @param {string} props.title título do módulo
 * @param {string} props.hours horas já formatadas (ex.: "3h")
 * @param {string | null} [props.status] texto do chip; null esconde chip e nota (`show_progress` falso)
 * @param {string | null} [props.score] nota já formatada (ex.: "80/100"); aparece junto do chip
 * @param {() => void} props.onAction clique do botão "Acessar"
 */
export function HomeEventCard({ title, hours, status = null, score = null, onAction }) {
  return (
    <div className="home-card" style={cardStyle}>
      {status !== null && (
        <div style={{ ...courseCardHeader, alignItems: "center" }}>
          <span style={chipStyle}>{status}</span>
          {score !== null && <p style={scoreStyle}>{score}</p>}
        </div>
      )}

      <div style={{ ...courseCardHeader, alignItems: "flex-end", marginTop: "auto" }}>
        <div style={{ minWidth: 0 }}>
          <p style={{ ...courseCardTitle, fontSize: "20px", overflowWrap: "anywhere" }}>{title}</p>
          <p style={hoursStyle}>{hours}</p>
        </div>

        <button
          type="button"
          onClick={onAction}
          style={{ ...coursePillButton, fontFamily: "inherit" }}
        >
          Acessar
        </button>
      </div>
    </div>
  )
}
