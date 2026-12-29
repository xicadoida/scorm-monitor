// Aba Eventos do painel: cartões com a faixa nas cores do evento, a ficha e `Criar evento`. Não
// chama as rotas de escrita nem decide permissão: recebe as ações de AdminPage e o `access` de
// utils/roles.js.
import { useState } from 'react'
import AdminButton from '../../components/admin/AdminButton'
import EventFormWindow from '../../components/admin/EventFormWindow'
import EventWindow, { ClosedBadge } from '../../components/admin/EventWindow'
import { eventForm, eventWorkload, formatHours, isClosedEvent } from '../../components/admin/eventRules.js'
import { viewOnlyParticipants } from '../../utils/roles'

/** Faixa do topo do cartão: 72% na cor principal e o resto na de destaque. */
function band(event) {
  const { color_primary: primary, color_secondary: secondary } = eventForm(event)
  return { background: `linear-gradient(90deg, ${primary} 72%, ${secondary} 72%)` }
}

/**
 * @param {object} props
 * @param {string} props.API_URL base da API
 * @param {ReturnType<import('../../utils/roles').panelAccess>} props.access
 * @param {object[]} props.events resposta de GET /events
 * @param {object[]} props.courses resposta de GET /courses
 * @param {object[]} props.modules resposta de GET /attendance/modules (com as partes)
 * @param {object[]} props.students lista de alunos do painel, cada um com `events`
 * @param {object[]} props.participants resposta de `access.participantsPath`
 * @param {boolean} props.creating a janela `Criar evento` está pedida
 * @param {(open: boolean) => void} props.onCreatingChange
 * @param {object} props.actions escritas de AdminPage (ver `EventWindow`)
 */
function EventosTab({ API_URL, access, events, courses, modules, students, participants, creating, onCreatingChange, actions }) {
  const [openId, setOpenId] = useState(null)
  const canCreate = access.shows.eventLifecycle && !access.readOnly

  const peopleOf = id => (viewOnlyParticipants(access, id, participants)
    ?? students.filter(student => (student.events || []).some(event => String(event.id) === String(id))))
    .slice().sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
  const coursesOf = id => courses.filter(course => course.active && course.event_id === id).length
  const openEvent = events.find(event => event.id === openId)
  const codesExcept = id => events.filter(event => event.id !== id && event.code).map(event => event.code)

  return (
    <>
      <div className="adm-chips">
        <span className="adm-muted adm-chips-action">{events.length} {events.length === 1 ? 'evento' : 'eventos'}</span>
        {access.shows.eventLifecycle && (
          <AdminButton variant="accent" disabled={access.readOnly} onClick={() => onCreatingChange(true)}>+ Criar evento</AdminButton>
        )}
      </div>

      {events.length === 0 ? (
        <p className="adm-muted">Nenhum evento cadastrado.</p>
      ) : (
        <div className="adm-events">
          {events.map(event => {
            const people = peopleOf(event.id).length
            const total = coursesOf(event.id)
            const workload = eventWorkload(modules, event.id)
            return (
              <button key={event.id} type="button" className={isClosedEvent(event) ? 'adm-event adm-event--closed' : 'adm-event'} onClick={() => setOpenId(event.id)}>
                <span className="adm-event-band" style={band(event)} />
                <span className="adm-event-body">
                  <span className="adm-event-title">
                    <strong>{event.name}</strong>
                    <ClosedBadge event={event} />
                    {event.code && <small className="adm-muted adm-event-codetag">{event.code}</small>}
                  </span>
                  <span className="adm-muted adm-event-desc">{event.description || 'Sem descrição.'}</span>
                  <span className="adm-event-meta">
                    <span><b>{people}</b> {people === 1 ? 'participante' : 'participantes'}</span>
                    <span><b>{total}</b> {total === 1 ? 'curso' : 'cursos'}</span>
                    <span><b>{workload.lessons}</b> {workload.lessons === 1 ? 'aula' : 'aulas'}</span>
                    <span><b>{formatHours(workload.hours)}</b></span>
                  </span>
                </span>
              </button>
            )
          })}
        </div>
      )}

      {openEvent && (
        <EventWindow
          key={openEvent.id}
          API_URL={API_URL}
          access={access}
          event={openEvent}
          people={peopleOf(openEvent.id)}
          courseCount={coursesOf(openEvent.id)}
          workload={eventWorkload(modules, openEvent.id)}
          codes={codesExcept(openEvent.id)}
          actions={actions}
          onClose={() => setOpenId(null)}
        />
      )}
      {creating && canCreate && (
        <EventFormWindow allowSvg={access.profile === 'master'} codes={codesExcept(null)} actions={actions} onClose={() => onCreatingChange(false)} />
      )}
    </>
  )
}

export default EventosTab
