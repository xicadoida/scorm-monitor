// Carteira de frequência do aluno na aba "Conta" de evento: legenda e, por módulo, as partes e o percentual.
// Só desenha a resposta já lida; o nome, o e-mail e os três números ficam na faixa de perfil.
import "./account.css"

// Estados de uma parte (`part.status` da API de frequência). Estado desconhecido cai em `a_realizar`.
const ATTENDANCE_STATUSES = {
  presente: { symbol: "Presença aula", color: "#63bf7f", background: "#EAF7EE" },
  atividade_substitutiva: { symbol: "Atividade", color: "#497c7e", background: "#E8F0F0" },
  justificada: { symbol: "!", color: "#D88400", background: "#FFF5DF" },
  falta: { symbol: "×", color: "#E34B4B", background: "#FDEBEB" },
  a_realizar: { symbol: "Não aferida", color: "#9AA8BA", background: "#FFFFFF" }
}

const ATTENDANCE_LEGEND = [
  ["#63bf7f", "Presença aula síncrona"],
  ["#497c7e", "Atividade substitutiva"],
  ["#9aa8ba", "Presença não aferida"]
]

// Módulo com 75% ou mais de presença fica verde; abaixo disso, vermelho.
const MIN_PERCENT = 75

/** Converte "AAAA-MM-DD" em "DD/MM"; "—" sem data, e o texto como veio se não for uma data. */
function formatAttendanceDate(value) {
  if (!value) return "—"
  const [year, month, day] = value.split("-")
  return year && month && day ? `${day}/${month}` : value
}

/** Devolve a cor do percentual do módulo; cinza quando ele ainda não tem chamada aferida. */
function percentColor(percent) {
  if (percent == null) return "#718096"
  return percent >= MIN_PERCENT ? "#22B95E" : "#E34B4B"
}

/**
 * Desenha a carteira de frequência, ou a mensagem de erro ou de carregando no lugar dela.
 * @param {object} props
 * @param {{modules: {id: number, name: string, percent: number | null,
 *   parts: {id: number, label: string, status: string, date: string | null}[]}[]} | null} props.attendance
 *   resposta de `GET /attendance/students/{código}`; `null` enquanto carrega
 * @param {string} [props.error] mensagem de erro da leitura; "" = nenhuma. Vence o dado em mãos, que
 *   pode estar velho
 */
export function AccountAttendance({ attendance, error = "" }) {
  if (error) return <p className="account-text account-text-error" role="alert">{error}</p>
  if (!attendance) return <p className="account-text account-text-muted">Carregando frequência...</p>

  return (
    <div className="account-attendance">
      <ul className="account-attendance-legend" aria-label="Legenda da frequência">
        {ATTENDANCE_LEGEND.map(([color, label]) => (
          <li key={label}>
            <i style={{ background: color }} />
            {label}
          </li>
        ))}
      </ul>

      {attendance.modules.length === 0
        ? <p className="account-text account-text-muted">Nenhuma chamada disponível ainda.</p>
        : attendance.modules.map((module, index) => (
          <div key={module.id} className="account-attendance-module">
            <strong className="account-attendance-name">{module.name || `M${index + 1}`}</strong>
            <div className="account-attendance-parts">
              {module.parts.map(part => {
                const status = ATTENDANCE_STATUSES[part.status] || ATTENDANCE_STATUSES.a_realizar
                return (
                  <div
                    key={part.id}
                    className="account-attendance-part"
                    title={part.label}
                    style={{ borderColor: status.color, background: status.background, color: status.color }}
                  >
                    <strong>{status.symbol}</strong>
                    <span>{formatAttendanceDate(part.date)}</span>
                  </div>
                )
              })}
            </div>
            <strong className="account-attendance-percent" style={{ color: percentColor(module.percent) }}>
              {module.percent == null ? "—" : `${module.percent}%`}
            </strong>
          </div>
        ))}
    </div>
  )
}
