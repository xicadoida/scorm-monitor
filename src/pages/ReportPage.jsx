import { useEffect, useState } from 'react'
import { fetchPanelAccount, panelAccess } from '../utils/roles'
import LoadFailure from '../components/admin/LoadFailure'
import { adminRequest } from '../components/admin/adminRequest.js'
import { describeFailure } from '../utils/serverErrors.js'

/**
 * Relatório das sessões de curso, no alcance do cargo. A consulta o vê sem e-mail.
 * @param {object} props
 * @param {string} props.API_URL base da API
 * @param {Function} props.onBack volta ao dashboard
 * @param {object} props.account `student` da sessão (ver `utils/roles.js`)
 * @param {(fresh: object) => void} [props.onAccountChange] recebe os cargos atuais de `GET /roles/me`
 */
function ReportPage({ API_URL, onBack, account, onAccountChange }) {
  // Cargos confirmados na API; null enquanto `GET /roles/me` não respondeu.
  const [serverAccount, setServerAccount] = useState(null)
  const access = panelAccess(serverAccount ?? account)
  const { personalData } = access.shows
  const { sessionsPath } = access
  const [sessions, setSessions] = useState([])
  // As sessões não vieram; `version` muda no `Tentar de novo`.
  const [failure, setFailure] = useState(null)
  const [version, setVersion] = useState(0)
  const [studentFilter, setStudentFilter] = useState("")
  const [courseFilter, setCourseFilter] = useState("")
  const [statusFilter, setStatusFilter] = useState("")

  useEffect(() => {
    let cancelled = false
    async function loadAccount() {
      const fresh = await fetchPanelAccount({ fetchFn: (...args) => fetch(...args), apiUrl: API_URL })
      if (cancelled) return
      if (fresh) {
        onAccountChange?.(fresh)
        if (!panelAccess(fresh).canOpen) {
          alert("Sua conta não tem mais acesso ao painel.")
          onBack()
          return
        }
      }
      setServerAccount(fresh ?? { ...account })
    }
    loadAccount()
    return () => { cancelled = true }
    // Uma busca por abertura da tela; os callbacks do App mudam a cada render dele.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!serverAccount) return
    async function loadSessions() {
      const { data, failure: refused } = await adminRequest(`${API_URL}${sessionsPath}`)
      if (!Array.isArray(data)) {
        setFailure(refused ?? describeFailure({ status: 200 }))
        return
      }
      setFailure(null)
      // `GET /views/sessions` chama o curso de `course_code`.
      setSessions(data.map(session => ({ ...session, course_id: session.course_id ?? session.course_code })))
    }

    loadSessions()
  }, [API_URL, serverAccount, sessionsPath, version])

  function formatDate(dateString) {
    if (!dateString) return "-"

    const date = new Date(dateString)

    return date.toLocaleString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    })
  }

  function formatStatus(status) {
    const statusMap = {
      completed: "Concluído",
      passed: "Aprovado",
      incomplete: "Em andamento",
      failed: "Reprovado",
      not_attempted: "Não iniciado"
    }

    return statusMap[status] || status || "-"
  }

  function formatCompleted(completed) {
    return completed ? "Sim" : "Não"
  }

  function formatSessionTime(time) {
    if (!time) return "-"

    const parts = time.split(":")

    if (parts.length < 3) return time

    const hours = parseInt(parts[0])
    const minutes = parseInt(parts[1])
    const seconds = Math.floor(parseFloat(parts[2]))

    const result = []

    if (hours > 0) result.push(`${hours}h`)
    if (minutes > 0) result.push(`${minutes}min`)
    if (seconds > 0) result.push(`${seconds}s`)

    return result.length > 0 ? result.join(" ") : "0s"
  }

  const totalSessions = sessions.length

  const completedSessions = sessions.filter(
    session => session.status === "passed"
  ).length

  const inProgressSessions = sessions.filter(
    session => !session.completed
  ).length

  const filteredSessions = sessions.filter(session => {
    const matchesStudent =
      studentFilter === "" ||
      `${session.student_name || ""} ${session.student_email || ""}`.toLowerCase().includes(studentFilter.toLowerCase())

    const matchesCourse =
      courseFilter === "" ||
      session.course_id.toLowerCase().includes(courseFilter.toLowerCase())

    const matchesStatus =
      statusFilter === "" ||

      (
        statusFilter === "completed" &&
        session.status === "passed"
      ) ||

      (
        statusFilter !== "completed" &&
        session.status === statusFilter
      )

    return matchesStudent && matchesCourse && matchesStatus
  
  })

  function exportCompletedCSV() {
    const completed = sessions.filter(
      session => session.status === "passed"
    )

    const headers = ["Nome", ...(personalData ? ["E-mail"] : []), "Curso", "Status", "Tempo", "Início", "Conclusão"]
    const escapeCsv = value => `"${String(value ?? "-").replaceAll('"', '""')}"`
    const rows = completed.map(session => [
      session.student_name,
      ...(personalData ? [session.student_email] : []),
      session.course_id,
      formatStatus(session.status),
      formatSessionTime(session.session_time),
      formatDate(session.started_at),
      formatDate(session.completed_at)
    ])
    const blob = new Blob([[headers, ...rows].map(row => row.map(escapeCsv).join(",")).join("\r\n")], {
      type: "text/csv;charset=utf-8;"
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = "aprovados.csv"
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }

  return (
    <div style={{
      minHeight: "100vh",
      background: "#f4f6fb",
      padding: "32px",
      fontFamily: "Arial"
    }}>
      <button onClick={onBack}>Voltar</button>
      <button
        onClick={exportCompletedCSV}
        style={{ marginLeft: "12px" }}
      >
        Exportar concluídos
      </button>
      <h1>Relatório de Progresso</h1>
      <p style={{ color: "#555" }}>
        Acompanhamento geral das sessões dos alunos.
      </p>
      {failure && <LoadFailure failure={failure} onRetry={() => setVersion(value => value + 1)} />}
      {!failure && <>
        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: "16px",
          marginTop: "24px"
        }}>
          <SummaryCard title="Sessões totais" value={totalSessions} />
          <SummaryCard title="Conclusões" value={completedSessions} />
          <SummaryCard title="Em andamento" value={inProgressSessions} />
        </div>
        <div style={{
          background: "white",
          borderRadius: "16px",
          padding: "20px",
          marginTop: "24px",
          boxShadow: "0 4px 16px rgba(0,0,0,0.08)",
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: "16px"
        }}>
          <input
            placeholder="Filtrar por aluno"
            value={studentFilter}
            onChange={e => setStudentFilter(e.target.value)}
            style={inputStyle}
          />

          <input
            placeholder="Filtrar por curso"
            value={courseFilter}
            onChange={e => setCourseFilter(e.target.value)}
            style={inputStyle}
          />

          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            style={inputStyle}
          >
            <option value="">Todos os status</option>
            <option value="incomplete">Em andamento</option>
            <option value="completed">Concluído</option>
            <option value="passed">Aprovado</option>
            <option value="failed">Reprovado</option>
          </select>
        </div>
        <div style={{
          background: "white",
          borderRadius: "16px",
          padding: "24px",
          marginTop: "24px",
          boxShadow: "0 4px 16px rgba(0,0,0,0.08)",
          overflowX: "auto"
        }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ textAlign: "left", borderBottom: "1px solid #ddd" }}>
                <th style={th}>Nome</th>
                {personalData && <th style={th}>E-mail</th>}
                <th style={th}>Curso</th>
                <th style={th}>Status</th>
                <th style={th}>Concluiu</th>
                <th style={th}>Tempo</th>
                <th style={th}>Início</th>
                <th style={th}>Fim</th>
              </tr>
            </thead>

            <tbody>
              {[...filteredSessions]
                .sort((a, b) =>
                  new Date(b.started_at) - new Date(a.started_at)
                )
                .map(session => (
                <tr key={session.id} style={{ borderBottom: "1px solid #eee" }}>
                  <td style={td}>{session.student_name}</td>
                  {personalData && <td style={td}>{session.student_email}</td>}
                  <td style={td}>{session.course_id}</td>
                  <td style={td}>{formatStatus(session.status)}</td>
                  <td style={td}>{formatCompleted(session.completed)}</td>
                  <td style={td}>{formatSessionTime(session.session_time)}</td>
                  <td style={td}>{formatDate(session.started_at)}</td>
                  <td style={td}>{formatDate(session.ended_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </>}
    </div>
  )
}

const th = { padding: "12px", color: "#555" }
const td = { padding: "12px" }
const inputStyle = {
  padding: "10px",
  borderRadius: "10px",
  border: "1px solid #ddd"
}

function SummaryCard({ title, value }) {
  return (
    <div style={{
      background: "white",
      borderRadius: "16px",
      padding: "20px",
      boxShadow: "0 4px 16px rgba(0,0,0,0.08)"
    }}>
      <p style={{ color: "#666", margin: 0 }}>{title}</p>
      <h2 style={{ margin: "8px 0 0", fontSize: "32px" }}>{value}</h2>
    </div>
  )
}
export default ReportPage
