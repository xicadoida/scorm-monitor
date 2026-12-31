// Ficha de um evento em janela: números, convites, participantes, atividades substitutivas,
// `Visualizar ambiente`, arquivar e a passagem para `Editar evento`. Lê convites e atividades; as
// escritas saem por `actions` e a permissão vem do `access` de utils/roles.js.
import { useEffect, useRef, useState } from 'react'
import AdminBadge from './AdminBadge'
import AdminButton from './AdminButton'
import AdminCard from './AdminCard'
import AdminStat from './AdminStat'
import AdminTable from './AdminTable'
import AdminWindow from './AdminWindow'
import { adminRequest } from './adminRequest.js'
import LoadFailure from './LoadFailure'
import { describeFailure } from '../../utils/serverErrors.js'
import PencilIcon from './PencilIcon'
import EventFormWindow from './EventFormWindow'
import { formatHours, isClosedEvent, parseEmails, viewEventBlockReason } from './eventRules.js'

/**
 * Selo do evento que não aceita mais alterações; nada para o evento em uso.
 * @param {{event: object}} props item de GET /events
 */
export function ClosedBadge({ event }) {
  if (!isClosedEvent(event)) return null
  return <AdminBadge tone="warn">{event.archived_at ? 'Arquivado' : 'Inativo'}</AdminBadge>
}

/**
 * Convites (`GET /events/{id}/emails`) e atividades substitutivas
 * (`GET /attendance/event-progress`). Cada lista é `undefined` enquanto carrega e null se falhar, com
 * o motivo em `emailsFailure` e `progressFailure`.
 */
function useEventData(API_URL, eventId, enabled) {
  const [data, setData] = useState({ emails: undefined, progress: undefined })
  // Muda para ler os convites de novo depois de convidar.
  const [emailsVersion, setEmailsVersion] = useState(0)
  const [progressVersion, setProgressVersion] = useState(0)

  useEffect(() => {
    if (!enabled) return undefined
    let cancelled = false
    adminRequest(`${API_URL}/events/${eventId}/emails`).then(({ data: list, failure }) => {
      if (cancelled) return
      const emails = Array.isArray(list) ? list : null
      const emailsFailure = emails ? null : failure ?? describeFailure({ status: 200 })
      setData(current => ({ ...current, emails, emailsFailure }))
    })
    return () => { cancelled = true }
  }, [API_URL, eventId, enabled, emailsVersion])

  useEffect(() => {
    if (!enabled) return undefined
    let cancelled = false
    adminRequest(`${API_URL}/attendance/event-progress?event_id=${eventId}`).then(({ data: result, failure }) => {
      if (cancelled) return
      const progress = result ? result.rows || [] : null
      setData(current => ({ ...current, progress, progressFailure: failure }))
    })
    return () => { cancelled = true }
  }, [API_URL, eventId, enabled, progressVersion])

  return {
    ...data,
    reloadEmails: () => setEmailsVersion(value => value + 1),
    reloadProgress: () => setProgressVersion(value => value + 1),
    dropEmail: email => setData(current => ({ ...current, emails: current.emails.filter(item => item.email !== email) })),
  }
}

/**
 * @param {object} props
 * @param {string} props.API_URL base da API
 * @param {ReturnType<import('../../utils/roles').panelAccess>} props.access
 * @param {object} props.event item de GET /events
 * @param {Array<{student_code: string, name: string, email?: string}>} props.people participantes
 *   confirmados
 * @param {number} props.courseCount cursos ativos do evento
 * @param {{lessons: number, hours: number}} props.workload aulas do evento e a soma das horas
 * @param {string[]} [props.codes] códigos dos outros eventos, para a sugestão de `EventFormWindow`
 * @param {object} props.actions as de `EventFormWindow` e mais `invite(eventId, emails)`,
 *   `removeInvite(eventId, email)` e `archive(event)`, que devolvem true quando a API aceitou, e
 *   `view(event)`, que abre o ambiente e rejeita com Error de mensagem curta
 * @param {() => void} props.onClose
 */
function EventWindow({ API_URL, access, event, people, courseCount, workload, codes, actions, onClose }) {
  const covered = access.coversEvent(event.id)
  // Convites e atividades a API só entrega a quem administra o evento.
  const canManage = covered && !access.readOnly
  const closed = isClosedEvent(event)
  const viewReason = access.shows.environments ? viewEventBlockReason(event) : ''
  const data = useEventData(API_URL, event.id, canManage)
  const [editing, setEditing] = useState(false)
  const [emailsInput, setEmailsInput] = useState('')
  const [archiving, setArchiving] = useState(false)
  const [typed, setTyped] = useState('')
  const [viewing, setViewing] = useState(false)
  const [viewError, setViewError] = useState('')
  const pencil = useRef(null)
  const edited = useRef(false)

  // Depois de editar, o foco volta ao lápis (roda depois do efeito da janela, que foca o X).
  useEffect(() => {
    if (editing) edited.current = true
    else if (edited.current) pencil.current?.focus()
  }, [editing])

  async function invite(submit) {
    submit.preventDefault()
    const emails = parseEmails(emailsInput)
    if (emails.length === 0 || !await actions.invite(event.id, emails)) return
    setEmailsInput('')
    data.reloadEmails()
  }

  async function removeInvite(email) {
    if (await actions.removeInvite(event.id, email)) data.dropEmail(email)
  }

  async function archive(submit) {
    submit.preventDefault()
    if (typed !== 'EXCLUIR') return
    if (await actions.archive(event)) onClose()
  }

  async function view() {
    setViewError('')
    setViewing(true)
    try {
      await actions.view(event)
    } catch (error) {
      setViewError(error.message || 'Não foi possível abrir o ambiente.')
    } finally {
      setViewing(false)
    }
  }

  if (editing) {
    return <EventFormWindow event={event} allowSvg={access.profile === 'master'} codes={codes} actions={actions} onClose={() => setEditing(false)} />
  }

  return (
    <AdminWindow
      title={<>
        <span className="adm-event-dot" aria-hidden="true" style={{ background: event.color_secondary || undefined, borderColor: event.color_primary || undefined }} />
        {event.name}
      </>}
      onClose={onClose}
      actions={(covered || closed) && <div className="adm-window-actions">
        <ClosedBadge event={event} />
        {covered && (
          <button type="button" ref={pencil} className="adm-icon-btn" aria-label="Editar evento" title="Editar evento"
            disabled={access.readOnly || closed} onClick={() => { setEditing(true); setArchiving(false) }}>
            <PencilIcon />
          </button>
        )}
      </div>}
      footer={<>
        {access.shows.eventLifecycle && (
          <AdminButton variant="secondary" className="adm-btn--left" disabled={access.readOnly || closed}
            onClick={() => { setArchiving(true); setTyped('') }}>
            {closed ? 'Já arquivado' : 'Arquivar evento'}
          </AdminButton>
        )}
        {access.shows.environments && !viewReason && (
          <AdminButton disabled={viewing} onClick={view}>{viewing ? 'Abrindo...' : 'Visualizar ambiente'}</AdminButton>
        )}
        <AdminButton variant="secondary" onClick={onClose}>Fechar</AdminButton>
      </>}
    >
      <p className="adm-muted adm-event-about">{event.code || 'Sem código'} · {event.description || 'Sem descrição.'}</p>
      {viewReason && <p className="adm-muted">Visualizar indisponível: {viewReason}</p>}
      {viewError && <p role="alert" className="adm-warning">{viewError}</p>}

      <div className="adm-stats">
        <AdminStat value={people.length} label={people.length === 1 ? 'participante confirmado' : 'participantes confirmados'} />
        {canManage && <AdminStat value={data.emails?.length ?? '—'} label={data.emails?.length === 1 ? 'e-mail convidado' : 'e-mails convidados'} />}
        <AdminStat value={courseCount} label={courseCount === 1 ? 'curso ativo' : 'cursos ativos'} />
        <AdminStat value={workload.lessons} label={`${workload.lessons === 1 ? 'aula' : 'aulas'} · ${formatHours(workload.hours)}`} />
      </div>

      {canManage && (
        <AdminCard title="Convites e e-mails">
          <p className="adm-muted">
            E-mails nesta lista são convites. A conta só acessa o evento depois de confirmar a posse do
            e-mail; participantes confirmados veem a logo, as cores e apenas os cursos daquele evento.
          </p>
          {!closed && (
            <form onSubmit={invite}>
              <textarea className="adm-input adm-event-emails" aria-label="E-mails para convidar" value={emailsInput}
                placeholder="Cole os e-mails aqui, um por linha (ou separados por vírgula)" onChange={input => setEmailsInput(input.target.value)} />
              <AdminButton type="submit">Adicionar convidados</AdminButton>
            </form>
          )}
          {data.emails === undefined && <p className="adm-muted">Carregando...</p>}
          {data.emails === null && <LoadFailure failure={data.emailsFailure} onRetry={data.reloadEmails} />}
          {data.emails?.length === 0 && <p className="adm-muted">Nenhum e-mail convidado nesse evento ainda.</p>}
          {data.emails?.length > 0 && (
            <ul className="adm-event-invites">
              {data.emails.map(item => (
                <li key={item.id}>
                  <span>{item.email}</span>
                  {!closed && <button type="button" className="adm-link" aria-label={`Remover convite de ${item.email}`} onClick={() => removeInvite(item.email)}>remover</button>}
                </li>
              ))}
            </ul>
          )}
        </AdminCard>
      )}

      <AdminCard title="Participantes confirmados">
        <p className="adm-muted">Aparecem aqui somente contas que confirmaram o próprio e-mail para este evento.</p>
        {people.length === 0 ? <p className="adm-muted">Nenhum participante confirmado ainda.</p> : (
          <AdminTable>
            <thead><tr><th>Nome</th>{access.shows.personalData && covered && <th>E-mail</th>}</tr></thead>
            <tbody>
              {people.map(person => (
                <tr key={person.student_code}><td>{person.name}</td>{access.shows.personalData && covered && <td>{person.email}</td>}</tr>
              ))}
            </tbody>
          </AdminTable>
        )}
      </AdminCard>

      {canManage && (
        <AdminCard title="Atividades substitutivas">
          <p className="adm-muted">Mostra apenas quem iniciou ou concluiu o curso vinculado a uma parte do módulo.</p>
          {data.progress === undefined && <p className="adm-muted">Carregando...</p>}
          {data.progress === null && <LoadFailure failure={data.progressFailure} onRetry={data.reloadProgress} />}
          {data.progress?.length === 0 && <p className="adm-muted">Nenhuma atividade iniciada ainda.</p>}
          {data.progress?.length > 0 && (
            <AdminTable>
              <thead><tr><th>Nome</th><th>E-mail</th><th>Módulo</th><th>Data</th><th>Estado</th><th>Presença-aula</th></tr></thead>
              <tbody>
                {data.progress.map((row, index) => (
                  <tr key={`${row.student_code}-${row.module}-${index}`}>
                    <td>{row.name}</td><td>{row.email}</td><td>{row.module}</td><td>{row.date || '—'}</td><td>{row.state}</td><td>{row.attendance_class}</td>
                  </tr>
                ))}
              </tbody>
            </AdminTable>
          )}
        </AdminCard>
      )}

      {archiving && (
        <form className="adm-box adm-box--danger" onSubmit={archive}>
          <p>Arquivar <b>{event.name}</b> desativa o evento e revoga o acesso dos participantes. Cursos e histórico são preservados, e o painel não tem como restaurar.</p>
          <label className="adm-field">Digite EXCLUIR para confirmar
            <input className="adm-input" autoFocus autoComplete="off" value={typed} onChange={input => setTyped(input.target.value)} />
          </label>
          <div className="adm-box-actions">
            <AdminButton variant="secondary" onClick={() => setArchiving(false)}>Cancelar</AdminButton>
            <AdminButton variant="accent" type="submit" disabled={typed !== 'EXCLUIR'}>Confirmar arquivamento</AdminButton>
          </div>
        </form>
      )}
    </AdminWindow>
  )
}

export default EventWindow
