// Página "Acompanhamento", do professor e da empresa (tela provisória): participantes, frequência,
// progresso e, para o professor, os comentários dos cursos dele. Mostra nomes, nunca e-mail nem código.
import { useEffect, useState } from 'react'
import CourseComments from '../components/CourseComments'
import { apiErrorMessage } from '../utils/comments'
import { fetchPanelAccount, followAccess } from '../utils/roles'
import './RolePage.css'

const TAB_LABELS = {
  alunos: 'Alunos',
  frequencia: 'Frequência',
  progresso: 'Progresso',
  cursos: 'Cursos'
}

// Situações que a API aceita no lançamento; "atividade_substitutiva" é calculada por ela.
const MARK_LABELS = {
  presente: 'Presente',
  falta: 'Falta',
  justificada: 'Falta justificada',
  a_realizar: 'A realizar'
}
const STATUS_LABELS = { ...MARK_LABELS, atividade_substitutiva: 'Atividade substitutiva' }

const PROGRESS_LABELS = {
  not_started: 'Não iniciado',
  in_progress: 'Em andamento',
  completed: 'Concluído'
}

/** Lê um GET da API; `data` é null enquanto a resposta do caminho atual não chega. */
function useApiData(API_URL, path) {
  const [result, setResult] = useState({ path: null, data: null, error: '' })
  const [version, setVersion] = useState(0)

  useEffect(() => {
    if (!path) return undefined
    let cancelled = false
    async function load() {
      let next
      try {
        const response = await fetch(`${API_URL}${path}`)
        const data = await response.json().catch(() => null)
        next = response.ok && data
          ? { path, data, error: '' }
          : { path, data: null, error: apiErrorMessage(data, 'Não foi possível carregar os dados.') }
      } catch {
        next = { path, data: null, error: 'Não foi possível conectar ao servidor.' }
      }
      if (!cancelled) setResult(next)
    }
    load()
    return () => { cancelled = true }
  }, [API_URL, path, version])

  // Recarregar o mesmo caminho mantém o que está na tela até a resposta nova.
  const current = result.path === path
  return {
    data: current ? result.data : null,
    error: current ? result.error : '',
    reload: () => setVersion(value => value + 1)
  }
}

/** Estado de carregamento ou de falha de uma lista; desenha `children` só com os dados. */
function Loaded({ resources, children }) {
  const error = resources.map(resource => resource.error).find(Boolean)
  if (error) return <p role="alert" className="role-error">{error}</p>
  if (resources.some(resource => resource.data === null)) return <p className="role-muted">Carregando...</p>
  return children()
}

/** Nomes e quantidade dos participantes do evento. */
function StudentsTab({ API_URL, eventId }) {
  const students = useApiData(API_URL, `/views/events/${eventId}/students`)

  return (
    <Loaded resources={[students]}>{() => <>
      <h2>Alunos</h2>
      <p className="role-muted">{students.data.length} {students.data.length === 1 ? 'aluno' : 'alunos'}</p>
      {students.data.length === 0 ? <p>Nenhum participante confirmado ainda.</p> : (
        <div className="role-table-wrap"><table>
          <thead><tr><th>Nome</th></tr></thead>
          <tbody>{students.data.map(student => <tr key={student.student_code}><td>{student.name}</td></tr>)}</tbody>
        </table></div>
      )}
    </>}</Loaded>
  )
}

/**
 * Frequência do evento. Com `canMark`, cada parte ativa de módulo do próprio evento vira uma lista
 * de situações; módulo global e parte arquivada a API não deixa o professor alterar.
 */
function AttendanceTab({ API_URL, eventId, canMark }) {
  const attendance = useApiData(API_URL, `/views/events/${eventId}/attendance`)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')

  async function mark(studentCode, partId, status) {
    setSaving(true)
    setSaveError('')
    let failure = ''
    try {
      const response = await fetch(`${API_URL}/attendance/students/${encodeURIComponent(studentCode)}/parts/${partId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      })
      const data = await response.json().catch(() => null)
      // A rota recusa dado inválido com 200 e `success: false`.
      if (!response.ok || data?.success === false) failure = apiErrorMessage(data, 'Não foi possível lançar a presença.')
    } catch {
      failure = 'Não foi possível conectar ao servidor.'
    }
    setSaveError(failure)
    setSaving(false)
    attendance.reload()
  }

  return (
    <Loaded resources={[attendance]}>{() => {
      const modules = attendance.data.modules.filter(module => module.parts.length > 0)
      const students = attendance.data.students
      const parts = modules.flatMap(module => module.parts.map(part => ({
        ...part,
        moduleName: module.name,
        editable: canMark && part.active && module.event_id === eventId
      })))

      return <>
        <h2>Frequência</h2>
        <p className="role-muted">{canMark ? 'Escolha a situação para lançar a presença.' : 'Somente consulta.'}</p>
        {saveError && <p role="alert" className="role-error">{saveError}</p>}
        {parts.length === 0 ? <p>Nenhuma aula de frequência neste evento.</p> : students.length === 0 ? <p>Nenhum participante confirmado ainda.</p> : (
          <div className="role-table-wrap"><table>
            <thead>
              <tr>
                <th rowSpan={2}>Nome</th>
                {modules.map(module => <th key={module.module_id} colSpan={module.parts.length}>{module.name}</th>)}
                <th rowSpan={2}>Frequência</th>
              </tr>
              <tr>{parts.map(part => <th key={part.part_id}>{part.label}{!part.active && ' (arquivada)'}</th>)}</tr>
            </thead>
            <tbody>{students.map(student => {
              const statuses = new Map(student.parts.map(item => [item.part_id, item.status]))
              return (
                <tr key={student.student_code}>
                  <td>{student.name}</td>
                  {parts.map(part => {
                    const status = statuses.get(part.part_id) || 'a_realizar'
                    return (
                      <td key={part.part_id}>
                        {part.editable ? (
                          <select
                            aria-label={`${student.name}: ${part.moduleName}, ${part.label}`}
                            value={status}
                            disabled={saving}
                            onChange={event => mark(student.student_code, part.part_id, event.target.value)}
                          >
                            {!MARK_LABELS[status] && <option value={status} disabled>{STATUS_LABELS[status] || status}</option>}
                            {Object.entries(MARK_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                          </select>
                        ) : STATUS_LABELS[status] || status}
                      </td>
                    )
                  })}
                  <td>{student.percent === null ? '—' : `${student.percent}%`}</td>
                </tr>
              )
            })}</tbody>
          </table></div>
        )}
      </>
    }}</Loaded>
  )
}

/** Situação de cada participante em cada curso que a pessoa acompanha no evento. */
function ProgressTab({ API_URL, eventId }) {
  const courses = useApiData(API_URL, `/views/events/${eventId}/courses`)
  const progress = useApiData(API_URL, `/views/events/${eventId}/progress`)

  return (
    <Loaded resources={[courses, progress]}>{() => <>
      <h2>Progresso</h2>
      {courses.data.length === 0 ? <p>Nenhum curso para acompanhar neste evento.</p> : progress.data.length === 0 ? <p>Nenhum participante confirmado ainda.</p> : (
        <div className="role-table-wrap"><table>
          <thead><tr><th>Nome</th>{courses.data.map(course => <th key={course.course_code}>{course.title}</th>)}</tr></thead>
          <tbody>{progress.data.map(student => {
            const byCode = new Map(student.courses.map(item => [item.course_code, item]))
            return (
              <tr key={student.student_code}>
                <td>{student.name}</td>
                {courses.data.map(course => {
                  const item = byCode.get(course.course_code)
                  return <td key={course.course_code}>{item ? `${PROGRESS_LABELS[item.status] || item.status} (${item.progress}%)` : '—'}</td>
                })}
              </tr>
            )
          })}</tbody>
        </table></div>
      )}
    </>}</Loaded>
  )
}

/** Cursos do professor no evento, com os comentários do curso escolhido. */
function CoursesTab({ API_URL, eventId, access }) {
  const courses = useApiData(API_URL, `/views/events/${eventId}/courses`)
  const [chosen, setChosen] = useState('')

  return (
    <Loaded resources={[courses]}>{() => {
      // A API pode listar o evento inteiro (quem também é empresa); comentar é só nos cursos dele.
      const taught = access.taughtCourses(eventId, courses.data)
      const code = taught.some(course => course.course_code === chosen) ? chosen : taught[0]?.course_code
      return <>
        <h2>Cursos com comentários</h2>
        {!code ? <p>Nenhum curso atribuído a você neste evento.</p> : <>
          <label className="role-field">Curso
            <select value={code} onChange={event => setChosen(event.target.value)}>
              {taught.map(course => <option key={course.course_code} value={course.course_code}>{course.title}</option>)}
            </select>
          </label>
          <CourseComments key={code} API_URL={API_URL} courseCode={code} />
        </>}
      </>
    }}</Loaded>
  )
}

/** Lista os eventos acompanhados e as abas do evento escolhido. */
function FollowedEvents({ API_URL, access }) {
  const events = useApiData(API_URL, '/views/events')
  const [chosenEvent, setChosenEvent] = useState('')
  const [chosenTab, setChosenTab] = useState('alunos')

  return (
    <Loaded resources={[events]}>{() => {
      // Quem também administra ou consulta recebe mais eventos da API; aqui só os do cargo.
      const followed = events.data.filter(event => access.coversEvent(event.event_id))
      const event = followed.find(item => String(item.event_id) === chosenEvent) || followed[0]
      if (!event) return <p className="role-card">Nenhum evento para acompanhar.</p>

      const tabs = access.tabs(event.event_id)
      const tab = tabs.includes(chosenTab) ? chosenTab : tabs[0]
      // A chave por evento descarta o que era do evento anterior.
      const props = { API_URL, eventId: event.event_id }

      return <>
        <div className="role-card role-event">
          {followed.length > 1 ? (
            <label className="role-field">Evento
              <select value={event.event_id} onChange={e => setChosenEvent(e.target.value)}>
                {followed.map(item => <option key={item.event_id} value={item.event_id}>{item.name}</option>)}
              </select>
            </label>
          ) : <strong>{event.name}</strong>}
          <span className="role-muted">{event.participant_count} {event.participant_count === 1 ? 'aluno' : 'alunos'}</span>
        </div>

        <nav className="role-tabs" aria-label="Seções do acompanhamento">
          {tabs.map(key => (
            <button key={key} type="button" className={`role-tab${tab === key ? ' active' : ''}`} aria-pressed={tab === key} onClick={() => setChosenTab(key)}>
              {TAB_LABELS[key]}
            </button>
          ))}
        </nav>

        <div className="role-card">
          {tab === 'alunos' && <StudentsTab key={event.event_id} {...props} />}
          {tab === 'frequencia' && <AttendanceTab key={event.event_id} {...props} canMark={event.can_mark_attendance} />}
          {tab === 'progresso' && <ProgressTab key={event.event_id} {...props} />}
          {tab === 'cursos' && <CoursesTab key={event.event_id} {...props} access={access} />}
        </div>
      </>
    }}</Loaded>
  )
}

/**
 * Página Acompanhamento. Os cargos são relidos em `GET /roles/me` na abertura, porque a sessão
 * guardada no login pode estar velha.
 *
 * @param {object} props
 * @param {string} props.API_URL base da API
 * @param {object} props.account `student` da sessão
 * @param {(fresh: object) => void} [props.onAccountChange] recebe os cargos atuais
 * @param {() => void} props.onBack volta ao dashboard
 */
function RolePage({ API_URL, account, onAccountChange, onBack }) {
  // null enquanto `GET /roles/me` não respondeu.
  const [serverAccount, setServerAccount] = useState(null)

  useEffect(() => {
    let cancelled = false
    async function loadAccount() {
      const fresh = await fetchPanelAccount({ fetchFn: (...args) => fetch(...args), apiUrl: API_URL })
      if (cancelled) return
      if (fresh) {
        onAccountChange?.(fresh)
        if (!followAccess(fresh).canOpen) {
          alert('Sua conta não tem mais acesso ao acompanhamento.')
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

  return (
    <div className="role-page">
      <main>
        <header className="role-header">
          <div>
            <h1>Acompanhamento</h1>
            <p>Alunos, frequência e progresso dos seus eventos.</p>
          </div>
          <button type="button" onClick={onBack}>← Voltar</button>
        </header>
        {serverAccount
          ? <FollowedEvents API_URL={API_URL} access={followAccess(serverAccount)} />
          : <p className="role-muted">Carregando...</p>}
      </main>
    </div>
  )
}

export default RolePage
