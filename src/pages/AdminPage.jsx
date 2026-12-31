import { useEffect, useState } from 'react'
import { fetchPanelAccount, panelAccess } from '../utils/roles'
import AdminShell from '../components/admin/AdminShell'
import LoadFailure from '../components/admin/LoadFailure'
import { adminRequest, watchFailures } from '../components/admin/adminRequest.js'
import { describeFailure } from '../utils/serverErrors.js'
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
import AcessosTab from './admin/AcessosTab'
import { attentionItems, canRemind, fetchHomeData, newMenuItems, runAccessReminder, searchPanel, seesTracks } from '../utils/adminHome'

/** Envia uma escrita; devolve a resposta, ou null depois de avisar a falha. */
async function sendWrite(url, options) {
  const { data, failure } = await adminRequest(url, options)
  if (!failure) return data
  alert(failure.message)
  return null
}

/**
 * Escrita cuja recusa aparece na própria janela: devolve `{ data }` ou `{ message }`. `body` vai
 * como JSON, a menos que já seja um FormData.
 */
async function requestChange(url, method, body) {
  const json = body !== undefined && !(body instanceof FormData)
  const { data, failure } = await adminRequest(url, {
    method,
    headers: json ? { "Content-Type": "application/json" } : undefined,
    body: json ? JSON.stringify(body) : body
  })
  return failure ? { message: failure.message } : { data }
}

/** Nome de cada lista do painel no aviso de falha. */
const LIST_LABELS = {
  students: "alunos", courses: "cursos", classes: "turmas", events: "eventos",
  attendance: "frequência", participants: "participantes"
}

/** Listas sem as quais a aba mentiria: enquanto uma nunca tiver chegado, a aba é a tela de falha. */
const TAB_LISTS = {
  inicio: ["students", "courses"],
  alunos: ["students", "participants"],
  cursos: ["courses"],
  turmas: ["classes", "students"],
  frequencia: ["attendance", "events"],
  eventos: ["events"]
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
  // Falha da última leitura de cada lista e quais já chegaram alguma vez, por chave de `LIST_LABELS`.
  const [failures, setFailures] = useState({})
  const [loaded, setLoaded] = useState({})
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

  // `{ data }` ou `{ failure }`: na falha a lista anterior fica e as outras seguem carregando.
  async function fetchList(path) {
    const { data, failure } = await adminRequest(`${API_URL}${path}`)
    if (failure) return { failure }
    return Array.isArray(data) ? { data } : { failure: describeFailure({ status: 200 }) }
  }

  async function loadData() {
    const results = {
      students: await fetchList(access.studentsPath),
      courses: await fetchList("/courses"),
      classes: await fetchList("/classes"),
      events: await fetchList("/events"),
      attendance: await fetchList("/attendance/modules"),
      participants: access.participantsPath ? await fetchList(access.participantsPath) : { data: [] }
    }
    const { students: { data: studentsData }, courses: { data: coursesData }, classes: { data: classesData } } = results
    const { events: { data: eventsData }, attendance: { data: attendanceData }, participants: { data: participantsData } } = results

    if (classesData) setClasses(classesData)
    if (studentsData) setStudents(access.shows.personalData ? studentsData : studentsData.map(fromViewStudent))
    if (coursesData) setCourses(coursesData)
    if (eventsData) setEvents(eventsData)
    if (attendanceData) setAttendanceModules(attendanceData)
    if (participantsData) setParticipants(participantsData)

    const entries = Object.entries(results)
    setFailures(Object.fromEntries(entries.filter(([, result]) => result.failure).map(([key, result]) => [key, result.failure])))
    setLoaded(current => ({ ...current, ...Object.fromEntries(entries.filter(([, result]) => result.data).map(([key]) => [key, true])) }))
    setListsLoaded(true)
  }

  /** O que o Início usa além das listas; `failure` é a primeira recusa, para o texto do aviso. */
  async function readHomeData() {
    const watch = watchFailures()
    const data = await fetchHomeData({ fetchFn: watch.fetchFn, apiUrl: API_URL, access, inEvent })
    return { ...data, failure: watch.failure }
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
    readHomeData().then(data => { if (!cancelled) setHomeData(data) })
    return () => { cancelled = true }
    // Como as listas: uma vez, já com os cargos confirmados.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serverAccount])

  async function createStudent(student, eventIds) {
    const created = await sendWrite(`${API_URL}/students`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(student)
    })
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

    // Recusa HTTP ({ detail }) e recusa do pacote ({ success: false, message }) preservam o
    // formulário e nunca aparentam um cadastro concluído.
    const { failure } = await adminRequest(`${API_URL}/courses/upload`, { method: "POST", body: formData })
    if (failure) {
      alert(failure.message)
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
    const saved = await requestChange(`${API_URL}/courses/pending`, "POST", pendingCourseBody(courseForm, events))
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
      "PUT", content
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

    const { data, failure } = await adminRequest(
      `${API_URL}/courses/${encodeURIComponent(course.course_code)}/replace-file`,
      { method: "POST", body: formData }
    )
    alert(failure ? failure.message : data.message)
  }

  async function downloadCourseFile(course) {
    const code = course.course_code
    setDownloadingCodes(codes => [...codes, code])
    const watch = watchFailures({ json: false })
    const failed = await downloadCoursePackage({ fetchFn: watch.fetchFn, apiUrl: API_URL, courseCode: code })
    setDownloadingCodes(codes => codes.filter(item => item !== code))
    // O texto que vai à tela é o do dicionário; sem falha anotada, a conexão caiu no meio do arquivo.
    if (failed) alert((watch.failure ?? describeFailure()).message)
  }

  const isDownloading = code => downloadingCodes.includes(code)

  function requestCourseChange(courseCode, method, payload) {
    return sendWrite(`${API_URL}/courses/${encodeURIComponent(courseCode)}`, {
      method,
      headers: payload ? { "Content-Type": "application/json" } : undefined,
      body: payload ? JSON.stringify(payload) : undefined
    })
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
    const deleted = await sendWrite(`${API_URL}/students/${student.student_code}`, { method: "DELETE" })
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
      { method: "DELETE" }
    )
    if (!removed) return false
    await loadData()
    return true
  }

  async function setCourseActive(course, active) {
    const data = await requestCourseChange(course.course_code, "PUT", { active })
    if (!data) return false
    await loadData()
    // A trilha omite curso inativo: sem reler, o Início listaria o reativado como sem trilha.
    reloadHomeData()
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
    })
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
    })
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
    })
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
      }
    )
    if (!data) return false

    alert(
      `Matrículas criadas: ${data.added}\nJá existentes: ${data.skipped}`
    )
    return true
  }

  // Escritas da aba Eventos. As que devolvem texto deixam a recusa na janela que pediu.
  async function createEvent(payload) {
    const { message } = await requestChange(`${API_URL}/events`, "POST", payload)
    if (!message) await loadData()
    return message ?? ""
  }

  async function updateEvent(eventId, payload) {
    const { message } = await requestChange(`${API_URL}/events/${eventId}`, "PUT", payload)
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
    const { data, message } = await requestChange(`${API_URL}/events/${eventId}/${kind}`, "POST", formData)
    if (message) return { message }
    await loadData()
    return { url: data[`${kind}_url`] }
  }

  // Adiciona uma logo de apoio por arquivo (`file`) ou por link (`link`).
  async function addFooterLogo(eventId, { file, link }) {
    const formData = new FormData()
    if (file) formData.append("file", file)
    else formData.append("url", link)
    const { message } = await requestChange(`${API_URL}/events/${eventId}/footer-logos`, "POST", formData)
    if (!message) await loadData()
    return message ?? ""
  }

  async function removeFooterLogo(eventId, logoId) {
    const { message } = await requestChange(`${API_URL}/events/${eventId}/footer-logos/${logoId}`, "DELETE", undefined)
    if (!message) await loadData()
    return message ?? ""
  }

  // A confirmação é a da ficha do evento (digitar EXCLUIR).
  async function archiveEvent(event) {
    const archived = await sendWrite(`${API_URL}/events/${event.id}`, { method: "DELETE" })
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
    })
    return Boolean(added)
  }

  async function removeInvite(eventId, email) {
    const removed = await sendWrite(
      `${API_URL}/events/${eventId}/emails/${encodeURIComponent(email)}`,
      { method: "DELETE" }
    )
    return Boolean(removed)
  }

  // Escritas da aba Frequência. Devolvem o texto da recusa, mostrado na janela que pediu, ou ''.
  async function changeAttendance(path, method, body) {
    const { message } = await requestChange(`${API_URL}/attendance/${path}`, method, body)
    if (!message) await loadData()
    return message ?? ""
  }

  // Não recarrega as listas: a janela grava um aluno por chamada.
  async function markAttendance(studentCode, partId, status) {
    const { message } = await requestChange(`${API_URL}/attendance/students/${studentCode}/parts/${partId}`, "PUT", { status })
    return message ?? ""
  }

  async function renameStudent(student, name) {
    const saved = await sendWrite(`${API_URL}/students/${student.student_code}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name })
    })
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
    })
    if (!saved) return false

    alert(`Senha de ${student.name} redefinida com sucesso.`)
    return true
  }

  // A recusa volta para o pop-up da ficha, que pede a confirmação; o que deu certo é avisado aqui.
  async function resetStudentProgress(student, courseCode) {
    const { data, message } = await requestChange(
      `${API_URL}/students/${encodeURIComponent(student.student_code)}/courses/${encodeURIComponent(courseCode)}/reset-progress`,
      "POST"
    )
    if (message) return message
    // O progresso entra na frequência, que vem com as listas.
    await loadData()
    // O Início lê as sessões à parte; sem reler, continuaria mostrando a sessão zerada.
    reloadHomeData()
    alert(`Progresso zerado. Registros guardados: ${data.archived}.`)
    return ""
  }

  // Eventos ao alcance de escrita; são os que os formulários oferecem.
  const scopedEvents = events.filter(event => access.coversEvent(event.id))
  const studentActions = {
    create: createStudent,
    rename: renameStudent,
    resetPassword: resetStudentPassword,
    resetProgress: resetStudentProgress,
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
    })
    return Boolean(saved)
  }

  // O Início conta as trilhas e a busca as lista: relê depois de criar, editar, apagar ou vincular.
  async function reloadHomeData() {
    setHomeData(await readHomeData())
  }

  function retryLists() {
    loadData()
    reloadHomeData()
  }

  // `code` nulo cria. A imagem vai depois, porque a rota dela precisa da trilha gravada: se só ela
  // for recusada, a trilha fica e a recusa é avisada. Devolve a recusa da trilha, ou ''.
  async function saveTrack(code, payload, file) {
    const url = `${API_URL}/tracks`
    const saved = await requestChange(code ? `${url}/${encodeURIComponent(code)}` : url, code ? "PUT" : "POST", payload)
    if (saved.message) return saved.message
    if (file) {
      const formData = new FormData()
      formData.append("file", file)
      const sent = await requestChange(`${url}/${encodeURIComponent(code ?? payload.code)}/image`, "POST", formData)
      if (sent.message) alert(`A trilha foi salva, mas a imagem não. ${sent.message}`)
    }
    reloadHomeData()
    return ""
  }

  // A confirmação é a da ficha da trilha (digitar EXCLUIR).
  async function archiveTrack(code) {
    const archived = await sendWrite(`${API_URL}/tracks/${encodeURIComponent(code)}`, { method: "DELETE" })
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
        createModule: body => changeAttendance("modules", "POST", body),
        updateModule: (id, body) => changeAttendance(`modules/${id}`, "PUT", body),
        removeModule: id => changeAttendance(`modules/${id}`, "DELETE", undefined),
        createLesson: (moduleId, body) => changeAttendance(`modules/${moduleId}/parts`, "POST", body),
        updateLesson: (id, body) => changeAttendance(`parts/${id}`, "PUT", body),
        removeLesson: id => changeAttendance(`parts/${id}`, "DELETE", undefined),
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

  async function sendReminder() {
    setSendingReminder(true)
    const watch = watchFailures()
    const remaining = await runAccessReminder({
      fetchFn: watch.fetchFn,
      apiUrl: API_URL,
      confirmFn: message => window.confirm(message),
      // Com pedido recusado ou sem resposta, o aviso é o do dicionário.
      notify: message => alert(watch.failure?.message ?? message)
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
      failureMessage={homeData?.failure?.message}
      onRetry={retryLists}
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

  // A lista que derruba a aba atual; as outras falhas ficam só no aviso do topo.
  const tabLists = TAB_LISTS[currentTab] ?? []
  const blockedBy = tabLists.find(key => failures[key] && !loaded[key])
  const noticed = Object.keys(failures).filter(key => !blockedBy || !tabLists.includes(key))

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
        onChoose={result => setActiveTab(result.tab)}
      />}
    >
      {noticed.length > 0 && (
        <p role="alert" style={{ color: "#b91c1c" }}>
          Não foi possível carregar: {noticed.map(key => LIST_LABELS[key]).join(", ")}. {failures[noticed[0]].message}{" "}
          <button type="button" className="adm-link" onClick={retryLists}>Tentar de novo</button>
        </p>
      )}

      {blockedBy && <LoadFailure failure={failures[blockedBy]} onRetry={retryLists} />}
      {!blockedBy && <>
        {currentTab === "inicio" && renderInicioTab()}
        {currentTab === "alunos" && renderAlunosTab()}
        {currentTab === "cursos" && renderCursosTab()}
        {currentTab === "trilhas" && renderTrilhasTab()}
        {currentTab === "turmas" && renderTurmasTab()}
        {currentTab === "frequencia" && renderFrequenciaTab()}
        {currentTab === "eventos" && renderEventosTab()}
      </>}
      <AcessosTab
        API_URL={API_URL}
        open={currentTab === "acessos"}
        access={access}
        events={events}
        courses={courses}
      />
      {currentTab === "regras" && <RegrasTab API_URL={API_URL} events={events} />}
    </AdminShell>
  )
}

export default AdminPage
