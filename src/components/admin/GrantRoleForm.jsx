// Cartão `Conceder um cargo` da aba `Acessos e perfis`, que grava em `POST /roles`. Não decide quem o
// vê (isso é do `access` de utils/roles.js) nem permissão: quem recusa é a API.
import { useState } from 'react'
import AdminButton from './AdminButton'
import AdminCard from './AdminCard'
import CourseChips from './CourseChips'
import { adminRequest } from './adminRequest.js'
import {
  EMPTY_GRANT, GRANT_ROLES, changeGrant, grantProblem, grantSubtitle, grantSuccess,
} from '../../utils/grantForm.js'
import { EVENT_ROLES, ROLE_LABELS, buildGrantRequest } from '../../utils/roles.js'

/**
 * Formulário de conceder cargo. A recusa mantém o que foi digitado; o sucesso limpa o formulário, se
 * nada mudou enquanto gravava, e avisa `onGranted`.
 * @param {object} props
 * @param {string} props.API_URL base da API
 * @param {Array<object>} props.events resposta de GET /events; só os ativos são oferecidos
 * @param {Array<object>} props.courses resposta de GET /courses; o professor vê os ativos do evento
 * @param {() => void} props.onGranted a lista de quem tem cargo mudou
 */
function GrantRoleForm({ API_URL, events, courses, onGranted }) {
  const [form, setForm] = useState(EMPTY_GRANT)
  // `{ ok, text }` do último envio; some quando o formulário muda.
  const [feedback, setFeedback] = useState(null)
  const [sending, setSending] = useState(false)

  const needsEvent = EVENT_ROLES.includes(form.role)
  const openEvents = events.filter(event => event.active !== false && !event.archived_at)
  const eventCourses = courses.filter(course => course.active && String(course.event_id) === String(form.event_id))

  const update = changes => {
    setForm(current => changeGrant(current, changes))
    setFeedback(null)
  }

  async function submit(event) {
    event.preventDefault()
    const problem = grantProblem(form)
    if (problem) {
      setFeedback({ ok: false, text: problem })
      return
    }
    setSending(true)
    setFeedback(null)
    const { data, failure } = await adminRequest(`${API_URL}/roles`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(buildGrantRequest(form)),
    })
    setSending(false)
    if (failure) {
      setFeedback({ ok: false, text: failure.message })
      return
    }
    setFeedback({ ok: true, text: grantSuccess(form.role, data.grant?.name || form.person.trim()) })
    // O que foi mudado enquanto gravava é de um próximo cargo: não se apaga.
    setForm(current => current === form ? EMPTY_GRANT : current)
    onGranted()
  }

  return (
    <AdminCard title="Conceder um cargo">
      <p className="adm-muted">{grantSubtitle(form.role)}</p>
      <form className="adm-grant" onSubmit={submit}>
        <label className="adm-field">Pessoa (e-mail ou código)
          <input className="adm-input" autoComplete="off" value={form.person} onChange={event => update({ person: event.target.value })} />
        </label>
        <label className="adm-field">Cargo
          <select className="adm-input" value={form.role} onChange={event => update({ role: event.target.value })}>
            {GRANT_ROLES.map(role => <option key={role} value={role}>{ROLE_LABELS[role]}</option>)}
          </select>
        </label>
        {needsEvent && (
          <label className="adm-field">Evento
            <select className="adm-input" value={form.event_id} onChange={event => update({ event_id: event.target.value })}>
              <option value="">Selecione o evento</option>
              {openEvents.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </label>
        )}
        {form.role === 'professor' && <>
          <label className="adm-grant-check adm-grant-full">
            <input type="checkbox" checked={form.can_mark_attendance} onChange={event => update({ can_mark_attendance: event.target.checked })} />
            Liberar para lançar frequência (desligado por padrão)
          </label>
          <div className="adm-grant-full">
            {/* A chave apaga o texto da busca junto com os balões quando o evento muda. */}
            <CourseChips
              key={form.event_id}
              label="Cursos que ele acompanha e comenta"
              courses={eventCourses}
              selected={form.course_codes}
              onChange={codes => update({ course_codes: codes })}
              disabled={!form.event_id}
            />
            {!form.event_id && <p className="adm-muted">Escolha o evento para ver os cursos.</p>}
            {form.event_id && eventCourses.length === 0 && <p className="adm-muted">Este evento não tem curso.</p>}
          </div>
        </>}
        <div className="adm-grant-full">
          <AdminButton type="submit" variant="accent" disabled={sending}>{sending ? 'Concedendo…' : 'Conceder cargo'}</AdminButton>
          {feedback && (
            <p role={feedback.ok ? 'status' : 'alert'} className={feedback.ok ? 'adm-grant-ok' : 'adm-rule-error adm-grant-error'}>{feedback.text}</p>
          )}
        </div>
      </form>
    </AdminCard>
  )
}

export default GrantRoleForm
