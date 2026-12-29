// Janela `+ Lançar frequência`: acha a aula pelo dia ou pelo evento e pede o lançamento dela. Também
// desfaz o empate do dia com mais de uma aula no calendário.
import { useState } from 'react'
import { formatDate, groupByDay, splitByDate } from '../../utils/attendanceCalendar'
import AdminButton from './AdminButton'
import AdminWindow from './AdminWindow'
import { formatHours } from './eventRules.js'

/**
 * @param {object} props
 * @param {object[]} props.lessons aulas que podem ser abertas, cada uma com `eventId`
 * @param {boolean} [props.readOnly] a conta só vê a presença
 * @param {Array<{key: string, name: string}>} props.environments eventos e plataforma dessas aulas
 * @param {(eventId: ?number) => string} props.environmentName
 * @param {string} props.initialDate dia em que a aba `Aulas do dia` abre
 * @param {(lesson: object) => void} props.onPick
 * @param {() => void} props.onClose
 */
function AttendancePicker({ lessons, readOnly = false, environments, environmentName, initialDate, onPick, onClose }) {
  const action = readOnly ? 'Ver presença' : 'Lançar frequência'
  const [tab, setTab] = useState('day')
  const [date, setDate] = useState(initialDate)
  const [key, setKey] = useState(environments[0]?.key || '')
  const byDay = groupByDay(lessons).get(date) || []
  const { dated, undated } = splitByDate(lessons.filter(lesson => String(lesson.eventId ?? 'platform') === key))
  const rows = tab === 'day' ? byDay : [...dated, ...undated]

  return (
    <AdminWindow title={action} onClose={onClose} narrow
      footer={<AdminButton variant="secondary" onClick={onClose}>Fechar</AdminButton>}>
      <div className="adm-mode adm-picker-tabs" role="group" aria-label="Como achar a aula">
        <button type="button" aria-pressed={tab === 'day'} onClick={() => setTab('day')}>Aulas do dia</button>
        <button type="button" aria-pressed={tab === 'event'} onClick={() => setTab('event')}>Cursos / eventos</button>
      </div>
      {tab === 'day' ? (
        <label className="adm-field">Dia
          <input className="adm-input" type="date" value={date} onChange={input => setDate(input.target.value)} />
        </label>
      ) : (
        <label className="adm-field">Escolha o evento
          <select className="adm-input" value={key} onChange={input => setKey(input.target.value)}>
            {environments.map(item => <option key={item.key} value={item.key}>{item.name}</option>)}
          </select>
        </label>
      )}
      {rows.length === 0 ? (
        <p className="adm-muted">{tab === 'day' ? 'Nenhuma aula programada para esta data.' : 'Nenhuma aula cadastrada.'}</p>
      ) : (
        <ul className="adm-lessons">
          {rows.map(lesson => (
            <li key={lesson.id}>
              <span className="adm-lesson-text">
                <b>{lesson.label}</b>
                <small>
                  {environmentName(lesson.eventId)} · {lesson.moduleName} · {formatDate(lesson.date)}
                  {lesson.hours ? ` · ${formatHours(lesson.hours)}` : ''}
                </small>
              </span>
              <AdminButton variant="accent" onClick={() => onPick(lesson)}>{action}</AdminButton>
            </li>
          ))}
        </ul>
      )}
    </AdminWindow>
  )
}

export default AttendancePicker
