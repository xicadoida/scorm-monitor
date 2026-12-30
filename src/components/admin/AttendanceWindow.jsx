// Janela de lançamento de uma aula: situação por aluno, marcar todos e lista de e-mails. Carrega os
// alunos a cada abertura, para mostrar o que está salvo; a gravação é a ação recebida de AdminPage.
import { useEffect, useState } from 'react'
import { formatDate } from '../../utils/attendanceCalendar'
import AdminButton from './AdminButton'
import AdminWindow from './AdminWindow'
import LoadFailure from './LoadFailure'
import { describeFailure } from '../../utils/serverErrors.js'
import {
  MARKS, applyEmails, changedStatuses, countStatuses, isLaunched, loadRoster, markAll, savedStatuses,
} from './attendanceRules.js'
import { formatHours } from './eventRules.js'

// Gravações simultâneas por vez: uma turma inteira de uma só vez trava o banco.
const BATCH = 8

/** Envia as mudanças em blocos e devolve as mensagens das recusadas. */
async function saveChanges(changes, partId, mark) {
  const failures = []
  for (let start = 0; start < changes.length; start += BATCH) {
    const messages = await Promise.all(changes.slice(start, start + BATCH)
      .map(change => mark(change.student_code, partId, change.status)))
    failures.push(...messages.filter(Boolean))
  }
  return failures
}

/**
 * Só existe enquanto montada.
 * @param {object} props
 * @param {string} props.API_URL base da API
 * @param {{id: number, label: string, date: ?string, moduleName: string, eventId: ?number}} props.lesson
 * @param {string} props.environment nome do evento ou `Plataforma`
 * @param {object[]} props.students contas do painel, com `email` e `events`; vazio para a consulta
 * @param {object[]} props.events eventos que filtram os alunos de uma aula da plataforma
 * @param {boolean} props.locked só leitura: sem botão de gravar
 * @param {(studentCode: string, partId: number, status: string) => Promise<string>} props.mark grava
 *   uma presença; devolve '' ou a recusa
 * @param {() => void} props.onSaved alguma presença foi gravada
 * @param {() => void} props.onClose
 */
function AttendanceWindow({ API_URL, lesson, environment, students, events, locked, mark, onSaved, onClose }) {
  const [roster, setRoster] = useState(null)
  const [draft, setDraft] = useState({})
  const [error, setError] = useState('')
  // A lista não veio; `version` muda no `Tentar de novo`.
  const [loadFailure, setLoadFailure] = useState(null)
  const [version, setVersion] = useState(0)
  const [notice, setNotice] = useState('')
  const [saving, setSaving] = useState(false)
  const [eventFilter, setEventFilter] = useState('')
  const [pasting, setPasting] = useState(false)
  const [text, setText] = useState('')
  const [pasteStatus, setPasteStatus] = useState('presente')
  const [othersAbsent, setOthersAbsent] = useState(true)
  const [pasteError, setPasteError] = useState('')

  useEffect(() => {
    let cancelled = false
    loadRoster(API_URL, lesson.eventId)
      .then(result => {
        if (cancelled) return
        setLoadFailure(null)
        setRoster(result.students)
        setDraft(savedStatuses(result.students, lesson.id))
      })
      .catch(reason => { if (!cancelled) setLoadFailure(reason.failure ?? describeFailure({ status: 200 })) })
    return () => { cancelled = true }
  }, [API_URL, lesson.eventId, lesson.id, version])

  const accounts = new Map(students.map(student => [student.student_code, student]))
  const people = (roster || [])
    .map(person => ({ ...person, email: accounts.get(person.student_code)?.email }))
    .filter(person => !eventFilter || (accounts.get(person.student_code)?.events || [])
      .some(event => String(event.id) === eventFilter))
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
  const codes = people.map(person => person.student_code)
  const saved = roster ? savedStatuses(roster, lesson.id) : {}
  const changes = changedStatuses(saved, draft)
  const counts = countStatuses(Object.fromEntries(codes.map(code => [code, draft[code]])))
  const launched = roster ? isLaunched(roster, lesson.id) : false
  const title = locked ? 'Presença da aula' : launched ? 'Editar frequência' : 'Lançar frequência'
  const setAll = status => setDraft(current => markAll(current, codes, status))

  async function save() {
    setSaving(true)
    setError('')
    const failures = await saveChanges(changes, lesson.id, mark)
    if (failures.length < changes.length) onSaved()
    if (failures.length === 0) {
      alert(`Presença registrada para ${changes.length} aluno(s).`)
      onClose()
      return
    }
    // As que passaram já estão no banco: relê, para o rascunho ficar só com o que falta.
    await loadRoster(API_URL, lesson.eventId).then(result => setRoster(result.students)).catch(() => {})
    setError(`${failures.length} de ${changes.length} presenças não puderam ser registradas. ${failures[0]}`)
    setSaving(false)
  }

  function paste(submit) {
    submit.preventDefault()
    const result = applyEmails({ draft, text, people, status: pasteStatus, othersAbsent: pasteStatus === 'presente' && othersAbsent })
    if (result.found === 0) {
      setPasteError('Nenhum e-mail encontrado no texto colado.')
      return
    }
    if (result.matched === 0) {
      setPasteError('Nenhum dos e-mails é de um aluno desta lista.')
      return
    }
    setDraft(result.draft)
    const label = MARKS.find(item => item.value === pasteStatus).label
    setNotice(`Lista aplicada: ${result.matched} como ${label}${result.absent ? ` e ${result.absent} como Ausente` : ''}.`
      + (result.unknown.length ? ` E-mails fora desta lista: ${result.unknown.join(', ')}.` : '')
      + ' Confira e salve.')
    setPasteError('')
    setText('')
    setPasting(false)
  }

  const duration = lesson.hours ? ` (${formatHours(lesson.hours)})` : ''
  const subtitle = `${environment} · ${lesson.moduleName} · ${lesson.label} · ${formatDate(lesson.date)}${duration}`

  if (pasting) {
    return (
      <AdminWindow title="Lançar frequência por e-mail" onClose={() => setPasting(false)} bare>
        <form onSubmit={paste}>
          <div className="adm-window-body">
            <p className="adm-muted">{subtitle}</p>
            <p className="adm-muted">Cole os e-mails (um por linha, separados por vírgula ou dentro de um texto, como a lista exportada do Teams).</p>
            <textarea className="adm-input adm-textarea" aria-label="E-mails da lista" value={text} onChange={input => setText(input.target.value)} />
            <label className="adm-field">Quem está na lista fica como
              <select className="adm-input" value={pasteStatus} onChange={input => setPasteStatus(input.target.value)}>
                {MARKS.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
            </label>
            {pasteStatus === 'presente' && (
              <label className="adm-check">
                <input type="checkbox" checked={othersAbsent} onChange={input => setOthersAbsent(input.target.checked)} />
                Quem não está na lista fica como Ausente
              </label>
            )}
            {pasteError && <p role="alert" className="adm-warning">{pasteError}</p>}
          </div>
          <div className="adm-window-footer">
            <AdminButton variant="secondary" onClick={() => setPasting(false)}>Cancelar</AdminButton>
            <AdminButton variant="accent" type="submit">Aplicar lista de e-mails</AdminButton>
          </div>
        </form>
      </AdminWindow>
    )
  }

  return (
    <AdminWindow
      title={title}
      onClose={onClose}
      actions={!locked && roster?.length > 0 && (
        <AdminButton variant="secondary" disabled={saving} onClick={() => setPasting(true)}>Lançar frequência por e-mail</AdminButton>
      )}
      footer={locked ? <AdminButton variant="secondary" onClick={onClose}>Fechar</AdminButton> : <>
        <AdminButton variant="secondary" className="adm-btn--left" disabled={saving || people.length === 0} onClick={() => setAll('a_realizar')}>Limpar</AdminButton>
        <AdminButton variant="secondary" onClick={onClose}>Cancelar</AdminButton>
        <AdminButton variant="accent" disabled={saving || changes.length === 0} onClick={save}>
          {saving ? 'Salvando...' : launched ? 'Salvar alterações' : 'Lançar frequência'}
        </AdminButton>
      </>}
    >
      <p className="adm-muted">{subtitle}</p>
      {notice && <p role="status" className="adm-note">{notice}</p>}
      {error && <p role="alert" className="adm-warning">{error}</p>}
      {!roster && loadFailure && <LoadFailure failure={loadFailure} onRetry={() => setVersion(value => value + 1)} />}
      {!roster && !loadFailure && <p className="adm-muted">Carregando...</p>}

      {roster && <>
        {lesson.eventId === null && events.length > 0 && students.length > 0 && (
          <label className="adm-field">Alunos de
            <select className="adm-input" value={eventFilter} onChange={input => setEventFilter(input.target.value)}>
              <option value="">Todos os alunos</option>
              {events.map(event => <option key={event.id} value={event.id}>{event.name}</option>)}
            </select>
          </label>
        )}
        <div className="adm-chips">
          {MARKS.map(item => <span key={item.value} className={`adm-count adm-count--${item.value}`}>{item.count}: {counts[item.value]}</span>)}
          {!locked && <span className="adm-chips-action adm-inline">
            <AdminButton variant="secondary" disabled={saving || people.length === 0} onClick={() => setAll('presente')}>Todos presentes</AdminButton>
            <AdminButton variant="secondary" disabled={saving || people.length === 0} onClick={() => setAll('falta')}>Todos ausentes</AdminButton>
          </span>}
        </div>
        {people.length === 0 ? <p className="adm-muted">Nenhum participante confirmado ainda.</p> : (
          <ul className="adm-marks">
            {people.map(person => (
              <li key={person.student_code} aria-label={person.name}>
                <span className="adm-marks-person">
                  <b>{person.name}</b>
                  {person.email && <small>{person.email}</small>}
                  {draft[person.student_code] === 'atividade_substitutiva' && <small>Atividade substitutiva</small>}
                </span>
                {locked ? (
                  <span>{MARKS.find(item => item.value === draft[person.student_code])?.label
                    || (draft[person.student_code] === 'atividade_substitutiva' ? '' : 'A realizar')}</span>
                ) : (
                  <span className="adm-mode adm-mode--mark" role="group" aria-label={`Presença de ${person.name}`}>
                    {MARKS.map(item => {
                      const pressed = draft[person.student_code] === item.value
                      return (
                        <button key={item.value} type="button" data-mark={item.value} aria-pressed={pressed} disabled={saving}
                          // Clicar na situação marcada devolve a aula a "a realizar".
                          onClick={() => setDraft(current => markAll(current, [person.student_code], pressed ? 'a_realizar' : item.value))}>
                          {item.label}
                        </button>
                      )
                    })}
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </>}
    </AdminWindow>
  )
}

export default AttendanceWindow
