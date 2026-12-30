// Aba Frequência do painel: cartões dos eventos, calendário e aulas de um deles e as janelas de
// lançamento, módulo e aula. Não chama as rotas de escrita nem decide permissão: recebe as ações de
// AdminPage e o `access` de utils/roles.js. "Aula" é a parte de um módulo.
import { useEffect, useState } from 'react'
import AttendanceTable from '../../components/AttendanceTable'
import AdminBadge from '../../components/admin/AdminBadge'
import AdminButton from '../../components/admin/AdminButton'
import AdminCard from '../../components/admin/AdminCard'
import { LessonWindow, ModuleWindow } from '../../components/admin/AttendanceForms'
import AttendancePicker from '../../components/admin/AttendancePicker'
import AttendanceReport from '../../components/admin/AttendanceReport'
import AttendanceWindow from '../../components/admin/AttendanceWindow'
import LoadFailure from '../../components/admin/LoadFailure'
import { ClosedBadge } from '../../components/admin/EventWindow'
import { countStatuses, isLaunched, loadRoster, savedStatuses } from '../../components/admin/attendanceRules.js'
import { eventForm, formatHours, isClosedEvent, totalHours } from '../../components/admin/eventRules.js'
import {
  formatDate, initialMonth, monthCells, splitByDate, stepMonth, todayIso,
} from '../../utils/attendanceCalendar'
import { viewOnlyParticipants } from '../../utils/roles'

const PLATFORM = 'platform'
const MONTHS = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro']
const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']

const keyOf = eventId => (eventId ? String(eventId) : PLATFORM)
const eventIdOf = key => (key === PLATFORM ? null : Number(key))
const plural = (total, one, many) => `${total} ${total === 1 ? one : many}`

/** Faixa do cartão: 72% na cor principal do evento e o resto na de destaque. */
function band(event) {
  const { color_primary: primary, color_secondary: secondary } = eventForm(event)
  return { background: `linear-gradient(90deg, ${primary} 72%, ${secondary} 72%)` }
}

/**
 * Situação de cada ambiente pedido, para os selos `Realizada`/`Pendente` e as contagens.
 * @param {string[]} keys ambientes
 * @param {unknown} version muda quando algo foi gravado
 * @returns {Object<string, {students?: object[], data?: object, failure?: object}>}
 */
function useRosters(API_URL, keys, version) {
  const [rosters, setRosters] = useState({})
  const wanted = keys.join(',')

  useEffect(() => {
    let cancelled = false
    for (const key of wanted ? wanted.split(',') : []) {
      loadRoster(API_URL, eventIdOf(key))
        .catch(error => ({ failure: error.failure }))
        .then(result => { if (!cancelled) setRosters(current => ({ ...current, [key]: result })) })
    }
    return () => { cancelled = true }
  }, [API_URL, wanted, version])

  return rosters
}

/** Quantas aulas já tiveram lançamento; null sem a lista de alunos. */
function progressOf(lessons, roster) {
  if (!roster?.students || lessons.length === 0) return null
  const done = lessons.filter(lesson => isLaunched(roster.students, lesson.id)).length
  return { done, percent: Math.round(done / lessons.length * 100) }
}

/** Calendário de um mês; o dia com aula é um botão. */
function Calendar({ shown, onChange, lessons, launched, disabled, onPickDay }) {
  return (
    <div>
      <div className="adm-cal-head">
        <button type="button" className="adm-icon-btn" aria-label="Mês anterior" onClick={() => onChange(stepMonth(shown, -1))}>‹</button>
        <select className="adm-input adm-cal-month" aria-label="Mês" value={shown.month} onChange={input => onChange({ ...shown, month: Number(input.target.value) })}>
          {MONTHS.map((name, month) => <option key={name} value={month}>{name}</option>)}
        </select>
        <b>{shown.year}</b>
        <button type="button" className="adm-icon-btn" aria-label="Próximo mês" onClick={() => onChange(stepMonth(shown, 1))}>›</button>
      </div>
      <div className="adm-cal">
        {WEEKDAYS.map(day => <span key={day} className="adm-cal-weekday">{day}</span>)}
        {monthCells(shown.year, shown.month, lessons).map((cell, index) => {
          if (!cell) return <span key={`blank-${index}`} />
          if (cell.lessons.length === 0) return <span key={cell.date} className="adm-cal-day">{cell.day}</span>
          const done = cell.lessons.every(lesson => launched(lesson.id))
          const names = cell.lessons.map(lesson => (lesson.hours ? `${lesson.label} (${formatHours(lesson.hours)})` : lesson.label)).join(' · ')
          // Com uma aula só, o dia mostra a duração dela; com várias, quantas são.
          const single = cell.lessons.length === 1 ? cell.lessons[0].hours : null
          return (
            <button key={cell.date} type="button" className={done ? 'adm-cal-day adm-cal-day--done' : 'adm-cal-day adm-cal-day--lesson'}
              aria-label={`${formatDate(cell.date)}: ${names}`} title={names} disabled={disabled} onClick={() => onPickDay(cell)}>
              <span>{cell.day}</span>
              <small>
                {done ? '✓ ' : ''}
                {single ? formatHours(single) : <>{cell.lessons.length}<span className="adm-cal-word"> {cell.lessons.length === 1 ? 'aula' : 'aulas'}</span></>}
              </small>
            </button>
          )
        })}
      </div>
    </div>
  )
}

/**
 * @param {object} props
 * @param {string} props.API_URL base da API
 * @param {ReturnType<import('../../utils/roles').panelAccess>} props.access
 * @param {object[]} props.modules resposta de GET /attendance/modules (com as partes)
 * @param {object[]} props.events resposta de GET /events
 * @param {object[]} props.courses resposta de GET /courses
 * @param {object[]} props.students lista de alunos do painel, cada um com `events`
 * @param {object[]} props.participants resposta de `access.participantsPath`
 * @param {object} props.actions escritas de AdminPage: `mark` e as de `AttendanceForms`
 */
function FrequenciaTab({ API_URL, access, modules, events, courses, students, participants, actions }) {
  const [selected, setSelected] = useState('')
  const [shown, setShown] = useState(null)
  const [launching, setLaunching] = useState(null)
  const [picking, setPicking] = useState(null)
  const [moduleForm, setModuleForm] = useState(null)
  const [lessonForm, setLessonForm] = useState(null)
  const [version, setVersion] = useState(0)

  const sortedEvents = [...events].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' }))
  const eventOf = eventId => events.find(event => event.id === eventId)
  const environmentName = eventId => (eventId ? eventOf(eventId)?.name || 'Evento' : 'Plataforma')
  const closed = eventId => Boolean(eventId && eventOf(eventId) && isClosedEvent(eventOf(eventId)))
  const locked = eventId => access.readOnly || (eventId ? !access.coversEvent(eventId) : !access.shows.platformContent)

  const lessons = modules.flatMap(module => module.parts.map(part => ({ ...part, moduleName: module.name, eventId: module.event_id || null })))
  const lessonsOf = key => lessons.filter(lesson => keyOf(lesson.eventId) === key)
  const modulesOf = key => modules.filter(module => keyOf(module.event_id) === key)
  const showPlatform = access.shows.platformContent || modulesOf(PLATFORM).length > 0

  // Os eventos abertos com aula alimentam o progresso dos cartões; a plataforma só é buscada quando
  // aberta, porque o relatório dela traz todos os alunos.
  const rosterKeys = sortedEvents
    .filter(event => !isClosedEvent(event) && (lessonsOf(String(event.id)).length > 0 || selected === String(event.id)))
    .map(event => String(event.id))
  if (selected === PLATFORM && !locked(null)) rosterKeys.push(PLATFORM)
  const rosters = useRosters(API_URL, rosterKeys, `${version}:${modules.length}:${lessons.length}`)

  const peopleOf = id => (viewOnlyParticipants(access, id, participants)
    ?? students.filter(student => (student.events || []).some(event => String(event.id) === String(id)))).length

  function open(key) {
    setSelected(key)
    setShown(initialMonth(lessonsOf(key), todayIso()))
  }

  const windows = <>
    {picking && (() => {
      // Do calendário vêm as aulas do ambiente aberto, mesmo que só para ver.
      const available = picking.onlyKey
        ? lessonsOf(picking.onlyKey)
        : lessons.filter(lesson => !locked(lesson.eventId) && !closed(lesson.eventId))
      const environments = [...sortedEvents.map(event => ({ key: String(event.id), name: event.name })), { key: PLATFORM, name: 'Plataforma' }]
        .filter(item => available.some(lesson => keyOf(lesson.eventId) === item.key))
        .sort((a, b) => Number(b.key === selected) - Number(a.key === selected))
      return <AttendancePicker lessons={available} readOnly={Boolean(picking.onlyKey) && locked(eventIdOf(picking.onlyKey))}
        environments={environments} environmentName={environmentName} initialDate={picking.date}
        onPick={lesson => { setPicking(null); setLaunching(lesson) }} onClose={() => setPicking(null)} />
    })()}
    {launching && (
      <AttendanceWindow API_URL={API_URL} lesson={launching} environment={environmentName(launching.eventId)}
        students={access.shows.personalData ? students : []} events={sortedEvents.filter(event => access.coversEvent(event.id))}
        locked={locked(launching.eventId)} mark={actions.mark} onSaved={() => setVersion(value => value + 1)}
        onClose={() => setLaunching(null)} />
    )}
    {moduleForm && (
      <ModuleWindow module={moduleForm.module} eventId={eventIdOf(selected)} events={sortedEvents.filter(event => access.coversEvent(event.id))}
        allowPlatform={access.shows.platformContent} actions={actions} onClose={() => setModuleForm(null)} />
    )}
    {lessonForm && (
      <LessonWindow lesson={lessonForm.lesson} moduleId={lessonForm.moduleId} modules={modulesOf(selected)} courses={courses}
        allowFile={access.shows.courseFiles} actions={actions} onClose={() => setLessonForm(null)} />
    )}
  </>

  const launchButton = !access.readOnly && (
    <AdminButton variant="accent" className="adm-chips-action" onClick={() => setPicking({ date: todayIso() })}>+ Lançar frequência</AdminButton>
  )

  const retryRosters = () => setVersion(value => value + 1)

  if (!selected) {
    // Recusa de um evento aparece ao abri-lo; aqui só a falha que pode passar.
    const listFailure = rosterKeys.map(key => rosters[key]?.failure).find(failure => failure?.retryable)
    const card = (key, name, event, extra) => {
      const total = lessonsOf(key).length
      const progress = progressOf(lessonsOf(key), rosters[key])
      return (
        <button key={key} type="button" className={event && isClosedEvent(event) ? 'adm-event adm-event--closed' : 'adm-event'} onClick={() => open(key)}>
          <span className="adm-event-band" style={event ? band(event) : { background: 'var(--adm-navy)' }} />
          <span className="adm-event-body">
            <span className="adm-event-title">
              <strong>{name}</strong>
              {event && <ClosedBadge event={event} />}
              {event?.code && <small className="adm-muted adm-event-codetag">{event.code}</small>}
            </span>
            {event && <span className="adm-muted adm-event-desc">{event.description || 'Sem descrição.'}</span>}
            <span className="adm-event-meta">
              {extra}
              <span><b>{total}</b> {total === 1 ? 'aula' : 'aulas'}</span>
              {progress && <span><b>{progress.percent}%</b> ({progress.done}/{total})</span>}
            </span>
            {progress && <span className="adm-bar" aria-hidden="true"><i style={{ width: `${progress.percent}%`, background: 'var(--adm-orange)' }} /></span>}
          </span>
        </button>
      )
    }
    return (
      <>
        <div className="adm-chips">
          <span className="adm-muted">Escolha um evento para ver o calendário e a frequência das aulas.</span>
          {launchButton}
        </div>
        {listFailure && (
          <p role="alert" className="adm-warning">
            O andamento dos eventos está incompleto. {listFailure.message}{' '}
            <button type="button" className="adm-link" onClick={retryRosters}>Tentar de novo</button>
          </p>
        )}
        {sortedEvents.length === 0 && !showPlatform && <p className="adm-muted">Nenhum evento cadastrado.</p>}
        <div className="adm-events adm-attendance-events">
          {sortedEvents.map(event => {
            const people = peopleOf(event.id)
            return card(String(event.id), event.name, event, <span><b>{people}</b> {people === 1 ? 'aluno' : 'alunos'}</span>)
          })}
          {showPlatform && card(PLATFORM, 'Plataforma', null, <span>Aulas sem evento</span>)}
        </div>
        {access.shows.personalData && (
          <AttendanceReport API_URL={API_URL} events={sortedEvents.filter(event => access.coversEvent(event.id))} allStudents={access.shows.platformContent} />
        )}
        {windows}
      </>
    )
  }

  const eventId = eventIdOf(selected)
  const event = eventId ? eventOf(eventId) : null
  const ownLessons = lessonsOf(selected)
  const ownModules = modulesOf(selected)
  const roster = rosters[selected]
  const progress = progressOf(ownLessons, roster)
  const readOnly = locked(eventId)
  const isClosed = closed(eventId)
  // Sem escrita não há como ler a presença de uma aula sem evento; com o evento encerrado, a API recusa.
  const canOpen = !isClosed && !(readOnly && eventId === null)
  const launched = partId => Boolean(roster?.students && isLaunched(roster.students, partId))

  function lessonRow(lesson, moduleName) {
    const counts = roster?.students && launched(lesson.id) ? countStatuses(savedStatuses(roster.students, lesson.id)) : null
    const action = readOnly ? 'Ver presença' : launched(lesson.id) ? 'Editar frequência' : 'Lançar frequência'
    return (
      <li key={lesson.id}>
        <span className="adm-lesson-text">
          <b>{lesson.label}</b>
          <small>
            {moduleName && `${moduleName} · `}{formatDate(lesson.date)}
            {lesson.hours ? ` · ${formatHours(lesson.hours)}` : ''}
            {counts && ` · ${counts.presente} P · ${counts.falta} A · ${counts.justificada} Just.`}
          </small>
        </span>
        {roster?.students && <AdminBadge tone={launched(lesson.id) ? 'ok' : 'warn'}>{launched(lesson.id) ? 'Realizada' : 'Pendente'}</AdminBadge>}
        {canOpen && <AdminButton variant={readOnly || launched(lesson.id) ? 'secondary' : 'accent'} onClick={() => setLaunching(lesson)}>{action}</AdminButton>}
        <button type="button" className="adm-link" aria-label={`Editar aula ${lesson.label}`} disabled={readOnly}
          onClick={() => setLessonForm({ lesson })}>editar</button>
      </li>
    )
  }

  const { undated } = splitByDate(ownLessons)
  const hours = totalHours(ownLessons)

  return (
    <>
      <div className="adm-chips">
        <AdminButton variant="secondary" onClick={() => setSelected('')}>← Voltar aos eventos</AdminButton>
        {event && <span className="adm-event-dot" aria-hidden="true" style={{ background: event.color_secondary || undefined, borderColor: event.color_primary || undefined }} />}
        <h2 className="adm-card-title adm-attendance-name">{environmentName(eventId)}</h2>
        {event && <ClosedBadge event={event} />}
        <span className="adm-muted">
          {ownLessons.length === 0 ? 'Sem aulas' : progress ? `${progress.done}/${ownLessons.length} aulas · ${progress.percent}%` : plural(ownLessons.length, 'aula', 'aulas')}
          {hours > 0 && ` · ${formatHours(hours)}`}
        </span>
        {!readOnly && !isClosed && launchButton}
      </div>
      {isClosed && <p className="adm-muted">Evento arquivado ou inativo: a presença não pode ser alterada.</p>}
      {roster?.failure && <LoadFailure failure={roster.failure} onRetry={retryRosters} />}

      <div className="adm-split">
        <AdminCard title="Calendário">
          <Calendar shown={shown} onChange={setShown} lessons={ownLessons} launched={launched} disabled={!canOpen}
            onPickDay={cell => {
              if (cell.lessons.length === 1) setLaunching(cell.lessons[0])
              else setPicking({ date: cell.date, onlyKey: selected })
            }} />
        </AdminCard>

        <AdminCard title="Aulas do evento">
          <div className="adm-chips">
            <AdminButton variant="secondary" disabled={readOnly || isClosed} onClick={() => setModuleForm({})}>+ Novo módulo</AdminButton>
            <AdminButton variant="secondary" disabled={readOnly || isClosed || ownModules.length === 0} onClick={() => setLessonForm({})}>+ Nova aula</AdminButton>
          </div>
          {ownModules.length === 0 && <p className="adm-muted">Nenhum módulo cadastrado ainda.</p>}
          {ownModules.map(module => {
            const moduleLessons = splitByDate(ownLessons.filter(lesson => lesson.module_id === module.id)).dated
            return (
              <section key={module.id} className="adm-module" aria-label={module.name}>
                <div className="adm-module-head">
                  <h3>{module.name} <small>{plural(module.parts.length, 'aula', 'aulas')}</small></h3>
                  <button type="button" className="adm-link" aria-label={`Editar módulo ${module.name}`} disabled={readOnly}
                    onClick={() => setModuleForm({ module })}>editar módulo</button>
                  <button type="button" className="adm-link" aria-label={`Nova aula em ${module.name}`} disabled={readOnly || isClosed}
                    onClick={() => setLessonForm({ moduleId: module.id })}>+ aula</button>
                </div>
                {moduleLessons.length > 0 && <ul className="adm-lessons">{moduleLessons.map(lesson => lessonRow(lesson))}</ul>}
              </section>
            )
          })}
        </AdminCard>
      </div>

      {undated.length > 0 && (
        <AdminCard title="Aulas sem data">
          <ul className="adm-lessons">{undated.map(lesson => lessonRow(lesson, lesson.moduleName))}</ul>
        </AdminCard>
      )}

      {readOnly && eventId !== null && !isClosed && !roster?.failure && (
        <AdminCard title="Presença por aluno">
          {!roster && <p className="adm-muted">Carregando...</p>}
          {roster?.data && <AttendanceTable attendance={roster.data} eventId={eventId} className="adm-table-wrap adm-attendance" />}
        </AdminCard>
      )}
      {windows}
    </>
  )
}

export default FrequenciaTab
