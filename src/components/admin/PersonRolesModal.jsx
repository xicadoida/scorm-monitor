// Pop-up de uma pessoa do cartão `Pessoas e cargos`: muda, revoga e dá cargos; do mestre, só mostra.
// Não fala com a API: quem usa entrega o `write`, que grava e recarrega a lista.
import { useEffect, useRef, useState } from 'react'
import AdminButton from './AdminButton'
import AdminWindow from './AdminWindow'
import CourseChips from './CourseChips'
import { EMPTY_GRANT, GRANT_ROLES, changeGrant, grantProblem, grantSuccess } from '../../utils/grantForm.js'
import { changeDraft, changeMessage, draftFromGrant, grantLabel, patchBody } from '../../utils/roleGroups.js'
import { EVENT_ROLES, ROLE_LABELS, buildGrantRequest } from '../../utils/roles.js'

/**
 * Faixa que pede a confirmação antes de revogar. Abre com o foco em `Cancelar`.
 * @param {object} props
 * @param {object} props.grant concessão a revogar
 * @param {string} props.name nome da pessoa
 * @param {boolean} props.busy há uma gravação em curso
 * @param {() => void} props.onCancel
 * @param {() => void} props.onConfirm
 */
export function RevokeConfirm({ grant, name, busy, onCancel, onConfirm }) {
  return (
    <div className="adm-revoke" role="alertdialog" aria-label={`Confirmar a revogação de ${grantLabel(grant)}`}>
      <p>Revogar <b>{grantLabel(grant)}</b> de <b>{name}</b>? A pessoa continua aluna; conta e histórico não mudam.</p>
      <div className="adm-revoke-actions">
        <AdminButton autoFocus variant="secondary" onClick={onCancel}>Cancelar</AdminButton>
        <AdminButton variant="accent" disabled={busy} onClick={onConfirm}>Revogar</AdminButton>
      </div>
    </div>
  )
}

/**
 * Resultado de uma gravação. Recebe o foco ao aparecer, porque o botão que a pediu pode ter sumido.
 * @param {object} props
 * @param {{ok: boolean, text: string}} props.feedback
 */
export function RoleFeedback({ feedback }) {
  const ref = useRef(null)
  useEffect(() => { ref.current.focus() }, [feedback])

  return (
    <p ref={ref} tabIndex={-1} role={feedback.ok ? 'status' : 'alert'}
      className={feedback.ok ? 'adm-grant-ok' : 'adm-rule-error adm-grant-error'}>
      {feedback.text}
    </p>
  )
}

/** Cargo, evento e opções de professor, usados ao mudar um cargo e ao dar outro. */
function RoleFields({ roleLabel, draft, currentGrant, events, courses, onChange }) {
  const options = events.filter(event => event.active !== false && !event.archived_at)
    .map(({ id, name }) => ({ id, name }))
  // O evento gravado continua na lista mesmo arquivado, para o seletor mostrar onde o cargo está.
  if (currentGrant?.event_id && !options.some(event => event.id === currentGrant.event_id)) {
    options.push({ id: currentGrant.event_id, name: currentGrant.event_name })
  }
  const eventCourses = courses.filter(course => String(course.event_id) === draft.event_id
    && (course.active || draft.course_codes.includes(course.course_code)))

  return (
    <div className="adm-grant">
      <label className="adm-field">{roleLabel}
        <select className="adm-input" value={draft.role} onChange={event => onChange({ role: event.target.value })}>
          {GRANT_ROLES.map(role => <option key={role} value={role}>{ROLE_LABELS[role]}</option>)}
        </select>
      </label>
      {EVENT_ROLES.includes(draft.role) && (
        <label className="adm-field">Evento
          <select className="adm-input" value={draft.event_id} onChange={event => onChange({ event_id: event.target.value })}>
            <option value="">Selecione o evento</option>
            {options.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </label>
      )}
      {draft.role === 'professor' && <>
        <label className="adm-grant-check adm-grant-full">
          <input type="checkbox" checked={draft.can_mark_attendance} onChange={event => onChange({ can_mark_attendance: event.target.checked })} />
          Liberado para lançar frequência
        </label>
        <div className="adm-grant-full">
          {/* A chave apaga o texto da busca junto com os balões quando o evento muda. */}
          <CourseChips
            key={draft.event_id}
            label="Cursos que ele acompanha e comenta"
            courses={eventCourses}
            selected={draft.course_codes}
            onChange={codes => onChange({ course_codes: codes })}
            disabled={!draft.event_id}
          />
          {!draft.event_id && <p className="adm-muted">Escolha o evento para ver os cursos.</p>}
          {draft.event_id && eventCourses.length === 0 && <p className="adm-muted">Este evento não tem curso.</p>}
        </div>
      </>}
    </div>
  )
}

/** Quadro de um cargo que a pessoa já tem. */
function RoleBox({ grant, name, events, courses, busy, feedback, confirming, onAskRevoke, onCancelRevoke, onRevoke, onSave }) {
  const [draft, setDraft] = useState(() => draftFromGrant(grant))
  const revoke = useRef(null)
  const changed = Object.keys(patchBody(grant, draft)).length > 0

  return (
    <section className="adm-role-box" aria-label={grantLabel(grant)}>
      <div className="adm-role-box-head">
        <span className={grant.role === 'professor' ? 'adm-role-tag adm-role-tag--teacher' : 'adm-role-tag'}>{grantLabel(grant)}</span>
        <AdminButton ref={revoke} variant="secondary" disabled={busy} onClick={onAskRevoke}>Revogar</AdminButton>
      </div>
      {confirming && (
        <RevokeConfirm grant={grant} name={name} busy={busy} onConfirm={onRevoke}
          onCancel={() => { revoke.current.focus(); onCancelRevoke() }} />
      )}
      <form onSubmit={event => { event.preventDefault(); onSave(draft) }}>
        <RoleFields roleLabel="Mudar para" draft={draft} currentGrant={grant} events={events} courses={courses}
          onChange={changes => setDraft(current => changeDraft(grant, current, changes))} />
        <AdminButton type="submit" disabled={busy || !changed}>Salvar mudança</AdminButton>
      </form>
      {feedback && <RoleFeedback feedback={feedback} />}
    </section>
  )
}

/** Formulário `Dar outro cargo`. `onAdd` diz se a concessão foi aceita, para limpar os campos. */
function AddRole({ studentCode, events, courses, busy, feedback, onAdd }) {
  const empty = { ...EMPTY_GRANT, person: studentCode }
  const [form, setForm] = useState(empty)

  async function submit(event) {
    event.preventDefault()
    if (await onAdd(form)) setForm(empty)
  }

  return (
    <form className="adm-role-box" onSubmit={submit}>
      <RoleFields roleLabel="Cargo" draft={form} events={events} courses={courses}
        onChange={changes => setForm(current => changeGrant(current, changes))} />
      <AdminButton type="submit" variant="accent" disabled={busy}>Adicionar cargo</AdminButton>
      {feedback && <RoleFeedback feedback={feedback} />}
    </form>
  )
}

/**
 * Janela da pessoa; fecha por Esc, pelo X, pelo `Fechar` ou pelo clique fora. Só existe enquanto
 * montada.
 * @param {object} props
 * @param {ReturnType<import('../../utils/roleGroups.js').groupByPerson>[number]} props.person
 * @param {Array<object>} props.events resposta de GET /events
 * @param {Array<object>} props.courses resposta de GET /courses
 * @param {boolean} props.busy há uma gravação em curso
 * @param {(method: string, path: string, body: ?object, fallback: string) =>
 *   Promise<{data: object}|{message: string}>} props.write grava na API e, aceito, recarrega a lista
 * @param {() => void} props.onClose
 */
function PersonRolesModal({ person, events, courses, busy, write, onClose }) {
  // `{ where, ok, text }` do último envio: `where` é o id do quadro, `list` ou `add`.
  const [feedback, setFeedback] = useState(null)
  const [confirming, setConfirming] = useState(null)
  const { name, email, grants, master, student_code } = person
  const feedbackAt = where => (feedback?.where === where ? feedback : null)

  async function send(where, method, path, body, fallback) {
    setFeedback(null)
    const result = await write(method, path, body, fallback)
    if (result.message) setFeedback({ where, ok: false, text: result.message })
    return result
  }

  async function save(grant, draft) {
    const problem = grantProblem(draft)
    if (problem) {
      setFeedback({ where: grant.id, ok: false, text: problem })
      return
    }
    const { data } = await send(grant.id, 'PATCH', `/roles/${grant.id}`, patchBody(grant, draft), 'Não foi possível salvar o cargo.')
    // Cargo ou evento novo é outra concessão: a mensagem vai para o quadro dela.
    if (data) setFeedback({ where: data.grant.id, ok: true, text: changeMessage(grant, data.grant) })
  }

  async function revoke(grant) {
    const { data } = await send(grant.id, 'DELETE', `/roles/${grant.id}`, undefined, 'Não foi possível revogar o cargo.')
    setConfirming(null)
    if (data) setFeedback({ where: 'list', ok: true, text: data.message || 'Cargo revogado.' })
  }

  async function add(form) {
    const problem = grantProblem(form)
    if (problem) {
      setFeedback({ where: 'add', ok: false, text: problem })
      return false
    }
    // Aqui a pessoa é sempre o código, mesmo com `@`, que `buildGrantRequest` leria como e-mail.
    const body = { ...buildGrantRequest(form), email: undefined, student_code }
    const { data } = await send('add', 'POST', '/roles', body, 'Não foi possível conceder o cargo.')
    if (!data) return false
    setFeedback({ where: 'add', ok: true, text: grantSuccess(form.role, name) })
    return true
  }

  return (
    <div className="adm-person-window">
      <AdminWindow narrow title={name} onClose={onClose}
        footer={<AdminButton variant="secondary" onClick={onClose}>Fechar</AdminButton>}>
        <p className="adm-muted">{email || student_code}</p>
        {master ? (
          <p className="adm-role-note">Administrador mestre: fixo, vem da configuração do servidor. Não dá para mudar nem revogar aqui.</p>
        ) : <>
          <h3 className="adm-role-heading">Cargos de {name.trim().split(/\s+/)[0]}</h3>
          {feedbackAt('list') && <RoleFeedback feedback={feedbackAt('list')} />}
          {grants.length === 0 && <p className="adm-muted">Nenhum cargo: só aluno.</p>}
          {grants.map(grant => (
            <RoleBox key={grant.id} grant={grant} name={name} events={events} courses={courses} busy={busy}
              feedback={feedbackAt(grant.id)} confirming={confirming === grant.id}
              onAskRevoke={() => setConfirming(grant.id)} onCancelRevoke={() => setConfirming(null)}
              onRevoke={() => revoke(grant)} onSave={draft => save(grant, draft)} />
          ))}
          <h3 className="adm-role-heading">Dar outro cargo</h3>
          <AddRole studentCode={student_code} events={events} courses={courses} busy={busy} feedback={feedbackAt('add')} onAdd={add} />
        </>}
      </AdminWindow>
    </div>
  )
}

export default PersonRolesModal
