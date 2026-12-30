import { useEffect, useState } from 'react'
import { EVENT_ROLES, ROLE_LABELS, buildGrantRequest, fetchPanelAccount, panelAccess } from '../utils/roles'
import AdminShell from '../components/admin/AdminShell'
import AdminSearch from '../components/admin/AdminSearch'
import InicioTab from './admin/InicioTab'
import AlunosTab from './admin/AlunosTab'
import CursosTab from './admin/CursosTab'
import { newCourseContent, pendingCourseBody } from '../components/admin/courseRules.js'
import { downloadCoursePackage } from '../utils/courseDownload.js'
import TrilhasTab from './admin/TrilhasTab'
import TurmasTab from './admin/TurmasTab'
import EventosTab from './admin/EventosTab'
import FrequenciaTab from './admin/FrequenciaTab'
import RegrasTab from './admin/RegrasTab'
import { attentionItems, canRemind, fetchHomeData, newMenuItems, runAccessReminder, searchPanel, seesTracks } from '../utils/adminHome'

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

/**
 * Escrita cuja recusa aparece na própria janela: devolve `{ data }` ou `{ message }`. `body` vai
 * como JSON, a menos que já seja um FormData.
 */
async function requestChange(url, method, body, fallback) {
  const json = body !== undefined && !(body instanceof FormData)
  try {
    const response = await fetch(url, {
      method,
      headers: json ? { "Content-Type": "application/json" } : undefined,
      body: json ? JSON.stringify(body) : body
    })
    const data = await response.json().catch(() => ({}))
    if (!response.ok || data.success === false) return { message: apiMessage(data, fallback) }
    return { data }
  } catch {
    return { message: "Não foi possível conectar ao servidor." }
  }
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
 * Painel do administrador (início, alunos, cursos, turmas, frequência, eventos, acessos, regras).
 * @param {object} props
 * @param {string} props.API_URL base da API
 * @param {Function} props.onBack volta ao dashboard
 * @param {Function} props.onLogout encerra a sessão
 * @param {(event: object) => Promise<void>} props.onViewEvent troca para o ambiente do evento e abre o dashboard; rejeita com Error de mensagem curta
 * @param {object} props.account `student` da sessão; o que cada cargo vê está em `utils/roles.js`
 * @param {(fresh: object) => void} [props.onAccountChange] recebe os cargos atuais de `GET /roles/me`
 */
function AdminPage({ API_URL, onBack, onLogout, onViewEvent, account, onAccountChange }) {
  // Cargos confirmados na API; null enquanto `GET /roles/me` não respondeu.
  const [serverAccount, setServerAccount] = useState(null)
  const access = panelAccess(serverAccount ?? account)
  // O ambiente vem da sessão: `GET /roles/me` não o devolve.
  const inEvent = Boolean(account?.event)
  const [loadError, setLoadError] = useState("")
  const [activeTab, setActiveTab] = useState("inicio")
  const currentTab = access.tabs.includes(activeTab) ? activeTab : access.tabs[0]
  const [students, setStudents] = useState([])
  // Participantes dos eventos que a conta só consulta (ver `viewOnlyParticipants`).
  const [participants, setParticipants] = useState([])
  // Janela `Novo aluno`; fica aqui porque o `+ Novo` do Início também a abre.
  const [creatingStudent, setCreatingStudent] = useState(false)
  // Janela `Criar evento`; fica aqui pelo mesmo motivo.
  const [creatingEvent, setCreatingEvent] = useState(false)
  const [courses, setCourses] = useState([])
  const [events, setEvents] = useState([])
  const [attendanceModules, setAttendanceModules] = useState([])
  // Janelas da aba Cursos; ficam aqui porque o Início também as abre.
  const [creatingCourse, setCreatingCourse] = useState(false)
  const [openCourseCode, setOpenCourseCode] = useState(null)
  // Códigos com download em andamento; fica aqui para valer mesmo se a janela fechar e reabrir.
  const [downloadingCodes, setDownloadingCodes] = useState([])
  // O `Vincular` do Início abre a janela do curso na parte de trilhas.
  const [focusCourseTracks, setFocusCourseTracks] = useState(false)
  // Janela `Nova trilha`; o `+ Novo` do Início também a abre.
  const [creatingTrack, setCreatingTrack] = useState(false)

  const [classes, setClasses] = useState([])

  // O Início não afirma "nada pede atenção" antes de as listas chegarem.
  const [listsLoaded, setListsLoaded] = useState(false)
  // Sessões, trilhas e contagem do lembrete (ver `fetchHomeData`); null enquanto carregam.
  const [homeData, setHomeData] = useState(null)
  const [sendingReminder, setSendingReminder] = useState(false)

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
    setListsLoaded(true)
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

  useEffect(() => {
    if (!serverAccount) return undefined
    let cancelled = false
    fetchHomeData({ fetchFn: (...args) => fetch(...args), apiUrl: API_URL, access, inEvent })
      .then(data => { if (!cancelled) setHomeData(data) })
    return () => { cancelled = true }
    // Como as listas: uma vez, já com os cargos confirmados.
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
  async function createStudent(student, eventIds) {
    const created = await sendWrite(`${API_URL}/students`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(student)
    }, "Não foi possível cadastrar o aluno.")
    if (!created) return false

    // A conta já existe: um convite recusado é avisado e não desfaz o cadastro.
    for (const eventId of eventIds) await inviteEmails(eventId, [student.email])
    await loadData()
    return true
  }

  async function createCourse(courseForm) {
    if (!/^[A-Za-z0-9][A-Za-z0-9_-]{0,99}$/.test(courseForm.course_code)) {
      alert("Informe um código sem espaços, com até 100 letras, números, _ ou -. Você pode usar Gerar código.")
      return false
    }
    if (courses.some(course => course.course_code === courseForm.course_code)) {
      alert("Esse código já está reservado por um curso, inclusive se estiver arquivado. O título pode se repetir; use Gerar código.")
      return false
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
    if (courseForm.short_description.trim()) {
      formData.append("short_description", courseForm.short_description.trim())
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
      return false
    }

    // FastAPI devolve { detail } para erros HTTP como 409/503, enquanto
    // validações de pacote usam { success: false, message }. Os dois casos
    // devem preservar o formulário e nunca aparentar um cadastro concluído.
    if (!response.ok || data.success === false) {
      alert(data.detail || data.message || "Não foi possível publicar o curso.")
      return false
    }

    // Capítulos, ferramenta e trilhas vêm depois: o envio do pacote não os recebe.
    const complete = await writeCourseContent(
      courseForm.course_code,
      newCourseContent(courseForm),
      "O curso foi publicado, mas capítulos, ferramenta e trilhas não foram gravados. Complete na janela do curso."
    )
    if (complete) alert("Curso cadastrado com sucesso!")
    loadData()
    return true
  }

  // Curso lido de um JSON: nasce pendente e sem arquivo. Devolve a recusa, ou ''.
  async function createPendingCourse(courseForm) {
    const saved = await requestChange(`${API_URL}/courses/pending`, "POST", pendingCourseBody(courseForm, events), "Não foi possível criar o curso.")
    if (saved.message) return saved.message
    if (!courseForm.event_id && courseForm.tracks.length > 0) {
      await writeCourseContent(saved.data.course_code, { tracks: courseForm.tracks }, "O curso foi criado, mas as trilhas não foram gravadas. Vincule na janela do curso.")
    }
    await loadData()
    return ""
  }

  // A API grava capítulos, ferramenta e trilhas juntos ou nada.
  async function writeCourseContent(courseCode, content, prefix = "") {
    const { message } = await requestChange(
      `${API_URL}/courses/${encodeURIComponent(courseCode)}/content`,
      "PUT", content, "Não foi possível gravar os capítulos, a ferramenta e as trilhas."
    )
    if (message) alert(`${prefix} ${message}`.trim())
    // O Início lista os cursos sem trilha: relê quando o vínculo muda.
    else if (content.tracks) reloadHomeData()
    return !message
  }

  async function saveCourseContent(courseCode, content) {
    const saved = await writeCourseContent(courseCode, content)
    if (saved) await loadData()
    return saved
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

  async function downloadCourseFile(course) {
    const code = course.course_code
    setDownloadingCodes(codes => [...codes, code])
    const failure = await downloadCoursePackage({
      fetchFn: (...args) => fetch(...args), apiUrl: API_URL, courseCode: code
    })
    setDownloadingCodes(codes => codes.filter(item => item !== code))
    if (failure) alert(failure)
  }

  const isDownloading = code => downloadingCodes.includes(code)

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

  // A confirmação é a da janela do curso (digitar EXCLUIR).
  async function deleteCourse(course) {
    const data = await requestCourseChange(course.course_code, "DELETE")
    if (!data) return false
    alert(data.message || "Curso arquivado e histórico preservado.")
    await loadData()
    return true
  }

  // A confirmação é a da ficha do aluno (digitar EXCLUIR).
  async function deleteStudent(student) {
    const deleted = await sendWrite(`${API_URL}/students/${student.student_code}`, { method: "DELETE" }, "Não foi possível excluir o aluno.")
    if (!deleted) return false
    await loadData()
    return true
  }

  async function linkStudentEvent(email, eventId) {
    if (!await inviteEmails(eventId, [email])) return false
    await loadData()
    return true
  }

  async function unlinkStudentEvent(student, event) {
    if (!window.confirm(`Remover "${student.name}" do evento "${event.name}"? O convite e o acesso ao evento são revogados.`)) return false
    const removed = await sendWrite(
      `${API_URL}/events/${event.id}/emails/${encodeURIComponent(student.email)}`,
      { method: "DELETE" },
      "Não foi possível remover o vínculo."
    )
    if (!removed) return false
    await loadData()
    return true
  }

  async function setCourseActive(course, active) {
    const data = await requestCourseChange(course.course_code, "PUT", { active })
    if (!data) return false
    await loadData()
    return true
  }

  async function updateCourse(courseCode, payload, content) {
    const data = await requestCourseChange(courseCode, "PUT", payload)
    if (!data) return false
    const saved = !content || await writeCourseContent(
      courseCode, content, "Os dados do curso foram salvos, mas capítulos, ferramenta e trilhas não."
    )
    await loadData()
    return saved
  }

  async function createClass(name, eventId) {
    const needsEvent = !access.shows.platformContent
    if (needsEvent && !eventId) {
      alert("Selecione o evento da turma.")
      return false
    }

    const created = await sendWrite(`${API_URL}/classes`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(needsEvent
        ? { name, event_id: Number(eventId) }
        : { name })
    }, "Não foi possível criar a turma.")
    if (!created) return false

    await loadData()
    return true
  }

  async function addStudentsToClass(classId, studentCodes) {
    const added = await sendWrite(`${API_URL}/classes/${classId}/students`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        student_codes: studentCodes
      })
    }, "Não foi possível adicionar os alunos à turma.")
    if (!added) return false

    alert("Alunos adicionados à turma!")
    return true
  }

  async function enrollStudent(studentCode, courseCode) {
    const enrolled = await sendWrite(`${API_URL}/enrollments`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ student_code: studentCode, course_code: courseCode })
    }, "Não foi possível matricular.")
    if (!enrolled) return false

    alert("Matrícula realizada!")
    return true
  }
  async function enrollClassInCourse(classId, courseCode) {
    const data = await sendWrite(
      `${API_URL}/classes/${classId}/enroll`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          course_code: courseCode
        })
      },
      "Não foi possível matricular a turma."
    )
    if (!data) return false

    alert(
      `Matrículas criadas: ${data.added}\nJá existentes: ${data.skipped}`
    )
    return true
  }

  // Escritas da aba Eventos. As que devolvem texto deixam a recusa na janela que pediu.
  async function createEvent(payload) {
    const { message } = await requestChange(`${API_URL}/events`, "POST", payload, "Não foi possível criar o evento.")
    if (!message) await loadData()
    return message ?? ""
  }

  async function updateEvent(eventId, payload) {
    const { message } = await requestChange(`${API_URL}/events/${eventId}`, "PUT", payload, "Não foi possível salvar o evento.")
    if (message) return message
    await loadData()
    alert("Evento atualizado.")
    return ""
  }

  // `kind` é "logo" ou "icon". A API já grava a URL no evento; a janela recebe a mesma URL para não
  // desfazê-la ao salvar.
  async function uploadEventImage(eventId, kind, file) {
    const formData = new FormData()
    formData.append("file", file)
    const { data, message } = await requestChange(`${API_URL}/events/${eventId}/${kind}`, "POST", formData, "Não foi possível enviar a imagem.")
    if (message) return { message }
    await loadData()
    return { url: data[`${kind}_url`] }
  }

  // Adiciona uma logo de apoio por arquivo (`file`) ou por link (`link`).
  async function addFooterLogo(eventId, { file, link }) {
    const formData = new FormData()
    if (file) formData.append("file", file)
    else formData.append("url", link)
    const { message } = await requestChange(`${API_URL}/events/${eventId}/footer-logos`, "POST", formData, "Não foi possível adicionar a logo de apoio.")
    if (!message) await loadData()
    return message ?? ""
  }

  async function removeFooterLogo(eventId, logoId) {
    const { message } = await requestChange(`${API_URL}/events/${eventId}/footer-logos/${logoId}`, "DELETE", undefined, "Não foi possível remover a logo de apoio.")
    if (!message) await loadData()
    return message ?? ""
  }

  // A confirmação é a da ficha do evento (digitar EXCLUIR).
  async function archiveEvent(event) {
    const archived = await sendWrite(`${API_URL}/events/${event.id}`, { method: "DELETE" }, "Não foi possível arquivar o evento.")
    if (!archived) return false
    await loadData()
    return true
  }

  // Vínculo com evento é o convite por e-mail: a ficha do evento e a do aluno usam a mesma rota.
  async function inviteEmails(eventId, emails) {
    const added = await sendWrite(`${API_URL}/events/${eventId}/emails`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ emails })
    }, "Não foi possível adicionar os convidados.")
    return Boolean(added)
  }

  async function removeInvite(eventId, email) {
    const removed = await sendWrite(
      `${API_URL}/events/${eventId}/emails/${encodeURIComponent(email)}`,
      { method: "DELETE" },
      "Não foi possível remover o convite."
    )
    return Boolean(removed)
  }

  // Escritas da aba Frequência. Devolvem o texto da recusa, mostrado na janela que pediu, ou ''.
  async function changeAttendance(path, method, body, fallback) {
    const { message } = await requestChange(`${API_URL}/attendance/${path}`, method, body, fallback)
    if (!message) await loadData()
    return message ?? ""
  }

  // Não recarrega as listas: a janela grava um aluno por chamada.
  async function markAttendance(studentCode, partId, status) {
    const { message } = await requestChange(`${API_URL}/attendance/students/${studentCode}/parts/${partId}`, "PUT", { status }, "Não foi possível registrar a presença.")
    return message ?? ""
  }

  async function renameStudent(student, name) {
    const saved = await sendWrite(`${API_URL}/students/${student.student_code}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name })
    }, "Não foi possível alterar o nome.")
    if (!saved) return false
    await loadData()
    return true
  }

  async function resetStudentPassword(student, password, confirmation) {
    if (password.length < 6) {
      alert("A senha precisa ter pelo menos 6 caracteres.")
      return false
    }
    if (password !== confirmation) {
      alert("A confirmação da senha não confere.")
      return false
    }

    const saved = await sendWrite(`${API_URL}/students/${student.student_code}/reset-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ new_password: password })
    }, "Não foi possível redefinir a senha.")
    if (!saved) return false

    alert(`Senha de ${student.name} redefinida com sucesso.`)
    return true
  }

  // Eventos ao alcance de escrita; são os que os formulários oferecem.
  const scopedEvents = events.filter(event => access.coversEvent(event.id))
  const studentActions = {
    create: createStudent,
    rename: renameStudent,
    resetPassword: resetStudentPassword,
    remove: deleteStudent,
    enroll: enrollStudent,
    linkEvent: linkStudentEvent,
    unlinkEvent: unlinkStudentEvent
  }

  function renderAlunosTab() {
    return <AlunosTab
      API_URL={API_URL}
      access={access}
      students={students}
      participants={participants}
      events={events}
      courses={courses}
      creating={creatingStudent}
      onCreatingChange={setCreatingStudent}
      actions={studentActions}
    />
  }

  function renderCursosTab() {
    return <CursosTab
      API_URL={API_URL}
      access={access}
      inEvent={inEvent}
      courses={courses}
      events={events}
      creating={creatingCourse}
      onCreatingChange={setCreatingCourse}
      openCode={openCourseCode}
      onOpenChange={code => {
        setFocusCourseTracks(false)
        setOpenCourseCode(code)
      }}
      focusTracks={focusCourseTracks}
      actions={{
        create: createCourse,
        createPending: createPendingCourse,
        update: updateCourse,
        saveContent: saveCourseContent,
        setActive: setCourseActive,
        archive: deleteCourse,
        replaceFile: replaceCourseFile,
        downloadFile: downloadCourseFile,
        isDownloading
      }}
    />
  }

  async function setTrackPublication(code, publication) {
    const saved = await sendWrite(`${API_URL}/tracks/${encodeURIComponent(code)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ publication })
    }, "Não foi possível mudar a publicação da trilha.")
    return Boolean(saved)
  }

  // O Início conta as trilhas e a busca as lista: relê depois de criar, editar, apagar ou vincular.
  async function reloadHomeData() {
    setHomeData(await fetchHomeData({ fetchFn: (...args) => fetch(...args), apiUrl: API_URL, access, inEvent }))
  }

  // `code` nulo cria. A imagem vai depois, porque a rota dela precisa da trilha gravada: se só ela
  // for recusada, a trilha fica e a recusa é avisada. Devolve a recusa da trilha, ou ''.
  async function saveTrack(code, payload, file) {
    const url = `${API_URL}/tracks`
    const saved = await requestChange(code ? `${url}/${encodeURIComponent(code)}` : url, code ? "PUT" : "POST", payload, "Não foi possível salvar a trilha.")
    if (saved.message) return saved.message
    if (file) {
      const formData = new FormData()
      formData.append("file", file)
      const sent = await requestChange(`${url}/${encodeURIComponent(code ?? payload.code)}/image`, "POST", formData, "Não foi possível enviar a imagem.")
      if (sent.message) alert(`A trilha foi salva, mas a imagem não. ${sent.message}`)
    }
    reloadHomeData()
    return ""
  }

  // A confirmação é a da ficha da trilha (digitar EXCLUIR).
  async function archiveTrack(code) {
    const archived = await sendWrite(`${API_URL}/tracks/${encodeURIComponent(code)}`, { method: "DELETE" }, "Não foi possível apagar a trilha.")
    if (!archived) return false
    reloadHomeData()
    return true
  }

  function renderTrilhasTab() {
    return <TrilhasTab
      API_URL={API_URL}
      access={access}
      inEvent={inEvent}
      courses={courses}
      creating={creatingTrack}
      onCreatingChange={setCreatingTrack}
      actions={{ publish: setTrackPublication, save: saveTrack, archive: archiveTrack }}
      onOpenCourse={courseCode => {
        setActiveTab("cursos")
        setOpenCourseCode(courseCode)
      }}
    />
  }

  function renderTurmasTab() {
    return <TurmasTab
      API_URL={API_URL}
      access={access}
      classes={classes}
      students={students}
      courses={courses}
      events={scopedEvents}
      actions={{
        create: createClass,
        addStudents: addStudentsToClass,
        enroll: enrollClassInCourse
      }}
    />
  }

  function renderFrequenciaTab() {
    return <FrequenciaTab
      API_URL={API_URL}
      access={access}
      modules={attendanceModules}
      events={events}
      courses={courses}
      students={students}
      participants={participants}
      actions={{
        mark: markAttendance,
        createModule: body => changeAttendance("modules", "POST", body, "Não foi possível criar o módulo."),
        updateModule: (id, body) => changeAttendance(`modules/${id}`, "PUT", body, "Não foi possível salvar o módulo."),
        removeModule: id => changeAttendance(`modules/${id}`, "DELETE", undefined, "Não foi possível excluir o módulo."),
        createLesson: (moduleId, body) => changeAttendance(`modules/${moduleId}/parts`, "POST", body, "Não foi possível adicionar a aula."),
        updateLesson: (id, body) => changeAttendance(`parts/${id}`, "PUT", body, "Não foi possível salvar a aula."),
        removeLesson: id => changeAttendance(`parts/${id}`, "DELETE", undefined, "Não foi possível excluir a aula."),
        replaceFile: replaceCourseFile,
        downloadFile: downloadCourseFile,
        isDownloading
      }}
    />
  }

  function renderEventosTab() {
    return <EventosTab
      API_URL={API_URL}
      access={access}
      events={events}
      courses={courses}
      modules={attendanceModules}
      students={students}
      participants={participants}
      creating={creatingEvent}
      onCreatingChange={setCreatingEvent}
      actions={{
        create: createEvent,
        update: updateEvent,
        upload: uploadEventImage,
        addFooterLogo,
        removeFooterLogo,
        archive: archiveEvent,
        invite: inviteEmails,
        removeInvite,
        view: onViewEvent
      }}
    />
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

  async function sendReminder() {
    setSendingReminder(true)
    const remaining = await runAccessReminder({
      fetchFn: (...args) => fetch(...args),
      apiUrl: API_URL,
      confirmFn: message => window.confirm(message),
      notify: message => alert(message)
    })
    if (remaining !== null) setHomeData(current => ({ ...current, neverAccessed: remaining }))
    setSendingReminder(false)
  }

  function renderInicioTab() {
    const count = list => (listsLoaded ? list.length : "—")
    const stats = [
      { value: count(courses), one: "curso cadastrado", many: "cursos cadastrados" },
      { value: count(students), one: "aluno cadastrado", many: "alunos cadastrados" },
      seesTracks(access, inEvent) && { value: homeData?.tracks?.length ?? "—", one: "trilha cadastrada", many: "trilhas cadastradas" }
    ].filter(Boolean)

    return <InicioTab
      newItems={newMenuItems(access, inEvent)}
      stats={stats}
      attention={listsLoaded && homeData
        ? attentionItems({ ...homeData, courses, publishedOnly: access.readOnly, canSend: canRemind(access), canLink: !access.readOnly })
        : null}
      failed={homeData?.failed ?? []}
      sending={sendingReminder}
      onOpenTab={tab => {
        setActiveTab(tab)
        if (tab === "alunos") setCreatingStudent(true)
        if (tab === "cursos") setCreatingCourse(true)
        if (tab === "trilhas") setCreatingTrack(true)
        if (tab === "eventos") setCreatingEvent(true)
      }}
      onAttention={item => {
        if (item.remind) {
          sendReminder()
          return
        }
        setActiveTab(item.tab)
        if (item.course) {
          setFocusCourseTracks(Boolean(item.linkTrack))
          setOpenCourseCode(item.course.course_code)
        }
      }}
    />
  }

  return (
    <AdminShell
      tabs={access.tabs}
      currentTab={currentTab}
      onTabChange={tab => {
        setCreatingStudent(false)
        setCreatingCourse(false)
        setCreatingTrack(false)
        setCreatingEvent(false)
        setOpenCourseCode(null)
        setFocusCourseTracks(false)
        setActiveTab(tab)
      }}
      onLogout={onLogout}
      onBack={onBack}
      search={<AdminSearch
        search={query => searchPanel(query, { students: [...students, ...participants], courses, tracks: homeData?.tracks })}
        // `searchPanel` marca a trilha como resultado de Cursos; ela tem aba própria.
        onChoose={result => setActiveTab(result.key.startsWith("track-") ? "trilhas" : result.tab)}
      />}
    >
      {loadError && <p role="alert" style={{ color: "#b91c1c" }}>{loadError}</p>}

      {currentTab === "inicio" && renderInicioTab()}
      {currentTab === "alunos" && renderAlunosTab()}
      {currentTab === "cursos" && renderCursosTab()}
      {currentTab === "trilhas" && renderTrilhasTab()}
      {currentTab === "turmas" && renderTurmasTab()}
      {currentTab === "frequencia" && renderFrequenciaTab()}
      {currentTab === "eventos" && renderEventosTab()}
      {currentTab === "acessos" && renderAcessosTab()}
      {currentTab === "regras" && <RegrasTab API_URL={API_URL} events={events} />}
    </AdminShell>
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
