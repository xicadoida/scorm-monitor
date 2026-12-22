import './Home.css'
import {
  courseCard,
  courseCardHeader,
  courseCardTitle,
  coursePillButton,
  progressWrapper,
  progressPercentLabel,
  progressTrack,
  progressFill
} from '../../styles/theme'

const cardStyle = {
  ...courseCard,
  borderRadius: "32px",
  padding: "24px 26px",
  minHeight: "210px",
  justifyContent: "flex-end",
  fontFamily: "var(--lms-font)"
}

const hoursStyle = {
  color: "#FFFFFF",
  fontSize: "16px",
  fontWeight: 500,
  margin: 0
}

/**
 * Cartão de curso da home: título, horas e botão; com `percent`, também a barra de progresso.
 * @param {object} props
 * @param {string} props.title título do curso
 * @param {string} props.hours horas já formatadas (ex.: "3h")
 * @param {string} props.actionLabel texto do botão ("Acessar" ou "Inscrever")
 * @param {() => void} props.onAction clique do botão
 * @param {boolean} [props.disabled] desativa o botão (ex.: inscrição em andamento)
 * @param {number | null} [props.percent] porcentagem 0 a 100; null/ausente esconde a barra
 */
export function HomeCourseCard({ title, hours, actionLabel, onAction, disabled = false, percent = null }) {
  return (
    <div className="home-card" style={cardStyle}>
      <div style={{ ...courseCardHeader, alignItems: "flex-end" }}>
        <div style={{ minWidth: 0 }}>
          <p style={{ ...courseCardTitle, fontSize: "20px", overflowWrap: "anywhere" }}>{title}</p>
          <p style={hoursStyle}>{hours}</p>
        </div>

        <button
          type="button"
          onClick={onAction}
          disabled={disabled}
          style={{ ...coursePillButton, fontFamily: "inherit", opacity: disabled ? 0.7 : 1 }}
        >
          {actionLabel}
        </button>
      </div>

      {percent !== null && (
        <div style={{ ...progressWrapper, marginTop: "4px" }}>
          <p style={{ ...progressPercentLabel, fontWeight: 500 }}>{percent}%</p>
          <div style={progressTrack}>
            <div style={progressFill(percent)} />
          </div>
        </div>
      )}
    </div>
  )
}

/** Cartão "esqueleto": forma azulada pulsando enquanto o progresso ainda não chegou. */
export function HomeSkeletonCard() {
  return (
    <div
      className="home-skeleton"
      aria-hidden="true"
      style={{ ...courseCard, borderRadius: "32px", minHeight: "210px", opacity: 0.7 }}
    />
  )
}
