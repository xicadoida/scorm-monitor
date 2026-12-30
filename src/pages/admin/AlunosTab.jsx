// Aba Alunos do painel: lista com filtro por evento, ficha do aluno (com o pop-up de zerar
// progresso) e janela `Novo aluno`. Não chama as rotas de escrita nem decide permissão: recebe as
// ações de AdminPage e o `access` de utils/roles.js.
import { useCallback, useEffect, useState } from 'react'
import AdminBadge from '../../components/admin/AdminBadge'
import AdminButton from '../../components/admin/AdminButton'
import AdminCard from '../../components/admin/AdminCard'
import AdminPick from '../../components/admin/AdminPick'
import AdminStat from '../../components/admin/AdminStat'
import AdminTable from '../../components/admin/AdminTable'
import AdminWindow from '../../components/admin/AdminWindow'
import { adminRequest } from '../../components/admin/adminRequest.js'
import LoadFailure from '../../components/admin/LoadFailure'
import { describeFailure } from '../../utils/serverErrors.js'
import NewStudentWindow from './NewStudentWindow'
import { hasConfirmedEvent, studentEventAssociations } from '../../utils/accessSupport'
import { viewOnlyParticipants } from '../../utils/roles'

const PERSON_TYPES = { pf: 'Pessoa física', pj: 'Pessoa jurídica' }
const personType = student => PERSON_TYPES[student.person_type] || 'Não informado'

const COURSE_STATUS = {
  completed: { tone: 'ok', label: 'Concluído' },
  in_progress: { tone: 'warn', label: 'Em andamento' },
  not_started: { tone: 'neutral', label: 'Não iniciado' },
}

/** Selo de um evento do aluno; convite sem acesso confirmado fica marcado. */
function EventBadge({ student, event }) {
  const confirmed = hasConfirmedEvent(student, event.id)
  return (
    <AdminBadge tone={confirmed ? 'ok' : 'warn'}>
      {event.name}{!confirmed && ' (convite)'}
    </AdminBadge>
  )
}

/** Tabela da lista. `onOpen` ausente (participantes só de consulta) deixa só código e nome. */
function StudentTable({ students, personalData, onOpen }) {
  if (students.length === 0) return <p className="adm-muted">Nenhum aluno nesta lista.</p>
  return (
    <AdminTable>
      <thead>
        <tr>
          <th>Código</th>
          <th>Nome</th>
          {onOpen && <th>Eventos</th>}
          {onOpen && personalData && <><th>E-mail</th><th>Tipo</th></>}
          {onOpen && <th aria-label="Ficha" />}
        </tr>
      </thead>
      <tbody>
        {students.map(student => (
          <tr key={student.id} className={onOpen ? 'adm-row-open' : undefined} onClick={onOpen && (() => onOpen(student))}>
            <td className="adm-muted">{student.student_code}</td>
            <td>{student.name}</td>
            {onOpen && (
              <td>
                <span className="adm-badges">
                  {studentEventAssociations(student).map(event => <EventBadge key={event.id} student={student} event={event} />)}
                </span>
                {!studentEventAssociations(student).length && <span className="adm-muted">Sem evento</span>}
              </td>
            )}
            {onOpen && personalData && <><td>{student.email}</td><td>{personType(student)}</td></>}
            {onOpen && (
              <td>
                <button type="button" className="adm-link" aria-label={`Abrir ficha de ${student.name}`}
                  onClick={event => { event.stopPropagation(); onOpen(student) }}>
                  Abrir ficha
                </button>
              </td>
            )}
          </tr>
        ))}
      </tbody>
    </AdminTable>
  )
}

/**
 * Lê os cursos do aluno. Fica na ficha, e não no bloco que os mostra, para a lista não se perder
 * enquanto o pop-up de zerar toma o lugar dela.
 *
 * @param {boolean} enabled sem isso não pede nada (cargo que a API recusa)
 * @returns {{courses: ?object[], failure: ?object, reload: () => void}}
 */
function useJourney(studentCode, loadJourney, enabled) {
  const [journey, setJourney] = useState({ courses: null, failure: null })
  const [version, setVersion] = useState(0)

  useEffect(() => {
    if (!enabled) return undefined
    let cancelled = false
    loadJourney(studentCode).then(result => {
      if (!cancelled) setJourney(result)
    })
    return () => { cancelled = true }
  }, [studentCode, loadJourney, enabled, version])

  const reload = useCallback(() => setVersion(value => value + 1), [])
  return { ...journey, reload }
}

/**
 * Cursos matriculados e concluídos (`GET /students/{code}/journey`). A API só responde a mestre e
 * delegado; quem usa não monta este bloco para os outros cargos. Sem `onReset`, nenhum curso tem o
 * botão de zerar.
 */
function StudentCourses({ journey, onReset }) {
  const { courses, failure, reload } = journey
  const done = courses?.filter(course => course.status === 'completed').length

  return (
    <>
      <div className="adm-stats">
        <AdminStat value={courses?.length ?? '—'} label={courses?.length === 1 ? 'curso matriculado' : 'cursos matriculados'} />
        <AdminStat value={done ?? '—'} label={done === 1 ? 'concluído' : 'concluídos'} />
      </div>
      <AdminCard title="Cursos do aluno">
        {failure && <LoadFailure failure={failure} onRetry={reload} />}
        {!courses && !failure && <p className="adm-muted">Carregando...</p>}
        {courses?.length === 0 && <p className="adm-muted">Nenhum curso matriculado ainda.</p>}
        {courses?.length > 0 && (
          <ul className="adm-att">
            {courses.map(course => {
              const status = COURSE_STATUS[course.status] || COURSE_STATUS.not_started
              return (
                <li key={course.course_code} className="adm-att-row">
                  <span>{course.title}</span>
                  {typeof course.progress === 'number' && <b className="adm-course-progress">{course.progress}%</b>}
                  <AdminBadge tone={status.tone}>{status.label}</AdminBadge>
                  {onReset && (course.status === 'in_progress' || course.status === 'completed') && (
                    <AdminButton variant="secondary" className="adm-btn--reset" aria-label={`Zerar progresso de ${course.title}`}
                      onClick={() => onReset(course)}>Zerar progresso</AdminButton>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </AdminCard>
    </>
  )
}

/**
 * Pop-up que confirma zerar o progresso de um curso. Enquanto o pedido está no ar, não fecha.
 *
 * @param {object} props
 * @param {object} props.student
 * @param {object} props.course item de `GET /students/{code}/journey`
 * @param {() => Promise<string>} props.onConfirm zera; devolve o texto da recusa, ou '' se deu certo
 * @param {() => void} props.onClose volta à ficha (cancelamento ou sucesso)
 */
function ResetProgressWindow({ student, course, onConfirm, onClose }) {
  const [sending, setSending] = useState(false)
  const [message, setMessage] = useState('')

  async function submit() {
    setSending(true)
    setMessage('')
    const refusal = await onConfirm()
    if (!refusal) return onClose()
    setMessage(refusal)
    setSending(false)
  }

  return (
    <AdminWindow
      narrow
      title="Zerar progresso"
      // Fechar no meio do pedido daria a entender que ele foi cancelado.
      onClose={() => { if (!sending) onClose() }}
      footer={<>
        <AdminButton variant="secondary" className="adm-btn--reset" disabled={sending} onClick={onClose}>Cancelar</AdminButton>
        <AdminButton variant="accent" className="adm-btn--reset" disabled={sending} onClick={submit}>Zerar progresso</AdminButton>
      </>}
    >
      <div className="adm-reset">
        <p>Zerar o progresso de <b>{student.name}</b> no curso <b>{course.title}</b>?</p>
        <p>Neste curso, somem:</p>
        <ul>
          <li>a conclusão e a nota;</li>
          <li>o ponto de retomada;</li>
          <li>o tempo de estudo;</li>
          <li>a atividade substitutiva na frequência.</li>
        </ul>
        <p>A matrícula continua.</p>
        {message && <p role="alert" className="adm-warning">{message}</p>}
      </div>
    </AdminWindow>
  )
}

/**
 * Ficha do aluno em janela. Cada ação só aparece para quem pode; com `readOnly`, aparece desligada.
 * Nome, senha e exclusão abrem na própria janela; zerar progresso troca a ficha pelo pop-up de
 * confirmação (não há janela sobre janela).
 */
function StudentWindow({ student, access, events, courses, actions, loadJourney, onClose }) {
  const { personalData, accountActions } = access.shows
  const locked = access.readOnly
  const [panel, setPanel] = useState(null) // 'name' | 'password' | 'delete'
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [typed, setTyped] = useState('')
  const [resetting, setResetting] = useState(null) // curso do pop-up de zerar

  const linked = studentEventAssociations(student)
  const canSeeCourses = access.shows.platformContent && !locked
  const journey = useJourney(student.student_code, loadJourney, canSeeCourses)

  // A API só mexe em convite de evento ativo; fora disso o vínculo fica sem botão de remover.
  const canChangeLink = linkedEvent => {
    const current = events.find(event => String(event.id) === String(linkedEvent.id))
    return personalData && !locked && access.coversEvent(linkedEvent.id) &&
      Boolean(current) && current.active !== false && !current.archived_at
  }

  const courseOptions = courses
    .filter(course => course.active && access.coversEvent(course.event_id))
    .map(course => ({ value: course.course_code, label: course.title }))
    .sort((a, b) => a.label.localeCompare(b.label, 'pt-BR'))
  const eventOptions = events
    .filter(event => canChangeLink(event) && !linked.some(item => String(item.id) === String(event.id)))
    .map(event => ({ value: event.id, label: event.name }))

  function openPanel(next) {
    setPanel(next)
    setName(student.name)
    setPassword('')
    setConfirmation('')
    setTyped('')
  }

  async function saveName(event) {
    event.preventDefault()
    if (!name.trim()) return
    if (await actions.rename(student, name.trim())) openPanel(null)
  }

  async function savePassword(event) {
    event.preventDefault()
    if (await actions.resetPassword(student, password, confirmation)) openPanel(null)
  }

  async function confirmDelete(event) {
    event.preventDefault()
    if (typed !== 'EXCLUIR') return
    if (await actions.remove(student)) onClose()
  }

  async function enroll(courseCode) {
    if (await actions.enroll(student.student_code, courseCode)) journey.reload()
  }

  async function resetProgress() {
    const refusal = await actions.resetProgress(student, resetting.course_code)
    if (!refusal) journey.reload()
    return refusal
  }

  // As `key` fazem cada janela montar do zero, com o foco e o Esc dela.
  if (resetting) {
    return <ResetProgressWindow key="reset" student={student} course={resetting} onConfirm={resetProgress} onClose={() => setResetting(null)} />
  }

  return (
    <AdminWindow
      key="ficha"
      narrow
      title={student.name}
      onClose={onClose}
      footer={<>
        {accountActions && (
          <AdminButton variant="secondary" className="adm-btn--left" disabled={locked} onClick={() => openPanel('delete')}>Excluir aluno</AdminButton>
        )}
        {accountActions && <AdminButton variant="secondary" disabled={locked} onClick={() => openPanel('password')}>Redefinir senha</AdminButton>}
        <AdminButton variant="secondary" onClick={onClose}>Fechar</AdminButton>
      </>}
    >
      <div className="adm-ficha-head">
        <p className="adm-muted">
          {student.student_code}
          {personalData && ` · ${student.email} · ${personType(student)}`}
        </p>
        {accountActions && <AdminButton variant="secondary" disabled={locked} onClick={() => openPanel('name')}>Editar nome</AdminButton>}
      </div>

      {panel === 'name' && (
        <form className="adm-box" onSubmit={saveName}>
          <label className="adm-field">Nome do aluno
            <input className="adm-input" autoFocus value={name} onChange={event => setName(event.target.value)} />
          </label>
          <div className="adm-box-actions">
            <AdminButton variant="secondary" onClick={() => openPanel(null)}>Cancelar</AdminButton>
            <AdminButton variant="accent" type="submit">Salvar nome</AdminButton>
          </div>
        </form>
      )}

      {canSeeCourses
        ? <StudentCourses journey={journey} onReset={accountActions && !locked ? setResetting : undefined} />
        : <p className="adm-muted">A lista de cursos do aluno só aparece para o administrador mestre ou delegado.</p>}

      <div className="adm-columns">
        <AdminPick label="Matricular em curso" placeholder="Pesquisar curso para matricular" options={courseOptions} onPick={enroll} disabled={locked} />
        <div>
          {eventOptions.length > 0
            ? <AdminPick label="Eventos vinculados" placeholder="Pesquisar evento para vincular" options={eventOptions}
                onPick={eventId => actions.linkEvent(student.email, eventId)} />
            : <p className="adm-label">Eventos vinculados</p>}
          <div className="adm-badges">
            {linked.length === 0 && <span className="adm-muted">Sem evento</span>}
            {linked.map(event => (
              <span key={event.id} className="adm-linked">
                <EventBadge student={student} event={event} />
                {canChangeLink(event) && (
                  <button type="button" className="adm-unlink" aria-label={`Remover ${event.name}`} title="Remover evento"
                    onClick={() => actions.unlinkEvent(student, event)}>×</button>
                )}
              </span>
            ))}
          </div>
        </div>
      </div>

      {panel === 'password' && (
        <form className="adm-box" onSubmit={savePassword}>
          <label className="adm-field">Nova senha (mínimo 6 caracteres)
            <input className="adm-input" type="password" autoFocus autoComplete="new-password" required minLength="6" value={password} onChange={event => setPassword(event.target.value)} />
          </label>
          <label className="adm-field">Confirmar nova senha
            <input className="adm-input" type="password" autoComplete="new-password" required minLength="6" value={confirmation} onChange={event => setConfirmation(event.target.value)} />
          </label>
          <div className="adm-box-actions">
            <AdminButton variant="secondary" onClick={() => openPanel(null)}>Cancelar</AdminButton>
            <AdminButton variant="accent" type="submit">Salvar nova senha</AdminButton>
          </div>
        </form>
      )}

      {panel === 'delete' && (
        <form className="adm-box adm-box--danger" onSubmit={confirmDelete}>
          <p>Excluir <b>{student.name}</b> remove o acesso a todos os cursos e não pode ser desfeito.</p>
          <label className="adm-field">Digite EXCLUIR para confirmar
            <input className="adm-input" autoFocus autoComplete="off" value={typed} onChange={event => setTyped(event.target.value)} />
          </label>
          <div className="adm-box-actions">
            <AdminButton variant="secondary" onClick={() => openPanel(null)}>Cancelar</AdminButton>
            <AdminButton variant="accent" type="submit" disabled={typed !== 'EXCLUIR'}>Confirmar exclusão</AdminButton>
          </div>
        </form>
      )}
    </AdminWindow>
  )
}

/**
 * @param {object} props
 * @param {string} props.API_URL base da API
 * @param {ReturnType<import('../../utils/roles').panelAccess>} props.access
 * @param {object[]} props.students contas da lista administrativa (sem e-mail para quem não vê dado pessoal)
 * @param {object[]} props.participants alunos dos eventos só consultados
 * @param {object[]} props.events resposta de GET /events
 * @param {object[]} props.courses resposta de GET /courses
 * @param {boolean} props.creating a janela `Novo aluno` está aberta
 * @param {(open: boolean) => void} props.onCreatingChange
 * @param {object} props.actions escritas de AdminPage; cada uma devolve true quando a API aceitou:
 *   `create(student, eventIds)`, `rename(student, name)`, `resetPassword(student, password, confirmation)`,
 *   `remove(student)`, `enroll(studentCode, courseCode)`, `linkEvent(email, eventId)`,
 *   `unlinkEvent(student, event)`. `resetProgress(student, courseCode)` devolve o texto da recusa,
 *   mostrado no pop-up, ou ''
 */
function AlunosTab({ API_URL, access, students, participants, events, courses, creating, onCreatingChange, actions }) {
  const { personalData, accountActions, platformContent } = access.shows
  // 'all', 'none' (sem evento) ou o id de um evento.
  const [filter, setFilter] = useState('all')
  const [openCode, setOpenCode] = useState(null)

  // `{ courses, failure }`, um dos dois null.
  const loadJourney = useCallback(async code => {
    const { data, failure } = await adminRequest(`${API_URL}/students/${encodeURIComponent(code)}/journey`)
    if (!failure && Array.isArray(data.courses)) return { courses: data.courses, failure: null }
    return { courses: null, failure: failure ?? describeFailure({ status: 200 }) }
  }, [API_URL])

  const filters = [
    { key: 'all', label: 'Todos', list: students },
    platformContent && {
      key: 'none',
      label: personalData ? 'Plataforma padrão' : 'Sem participação em evento',
      list: students.filter(student => !studentEventAssociations(student).length),
    },
    ...events.map(event => {
      const viewOnly = viewOnlyParticipants(access, event.id, participants)
      return {
        key: String(event.id),
        label: event.name,
        viewOnly: Boolean(viewOnly),
        event,
        list: viewOnly || students.filter(student => studentEventAssociations(student).some(item => String(item.id) === String(event.id))),
      }
    }),
  ].filter(Boolean)
  const current = filters.find(item => item.key === filter) || filters[0]
  const confirmed = current.event && !current.viewOnly
    ? current.list.filter(student => hasConfirmedEvent(student, current.event.id)).length
    : 0
  // Some com o aluno: quem perde o último evento sai do alcance do administrador de evento.
  const openStudent = students.find(student => student.student_code === openCode)
  const openEvents = events.filter(event => event.active !== false && !event.archived_at && access.coversEvent(event.id))

  return (
    <>
      <div className="adm-chips" role="group" aria-label="Filtrar por evento">
        {filters.map(item => (
          <button key={item.key} type="button" className="adm-chip" aria-pressed={item === current} onClick={() => setFilter(item.key)}>
            {item.label} <span>{item.list.length}</span>
          </button>
        ))}
        {accountActions && (
          <AdminButton className="adm-chips-action" disabled={access.readOnly} onClick={() => onCreatingChange(true)}>+ Novo aluno</AdminButton>
        )}
      </div>

      <AdminCard>
        {current.event && (
          <p className="adm-muted">
            {current.viewOnly || !personalData
              ? `${current.list.length} participantes`
              : `${current.list.length} cadastrados; ${confirmed} com acesso confirmado`}
          </p>
        )}
        <StudentTable
          students={current.list}
          personalData={personalData}
          onOpen={current.viewOnly ? undefined : student => setOpenCode(student.student_code)}
        />
        <p className="adm-muted">
          Contagem por conta {personalData ? 'cadastrada, incluindo convites ainda sem acesso confirmado' : 'ativa'}. Uma
          pessoa pode aparecer em mais de um evento; o total geral conta cada conta uma vez.
        </p>
      </AdminCard>

      {openStudent && (
        <StudentWindow
          key={openStudent.student_code}
          student={openStudent}
          access={access}
          events={events}
          courses={courses}
          actions={actions}
          loadJourney={loadJourney}
          onClose={() => setOpenCode(null)}
        />
      )}
      {creating && accountActions && !access.readOnly && (
        <NewStudentWindow students={students} events={openEvents} onCreate={actions.create} onClose={() => onCreatingChange(false)} />
      )}
    </>
  )
}

export default AlunosTab
