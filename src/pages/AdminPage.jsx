import { useEffect, useState } from 'react'
import { hasConfirmedEvent, studentEventAssociations } from '../utils/accessSupport'
import { buildEnvironmentOptions } from '../utils/switchEvent'
import {
  CHOOSER_HINT,
  IMAGE_FIELD_HINTS,
  UPLOAD_AFTER_CREATE_NOTICE,
  chooserBlockReason,
  imageFieldForMessage,
  validateImageLink
} from '../utils/eventImages'
import { EVENT_ROLES, ROLE_LABELS, buildGrantRequest, fetchPanelAccount, panelAccess, viewOnlyParticipants } from '../utils/roles'
import AttendanceTable from '../components/AttendanceTable'
import EventImageField, { ImageThumb } from '../components/EventImageField'
import CourseComments from '../components/CourseComments'
import InfoHint from '../components/InfoHint'

const TABS = [
  { key: "alunos", label: "Alunos" },
  { key: "cursos", label: "Cursos" },
  { key: "turmas", label: "Turmas e matrículas" },
  { key: "frequencia", label: "Frequência" },
  { key: "eventos", label: "Eventos" },
  { key: "acessos", label: "Acessos e perfis" }
]

function CourseCombobox({ courses, events, value, onChange, placeholder = "Curso vinculado (opcional)", style }) {
  const [query, setQuery] = useState("")
  const [open, setOpen] = useState(false)

  const eventNameById = id => events.find(ev => ev.id === id)?.name || ""

  const sortedCourses = [...courses].sort((a, b) =>
    a.title.localeCompare(b.title, "pt-BR", { sensitivity: "base" })
  )

  const selected = courses.find(c => c.course_code === value)

  const normalizedQuery = query.trim().toLowerCase()
  const filtered = normalizedQuery
    ? sortedCourses.filter(course =>
        `${course.title} ${eventNameById(course.event_id)}`.toLowerCase().includes(normalizedQuery)
      )
    : sortedCourses

  return (
    <div style={{ position: "relative", ...style }}>
      <input
        placeholder={placeholder}
        value={open ? query : (selected ? selected.title : "")}
        onFocus={() => { setQuery(""); setOpen(true) }}
        onChange={e => setQuery(e.target.value)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        style={inputStyle}
      />

      {value && !open && (
        <button
          type="button"
          onClick={() => onChange("")}
          title="Remover curso vinculado"
          style={{ position: "absolute", right: "8px", top: "8px", background: "transparent", color: "#94a3b8", padding: "0 4px", lineHeight: 1 }}
        >
          ✕
        </button>
      )}

      {open && (
        <div style={{ position: "absolute", zIndex: 5, top: "calc(100% - 8px)", left: 0, right: 0, background: "#fff", border: "1px solid #cbd5e1", borderRadius: "8px", maxHeight: "220px", overflowY: "auto", boxShadow: "0 8px 20px rgba(0,0,0,.12)" }}>
          <div
            onMouseDown={() => { onChange(""); setQuery(""); setOpen(false) }}
            style={{ padding: "8px 10px", cursor: "pointer", color: "#64748b", fontSize: "13px" }}
          >
            Nenhum curso vinculado
          </div>

          {filtered.length === 0 && (
            <div style={{ padding: "8px 10px", color: "#94a3b8", fontSize: "13px" }}>Nenhum curso encontrado.</div>
          )}

          {filtered.map(course => (
            <div
              key={course.id}
              onMouseDown={() => { onChange(course.course_code); setQuery(""); setOpen(false) }}
              style={{ padding: "8px 10px", cursor: "pointer", fontSize: "13px", background: course.course_code === value ? "#f1f5f9" : "transparent" }}
            >
              <div>{course.title}</div>
              {course.event_id && <div style={{ color: "#94a3b8", fontSize: "12px" }}>{eventNameById(course.event_id)}</div>}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function SuggestInput({ value, onChange, options, placeholder, style }) {
  const [open, setOpen] = useState(false)

  const uniqueOptions = [...new Set(options.filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, "pt-BR", { sensitivity: "base" })
  )

  const query = value.trim().toLowerCase()
  const filtered = query
    ? uniqueOptions.filter(opt => opt.toLowerCase().includes(query) && opt.toLowerCase() !== query)
    : uniqueOptions

  return (
    <div style={{ position: "relative", ...style }}>
      <input
        placeholder={placeholder}
        value={value}
        onChange={e => onChange(e.target.value)}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        style={inputStyle}
      />

      {open && filtered.length > 0 && (
        <div style={{ position: "absolute", zIndex: 5, top: "calc(100% - 8px)", left: 0, right: 0, background: "#fff", border: "1px solid #cbd5e1", borderRadius: "8px", maxHeight: "180px", overflowY: "auto", boxShadow: "0 8px 20px rgba(0,0,0,.12)" }}>
          {filtered.map(opt => (
            <div
              key={opt}
              onMouseDown={() => { onChange(opt); setOpen(false) }}
              style={{ padding: "8px 10px", cursor: "pointer", fontSize: "13px" }}
            >
              {opt}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

/**
 * Diz por que o evento não pode ser visualizado; devolve "" quando pode.
 * A regra de quem pode é a do seletor de ambiente (buildEnvironmentOptions),
 * para o botão e o seletor nunca discordarem.
 */
function viewEventBlockReason(event) {
  if (buildEnvironmentOptions([event]).length > 1) return ""
  if (event.archived_at) return "evento arquivado"
  if (!event.active) return "evento inativo"
  return "defina o endereço público para visualizar"
}

/** Texto da recusa da API (`message` das rotas ou `detail` dos 403, 404 e 409). */
function apiMessage(data, fallback) {
  return data?.message || (typeof data?.detail === "string" ? data.detail : "") || fallback
}

/** Envia uma escrita; devolve a resposta, ou null depois de mostrar a recusa. */
async function sendWrite(url, options, fallback = "Não foi possível concluir a operação.") {
  let response
  try {
    response = await fetch(url, options)
  } catch {
    alert("Não foi possível conectar ao servidor.")
    return null
  }
  const data = await response.json().catch(() => ({}))
  if (!response.ok || data?.success === false) {
    alert(apiMessage(data, fallback))
    return null
  }
  return data
}

/** Conta de `GET /views/students` no formato das listas do painel (sem e-mail, tipo nem convite). */
function fromViewStudent(student) {
  return {
    id: student.student_code,
    student_code: student.student_code,
    name: student.name,
    events: student.events.map(event => ({ id: event.event_id, name: event.name }))
  }
}

/** Desliga, sem mudar o desenho, o que escreve quando o painel é só de leitura. */
function WriteGuard({ locked, children }) {
  return locked ? <fieldset disabled style={{ display: "contents" }}>{children}</fieldset> : children
}

const COURSE_FILES_DENIED = "Só o administrador mestre envia ou troca arquivo de curso."

const EMPTY_GRANT_FORM = {
  person: "",
  role: "admin_delegado",
  event_id: "",
  can_mark_attendance: false,
  course_codes: []
}

/**
 * Seção Cargos, só do mestre: lista, concede, altera (professor) e revoga.
 * @param {object} props
 * @param {string} props.API_URL base da API
 * @param {Array<object>} props.events resposta de GET /events
 * @param {Array<object>} props.courses resposta de GET /courses
 */
function RolesSection({ API_URL, events, courses }) {
  const [grants, setGrants] = useState([])
  const [form, setForm] = useState(EMPTY_GRANT_FORM)
  // Concessão de professor em alteração; a API só deixa mudar frequência e cursos.
  const [editing, setEditing] = useState(null)
  const [loadError, setLoadError] = useState("")

  async function loadGrants() {
    try {
      const response = await fetch(`${API_URL}/roles`)
      const data = await response.json()
      if (!response.ok || !Array.isArray(data)) throw new Error(apiMessage(data, ""))
      setGrants(data)
      setLoadError("")
    } catch (error) {
      setLoadError(error.message || "Não foi possível carregar os cargos.")
    }
  }

  useEffect(() => {
    // Carrega a lista externa ao montar; os setters seguem a resposta HTTP.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadGrants()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const needsEvent = EVENT_ROLES.includes(form.role)
  const isTeacher = form.role === "professor"
  const openEvents = events.filter(event => event.active !== false && !event.archived_at)
  const eventCourses = courses.filter(course =>
    String(course.event_id) === String(form.event_id) &&
    (course.active || form.course_codes.includes(course.course_code))
  )
  const courseTitle = code => courses.find(course => course.course_code === code)?.title || code

  function closeForm() {
    setEditing(null)
    setForm(EMPTY_GRANT_FORM)
  }

  function editGrant(grant) {
    setEditing(grant)
    setForm({
      person: grant.email || grant.student_code,
      role: grant.role,
      event_id: String(grant.event_id),
      can_mark_attendance: grant.can_mark_attendance,
      course_codes: grant.course_codes
    })
  }

  async function saveGrant(e) {
    e.preventDefault()
    if (!editing && !form.person.trim()) {
      alert("Informe o e-mail ou o código da pessoa.")
      return
    }
    if (!editing && needsEvent && !form.event_id) {
      alert("Selecione o evento do cargo.")
      return
    }
    const data = await sendWrite(
      editing ? `${API_URL}/roles/${editing.id}` : `${API_URL}/roles`,
      {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editing
          ? { can_mark_attendance: form.can_mark_attendance, course_codes: form.course_codes }
          : buildGrantRequest(form))
      },
      "Não foi possível salvar o cargo."
    )
    if (!data) return
    closeForm()
    loadGrants()
  }

  async function revokeGrant(grant) {
    const where = grant.event_name ? ` no evento "${grant.event_name}"` : ""
    if (!window.confirm(`Revogar o cargo ${ROLE_LABELS[grant.role]} de "${grant.name || grant.student_code}"${where}?`)) return
    const data = await sendWrite(`${API_URL}/roles/${grant.id}`, { method: "DELETE" }, "Não foi possível revogar o cargo.")
    if (!data) return
    if (editing?.id === grant.id) closeForm()
    loadGrants()
  }

  return (
    <div style={containerStyle}>
      <h2>Cargos</h2>
      <p style={{ color: "#64748b", marginTop: 0 }}>Concede cargos a contas já cadastradas. A revogação vale na hora.</p>

      <form onSubmit={saveGrant} style={subsectionStyle}>
        <h3 style={subsectionTitle}>{editing ? `Alterar cargo de ${editing.name || editing.student_code}` : "Conceder cargo"}</h3>
        <label style={labelStyle}>E-mail ou código da pessoa
          <input value={form.person} disabled={Boolean(editing)} onChange={e => setForm({ ...form, person: e.target.value })} style={inputStyle} />
        </label>
        <label style={labelStyle}>Cargo
          <select value={form.role} disabled={Boolean(editing)} onChange={e => setForm({ ...form, role: e.target.value, event_id: "", can_mark_attendance: false, course_codes: [] })} style={inputStyle}>
            {Object.entries(ROLE_LABELS).map(([role, label]) => <option key={role} value={role}>{label}</option>)}
          </select>
        </label>
        {needsEvent && (
          <label style={labelStyle}>Evento do cargo
            <select value={form.event_id} disabled={Boolean(editing)} onChange={e => setForm({ ...form, event_id: e.target.value, course_codes: [] })} style={inputStyle}>
              <option value="">Selecione o evento</option>
              {(editing ? events : openEvents).map(event => <option key={event.id} value={event.id}>{event.name}</option>)}
            </select>
          </label>
        )}
        {isTeacher && <>
          <label style={{ display: "block", marginBottom: "12px" }}>
            <input type="checkbox" checked={form.can_mark_attendance} onChange={e => setForm({ ...form, can_mark_attendance: e.target.checked })} />
            {" "}Lança frequência
          </label>
          {form.event_id && (
            <div style={{ marginBottom: "12px" }}>
              <p style={{ color: "#64748b", fontSize: "13px", margin: "0 0 6px" }}>Cursos do professor (nenhum marcado = todos os do evento)</p>
              {eventCourses.length === 0 && <span style={{ color: "#64748b", fontSize: "13px" }}>Este evento não tem curso.</span>}
              {eventCourses.map(course => (
                <label key={course.course_code} style={{ display: "block", padding: "3px 0" }}>
                  <input
                    type="checkbox"
                    checked={form.course_codes.includes(course.course_code)}
                    onChange={e => setForm({ ...form, course_codes: e.target.checked ? [...form.course_codes, course.course_code] : form.course_codes.filter(code => code !== course.course_code) })}
                  />
                  {" "}{course.title}
                </label>
              ))}
            </div>
          )}
        </>}
        <button type="submit">{editing ? "Salvar cargo" : "Conceder cargo"}</button>
        {editing && <button type="button" onClick={closeForm} style={{ marginLeft: "8px" }}>Cancelar alteração</button>}
      </form>

      {loadError && <p role="alert" style={{ color: "#b91c1c" }}>{loadError}</p>}

      {grants.length === 0 ? <p style={{ color: "#64748b" }}>Nenhum cargo concedido.</p> : (
        <div className="admin-table-wrap"><table style={{ ...tableStyle, marginTop: "16px" }}>
          <thead><tr><th style={th}>Pessoa</th><th style={th}>Cargo</th><th style={th}>Evento</th><th style={th}>Lança frequência</th><th style={th}>Cursos</th><th style={th}>Ações</th></tr></thead>
          <tbody>{grants.map(grant => (
            <tr key={grant.id}>
              <td style={td}>{grant.name || grant.student_code}{grant.email && <><br /><small>{grant.email}</small></>}</td>
              <td style={td}>{ROLE_LABELS[grant.role] || grant.role}</td>
              <td style={td}>{grant.event_name || "—"}</td>
              <td style={td}>{grant.role === "professor" ? (grant.can_mark_attendance ? "Sim" : "Não") : "—"}</td>
              <td style={td}>{grant.role === "professor" ? (grant.course_codes.map(courseTitle).join(", ") || "Todos do evento") : "—"}</td>
              <td style={td}>
                {grant.role === "professor" && <button type="button" onClick={() => editGrant(grant)} style={{ marginRight: "8px" }}>Editar</button>}
                <button type="button" className="danger-action" onClick={() => revokeGrant(grant)}>Revogar</button>
              </td>
            </tr>
          ))}</tbody>
        </table></div>
      )}
    </div>
  )
}

/**
 * Presença por aluno de um evento escolhido, só leitura (consulta).
 * @param {object} props
 * @param {string} props.API_URL base da API
 * @param {Array<object>} props.events resposta de GET /events
 */
function EventAttendance({ API_URL, events }) {
  const [eventId, setEventId] = useState("")
  const [result, setResult] = useState({ eventId: "", data: null, error: "" })

  useEffect(() => {
    if (!eventId) return undefined
    let cancelled = false
    async function load() {
      const failure = "Não foi possível carregar a frequência."
      let next
      try {
        const response = await fetch(`${API_URL}/views/events/${eventId}/attendance`)
        const data = await response.json().catch(() => null)
        next = response.ok && data
          ? { eventId, data, error: "" }
          : { eventId, data: null, error: apiMessage(data, failure) }
      } catch {
        next = { eventId, data: null, error: failure }
      }
      if (!cancelled) setResult(next)
    }
    load()
    return () => { cancelled = true }
  }, [API_URL, eventId])

  const current = result.eventId === eventId ? result : null

  return (
    <div style={containerStyle}>
      <h3 style={subsectionTitle}>Presença por aluno</h3>
      {/* A API responde 404 para evento inativo ou arquivado. */}
      <select aria-label="Evento da presença" value={eventId} onChange={e => setEventId(e.target.value)} style={inputStyle}>
        <option value="">Selecione o evento</option>
        {events.filter(event => event.active && !event.archived_at).map(event => <option key={event.id} value={event.id}>{event.name}</option>)}
      </select>
      {eventId && !current && <p style={{ color: "#64748b" }}>Carregando...</p>}
      {current?.error && <p role="alert" style={{ color: "#b91c1c" }}>{current.error}</p>}
      {current?.data && <AttendanceTable
        attendance={current.data}
        className="admin-table-wrap"
        eventId={Number(eventId)}
        styles={{ table: tableStyle, th, td }}
      />}
    </div>
  )
}

/**
 * Painel do administrador (alunos, cursos, turmas, frequência, eventos, acessos).
 * @param {object} props
 * @param {string} props.API_URL base da API
 * @param {Function} props.onBack volta ao dashboard
 * @param {(event: object) => Promise<void>} props.onViewEvent troca para o ambiente do evento e abre o dashboard; rejeita com Error de mensagem curta
 * @param {object} props.account `student` da sessão; o que cada cargo vê está em `utils/roles.js`
 * @param {(fresh: object) => void} [props.onAccountChange] recebe os cargos atuais de `GET /roles/me`
 */
function AdminPage({ API_URL, onBack, onViewEvent, account, onAccountChange }) {
  // Cargos confirmados na API; null enquanto `GET /roles/me` não respondeu.
  const [serverAccount, setServerAccount] = useState(null)
  const access = panelAccess(serverAccount ?? account)
  const [loadError, setLoadError] = useState("")
  const [activeTab, setActiveTab] = useState("alunos")
  const currentTab = access.tabs.includes(activeTab) ? activeTab : access.tabs[0]
  const [viewingEventId, setViewingEventId] = useState(null)
  const [viewEventError, setViewEventError] = useState("")
  const [selectedEnrollmentClass, setSelectedEnrollmentClass] = useState("")
  const [selectedEnrollmentCourse, setSelectedEnrollmentCourse] = useState("")
  const [students, setStudents] = useState([])
  // Participantes dos eventos que a conta só consulta (ver `viewOnlyParticipants`).
  const [participants, setParticipants] = useState([])
  const [passwordResetTarget, setPasswordResetTarget] = useState(null)
  const [newStudentPassword, setNewStudentPassword] = useState("")
  const [confirmStudentPassword, setConfirmStudentPassword] = useState("")
  const [courses, setCourses] = useState([])
  const [showArchivedCourses, setShowArchivedCourses] = useState(false)
  const [events, setEvents] = useState([])
  const [attendanceModules, setAttendanceModules] = useState([])
  const [attendanceModuleForm, setAttendanceModuleForm] = useState({
    name: "",
    event_id: "",
    position: ""
  })
  const [attendancePartForm, setAttendancePartForm] = useState({
    module_id: "",
    course_code: "",
    label: "",
    date: "",
    position: ""
  })
  const [attendanceRecordForm, setAttendanceRecordForm] = useState({
    emails: "",
    part_id: "",
    status: "presente"
  })
  const [attendanceEventRecordForm, setAttendanceEventRecordForm] = useState({
    event_id: "",
    part_id: "",
    status: "presente",
    student_codes: []
  })
  const [attendanceEventStudents, setAttendanceEventStudents] = useState([])
  const [attendanceReportForm, setAttendanceReportForm] = useState({
    event_id: "",
    period: "week",
    reference_date: new Date().toISOString().slice(0, 10),
    start_date: "",
    end_date: ""
  })
  const [attendanceReport, setAttendanceReport] = useState(null)

  const [moduleDetailId, setModuleDetailId] = useState(null)
  const [moduleEditForm, setModuleEditForm] = useState(null)
  const [partDetailId, setPartDetailId] = useState(null)
  const [partEditForm, setPartEditForm] = useState(null)

  const [studentForm, setStudentForm] = useState({
    student_code: "",
    name: "",
    email: ""
  })

  const [courseForm, setCourseForm] = useState({
    title: "",
    course_code: "",
    file: null,
    event_id: "",
    color_primary: "#152A47",
    passing_score: 80,
    tool: "",
    duration_hours: ""
  })
  const [courseCodeSuggestion, setCourseCodeSuggestion] = useState("")

  const [courseSearch, setCourseSearch] = useState("")
  const [courseDetailCode, setCourseDetailCode] = useState(null)
  const [courseEditForm, setCourseEditForm] = useState(null)

  const [enrollmentForm, setEnrollmentForm] = useState({
    student_code: "",
    course_code: ""
  })

  const [classes, setClasses] = useState([])
  const [classForm, setClassForm] = useState({ name: "", event_id: "" })
  const [selectedClassId, setSelectedClassId] = useState("")
  const [selectedStudentCodes, setSelectedStudentCodes] = useState([])
  const [classStudents, setClassStudents] = useState([])

  const [eventForm, setEventForm] = useState({
    name: "",
    logo_url: "",
    icon_url: "",
    show_in_chooser: false,
    slug: "",
    color_primary: "",
    color_secondary: "",
    item_name: "",
    show_progress: true,
    show_footer: false
  })

  const [selectedEventId, setSelectedEventId] = useState("")
  const [eventEditForm, setEventEditForm] = useState(null)
  // Erros da API por campo de imagem ("logo", "icon", "footer") e do formulário ("form"),
  // mostrados junto ao campo. "create" e "edit" não se misturam.
  const [createImageErrors, setCreateImageErrors] = useState({})
  const [editImageErrors, setEditImageErrors] = useState({})
  const [footerLogoLink, setFooterLogoLink] = useState("")
  const [eventEmails, setEventEmails] = useState([])
  const [eventProgressRows, setEventProgressRows] = useState([])
  const [emailsInput, setEmailsInput] = useState("")
  const [insightsFilters, setInsightsFilters] = useState({
    start_date: "",
    end_date: "",
    event_id: "",
    person_type: "",
    success: ""
  })
  const [insightsSummary, setInsightsSummary] = useState(null)
  const [profileStats, setProfileStats] = useState(null)
  const [accessLog, setAccessLog] = useState([])
  const [ipActivity, setIpActivity] = useState([])
  const [insightsLoading, setInsightsLoading] = useState(false)
  const [insightsError, setInsightsError] = useState("")

  // Null quando a API recusa ou falha: a lista anterior fica e as outras seguem carregando.
  async function fetchList(path) {
    try {
      const response = await fetch(`${API_URL}${path}`)
      if (!response.ok) return null
      const data = await response.json()
      return Array.isArray(data) ? data : null
    } catch {
      return null
    }
  }

  async function loadData() {
    const studentsData = await fetchList(access.studentsPath)
    const coursesData = await fetchList("/courses")
    const classesData = await fetchList("/classes")
    const eventsData = await fetchList("/events")
    const attendanceData = await fetchList("/attendance/modules")
    const participantsData = access.participantsPath ? await fetchList(access.participantsPath) : []

    if (classesData) setClasses(classesData)
    if (studentsData) setStudents(access.shows.personalData ? studentsData : studentsData.map(fromViewStudent))
    if (coursesData) setCourses(coursesData)
    if (eventsData) setEvents(eventsData)
    if (attendanceData) setAttendanceModules(attendanceData)
    if (participantsData) setParticipants(participantsData)

    const failed = [
      [studentsData, "alunos"], [coursesData, "cursos"], [classesData, "turmas"],
      [eventsData, "eventos"], [attendanceData, "frequência"],
      [participantsData, "participantes"]
    ].filter(([data]) => !data).map(([, label]) => label)
    setLoadError(failed.length ? `Não foi possível carregar: ${failed.join(", ")}.` : "")
  }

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
      // Sem resposta, seguem os dados da sessão; a API continua recusando o que não pode.
      setServerAccount(fresh ?? { ...account })
    }
    loadAccount()
    return () => { cancelled = true }
    // Uma busca por abertura da tela; os callbacks do App mudam a cada render dele.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    // Sincroniza listas externas, já com os cargos confirmados; os setters seguem as respostas HTTP.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (serverAccount) loadData()
  }, [serverAccount])

  async function loadInsights() {
    setInsightsLoading(true)
    setInsightsError("")
    const params = new URLSearchParams()
    Object.entries(insightsFilters).forEach(([key, value]) => {
      if (value !== "") params.set(key, value)
    })
    params.set("limit", "100")
    const query = params.toString()
    try {
      const [summaryResponse, profilesResponse, logResponse, ipResponse] = await Promise.all([
        fetch(`${API_URL}/admin/insights/summary?${query}`),
        fetch(`${API_URL}/admin/insights/profile-stats?${query}`),
        fetch(`${API_URL}/admin/insights/access-log?${query}`),
        fetch(`${API_URL}/admin/insights/ip-activity?${query}`)
      ])
      if (![summaryResponse, profilesResponse, logResponse, ipResponse].every(response => response.ok)) {
        throw new Error("Não foi possível carregar os indicadores.")
      }
      const [summaryData, profilesData, logData, ipData] = await Promise.all([
        summaryResponse.json(), profilesResponse.json(), logResponse.json(), ipResponse.json()
      ])
      setInsightsSummary(summaryData.summary || null)
      setProfileStats(profilesData)
      setAccessLog(logData.entries || [])
      setIpActivity(ipData.hashes || [])
    } catch (error) {
      setInsightsError(error.message || "Não foi possível carregar os indicadores.")
    } finally {
      setInsightsLoading(false)
    }
  }

  useEffect(() => {
    // O indicador de carregamento acompanha uma requisicao externa ao abrir a aba.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (currentTab === "acessos") loadInsights()
  }, [currentTab])
  useEffect(() => {
    async function loadClassStudents() {
      if (!selectedClassId) {
        setClassStudents([])
        return
      }

      const response = await fetch(
        `${API_URL}/classes/${selectedClassId}/student-codes`
      )

      const data = await response.json()

      setClassStudents(Array.isArray(data) ? data : [])
    }

    loadClassStudents()
  }, [selectedClassId])

  useEffect(() => {
    async function loadEventEmails() {
      if (!selectedEventId) {
        setEventEmails([])
        return
      }

      const response = await fetch(
        `${API_URL}/events/${selectedEventId}/emails`
      )

      const data = await response.json()
      setEventEmails(Array.isArray(data) ? data : [])
    }

    loadEventEmails()
  }, [selectedEventId, API_URL])

  useEffect(() => {
    async function loadEventProgress() {
      if (!selectedEventId) {
        setEventProgressRows([])
        return
      }

      const response = await fetch(
        `${API_URL}/attendance/event-progress?event_id=${selectedEventId}`
      )
      const data = await response.json()
      setEventProgressRows(data.rows || [])
    }

    loadEventProgress()
  }, [selectedEventId, API_URL])

  useEffect(() => {
    async function loadAttendanceEventStudents() {
      if (!attendanceEventRecordForm.event_id) {
        setAttendanceEventStudents([])
        return
      }
      setAttendanceEventStudents(
        students.filter(student =>
          (student.events || []).some(event =>
            String(event.id) === String(attendanceEventRecordForm.event_id)
          )
        )
      )
    }

    loadAttendanceEventStudents()
  }, [attendanceEventRecordForm.event_id, students, API_URL])

  async function createStudent(e) {
    e.preventDefault()

    const created = await sendWrite(`${API_URL}/students`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(studentForm)
    }, "Não foi possível cadastrar o aluno.")
    if (!created) return

    setStudentForm({
      student_code: "",
      name: "",
      email: ""
    })

    loadData()
  }

  function suggestCourseCode(title) {
    const base = title
      .normalize("NFD").replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")

    if (!base) return ""

    let candidate = base.slice(0, 100)
    let suffix = 2
    while (courses.some(c => c.course_code === candidate)) {
      const ending = `-${suffix}`
      candidate = `${base.slice(0, 100 - ending.length)}${ending}`
      suffix++
    }

    return candidate
  }

  async function createCourse(e) {
    e.preventDefault()

    if (!/^[A-Za-z0-9][A-Za-z0-9_-]{0,99}$/.test(courseForm.course_code)) {
      alert("Informe um código sem espaços, com até 100 letras, números, _ ou -. Você pode usar Gerar novo código.")
      return
    }
    if (courses.some(course => course.course_code === courseForm.course_code)) {
      alert("Esse código já está reservado por um curso, inclusive se estiver arquivado. O título pode se repetir; use Gerar novo código.")
      return
    }

    const formData = new FormData()

    formData.append("title", courseForm.title)
    formData.append("course_code", courseForm.course_code)
    formData.append("file", courseForm.file)

    if (courseForm.event_id) {
      formData.append("event_id", courseForm.event_id)
    }

    if (courseForm.color_primary) {
      formData.append("color_primary", courseForm.color_primary)
    }

    formData.append("passing_score", courseForm.passing_score || 80)
    if (courseForm.tool.trim()) {
      formData.append("tool", courseForm.tool.trim())
    }
    if (courseForm.duration_hours !== "") {
      formData.append("duration_hours", courseForm.duration_hours)
    }

    let response
    let data
    try {
      response = await fetch(`${API_URL}/courses/upload`, {
        method: "POST",
        body: formData
      })
      data = await response.json().catch(() => ({}))
    } catch {
      alert("Não foi possível conectar ao servidor para publicar o curso.")
      return
    }

    // FastAPI devolve { detail } para erros HTTP como 409/503, enquanto
    // validações de pacote usam { success: false, message }. Os dois casos
    // devem preservar o formulário e nunca aparentar um cadastro concluído.
    if (!response.ok || data.success === false) {
      alert(data.detail || data.message || "Não foi possível publicar o curso.")
      return
    }

    alert("Curso cadastrado com sucesso!")

    setCourseForm({
        title: "",
        course_code: "",
        file: null,
        event_id: "",
        color_primary: "#152A47",
        passing_score: 80,
        tool: "",
        duration_hours: ""
    })
    setCourseCodeSuggestion("")

    loadData()
    }

  async function replaceCourseFile(course, file) {
    if (!file) return

    const confirmed = window.confirm(
      `Trocar o arquivo SCORM de "${course.title}"? Matrículas, conclusões e presenças serão mantidas.`
    )
    if (!confirmed) return

    const formData = new FormData()
    formData.append("file", file)

    const response = await fetch(
      `${API_URL}/courses/${encodeURIComponent(course.course_code)}/replace-file`,
      { method: "POST", body: formData }
    )
    const data = await response.json()

    if (!data.success) {
      alert(data.message || data.detail || "Não foi possível trocar o arquivo SCORM.")
      return
    }

    alert(data.message)
  }

  async function requestCourseChange(courseCode, method, payload) {
    try {
      const response = await fetch(`${API_URL}/courses/${encodeURIComponent(courseCode)}`, {
        method,
        headers: payload ? { "Content-Type": "application/json" } : undefined,
        body: payload ? JSON.stringify(payload) : undefined
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok || !data.success) {
        alert(data.detail || data.message || "Não foi possível alterar o curso.")
        return null
      }
      return data
    } catch {
      alert("Não foi possível conectar ao servidor para alterar o curso.")
      return null
    }
  }

  async function deleteCourse(course) {
    const confirmed = window.confirm(
      `Arquivar o curso "${course.title}"? Ele sairá do catálogo dos alunos. Matrículas e histórico serão preservados.`
    )

    if (!confirmed) return false

    const data = await requestCourseChange(course.course_code, "DELETE")
    if (!data) return false
    alert(data.message || "Curso arquivado e histórico preservado.")
    await loadData()
    return true
  }

  async function deleteStudent(student) {
    const confirmed = window.confirm(
      `Tem certeza que quer excluir o aluno "${student.name}"? Isso remove o acesso dele a todos os cursos e não pode ser desfeito.`
    )

    if (!confirmed) return

    const response = await fetch(`${API_URL}/students/${student.student_code}`, {
      method: "DELETE"
    })

    const data = await response.json()

    if (!data.success) {
      alert(apiMessage(data, "Não foi possível excluir o aluno."))
      return
    }

    loadData()
  }

  function openCourseDetail(course) {
    setCourseDetailCode(course.course_code)
    setCourseEditForm({
      title: course.title,
      event_id: course.event_id || "",
      passing_score: course.passing_score ?? 80,
      tool: course.tool || "",
      duration_hours: course.duration_hours ?? ""
    })
  }

  function closeCourseDetail() {
    setCourseDetailCode(null)
    setCourseEditForm(null)
  }

  async function toggleCourseActive(course) {
    const data = await requestCourseChange(course.course_code, "PUT", { active: !course.active })
    if (!data) return
    await loadData()
    closeCourseDetail()
  }

  async function saveCourseEdits(e) {
    e.preventDefault()

    const score = Number(courseEditForm.passing_score)
    if (!Number.isFinite(score) || score < 0 || score > 100) {
      alert("Informe uma nota entre 0 e 100.")
      return
    }

    if (courseEditForm.duration_hours !== "" &&
        (!Number.isInteger(Number(courseEditForm.duration_hours)) || Number(courseEditForm.duration_hours) < 1)) {
      alert("Informe uma quantidade inteira de horas maior que zero.")
      return
    }

    const data = await requestCourseChange(courseDetailCode, "PUT", {
        title: courseEditForm.title,
        event_id: courseEditForm.event_id ? Number(courseEditForm.event_id) : 0,
        passing_score: score,
        tool: courseEditForm.tool.trim(),
        duration_hours: courseEditForm.duration_hours === "" ? null : Number(courseEditForm.duration_hours)
    })
    if (!data) return
    await loadData()
    closeCourseDetail()
  }

  async function createClass(e) {
    e.preventDefault()

    const needsEvent = !access.shows.platformContent
    if (needsEvent && !classForm.event_id) {
      alert("Selecione o evento da turma.")
      return
    }

    const created = await sendWrite(`${API_URL}/classes`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(needsEvent
        ? { name: classForm.name, event_id: Number(classForm.event_id) }
        : { name: classForm.name })
    }, "Não foi possível criar a turma.")
    if (!created) return

    setClassForm({ name: "", event_id: "" })
    loadData()
  }

  async function addStudentsToClass(e) {
    e.preventDefault()

    if (!selectedClassId) {
      alert("Selecione uma turma.")
      return
    }

    const added = await sendWrite(`${API_URL}/classes/${selectedClassId}/students`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        student_codes: selectedStudentCodes
      })
    }, "Não foi possível adicionar os alunos à turma.")
    if (!added) return

    alert("Alunos adicionados à turma!")
    setSelectedStudentCodes([])
  }  

  async function createEnrollment(e) {
    e.preventDefault()

    const enrolled = await sendWrite(`${API_URL}/enrollments`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(enrollmentForm)
    }, "Não foi possível matricular.")
    if (!enrolled) return

    setEnrollmentForm({
      student_code: "",
      course_code: ""
    })

    alert("Matrícula realizada!")
  }
  async function enrollClassInCourse(e) {
    e.preventDefault()

    const data = await sendWrite(
      `${API_URL}/classes/${selectedEnrollmentClass}/enroll`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          course_code: selectedEnrollmentCourse
        })
      },
      "Não foi possível matricular a turma."
    )
    if (!data) return

    alert(
      `Matrículas criadas: ${data.added}\nJá existentes: ${data.skipped}`
    )
  }

  async function createEvent(e) {
    e.preventDefault()

    if (!eventForm.name) {
      alert("Dá um nome pro evento.")
      return
    }

    const links = {}
    for (const field of ["logo_url", "icon_url"]) {
      const text = eventForm[field].trim()
      if (!text) continue
      const check = validateImageLink(text)
      if (!check.ok) {
        setCreateImageErrors({ [field === "logo_url" ? "logo" : "icon"]: check.message })
        return
      }
      links[field] = check.url
    }

    const response = await fetch(`${API_URL}/events`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        ...eventForm,
        logo_url: links.logo_url || "",
        icon_url: links.icon_url || "",
        show_in_chooser: eventForm.show_in_chooser && !chooserBlockReason(eventForm.slug)
      })
    })
    const data = await response.json()

    if (data.success === false) {
      const field = imageFieldForMessage(data.message)
      setCreateImageErrors({ [field || "form"]: data.message || "Não foi possível criar o evento." })
      return
    }
    setCreateImageErrors({})

    setEventForm({
      name: "",
      logo_url: "",
      icon_url: "",
      show_in_chooser: false,
      slug: "",
      color_primary: "",
      color_secondary: "",
      item_name: "",
      show_progress: true,
      show_footer: false
    })

    loadData()
  }

  async function deleteEvent(eventId) {
    const confirmed = window.confirm(
      "Excluir esse evento? Os cursos vinculados a ele voltam a ser públicos, mas não são excluídos."
    )

    if (!confirmed) return

    await fetch(`${API_URL}/events/${eventId}`, { method: "DELETE" })

    if (selectedEventId === String(eventId)) {
      setSelectedEventId("")
    }

    loadData()
  }

  async function addEmailsToEvent(e) {
    e.preventDefault()

    if (!selectedEventId) {
      alert("Selecione um evento primeiro.")
      return
    }

    const emails = emailsInput
      .split(/[\n,]/)
      .map(email => email.trim())
      .filter(Boolean)

    if (emails.length === 0) return

    const added = await sendWrite(`${API_URL}/events/${selectedEventId}/emails`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ emails })
    }, "Não foi possível adicionar os convidados.")
    if (!added) return

    setEmailsInput("")

    const response = await fetch(
      `${API_URL}/events/${selectedEventId}/emails`
    )
    const data = await response.json()
    setEventEmails(data)
  }

  async function removeEmailFromEvent(email) {
    const removed = await sendWrite(
      `${API_URL}/events/${selectedEventId}/emails/${encodeURIComponent(email)}`,
      { method: "DELETE" },
      "Não foi possível remover o convite."
    )
    if (!removed) return

    setEventEmails(prev => prev.filter(e => e.email !== email))
  }

  async function viewEnvironment(event) {
    setViewEventError("")
    setViewingEventId(event.id)
    try {
      await onViewEvent(event)
    } catch (error) {
      setViewEventError(error.message || "Não foi possível abrir o ambiente.")
    } finally {
      setViewingEventId(null)
    }
  }

  // O botão usa o evento gravado (lista `events`), nunca o formulário em edição:
  // por isso o texto avisa que mudanças não salvas não aparecem.
  function renderViewEventAction(event) {
    if (!access.shows.environments) return null
    const reason = viewEventBlockReason(event)
    if (reason) {
      return <span style={{ marginLeft: "8px", color: "#64748b", fontSize: "12px" }}>Visualizar indisponível: {reason}</span>
    }
    return (
      <>
        <button
          type="button"
          onClick={() => viewEnvironment(event)}
          disabled={viewingEventId !== null}
          style={{ marginLeft: "8px" }}
        >
          {viewingEventId === event.id ? "Abrindo..." : "Visualizar ambiente"}
        </button>
        <span style={{ marginLeft: "8px", color: "#64748b", fontSize: "12px" }}>mostra o que está salvo; alterações não salvas não aparecem</span>
      </>
    )
  }

  function selectEventForEditing(event) {
    setSelectedEventId(String(event.id))
    setEventEditForm({
      name: event.name || "",
      slug: event.slug || "",
      logo_url: event.logo_url || "",
      icon_url: event.icon_url || "",
      show_in_chooser: Boolean(event.show_in_chooser),
      color_primary: event.color_primary || "#152A47",
      color_secondary: event.color_secondary || "#EF4923",
      item_name: event.item_name || "",
      show_progress: event.show_progress !== false,
      show_footer: Boolean(event.show_footer)
    })
    setEditImageErrors({})
    setFooterLogoLink("")
  }

  async function saveEventChanges(e) {
    e.preventDefault()
    const links = {}
    for (const field of ["logo_url", "icon_url"]) {
      const text = eventEditForm[field].trim()
      if (!text) continue
      const check = validateImageLink(text)
      if (!check.ok) {
        setEditImageErrors({ [field === "logo_url" ? "logo" : "icon"]: check.message })
        return
      }
      links[field] = check.url
    }
    const response = await fetch(`${API_URL}/events/${selectedEventId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...eventEditForm,
        logo_url: links.logo_url || "",
        icon_url: links.icon_url || "",
        show_in_chooser: eventEditForm.show_in_chooser && !chooserBlockReason(eventEditForm.slug)
      })
    })
    const data = await response.json()
    if (!data.success) {
      const field = imageFieldForMessage(data.message)
      setEditImageErrors({ [field || "form"]: apiMessage(data, "Não foi possível salvar o evento.") })
      return
    }
    setEditImageErrors({})
    await loadData()
    alert("Evento atualizado.")
  }

  // Envia o arquivo da logo ou do ícone. A API já grava a URL no evento; o formulário
  // recebe a mesma URL para não desfazê-la ao salvar. `kind` é "logo" ou "icon".
  async function uploadEventImage(kind, file) {
    const formData = new FormData()
    formData.append("file", file)
    const response = await fetch(`${API_URL}/events/${selectedEventId}/${kind}`, {
      method: "POST",
      body: formData
    })
    const data = await response.json()
    if (!data.success) {
      setEditImageErrors(prev => ({ ...prev, [kind]: apiMessage(data, "Não foi possível enviar a imagem.") }))
      return
    }
    setEditImageErrors(prev => ({ ...prev, [kind]: "" }))
    setEventEditForm(prev => ({ ...prev, [`${kind}_url`]: data[`${kind}_url`] }))
    await loadData()
  }

  // Adiciona uma logo de apoio por arquivo (`file`) ou por link (`link`); a API devolve a lista.
  async function addFooterLogo({ file, link }) {
    const formData = new FormData()
    if (file) formData.append("file", file)
    else formData.append("url", link)
    const response = await fetch(`${API_URL}/events/${selectedEventId}/footer-logos`, {
      method: "POST",
      body: formData
    })
    const data = await response.json()
    if (!data.success) {
      setEditImageErrors(prev => ({ ...prev, footer: apiMessage(data, "Não foi possível adicionar a logo de apoio.") }))
      return
    }
    setEditImageErrors(prev => ({ ...prev, footer: "" }))
    if (link) setFooterLogoLink("")
    await loadData()
  }

  async function removeFooterLogo(logoId) {
    const response = await fetch(`${API_URL}/events/${selectedEventId}/footer-logos/${logoId}`, {
      method: "DELETE"
    })
    const data = await response.json()
    if (!data.success) {
      setEditImageErrors(prev => ({ ...prev, footer: apiMessage(data, "Não foi possível remover a logo de apoio.") }))
      return
    }
    setEditImageErrors(prev => ({ ...prev, footer: "" }))
    await loadData()
  }

  async function createAttendanceModule(e) {
    e.preventDefault()
    if (!attendanceModuleForm.name.trim()) return
    if (!access.shows.platformContent && !attendanceModuleForm.event_id) {
      alert("Selecione o evento do módulo.")
      return
    }

    const created = await sendWrite(`${API_URL}/attendance/modules`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: attendanceModuleForm.name.trim(),
        event_id: attendanceModuleForm.event_id ? Number(attendanceModuleForm.event_id) : null,
        position: Number(attendanceModuleForm.position) || 0
      })
    }, "Não foi possível criar o módulo.")
    if (!created) return

    setAttendanceModuleForm({ name: "", event_id: "", position: "" })
    loadData()
  }

  async function editStudentName(student) {
    const name = window.prompt("Nome do aluno:", student.name)
    if (name === null || !name.trim()) return

    const response = await fetch(`${API_URL}/students/${student.student_code}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: name.trim() })
    })
    const data = await response.json()
    if (!data.success) {
      alert(apiMessage(data, "Não foi possível alterar o nome."))
      return
    }
    loadData()
  }

  async function resetStudentPassword(e) {
    e.preventDefault()
    if (!passwordResetTarget) return

    if (newStudentPassword.length < 6) {
      alert("A senha precisa ter pelo menos 6 caracteres.")
      return
    }
    if (newStudentPassword !== confirmStudentPassword) {
      alert("A confirmação da senha não confere.")
      return
    }

    const response = await fetch(
      `${API_URL}/students/${passwordResetTarget.student_code}/reset-password`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ new_password: newStudentPassword })
      }
    )
    const data = await response.json()
    if (!data.success) {
      alert(apiMessage(data, "Não foi possível redefinir a senha."))
      return
    }

    alert(`Senha de ${passwordResetTarget.name} redefinida com sucesso.`)
    setPasswordResetTarget(null)
    setNewStudentPassword("")
    setConfirmStudentPassword("")
  }

  async function createAttendancePart(e) {
    e.preventDefault()
    if (!attendancePartForm.module_id) {
      alert("Selecione o módulo da parte.")
      return
    }

    const created = await sendWrite(`${API_URL}/attendance/modules/${attendancePartForm.module_id}/parts`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        course_code: attendancePartForm.course_code || null,
        label: attendancePartForm.label.trim() || null,
        date: attendancePartForm.date || null,
        position: Number(attendancePartForm.position) || 0
      })
    }, "Não foi possível adicionar a parte.")
    if (!created) return

    setAttendancePartForm({ module_id: attendancePartForm.module_id, course_code: "", label: "", date: "", position: "" })
    loadData()
  }

  function openModuleDetail(module) {
    setModuleDetailId(module.id)
    setModuleEditForm({
      name: module.name,
      event_id: module.event_id || "",
      position: module.position ?? ""
    })
  }

  function closeModuleDetail() {
    setModuleDetailId(null)
    setModuleEditForm(null)
  }

  async function saveModuleEdits(e) {
    e.preventDefault()
    if (!moduleEditForm.name.trim()) {
      alert("Informe o nome do módulo.")
      return
    }

    const saved = await sendWrite(`${API_URL}/attendance/modules/${moduleDetailId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: moduleEditForm.name.trim(),
        event_id: moduleEditForm.event_id ? Number(moduleEditForm.event_id) : 0,
        position: Number(moduleEditForm.position) || 0
      })
    }, "Não foi possível salvar o módulo.")
    if (!saved) return

    await loadData()
    closeModuleDetail()
  }

  async function deleteAttendanceModule(module) {
    if (!window.confirm(`Excluir "${module.name}" e todas as suas partes?`)) return
    const deleted = await sendWrite(`${API_URL}/attendance/modules/${module.id}`, { method: "DELETE" }, "Não foi possível excluir o módulo.")
    if (deleted) loadData()
  }

  function openPartDetail(part) {
    setPartDetailId(part.id)
    setPartEditForm({
      course_code: part.course_code || "",
      label: part.label || "",
      date: part.date || "",
      position: part.position ?? ""
    })
  }

  function closePartDetail() {
    setPartDetailId(null)
    setPartEditForm(null)
  }

  async function savePartEdits(e) {
    e.preventDefault()

    const saved = await sendWrite(`${API_URL}/attendance/parts/${partDetailId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        course_code: partEditForm.course_code,
        label: partEditForm.label.trim() || null,
        date: partEditForm.date || null,
        position: Number(partEditForm.position) || 0
      })
    }, "Não foi possível salvar a parte.")
    if (!saved) return

    await loadData()
    closePartDetail()
  }

  async function deleteAttendancePart(part) {
    if (!window.confirm(`Excluir a parte "${part.label}"?`)) return
    const deleted = await sendWrite(`${API_URL}/attendance/parts/${part.id}`, { method: "DELETE" }, "Não foi possível excluir a parte.")
    if (deleted) loadData()
  }

  async function setManualAttendance(e) {
    e.preventDefault()
    if (!attendanceRecordForm.emails.trim() || !attendanceRecordForm.part_id) {
      alert("Informe pelo menos um e-mail e a parte da chamada.")
      return
    }

    const emails = attendanceRecordForm.emails
      .split(/[\n,]/)
      .map(email => email.trim().toLowerCase())
      .filter(Boolean)
    const studentByEmail = new Map(
      students.map(student => [student.email.toLowerCase(), student])
    )
    const missingEmails = emails.filter(email => !studentByEmail.has(email))
    const matchedStudents = [...new Map(
      emails.filter(email => studentByEmail.has(email)).map(email => [
        studentByEmail.get(email).student_code,
        studentByEmail.get(email)
      ])
    ).values()]

    if (matchedStudents.length === 0) {
      alert("Não encontramos alunos cadastrados para os e-mails informados.")
      return
    }

    const responses = await Promise.all(matchedStudents.map(student =>
      fetch(`${API_URL}/attendance/students/${student.student_code}/parts/${attendanceRecordForm.part_id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: attendanceRecordForm.status })
      })
    ))

    if (responses.some(response => !response.ok)) {
      alert("Algumas presenças não puderam ser registradas.")
      return
    }

    setAttendanceRecordForm({ emails: "", part_id: attendanceRecordForm.part_id, status: attendanceRecordForm.status })
    const missingNote = missingEmails.length ? ` E-mails não encontrados: ${missingEmails.join(", ")}.` : ""
    alert(`Presença registrada para ${matchedStudents.length} aluno(s).${missingNote}`)
  }

  async function setEventAttendance(e) {
    e.preventDefault()
    const { part_id, status, student_codes } = attendanceEventRecordForm
    if (!part_id || student_codes.length === 0) {
      alert("Selecione a parte e pelo menos um aluno do evento.")
      return
    }

    const responses = await Promise.all(student_codes.map(studentCode =>
      fetch(`${API_URL}/attendance/students/${studentCode}/parts/${part_id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status })
      })
    ))

    if (responses.some(response => !response.ok)) {
      alert("Algumas presenças não puderam ser registradas.")
      return
    }

    alert(`Presença registrada para ${student_codes.length} aluno(s).`)
  }

  function getReportRange() {
    if (attendanceReportForm.period === "custom") {
      return { start: attendanceReportForm.start_date, end: attendanceReportForm.end_date }
    }

    const date = new Date(`${attendanceReportForm.reference_date}T12:00:00`)
    if (attendanceReportForm.period === "month") {
      const start = new Date(date.getFullYear(), date.getMonth(), 1)
      const end = new Date(date.getFullYear(), date.getMonth() + 1, 0)
      return { start: start.toISOString().slice(0, 10), end: end.toISOString().slice(0, 10) }
    }

    const day = date.getDay() || 7
    const start = new Date(date)
    start.setDate(date.getDate() - day + 1)
    const end = new Date(start)
    end.setDate(start.getDate() + 6)
    return { start: start.toISOString().slice(0, 10), end: end.toISOString().slice(0, 10) }
  }

  async function loadAttendanceReport(e) {
    e.preventDefault()
    if (!access.shows.platformContent && !attendanceReportForm.event_id) {
      alert("Selecione o evento do relatório.")
      return
    }
    const range = getReportRange()
    const params = new URLSearchParams({ start_date: range.start, end_date: range.end })
    if (attendanceReportForm.event_id) params.set("event_id", attendanceReportForm.event_id)
    const response = await fetch(`${API_URL}/attendance/reports?${params}`)
    const data = await response.json()
    if (!data.success) {
      alert(apiMessage(data, "Não foi possível gerar o relatório."))
      return
    }
    setAttendanceReport(data)
  }

  function exportAttendanceReport() {
    if (!attendanceReport) return
    const headers = ["Aluno", "E-mail", "Módulo", "Parte", "Data da aula", "Origem da presença"]
    const rows = attendanceReport.students.flatMap(student => attendanceEntriesFor(student).map(entry => [
      student.name, student.email, entry.module, entry.label || "Parte", entry.date, entry.source
    ]))
    const csv = [headers, ...rows].map(row => row.map(value => `"${String(value ?? "").replaceAll('"', '""')}"`).join(",")).join("\r\n")
    const link = document.createElement("a")
    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }))
    link.download = "relatorio-frequencia.csv"
    link.click()
    URL.revokeObjectURL(link.href)
  }

  function attendanceEntriesFor(student) {
    return (student.attendance || []).flatMap(item => (item.presence_entries || []).map(entry => ({
      module: item.module,
      label: item.label,
      date: item.date ? new Date(`${item.date}T12:00:00`).toLocaleDateString("pt-BR") : "—",
      source: entry.source === "manual" ? "Manual" : "Atividade substitutiva"
    })))
  }

  function formatAttendanceSources(student, separator = "\n") {
    const entries = attendanceEntriesFor(student)
    if (entries.length === 0) return "—"
    return entries.map(entry => `${entry.date} — ${entry.module} — ${entry.label || "Parte"} — ${entry.source}`).join(separator)
  }

  function eventNameFor(eventId) {
    if (!eventId) return "Público"

    const event = events.find(e => e.id === eventId)
    return event ? event.name : "Público"
  }

  const attendanceParts = attendanceModules.flatMap(module =>
    module.parts.map(part => ({ ...part, moduleName: module.name }))
  )
  const studentsForClassSelection = [...students].sort((a, b) => {
    const aAlreadyInClass = classStudents.includes(a.student_code)
    const bAlreadyInClass = classStudents.includes(b.student_code)

    if (aAlreadyInClass !== bAlreadyInClass) {
      return aAlreadyInClass ? -1 : 1
    }

    return a.name.localeCompare(b.name, "pt-BR")
  })
  // Eventos ao alcance de escrita; são os que os formulários oferecem.
  const scopedEvents = events.filter(event => access.coversEvent(event.id))
  const studentsInSelectedEvent = students
    .filter(student => (student.events || []).some(event => String(event.id) === String(selectedEventId)))
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"))
  const standardStudents = students.filter(student => !studentEventAssociations(student).length)

  const filteredCourses = courses
    .filter(course => showArchivedCourses || course.active)
    .filter(course => {
      const query = courseSearch.trim().toLowerCase()
      if (!query) return true
      const eventName = eventNameFor(course.event_id).toLowerCase()
      return [course.title, course.course_code, course.tool, eventName]
        .some(value => (value || "").toLowerCase().includes(query))
    })
    .sort((a, b) => a.title.localeCompare(b.title, "pt-BR"))

  // `shows` diz que colunas a lista leva; a dos eventos só consultados não leva nenhuma extra.
  function renderStudentTable(studentList, shows = access.shows) {
    if (studentList.length === 0) return <p style={{ color: "#64748b" }}>Nenhum aluno nesta lista.</p>
    const { personalData, accountActions } = shows
    return <div className="admin-table-wrap"><table style={tableStyle}><thead><tr><th style={th}>Código</th><th style={th}>Nome</th>{personalData && <><th style={th}>E-mail</th><th style={th}>Tipo</th></>}{accountActions && <th style={th}>Ações</th>}</tr></thead><tbody>{studentList.map(student => <tr key={student.id}><td style={td}>{student.student_code}</td><td style={td}>{student.name}</td>{personalData && <><td style={td}>{student.email}</td><td style={td}>{student.person_type === "pf" ? "Pessoa física" : student.person_type === "pj" ? "Pessoa jurídica" : "Não informado"}</td></>}{accountActions && <td style={td}><WriteGuard locked={access.readOnly}><button onClick={() => editStudentName(student)}>Editar nome</button><button onClick={() => setPasswordResetTarget(student)} style={{ marginLeft: "8px" }}>Redefinir senha</button><button className="danger-action" onClick={() => deleteStudent(student)} style={{ marginLeft: "8px" }}>Excluir</button></WriteGuard></td>}</tr>)}</tbody></table></div>
  }

  function renderAlunosTab() {
    const { personalData, accountActions, platformContent } = access.shows
    return (
      <>
      <WriteGuard locked={access.readOnly}>
      {accountActions && <div style={containerStyle}>
        <h2>Cadastrar aluno</h2>

        <form onSubmit={createStudent}>
          <input
            placeholder="Código"
            value={studentForm.student_code}
            onChange={e =>
              setStudentForm({
                ...studentForm,
                student_code: e.target.value
              })
            }
            style={inputStyle}
          />

          <input
            placeholder="Nome"
            value={studentForm.name}
            onChange={e =>
              setStudentForm({
                ...studentForm,
                name: e.target.value
              })
            }
            style={inputStyle}
          />

          <input
            placeholder="Email"
            value={studentForm.email}
            onChange={e =>
              setStudentForm({
                ...studentForm,
                email: e.target.value
              })
            }
            style={inputStyle}
          />

          <button type="submit">
            Criar aluno
          </button>
        </form>
      </div>}

      <div style={containerStyle}>
        <h2>Matricular aluno</h2>

        <form onSubmit={createEnrollment}>
          <select
            value={enrollmentForm.student_code}
            onChange={e =>
              setEnrollmentForm({
                ...enrollmentForm,
                student_code: e.target.value
              })
            }
            style={inputStyle}
          >
            <option value="">
              Selecione aluno
            </option>

            {students.map(student => (
              <option
                key={student.id}
                value={student.student_code}
              >
                {student.name}
              </option>
            ))}
          </select>

          <select
            value={enrollmentForm.course_code}
            onChange={e =>
              setEnrollmentForm({
                ...enrollmentForm,
                course_code: e.target.value
              })
            }
            style={inputStyle}
          >
            <option value="">
              Selecione curso
            </option>

            {courses.map(course => (
              <option
                key={course.id}
                value={course.course_code}
              >
                {course.title}
              </option>
            ))}
          </select>

          <button type="submit">
            Matricular
          </button>
        </form>
      </div>
      </WriteGuard>

        <div style={containerStyle}>
          <h2>Alunos cadastrados</h2>
          <p style={{ color: "#64748b", marginTop: "-2px" }}>Contagem por conta {personalData ? "cadastrada, incluindo convites ainda sem acesso confirmado" : "ativa"}. Uma pessoa pode aparecer em mais de um evento; o total geral conta cada conta uma vez.</p>
          {platformContent && <details className="admin-collapse" open>
            <summary>{personalData ? "Plataforma padrão" : "Sem participação em evento"} ({standardStudents.length})</summary>
            {renderStudentTable(standardStudents)}
          </details>}
          {events.map(event => {
            const viewOnly = viewOnlyParticipants(access, event.id, participants)
            if (viewOnly) return <details key={event.id} className="admin-collapse" style={{ marginTop: "10px" }}>
              <summary>{event.name} ({viewOnly.length} participantes)</summary>
              {renderStudentTable(viewOnly, {})}
            </details>
            const eventStudents = students.filter(student => studentEventAssociations(student).some(item => String(item.id) === String(event.id)))
            const confirmedCount = eventStudents.filter(student => hasConfirmedEvent(student, event.id)).length
            return <details key={event.id} className="admin-collapse" style={{ marginTop: "10px" }}>
              <summary>{event.name} ({personalData ? `${eventStudents.length} cadastrados; ${confirmedCount} com acesso confirmado` : `${eventStudents.length} participantes`})</summary>
              {renderStudentTable(eventStudents)}
            </details>
          })}

          <details className="admin-collapse" style={{ marginTop: "10px" }}>
            <summary>Visão geral de todos os alunos ({students.length})</summary>

          {students.length === 0 ? (
            <p>Nenhum aluno cadastrado.</p>
          ) : (
            <table style={tableStyle}>
              <thead>
                <tr>
                  <th style={th}>Código</th>
                  <th style={th}>Nome</th>
                  {personalData && <><th style={th}>Email</th>
                  <th style={th}>Tipo</th></>}
                  {accountActions && <th style={th}>Ações</th>}
                </tr>
              </thead>

              <tbody>
                {students.map(student => (
                  <tr key={student.id}>
                    <td style={td}>{student.student_code}</td>
                    <td style={td}>{student.name}</td>
                    {personalData && <><td style={td}>{student.email}</td>
                    <td style={td}>{student.person_type === "pf" ? "Pessoa física" : student.person_type === "pj" ? "Pessoa jurídica" : "Não informado"}</td></>}
                    {accountActions && <td style={td}>
                      <WriteGuard locked={access.readOnly}>
                      <button onClick={() => editStudentName(student)}>Editar nome</button>
                      <button onClick={() => setPasswordResetTarget(student)} style={{ marginLeft: "8px" }}>Redefinir senha</button>
                      <button
                        className="danger-action"
                        onClick={() => deleteStudent(student)}
                        style={{ marginLeft: "8px", color: "#b91c1c" }}
                      >
                        Excluir
                      </button>
                      </WriteGuard>
                    </td>}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          </details>
        </div>
      </>
    )
  }

  function renderCursosTab() {
    return (
      <>
      {access.shows.courseFiles ? <div style={containerStyle}>
        <h2>Cadastrar curso</h2>

        <form onSubmit={createCourse}>
          <input
            placeholder="Título"
            value={courseForm.title}
            onChange={e => {
              const title = e.target.value
              const autoFill = courseForm.course_code === "" || courseForm.course_code === courseCodeSuggestion

              if (autoFill) {
                const suggestion = suggestCourseCode(title)
                setCourseCodeSuggestion(suggestion)
                setCourseForm({ ...courseForm, title, course_code: suggestion })
              } else {
                setCourseForm({ ...courseForm, title })
              }
            }}
            style={inputStyle}
          />

          <input
            placeholder="Código"
            value={courseForm.course_code}
            onChange={e =>
              setCourseForm({
                ...courseForm,
                course_code: e.target.value
              })
            }
            style={{ ...inputStyle, marginBottom: "4px" }}
          />
          <p style={{ fontSize: "12px", color: "#94a3b8", marginTop: 0, marginBottom: "12px" }}>
            O título pode se repetir. Cada curso precisa de um código diferente, inclusive dos arquivados.
          </p>
          <button type="button" disabled={!courseForm.title.trim()} onClick={() => {
            const suggestion = suggestCourseCode(courseForm.title)
            setCourseCodeSuggestion(suggestion)
            setCourseForm({ ...courseForm, course_code: suggestion })
          }} style={{ marginBottom: "12px" }}>Gerar novo código</button>

          <select
            value={courseForm.event_id}
            onChange={e =>
              setCourseForm({
                ...courseForm,
                event_id: e.target.value
              })
            }
            style={inputStyle}
          >
            <option value="">Curso público (visível pra todo mundo)</option>

            {scopedEvents.map(ev => (
              <option key={ev.id} value={ev.id}>
                Evento: {ev.name}
              </option>
            ))}
          </select>

          <label style={{ display: "block", marginBottom: "12px", color: "#374151" }}>
            Cor principal do curso
            <input
              type="color"
              value={courseForm.color_primary}
              onChange={e =>
                setCourseForm({ ...courseForm, color_primary: e.target.value })
              }
              style={{ display: "block", marginTop: "6px", height: "36px", width: "64px" }}
            />
          </label>

          <label style={{ display: "block", marginBottom: "12px", color: "#374151" }}>
            Nota mínima para aprovação (0 a 100)
            <input type="number" min="0" max="100" value={courseForm.passing_score} onChange={e => setCourseForm({ ...courseForm, passing_score: e.target.value })} style={{ ...inputStyle, marginTop: "6px", marginBottom: 0 }} />
          </label>

          <div style={{ maxWidth: "50%", minWidth: "220px", marginBottom: "12px" }}>
            <label style={{ display: "block", marginBottom: "6px", color: "#374151" }}>Ferramenta de IA</label>
            <SuggestInput
              placeholder="Ex.: ChatGPT, Canva, Gemini"
              value={courseForm.tool}
              onChange={tool => setCourseForm({ ...courseForm, tool })}
              options={courses.map(c => c.tool)}
              style={{ marginBottom: 0 }}
            />
          </div>

          <label style={{ display: "block", marginBottom: "12px", color: "#374151" }}>
            Carga horária (em horas)
            <input type="number" min="1" step="1" placeholder="Ex.: 4" value={courseForm.duration_hours} onChange={e => setCourseForm({ ...courseForm, duration_hours: e.target.value })} style={{ ...inputStyle, marginTop: "6px", marginBottom: 0 }} />
          </label>

          <input
            type="file"
            accept=".zip"
            onChange={e =>
                setCourseForm({
                ...courseForm,
                file: e.target.files[0]
                })
            }
            style={inputStyle}
            />

          <button type="submit">
            Criar curso
          </button>
        </form>
      </div> : <p style={{ ...containerStyle, color: "#64748b" }}>{COURSE_FILES_DENIED}</p>}

        <div style={containerStyle}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px", marginBottom: "16px" }}>
            <h2 style={{ margin: 0 }}>Cursos cadastrados</h2>
            <input
              value={courseSearch}
              onChange={e => setCourseSearch(e.target.value)}
              placeholder="Pesquisar por título, código, evento ou ferramenta"
              style={{ ...inputStyle, width: "280px", marginBottom: 0 }}
            />
          </div>

          <label style={{ display: "block", margin: "12px 0", color: "#374151" }}>
            <input type="checkbox" checked={showArchivedCourses} onChange={e => setShowArchivedCourses(e.target.checked)} /> Mostrar arquivados
          </label>

          {courses.length === 0 ? (
            <p style={{ color: "#64748b" }}>Nenhum curso cadastrado.</p>
          ) : filteredCourses.length === 0 ? (
            <p style={{ color: "#64748b" }}>Nenhum curso encontrado nesta visualização. Use Mostrar arquivados para consultar o histórico.</p>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: "14px" }}>
              {filteredCourses.map(course => (
                <button
                  key={course.id}
                  type="button"
                  className="admin-course-card"
                  onClick={() => openCourseDetail(course)}
                >
                  <span style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "8px" }}>
                    <strong style={{ fontSize: "15px", color: "#152A47" }}>{course.title}</strong>
                    <span
                      title={course.active ? "Ativo" : "Arquivado"}
                      style={{ width: "10px", height: "10px", marginTop: "4px", flexShrink: 0, borderRadius: "999px", background: course.active ? "#22c55e" : "#cbd5e1" }}
                    />
                  </span>
                  <span className="admin-event-badge">{eventNameFor(course.event_id)}</span>
                  {!course.active && <span style={{ display: "block", color: "#64748b", marginTop: "6px" }}>Arquivado</span>}
                  <span style={{ display: "block", marginTop: "8px", color: "#94a3b8", fontSize: "12px" }}>{course.course_code}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {courseDetailCode && courseEditForm && (() => {
          const course = courses.find(c => c.course_code === courseDetailCode)
          if (!course) return null

          return (
            <div
              style={{ position: "fixed", inset: 0, background: "rgba(15, 23, 42, .55)", zIndex: 20, display: "grid", placeItems: "center", padding: "20px" }}
              onClick={closeCourseDetail}
            >
              <div
                style={{ background: "#fff", borderRadius: "14px", padding: "24px", width: "min(100%, 480px)", maxHeight: "90vh", overflowY: "auto", boxShadow: "0 16px 45px rgba(0,0,0,.25)" }}
                onClick={e => e.stopPropagation()}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px" }}>
                  <h2 style={{ margin: 0 }}>{course.title}</h2>
                  <button type="button" onClick={closeCourseDetail} style={{ background: "transparent", color: "#64748b", padding: "4px 8px" }}>✕</button>
                </div>

                <div style={{ display: "flex", gap: "10px", alignItems: "center", margin: "8px 0 20px" }}>
                  <span className="admin-event-badge" style={{ marginTop: 0 }}>{eventNameFor(course.event_id)}</span>
                  <span style={{ fontSize: "12px", fontWeight: 700, color: course.active ? "#22c55e" : "#94a3b8" }}>{course.active ? "● Ativo" : "● Arquivado"}</span>
                  <span style={{ fontSize: "12px", color: "#94a3b8" }}>{course.course_code}</span>
                </div>

                <WriteGuard locked={access.readOnly}>
                <form onSubmit={saveCourseEdits}>
                  <input
                    placeholder="Título"
                    value={courseEditForm.title}
                    onChange={e => setCourseEditForm({ ...courseEditForm, title: e.target.value })}
                    style={inputStyle}
                  />

                  <select
                    value={courseEditForm.event_id}
                    onChange={e => setCourseEditForm({ ...courseEditForm, event_id: e.target.value })}
                    style={inputStyle}
                  >
                    {access.shows.platformContent && <option value="">Público</option>}

                    {scopedEvents.map(ev => (
                      <option key={ev.id} value={ev.id}>
                        {ev.name}
                      </option>
                    ))}
                  </select>

                  <label style={{ display: "block", marginBottom: "12px", color: "#374151" }}>
                    Nota mínima para aprovação (0 a 100)
                    <input type="number" min="0" max="100" value={courseEditForm.passing_score} onChange={e => setCourseEditForm({ ...courseEditForm, passing_score: e.target.value })} style={{ ...inputStyle, marginTop: "6px", marginBottom: 0 }} />
                  </label>

                  <div style={{ maxWidth: "50%", minWidth: "220px", marginBottom: "12px" }}>
                    <label style={{ display: "block", marginBottom: "6px", color: "#374151" }}>Ferramenta de IA</label>
                    <SuggestInput
                      placeholder="Ex.: ChatGPT, Canva, Gemini"
                      value={courseEditForm.tool}
                      onChange={tool => setCourseEditForm({ ...courseEditForm, tool })}
                      options={courses.map(c => c.tool)}
                      style={{ marginBottom: 0 }}
                    />
                  </div>

                  <label style={{ display: "block", marginBottom: "16px", color: "#374151" }}>
                    Carga horária (em horas)
                    <input type="number" min="1" step="1" placeholder="Ex.: 4" value={courseEditForm.duration_hours} onChange={e => setCourseEditForm({ ...courseEditForm, duration_hours: e.target.value })} style={{ ...inputStyle, marginTop: "6px", marginBottom: 0 }} />
                  </label>

                  <button type="submit">Salvar alterações</button>
                </form>

                <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginTop: "20px", paddingTop: "16px", borderTop: "1px solid #e2e8f0" }}>
                  {access.shows.courseFiles ? <label className="admin-file-action">
                    Trocar SCORM
                    <input
                      type="file"
                      accept=".zip,application/zip"
                      hidden
                      onChange={e => {
                        const selectedFile = e.target.files?.[0]
                        replaceCourseFile(course, selectedFile)
                        e.target.value = ""
                      }}
                    />
                  </label> : <p style={{ flexBasis: "100%", margin: 0, color: "#64748b", fontSize: "13px" }}>{COURSE_FILES_DENIED}</p>}

                  <button type="button" onClick={() => toggleCourseActive(course)}>
                    {course.active ? "Desativar" : "Ativar"}
                  </button>

                  <button
                    type="button"
                    className="danger-action"
                    disabled={!course.active}
                    onClick={async () => {
                      const deleted = await deleteCourse(course)
                      if (deleted) closeCourseDetail()
                    }}
                  >
                    {course.active ? "Arquivar" : "Já arquivado"}
                  </button>
                </div>
                </WriteGuard>

                {/* A consulta não modera; o administrador de evento, só nos cursos do evento dele. */}
                {!access.readOnly && access.coversEvent(course.event_id) && (
                  <div style={{ marginTop: "20px", paddingTop: "16px", borderTop: "1px solid #e2e8f0" }}>
                    <CourseComments key={course.course_code} API_URL={API_URL} courseCode={course.course_code} />
                  </div>
                )}
              </div>
            </div>
          )
        })()}
      </>
    )
  }

  function renderTurmasTab() {
    return (
      <>
      <WriteGuard locked={access.readOnly}>
      <div style={containerStyle}>
        <h2>Criar turma</h2>

        <form onSubmit={createClass}>
          <input
            placeholder="Nome da turma"
            value={classForm.name}
            onChange={e =>
              setClassForm({
                ...classForm,
                name: e.target.value
              })
            }
            style={inputStyle}
          />

          {!access.shows.platformContent && (
            <select
              aria-label="Evento da turma"
              value={classForm.event_id}
              onChange={e => setClassForm({ ...classForm, event_id: e.target.value })}
              style={inputStyle}
            >
              <option value="">Selecione o evento</option>
              {scopedEvents.map(event => <option key={event.id} value={event.id}>{event.name}</option>)}
            </select>
          )}

          <button type="submit">
            Criar turma
          </button>
        </form>
      </div>
      </WriteGuard>

      <div style={containerStyle}>
        <h2>Adicionar alunos à turma</h2>

        <form onSubmit={addStudentsToClass}>
          <select
            value={selectedClassId}
            onChange={e => setSelectedClassId(e.target.value)}
            style={inputStyle}
          >
            <option value="">Selecione uma turma</option>

            {classes.map(classGroup => (
              <option key={classGroup.id} value={classGroup.id}>
                {classGroup.name}
              </option>
            ))}
          </select>

          <WriteGuard locked={access.readOnly}>
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: "10px",
            marginBottom: "16px",
            maxHeight: "380px",
            overflowY: "auto",
            paddingRight: "8px"
          }}>
            {studentsForClassSelection.map(student => {
              const alreadyInClass =
                classStudents.includes(student.student_code)

              return (
              
              <label
                key={student.id}
                style={{
                  background: "#f4f6fb",
                  opacity: alreadyInClass ? 0.58 : 1,
                  border: alreadyInClass ? "1px solid #d9e3ef" : "1px solid transparent",
                  padding: "10px",
                  borderRadius: "10px",
                  display: "flex",
                  alignItems: "flex-start",
                  gap: "8px"
                }}
              >
                <input
                  
                  type="checkbox"
                  checked={selectedStudentCodes.includes(student.student_code)}
                  disabled={alreadyInClass}
                  onChange={e => {
                    if (e.target.checked) {
                      setSelectedStudentCodes([
                        ...selectedStudentCodes,
                        student.student_code
                      ])
                    } else {
                      setSelectedStudentCodes(
                        selectedStudentCodes.filter(
                          code => code !== student.student_code
                        )
                      )
                    }
                  }}
                />

                <span>
                  <strong style={{ display: "block" }}>{student.name}</strong>
                  {access.shows.personalData && <span style={{ display: "block", color: "#64748b", fontSize: "12px", marginTop: "3px" }}>
                    {student.email}
                  </span>}
                  {alreadyInClass && (
                    <span style={{ color: "#15803d", fontSize: "12px" }}>
                      ✓ Já está na turma
                    </span>
                  )}
                </span>
              </label>
            )})}
          </div>

          <button type="submit">
            Adicionar selecionados
          </button>
          </WriteGuard>
        </form>
      </div>
      <WriteGuard locked={access.readOnly}>
      <div style={containerStyle}>
        <h2>Matricular turma em curso</h2>

        <form onSubmit={enrollClassInCourse}>

          <select
            value={selectedEnrollmentClass}
            onChange={e => setSelectedEnrollmentClass(e.target.value)}
            style={inputStyle}
          >
            <option value="">Selecione uma turma</option>

            {classes.map(classGroup => (
              <option key={classGroup.id} value={classGroup.id}>
                {classGroup.name}
              </option>
            ))}
          </select>

          <select
            value={selectedEnrollmentCourse}
            onChange={e => setSelectedEnrollmentCourse(e.target.value)}
            style={inputStyle}
          >
            <option value="">Selecione um curso</option>

            {courses.map(course => (
              <option
                key={course.id}
                value={course.course_code}
              >
                {course.title}
              </option>
            ))}
          </select>

          <button type="submit">
            Matricular turma
          </button>

        </form>
      </div>
      </WriteGuard>
      </>
    )
  }

  function renderFrequenciaTab() {
    return (
      <>
      <div style={containerStyle}>
        <h2>Chamada e frequência</h2>
        <p style={{ color: "#64748b", marginTop: "-8px" }}>
          Crie os módulos e as partes que aparecerão na carteira de frequência dos alunos.
        </p>
      </div>

      {access.attendanceByEvent && <EventAttendance API_URL={API_URL} events={events} />}

      <WriteGuard locked={access.readOnly}>
      <div style={containerStyle}>
        <form onSubmit={createAttendanceModule}>
          <h3 style={subsectionTitle}>Novo módulo</h3>
          <input placeholder="Ex.: Módulo 1" value={attendanceModuleForm.name} onChange={e => setAttendanceModuleForm({ ...attendanceModuleForm, name: e.target.value })} style={inputStyle} />
          <select value={attendanceModuleForm.event_id} onChange={e => setAttendanceModuleForm({ ...attendanceModuleForm, event_id: e.target.value })} style={inputStyle}>
            <option value="">{access.shows.platformContent ? "Disponível para todos" : "Selecione o evento"}</option>
            {scopedEvents.map(event => <option key={event.id} value={event.id}>Evento: {event.name}</option>)}
          </select>
          <input type="number" min="0" placeholder="Ordem (opcional)" value={attendanceModuleForm.position} onChange={e => setAttendanceModuleForm({ ...attendanceModuleForm, position: e.target.value })} style={inputStyle} />
          <button type="submit">Criar módulo</button>
        </form>
      </div>

      <div style={containerStyle}>
        <form onSubmit={createAttendancePart}>
          <h3 style={subsectionTitle}>Nova parte / aula</h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "24px", alignItems: "start" }}>
            <div>
              <select value={attendancePartForm.module_id} onChange={e => setAttendancePartForm({ ...attendancePartForm, module_id: e.target.value })} style={inputStyle}>
                <option value="">Selecione o módulo</option>
                {attendanceModules.map(module => <option key={module.id} value={module.id}>{module.name}</option>)}
              </select>
              <input placeholder="Nome da parte (ex.: Parte 1)" value={attendancePartForm.label} onChange={e => setAttendancePartForm({ ...attendancePartForm, label: e.target.value })} style={inputStyle} />
              <input type="date" value={attendancePartForm.date} onChange={e => setAttendancePartForm({ ...attendancePartForm, date: e.target.value })} style={inputStyle} />
              <input type="number" min="0" placeholder="Ordem (opcional)" value={attendancePartForm.position} onChange={e => setAttendancePartForm({ ...attendancePartForm, position: e.target.value })} style={inputStyle} />
            </div>

            <div>
              <label style={{ display: "block", fontSize: "13px", fontWeight: 600, color: "#475569", marginBottom: "6px" }}>Curso vinculado</label>
              <CourseCombobox
                courses={courses}
                events={events}
                value={attendancePartForm.course_code}
                onChange={course_code => setAttendancePartForm({ ...attendancePartForm, course_code })}
                style={{ marginBottom: "6px" }}
              />
              <p style={{ fontSize: "12px", color: "#94a3b8", margin: 0 }}>Opcional. Busque por título do curso ou pelo evento.</p>
            </div>
          </div>

          <button type="submit" style={{ marginTop: "16px" }}>Adicionar parte</button>
        </form>
      </div>

      <div style={containerStyle}>
        <h3 style={{ margin: "0 0 16px", color: "#1e293b" }}>Registrar presença manualmente</h3>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "24px", alignItems: "start" }}>
          <form onSubmit={setManualAttendance} style={subsectionStyle}>
            <h4 style={subsectionTitle}>Por e-mails</h4>
            <textarea placeholder="Cole os e-mails aqui, um por linha ou separados por vírgula" value={attendanceRecordForm.emails} onChange={e => setAttendanceRecordForm({ ...attendanceRecordForm, emails: e.target.value })} style={{ ...inputStyle, minHeight: "100px", resize: "vertical" }} />
            <select value={attendanceRecordForm.part_id} onChange={e => setAttendanceRecordForm({ ...attendanceRecordForm, part_id: e.target.value })} style={inputStyle}>
              <option value="">Selecione a parte / aula</option>
              {attendanceParts.map(part => <option key={part.id} value={part.id}>{part.moduleName} — {part.label || "Parte"} {part.date ? `(${part.date})` : ""}</option>)}
            </select>
            <select value={attendanceRecordForm.status} onChange={e => setAttendanceRecordForm({ ...attendanceRecordForm, status: e.target.value })} style={inputStyle}>
              <option value="presente">Presente</option><option value="falta">Falta</option><option value="justificada">Falta justificada</option><option value="a_realizar">A realizar</option>
            </select>
            <button type="submit">Registrar e-mails</button>
          </form>

          <form onSubmit={setEventAttendance} style={subsectionStyle}>
            <h4 style={subsectionTitle}>Por alunos do evento</h4>
            <select value={attendanceEventRecordForm.event_id} onChange={e => setAttendanceEventRecordForm({ event_id: e.target.value, part_id: "", status: "presente", student_codes: [] })} style={inputStyle}>
              <option value="">Selecione o evento</option>
              {scopedEvents.map(event => <option key={event.id} value={event.id}>{event.name}</option>)}
            </select>
            <select value={attendanceEventRecordForm.part_id} onChange={e => setAttendanceEventRecordForm({ ...attendanceEventRecordForm, part_id: e.target.value })} style={inputStyle}>
              <option value="">Selecione a parte / aula</option>
              {attendanceParts.filter(part => { const module = attendanceModules.find(item => item.id === part.module_id); return !module?.event_id || String(module.event_id) === attendanceEventRecordForm.event_id }).map(part => <option key={part.id} value={part.id}>{part.moduleName} — {part.label || "Parte"} {part.date ? `(${part.date})` : ""}</option>)}
            </select>
            <select value={attendanceEventRecordForm.status} onChange={e => setAttendanceEventRecordForm({ ...attendanceEventRecordForm, status: e.target.value })} style={inputStyle}>
              <option value="presente">Presente</option><option value="falta">Falta</option><option value="justificada">Falta justificada</option><option value="a_realizar">A realizar</option>
            </select>
            {attendanceEventRecordForm.event_id && <div style={{ maxHeight: "180px", overflowY: "auto", marginBottom: "12px", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "8px" }}>
              {attendanceEventStudents.length === 0 ? <span style={{ color: "#64748b", fontSize: "13px" }}>Nenhum aluno cadastrado para os e-mails deste evento.</span> : attendanceEventStudents.map(student => <label key={student.id} style={{ display: "block", padding: "5px" }}><input type="checkbox" checked={attendanceEventRecordForm.student_codes.includes(student.student_code)} onChange={e => setAttendanceEventRecordForm({ ...attendanceEventRecordForm, student_codes: e.target.checked ? [...attendanceEventRecordForm.student_codes, student.student_code] : attendanceEventRecordForm.student_codes.filter(code => code !== student.student_code) })} /> {student.name}{access.shows.personalData && <> <span style={{ color: "#64748b", fontSize: "12px" }}>({student.email})</span></>}</label>)}
            </div>}
            <button type="submit">Registrar selecionados</button>
          </form>
        </div>
      </div>

      </WriteGuard>

      <WriteGuard locked={access.readOnly}>
      <div style={containerStyle}>
        <h3 style={subsectionTitle}>Módulos dos cursos</h3>
        {(() => {
          const modulesByEventKey = new Map()

          attendanceModules.forEach(module => {
            const key = module.event_id || "public"
            if (!modulesByEventKey.has(key)) modulesByEventKey.set(key, [])
            modulesByEventKey.get(key).push(module)
          })

          const sortedEvents = [...events].sort((a, b) =>
            a.name.localeCompare(b.name, "pt-BR", { sensitivity: "base" })
          )
          const eventBuckets = [
            ...(access.shows.platformContent ? [{ key: "public", name: "Público" }] : []),
            ...sortedEvents.map(event => ({ key: event.id, name: event.name }))
          ]

          const renderModule = module => (
            <div key={module.id} style={{ borderTop: "1px solid #e2e8f0", padding: "16px 0" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
                <div><strong>{module.name}</strong><span style={{ marginLeft: "8px", color: "#64748b", fontSize: "13px" }}>{module.parts.length} partes</span></div>
                <div style={{ display: "flex", gap: "8px" }}>
                  <button onClick={() => openModuleDetail(module)}>Editar módulo</button>
                  <button onClick={() => deleteAttendanceModule(module)} className="danger-action">Excluir módulo</button>
                </div>
              </div>
              {module.parts.length > 0 && <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "12px" }}>{module.parts.map(part => <div key={part.id} style={{ padding: "8px 10px", border: "1px solid #cbd5e1", borderRadius: "8px", fontSize: "13px" }}><strong>{part.label}</strong>{part.date && <span style={{ color: "#64748b" }}> · {part.date}</span>}<button onClick={() => openPartDetail(part)} style={{ marginLeft: "8px" }}>Editar</button><button onClick={() => deleteAttendancePart(part)} className="danger-action" style={{ marginLeft: "8px" }}>×</button></div>)}</div>}
            </div>
          )

          return eventBuckets.map(bucket => {
            const modules = modulesByEventKey.get(bucket.key) || []

            return (
              <details key={bucket.key} className="admin-collapse" style={{ marginTop: "12px" }}>
                <summary>{bucket.name} <span style={{ color: "#94a3b8", fontWeight: 400, fontSize: "13px" }}>({modules.length} módulos)</span></summary>
                {modules.length === 0
                  ? <p style={{ color: "#64748b" }}>Nenhum módulo cadastrado ainda para este evento.</p>
                  : modules.map(renderModule)}
              </details>
            )
          })
        })()}
      </div>
      </WriteGuard>

      {access.shows.personalData && <div style={containerStyle}>
        <h3 style={subsectionTitle}>Relatório de presença</h3>
        <form onSubmit={loadAttendanceReport} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "12px", alignItems: "end" }}>
          <label>Evento<select value={attendanceReportForm.event_id} onChange={e => setAttendanceReportForm({ ...attendanceReportForm, event_id: e.target.value })} style={inputStyle}><option value="">{access.shows.platformContent ? "Todos os alunos" : "Selecione o evento"}</option>{scopedEvents.map(event => <option key={event.id} value={event.id}>{event.name}</option>)}</select></label>
          <label>Período<select value={attendanceReportForm.period} onChange={e => setAttendanceReportForm({ ...attendanceReportForm, period: e.target.value })} style={inputStyle}><option value="week">Semanal</option><option value="month">Mensal</option><option value="custom">Personalizado</option></select></label>
          {attendanceReportForm.period === "custom" ? <><label>De<input type="date" value={attendanceReportForm.start_date} onChange={e => setAttendanceReportForm({ ...attendanceReportForm, start_date: e.target.value })} style={inputStyle} /></label><label>Até<input type="date" value={attendanceReportForm.end_date} onChange={e => setAttendanceReportForm({ ...attendanceReportForm, end_date: e.target.value })} style={inputStyle} /></label></> : <label>Data de referência<input type="date" value={attendanceReportForm.reference_date} onChange={e => setAttendanceReportForm({ ...attendanceReportForm, reference_date: e.target.value })} style={inputStyle} /></label>}
          <button type="submit">Gerar relatório</button>
        </form>

        {attendanceReport && <div style={{ marginTop: "20px", overflowX: "auto" }}>
          <button type="button" onClick={exportAttendanceReport}>Exportar CSV</button>
          <table style={{ ...tableStyle, marginTop: "12px" }}><thead><tr><th style={th}>Aluno</th><th style={th}>E-mail</th><th style={th}>Frequência</th><th style={th}>Presenças</th><th style={th}>Data e origem da presença</th><th style={th}>A realizar</th></tr></thead><tbody>{attendanceReport.students.map(student => <tr key={student.student_code}><td style={td}>{student.name}</td><td style={td}>{student.email}</td><td style={td}>{student.stats.frequencia ?? "—"}{student.stats.frequencia != null ? "%" : ""}</td><td style={td}>{student.stats.presencas}</td><td style={{ ...td, whiteSpace: "pre-line", minWidth: "190px" }}>{formatAttendanceSources(student)}</td><td style={td}>{student.stats.a_realizar}</td></tr>)}</tbody></table>
        </div>}
      </div>}

      {moduleDetailId && moduleEditForm && (() => {
        const module = attendanceModules.find(m => m.id === moduleDetailId)
        if (!module) return null

        return (
          <div
            style={{ position: "fixed", inset: 0, background: "rgba(15, 23, 42, .55)", zIndex: 20, display: "grid", placeItems: "center", padding: "20px" }}
            onClick={closeModuleDetail}
          >
            <div
              style={{ background: "#fff", borderRadius: "14px", padding: "24px", width: "min(100%, 480px)", maxHeight: "90vh", overflowY: "auto", boxShadow: "0 16px 45px rgba(0,0,0,.25)" }}
              onClick={e => e.stopPropagation()}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px" }}>
                <h2 style={{ margin: 0 }}>{module.name}</h2>
                <button type="button" onClick={closeModuleDetail} style={{ background: "transparent", color: "#64748b", padding: "4px 8px" }}>✕</button>
              </div>

              <form onSubmit={saveModuleEdits} style={{ marginTop: "16px" }}>
                <input
                  placeholder="Nome do módulo"
                  value={moduleEditForm.name}
                  onChange={e => setModuleEditForm({ ...moduleEditForm, name: e.target.value })}
                  style={inputStyle}
                />

                <select
                  value={moduleEditForm.event_id}
                  onChange={e => setModuleEditForm({ ...moduleEditForm, event_id: e.target.value })}
                  style={inputStyle}
                >
                  {access.shows.platformContent && <option value="">Disponível para todos</option>}
                  {scopedEvents.map(event => (
                    <option key={event.id} value={event.id}>
                      Evento: {event.name}
                    </option>
                  ))}
                </select>

                <input
                  type="number"
                  min="0"
                  placeholder="Ordem (opcional)"
                  value={moduleEditForm.position}
                  onChange={e => setModuleEditForm({ ...moduleEditForm, position: e.target.value })}
                  style={inputStyle}
                />

                <button type="submit">Salvar alterações</button>
              </form>

              <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginTop: "20px", paddingTop: "16px", borderTop: "1px solid #e2e8f0" }}>
                <button
                  type="button"
                  className="danger-action"
                  onClick={async () => {
                    await deleteAttendanceModule(module)
                    closeModuleDetail()
                  }}
                >
                  Excluir módulo
                </button>
              </div>
            </div>
          </div>
        )
      })()}

      {partDetailId && partEditForm && (() => {
        const part = attendanceParts.find(p => p.id === partDetailId)
        if (!part) return null

        return (
          <div
            style={{ position: "fixed", inset: 0, background: "rgba(15, 23, 42, .55)", zIndex: 20, display: "grid", placeItems: "center", padding: "20px" }}
            onClick={closePartDetail}
          >
            <div
              style={{ background: "#fff", borderRadius: "14px", padding: "24px", width: "min(100%, 480px)", maxHeight: "90vh", overflowY: "auto", boxShadow: "0 16px 45px rgba(0,0,0,.25)" }}
              onClick={e => e.stopPropagation()}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px" }}>
                <h2 style={{ margin: 0 }}>{part.label || "Parte"}</h2>
                <button type="button" onClick={closePartDetail} style={{ background: "transparent", color: "#64748b", padding: "4px 8px" }}>✕</button>
              </div>

              <form onSubmit={savePartEdits} style={{ marginTop: "16px" }}>
                <CourseCombobox
                  courses={courses}
                  events={events}
                  value={partEditForm.course_code}
                  onChange={course_code => setPartEditForm({ ...partEditForm, course_code })}
                  style={{ marginBottom: "12px" }}
                />

                <input
                  placeholder="Nome da parte (ex.: Parte 1)"
                  value={partEditForm.label}
                  onChange={e => setPartEditForm({ ...partEditForm, label: e.target.value })}
                  style={inputStyle}
                />

                <input
                  type="date"
                  value={partEditForm.date}
                  onChange={e => setPartEditForm({ ...partEditForm, date: e.target.value })}
                  style={inputStyle}
                />

                <input
                  type="number"
                  min="0"
                  placeholder="Ordem (opcional)"
                  value={partEditForm.position}
                  onChange={e => setPartEditForm({ ...partEditForm, position: e.target.value })}
                  style={inputStyle}
                />

                <button type="submit">Salvar alterações</button>
              </form>

              <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginTop: "20px", paddingTop: "16px", borderTop: "1px solid #e2e8f0" }}>
                {partEditForm.course_code && (() => {
                  const linkedCourse = courses.find(c => c.course_code === partEditForm.course_code)
                  if (!linkedCourse) return null

                  return (
                    <label className="admin-file-action">
                      Trocar SCORM
                      <input
                        type="file"
                        accept=".zip,application/zip"
                        hidden
                        onChange={e => {
                          const selectedFile = e.target.files?.[0]
                          replaceCourseFile(linkedCourse, selectedFile)
                          e.target.value = ""
                        }}
                      />
                    </label>
                  )
                })()}

                <button
                  type="button"
                  className="danger-action"
                  onClick={async () => {
                    await deleteAttendancePart(part)
                    closePartDetail()
                  }}
                >
                  Excluir parte
                </button>
              </div>
            </div>
          </div>
        )
      })()}
      </>
    )
  }

  // Caixa "Mostrar na tela de escolha de ambiente" dos formulários de criar e editar.
  // Sem endereço público ela fica desligada e desabilitada, com o motivo ao lado.
  // Opções de exibição do evento, iguais nos formulários de criar e de editar.
  function renderDisplayCheckboxes(form, setForm) {
    const options = [
      ["show_progress", "Mostrar barra de progresso nos cards"],
      ["show_footer", "Mostrar rodapé com logos de apoio"]
    ]
    return options.map(([field, label]) => (
      <label key={field}>
        <input
          type="checkbox"
          checked={form[field]}
          onChange={e => setForm({ ...form, [field]: e.target.checked })}
        />
        {" "}{label}
      </label>
    ))
  }

  function renderChooserCheckbox(id, form, setForm) {
    const reason = chooserBlockReason(form.slug)
    return (
      <div style={{ marginBottom: "12px" }}>
        <label>
          <input
            type="checkbox"
            checked={form.show_in_chooser && !reason}
            disabled={Boolean(reason)}
            aria-describedby={`${id}-dica`}
            onChange={e => setForm({ ...form, show_in_chooser: e.target.checked })}
          />
          {" "}Mostrar na tela de escolha de ambiente
        </label>
        <InfoHint id={`${id}-dica`} label="Sobre: Mostrar na tela de escolha de ambiente" text={CHOOSER_HINT} />
        {reason && <span style={{ marginLeft: "8px", color: "#64748b", fontSize: "12px" }}>{reason}</span>}
      </div>
    )
  }

  function renderEventosTab() {
    return (
      <WriteGuard locked={access.readOnly}>
      <div style={containerStyle}>
        <h2>Eventos</h2>
        <p style={{ color: "#666", marginTop: "-8px" }}>
          E-mails nesta lista são convites. A conta só acessa o evento depois
          de confirmar a posse do e-mail; participantes confirmados veem a
          logo, as cores e apenas os cursos daquele evento.
        </p>

        {access.shows.eventLifecycle && <form onSubmit={createEvent}>
          <input
            placeholder="Nome do evento"
            value={eventForm.name}
            onChange={e =>
              setEventForm({ ...eventForm, name: e.target.value })
            }
            style={inputStyle}
          />

          <EventImageField
            id="evento-novo-logo"
            label="Logo completa"
            hint={IMAGE_FIELD_HINTS.logo}
            value={eventForm.logo_url}
            onChange={link => setEventForm({ ...eventForm, logo_url: link })}
            onRemove={() => setEventForm({ ...eventForm, logo_url: "" })}
            uploadDisabledReason={UPLOAD_AFTER_CREATE_NOTICE}
            linkNote="O link vale ao clicar em Criar evento."
            error={createImageErrors.logo}
          />

          <EventImageField
            id="evento-novo-icone"
            label="Ícone"
            hint={IMAGE_FIELD_HINTS.icon}
            value={eventForm.icon_url}
            onChange={link => setEventForm({ ...eventForm, icon_url: link })}
            onRemove={() => setEventForm({ ...eventForm, icon_url: "" })}
            uploadDisabledReason={UPLOAD_AFTER_CREATE_NOTICE}
            linkNote="O link vale ao clicar em Criar evento."
            error={createImageErrors.icon}
          />

          <input
            placeholder="Endereço público (ex.: arctel)"
            value={eventForm.slug}
            onChange={e => setEventForm({ ...eventForm, slug: e.target.value })}
            style={inputStyle}
          />

          <div style={{ display: "flex", gap: "10px", marginBottom: "12px" }}>
            <label style={{ flex: 1 }}>
              Cor principal (fundo)
              <input
                type="color"
                value={eventForm.color_primary || "#152A47"}
                onChange={e =>
                  setEventForm({ ...eventForm, color_primary: e.target.value })
                }
                style={{ width: "100%", height: "40px" }}
              />
            </label>

            <label style={{ flex: 1 }}>
              Cor de destaque (botões)
              <input
                type="color"
                value={eventForm.color_secondary || "#EF4923"}
                onChange={e =>
                  setEventForm({ ...eventForm, color_secondary: e.target.value })
                }
                style={{ width: "100%", height: "40px" }}
              />
            </label>
          </div>

          <input
            placeholder='Nome no lugar de "Curso" (opcional, ex: Módulo)'
            value={eventForm.item_name}
            onChange={e =>
              setEventForm({ ...eventForm, item_name: e.target.value })
            }
            style={inputStyle}
          />

          <div style={{ display: "flex", gap: "20px", marginBottom: "12px" }}>
            {renderDisplayCheckboxes(eventForm, setEventForm)}
          </div>

          {renderChooserCheckbox("evento-novo-escolha", eventForm, setEventForm)}

          {createImageErrors.form && (
            <p role="alert" style={{ color: "#b91c1c" }}>{createImageErrors.form}</p>
          )}

          <button type="submit">
            Criar evento
          </button>
        </form>}

        {viewEventError && (
          <p role="alert" style={{ color: "#b91c1c", marginTop: "12px" }}>{viewEventError}</p>
        )}

        {events.length > 0 && (
          <table style={{ ...tableStyle, marginTop: "20px" }}>
            <thead>
              <tr>
                <th style={th}>Nome</th>
                <th style={th}>Cores</th>
                <th style={th}>Ações</th>
              </tr>
            </thead>

            <tbody>
              {events.map(ev => (
                <tr key={ev.id}>
                  <td style={td}>{ev.name}</td>
                  <td style={td}>
                    <span
                      style={{
                        display: "inline-block",
                        width: "16px",
                        height: "16px",
                        borderRadius: "4px",
                        background: ev.color_primary || "#152A47",
                        marginRight: "6px"
                      }}
                    />
                    <span
                      style={{
                        display: "inline-block",
                        width: "16px",
                        height: "16px",
                        borderRadius: "4px",
                        background: ev.color_secondary || "#EF4923"
                      }}
                    />
                  </td>
                  <td style={td}>
                    {access.coversEvent(ev.id) && <button onClick={() => selectEventForEditing(ev)}>
                      Editar evento
                    </button>}
                    {renderViewEventAction(ev)}
                    {access.shows.eventLifecycle && <button
                      className="danger-action"
                      onClick={() => deleteEvent(ev.id)}
                      style={{ marginLeft: "8px", color: "#b91c1c" }}
                    >
                      Excluir
                    </button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {selectedEventId && (
          <div style={{ marginTop: "20px" }}>
            {eventEditForm && <>
              <h3>Configurações de "{eventEditForm.name}"</h3>
              {(() => {
                const savedEvent = events.find(item => String(item.id) === selectedEventId)
                return savedEvent && <p style={{ margin: "0 0 12px" }}>{renderViewEventAction(savedEvent)}</p>
              })()}
              <form onSubmit={saveEventChanges} style={subsectionStyle}>
                <input placeholder="Nome do evento" value={eventEditForm.name} onChange={e => setEventEditForm({ ...eventEditForm, name: e.target.value })} style={inputStyle} />
                <input placeholder="Endereço público (ex.: arctel)" value={eventEditForm.slug} onChange={e => setEventEditForm({ ...eventEditForm, slug: e.target.value })} style={inputStyle} />
                <input placeholder='Nome no lugar de "Curso" (opcional, ex: Módulo)' value={eventEditForm.item_name} onChange={e => setEventEditForm({ ...eventEditForm, item_name: e.target.value })} style={inputStyle} />
                <EventImageField
                  id="evento-edicao-logo"
                  label="Logo completa"
                  hint={IMAGE_FIELD_HINTS.logo}
                  value={eventEditForm.logo_url}
                  onChange={link => setEventEditForm({ ...eventEditForm, logo_url: link })}
                  onRemove={() => setEventEditForm({ ...eventEditForm, logo_url: "" })}
                  onUploadFile={file => uploadEventImage("logo", file)}
                  linkSubmitLabel="Salvar link"
                  error={editImageErrors.logo}
                />
                <EventImageField
                  id="evento-edicao-icone"
                  label="Ícone"
                  hint={IMAGE_FIELD_HINTS.icon}
                  value={eventEditForm.icon_url}
                  onChange={link => setEventEditForm({ ...eventEditForm, icon_url: link })}
                  onRemove={() => setEventEditForm({ ...eventEditForm, icon_url: "" })}
                  onUploadFile={file => uploadEventImage("icon", file)}
                  linkSubmitLabel="Salvar link"
                  error={editImageErrors.icon}
                />
                <p style={{ color: "#64748b", fontSize: "12px", marginTop: 0 }}>
                  Enviar arquivo grava na hora. Link e Remover só valem depois de Salvar configurações.
                </p>
                <div style={{ display: "flex", gap: "12px", marginBottom: "12px" }}>
                  <label style={{ flex: 1 }}>Cor principal<input type="color" value={eventEditForm.color_primary} onChange={e => setEventEditForm({ ...eventEditForm, color_primary: e.target.value })} style={{ display: "block", width: "100%", height: "36px" }} /></label>
                  <label style={{ flex: 1 }}>Cor secundária<input type="color" value={eventEditForm.color_secondary} onChange={e => setEventEditForm({ ...eventEditForm, color_secondary: e.target.value })} style={{ display: "block", width: "100%", height: "36px" }} /></label>
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "16px", margin: "8px 0" }}>
                  {renderDisplayCheckboxes(eventEditForm, setEventEditForm)}
                </div>
                {renderChooserCheckbox("evento-edicao-escolha", eventEditForm, setEventEditForm)}
                {editImageErrors.form && <p role="alert" style={{ color: "#b91c1c" }}>{editImageErrors.form}</p>}
                <button type="submit">Salvar configurações</button>
              </form>
              {(() => {
                const footerLogos = events.find(item => String(item.id) === selectedEventId)?.footer_logos || []
                return (
                  <div style={{ ...subsectionStyle, marginTop: "12px" }}>
                    <strong>Logos de apoio (rodapé)</strong>
                    <InfoHint id="evento-edicao-apoio-dica" label="Sobre: Logos de apoio" text={IMAGE_FIELD_HINTS.footer} />
                    {footerLogos.length === 0 ? (
                      <p style={{ color: "#64748b", fontSize: "13px" }}>Nenhuma logo de apoio ainda.</p>
                    ) : (
                      <ul style={{ listStyle: "none", padding: 0 }}>
                        {footerLogos.map(logo => (
                          <li key={logo.id} style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
                            <ImageThumb src={logo.url} />
                            <button type="button" onClick={() => removeFooterLogo(logo.id)} style={{ color: "#b91c1c" }}>Remover</button>
                          </li>
                        ))}
                      </ul>
                    )}
                    <EventImageField
                      id="evento-edicao-apoio"
                      label="Adicionar logo de apoio"
                      hint={IMAGE_FIELD_HINTS.footer}
                      value={footerLogoLink}
                      onChange={setFooterLogoLink}
                      onUploadFile={file => addFooterLogo({ file })}
                      onSubmitLink={() => addFooterLogo({ link: footerLogoLink.trim() })}
                      error={editImageErrors.footer}
                    />
                  </div>
                )
              })()}
            </>}
            <h3>
              E-mails convidados de "{eventNameFor(Number(selectedEventId))}"
            </h3>

            <form onSubmit={addEmailsToEvent}>
              <textarea
                placeholder="Cole os emails aqui, um por linha (ou separados por vírgula)"
                value={emailsInput}
                onChange={e => setEmailsInput(e.target.value)}
                style={{ ...inputStyle, minHeight: "100px" }}
              />

              <button type="submit">
                Adicionar convidados
              </button>
            </form>

            {eventEmails.length === 0 ? (
              <p>Nenhum e-mail convidado nesse evento ainda.</p>
            ) : (
              <ul>
                {eventEmails.map(item => (
                  <li key={item.id}>
                    {item.email}
                    {" "}
                    <button
                      className="danger-action"
                      onClick={() => removeEmailFromEvent(item.email)}
                      style={{ color: "#b91c1c" }}
                    >
                      remover
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <div style={{ ...subsectionStyle, marginTop: "20px" }}>
              <h3 style={subsectionTitle}>Participantes confirmados neste evento</h3>
              <p style={{ color: "#64748b", fontSize: "13px", marginTop: 0 }}>Aparecem aqui somente contas que confirmaram o próprio e-mail para este evento.</p>
              {studentsInSelectedEvent.length === 0 ? <p>Nenhum participante confirmado ainda.</p> : <div className="admin-table-wrap"><table style={tableStyle}><thead><tr><th style={th}>Nome</th><th style={th}>E-mail</th></tr></thead><tbody>{studentsInSelectedEvent.map(student => <tr key={student.student_code}><td style={td}>{student.name}</td><td style={td}>{student.email}</td></tr>)}</tbody></table></div>}
            </div>

            <div style={{ ...subsectionStyle, marginTop: "20px" }}>
              <h3 style={subsectionTitle}>Quem fez atividades substitutivas</h3>
              <p style={{ color: "#64748b", fontSize: "13px", marginTop: 0 }}>Mostra apenas quem iniciou ou concluiu o curso vinculado a uma parte do módulo.</p>
              {eventProgressRows.length === 0 ? <p>Nenhuma atividade iniciada ainda.</p> : <div className="admin-table-wrap"><table style={tableStyle}><thead><tr><th style={th}>Nome</th><th style={th}>E-mail</th><th style={th}>Módulo</th><th style={th}>Data</th><th style={th}>Estado</th><th style={th}>Presença-aula</th></tr></thead><tbody>{eventProgressRows.map((row, index) => <tr key={`${row.student_code}-${row.module}-${index}`}><td style={td}>{row.name}</td><td style={td}>{row.email}</td><td style={td}>{row.module}</td><td style={td}>{row.date || "—"}</td><td style={td}>{row.state}</td><td style={td}>{row.attendance_class}</td></tr>)}</tbody></table></div>}
            </div>
          </div>
        )}
      </div>
      </WriteGuard>
    )
  }

  function renderAcessosTab() {
    const formatDateTime = value => value ? new Date(value).toLocaleString("pt-BR") : "—"
    const personTypeLabel = value => ({ pf: "Pessoa física", pj: "Pessoa jurídica", not_informed: "Não informado" }[value] || "Não informado")
    const eventOptions = scopedEvents.map(event => <option key={event.id} value={event.id}>{event.name}</option>)

    return (
      <>
      <div style={containerStyle}>
        <h2>Acessos e perfis</h2>
        <p style={{ color: "#64748b", marginTop: 0 }}>Indicadores administrativos sem armazenar IPs reais. O identificador de origem abaixo é um hash irreversível.</p>

        <form onSubmit={e => { e.preventDefault(); loadInsights() }} style={{ ...subsectionStyle, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: "12px", alignItems: "end" }}>
          <label style={labelStyle}>Início<input type="date" value={insightsFilters.start_date} onChange={e => setInsightsFilters(prev => ({ ...prev, start_date: e.target.value }))} style={inputStyle} /></label>
          <label style={labelStyle}>Fim<input type="date" value={insightsFilters.end_date} onChange={e => setInsightsFilters(prev => ({ ...prev, end_date: e.target.value }))} style={inputStyle} /></label>
          <label style={labelStyle}>Evento<select value={insightsFilters.event_id} onChange={e => setInsightsFilters(prev => ({ ...prev, event_id: e.target.value }))} style={inputStyle}><option value="">Todos</option>{eventOptions}</select></label>
          <label style={labelStyle}>Perfil<select value={insightsFilters.person_type} onChange={e => setInsightsFilters(prev => ({ ...prev, person_type: e.target.value }))} style={inputStyle}><option value="">Todos</option><option value="pf">Pessoa física</option><option value="pj">Pessoa jurídica</option><option value="not_informed">Não informado</option></select></label>
          <label style={labelStyle}>Resultado<select value={insightsFilters.success} onChange={e => setInsightsFilters(prev => ({ ...prev, success: e.target.value }))} style={inputStyle}><option value="">Todos</option><option value="true">Sucesso</option><option value="false">Falha</option></select></label>
          <button type="submit" disabled={insightsLoading}>{insightsLoading ? "Atualizando…" : "Aplicar filtros"}</button>
        </form>

        {insightsError && <p style={{ color: "#b91c1c", fontWeight: 700 }}>{insightsError}</p>}

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "12px", margin: "20px 0" }}>
          {[
            ["Cadastros", insightsSummary?.total_registrations ?? "—"],
            ["Logins bem-sucedidos", insightsSummary?.total_successful_logins ?? "—"],
            ["Pessoas que acessaram", insightsSummary?.unique_people_accessed ?? "—"],
            ["Eventos de origem", ipActivity.length]
          ].map(([label, value]) => <div key={label} style={{ background: "#e9f0f8", borderRadius: "12px", padding: "16px" }}><strong style={{ display: "block", color: "#152A47", fontSize: "26px" }}>{value}</strong><span style={{ color: "#526579", fontSize: "13px" }}>{label}</span></div>)}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "16px" }}>
          <section style={subsectionStyle}>
            <h3 style={subsectionTitle}>Perfis de cadastro</h3>
            {["pf", "pj", "not_informed"].map(type => <div key={type} style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid #e2e8f0", padding: "8px 0" }}><span>{personTypeLabel(type)}</span><strong>{profileStats?.by_person_type?.[type] ?? 0}</strong></div>)}
          </section>
          <section style={subsectionStyle}>
            <h3 style={subsectionTitle}>Cadastros por evento</h3>
            {(profileStats?.by_event || []).length === 0 ? <p style={{ color: "#64748b" }}>Ainda não há dados de perfil.</p> : profileStats.by_event.map(row => <div key={row.event} style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid #e2e8f0", padding: "8px 0" }}><span>{row.event}</span><strong>{row.count}</strong></div>)}
          </section>
        </div>

        <div style={{ ...subsectionStyle, marginTop: "16px" }}>
          <h3 style={subsectionTitle}>Últimos acessos</h3>
          {(insightsSummary?.last_accesses || []).length === 0 ? <p style={{ color: "#64748b" }}>Nenhum login registrado para este filtro.</p> : <div className="admin-table-wrap"><table style={tableStyle}><thead><tr><th style={th}>Nome</th><th style={th}>E-mail</th><th style={th}>Data e hora</th></tr></thead><tbody>{insightsSummary.last_accesses.map((row, index) => <tr key={`${row.student_code}-${index}`}><td style={td}>{row.name || "—"}</td><td style={td}>{row.email || "—"}</td><td style={td}>{formatDateTime(row.at)}</td></tr>)}</tbody></table></div>}
        </div>

        <details className="admin-collapse" style={{ marginTop: "16px" }}>
          <summary>Ver trilha de auditoria ({accessLog.length} registros)</summary>
          <div className="admin-table-wrap" style={{ paddingBottom: "16px" }}><table style={tableStyle}><thead><tr><th style={th}>Quando</th><th style={th}>Ação</th><th style={th}>Resultado</th><th style={th}>Pessoa</th><th style={th}>Perfil</th><th style={th}>Evento</th><th style={th}>Origem anonimizada</th></tr></thead><tbody>{accessLog.map(entry => <tr key={entry.id}><td style={td}>{formatDateTime(entry.created_at)}</td><td style={td}>{entry.event_type}</td><td style={td}>{entry.success ? "Sucesso" : "Falha"}</td><td style={td}>{entry.name || "Não identificado"}{entry.email ? <><br /><small>{entry.email}</small></> : null}</td><td style={td}>{personTypeLabel(entry.person_type)}</td><td style={td}>{entry.event || "Padrão/legado"}</td><td style={{ ...td, fontFamily: "monospace", fontSize: "11px" }}>{entry.ip_hash || "Não configurado"}</td></tr>)}</tbody></table></div>
        </details>

        <details className="admin-collapse" style={{ marginTop: "12px" }}>
          <summary>Ver origens com mais atividade</summary>
          <div className="admin-table-wrap" style={{ paddingBottom: "16px" }}><table style={tableStyle}><thead><tr><th style={th}>Identificador anonimizado</th><th style={th}>Eventos</th><th style={th}>Sinal</th></tr></thead><tbody>{ipActivity.length === 0 ? <tr><td style={td} colSpan="3">Nenhuma origem anonimizada registrada.</td></tr> : ipActivity.map(row => <tr key={row.ip_hash}><td style={{ ...td, fontFamily: "monospace", fontSize: "11px" }}>{row.ip_hash}</td><td style={td}>{row.count}</td><td style={td}>{row.suspicious ? "Acima do limite" : "Normal"}</td></tr>)}</tbody></table></div>
        </details>
      </div>
      {access.shows.roles && <RolesSection API_URL={API_URL} events={events} courses={courses} />}
      </>
    )
  }

  return (
    <div className="admin-page" style={{
      minHeight: "100vh",
      background: "#EEF1F6",
      padding: "28px 20px 48px",
      fontFamily: "'Segoe UI', Arial, sans-serif"
    }}>
      {passwordResetTarget && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(15, 23, 42, .55)", zIndex: 20, display: "grid", placeItems: "center", padding: "20px" }}>
          <form onSubmit={resetStudentPassword} style={{ background: "#fff", borderRadius: "14px", padding: "24px", width: "min(100%, 420px)", boxShadow: "0 16px 45px rgba(0,0,0,.25)" }}>
            <h2 style={{ marginTop: 0, color: "#152A47" }}>Redefinir senha</h2>
            <p style={{ color: "#475569" }}>{passwordResetTarget.name}<br />{passwordResetTarget.email}</p>
            <input type="password" required minLength="6" value={newStudentPassword} onChange={e => setNewStudentPassword(e.target.value)} placeholder="Nova senha (mínimo 6 caracteres)" style={{ width: "100%", padding: "11px", marginBottom: "10px" }} />
            <input type="password" required minLength="6" value={confirmStudentPassword} onChange={e => setConfirmStudentPassword(e.target.value)} placeholder="Confirmar nova senha" style={{ width: "100%", padding: "11px", marginBottom: "18px" }} />
            <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end" }}>
              <button type="button" onClick={() => { setPasswordResetTarget(null); setNewStudentPassword(""); setConfirmStudentPassword("") }}>Cancelar</button>
              <button type="submit">Salvar nova senha</button>
            </div>
          </form>
        </div>
      )}
      <style>{`
        .admin-page * { box-sizing: border-box; }
        .admin-page button { background: #152A47; color: #fff; border: 0; border-radius: 8px; padding: 10px 14px; font-weight: 700; cursor: pointer; font-family: inherit; }
        .admin-page button:hover { filter: brightness(1.12); }
        .admin-page button:disabled { opacity: .55; cursor: not-allowed; }
        .admin-page button.danger-action { background: #fff1f2 !important; color: #b91c1c !important; border: 1px solid #fecdd3 !important; }
        .admin-page .admin-file-action { display: inline-block; background: #152A47; color: #fff; border: 0; border-radius: 8px; padding: 10px 14px; font-weight: 700; cursor: pointer; }
        .admin-page .admin-file-action:hover { filter: brightness(1.12); }
        .admin-page fieldset:disabled .admin-file-action { opacity: .55; cursor: not-allowed; pointer-events: none; }
        .admin-page table { min-width: 620px; }
        .admin-page .admin-table-wrap { overflow-x: auto; }
        .admin-page h2 { color: #152A47; margin: 0 0 7px; font-size: 21px; }
        .admin-page h3 { color: #1e293b; }
        .admin-page button.admin-tab { background: #fff; color: #334155; border: 1px solid #dbe4ef; padding: 10px 18px; border-radius: 999px; font-size: 14px; }
        .admin-page button.admin-tab:hover { filter: none; color: #fff; background: #152A47; border-color: #152A47; }
        .admin-page button.admin-tab.active { background: #152A47; color: #fff; border-color: #152A47; }
        .admin-page button.admin-stat-card { display: block; width: 100%; text-align: left; background: #e9f0f8; border: 1px solid #d7e2ee; border-radius: 12px; padding: 14px 16px; font-weight: 400; }
        .admin-page button.admin-stat-card:hover { filter: none; background: #dde8f4; }
        .admin-page button.admin-stat-card.active { background: #152A47; border-color: #152A47; }
        .admin-page details.admin-collapse { border: 1px solid #dbe4ef; border-radius: 10px; padding: 0 16px; background: #fff; }
        .admin-page details.admin-collapse summary { cursor: pointer; padding: 14px 0; font-weight: 700; color: #152A47; }
        .admin-page button.admin-course-card { display: block; width: 100%; text-align: left; background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 14px 16px; font-weight: 400; color: inherit; }
        .admin-page button.admin-course-card:hover { filter: none; border-color: #152A47; box-shadow: 0 4px 12px rgba(21,42,71,.12); }
        .admin-page .admin-event-badge { display: inline-block; margin-top: 8px; padding: 2px 10px; border-radius: 999px; background: #eef1f6; color: #475569; font-size: 11px; font-weight: 700; }
      `}</style>
      <main style={{ maxWidth: "1240px", margin: "0 auto" }}>
      <header style={{ background: "linear-gradient(120deg, #152A47, #23466e)", color: "#fff", borderRadius: "18px", padding: "24px", marginBottom: "16px", boxShadow: "0 10px 24px rgba(21,42,71,.18)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "16px", flexWrap: "wrap" }}>
          <div><span style={{ fontSize: "12px", fontWeight: 700, letterSpacing: "1.2px", opacity: .75 }}>GESTÃO DA PLATAFORMA</span><h1 style={{ margin: "5px 0 0", fontSize: "28px" }}>Painel Administrativo</h1><p style={{ margin: "7px 0 0", opacity: .82 }}>Cadastre, organize e acompanhe alunos, cursos, eventos e presença.</p></div>
          <button onClick={onBack} style={{ background: "#fff", color: "#152A47" }}>← Voltar ao painel</button>
        </div>
      </header>
      <nav style={{ display: "flex", gap: "8px", flexWrap: "wrap", margin: "0 0 20px" }}>
        {TABS.filter(tab => access.tabs.includes(tab.key)).map(tab => (
          <button
            key={tab.key}
            type="button"
            className={`admin-tab${currentTab === tab.key ? " active" : ""}`}
            onClick={() => setActiveTab(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: "12px", marginBottom: "24px" }}>
        {[
          ["alunos", "Alunos", students.length],
          ["cursos", "Cursos", courses.length],
          ["turmas", "Turmas", classes.length],
          ["frequencia", "Módulos de presença", attendanceModules.length],
          ["eventos", "Eventos", events.length],
          ["acessos", "Acessos", insightsSummary?.total_successful_logins ?? "—"]
        ].filter(([key]) => access.tabs.includes(key)).map(([key, label, value]) => {
          const isActive = currentTab === key
          return (
            <button
              key={key}
              type="button"
              className={`admin-stat-card${isActive ? " active" : ""}`}
              onClick={() => setActiveTab(key)}
            >
              <strong style={{ display: "block", color: isActive ? "#fff" : "#152A47", fontSize: "24px" }}>{value}</strong>
              <span style={{ color: isActive ? "rgba(255,255,255,.75)" : "#526579", fontSize: "13px" }}>{label}</span>
            </button>
          )
        })}
      </div>

      {loadError && <p role="alert" style={{ color: "#b91c1c" }}>{loadError}</p>}

      {currentTab === "alunos" && renderAlunosTab()}
      {currentTab === "cursos" && renderCursosTab()}
      {currentTab === "turmas" && renderTurmasTab()}
      {currentTab === "frequencia" && renderFrequenciaTab()}
      {currentTab === "eventos" && renderEventosTab()}
      {currentTab === "acessos" && renderAcessosTab()}
    </main>
    </div>
  )
}

const containerStyle = {
  background: "white",
  padding: "24px",
  borderRadius: "16px",
  marginTop: "24px",
  boxShadow: "0 4px 16px rgba(0,0,0,0.08)"
}

const inputStyle = {
  width: "100%",
  padding: "10px",
  marginBottom: "12px",
  borderRadius: "8px",
  border: "1px solid #cbd5e1",
  boxSizing: "border-box"
}

const labelStyle = {
  display: "flex",
  flexDirection: "column",
  gap: "6px",
  color: "#475569",
  fontSize: "13px",
  fontWeight: 600
}

const subsectionStyle = {
  background: "#f8fafc",
  border: "1px solid #e2e8f0",
  borderRadius: "12px",
  padding: "18px"
}

const subsectionTitle = { marginTop: 0, fontSize: "16px", color: "#1e293b" }

const tableStyle = {
  width: "100%",
  borderCollapse: "collapse"
}

const th = {
  textAlign: "left",
  padding: "10px",
  borderBottom: "1px solid #ddd",
  color: "#555"
}

const td = {
  padding: "10px",
  borderBottom: "1px solid #eee"
}
export default AdminPage
