// Relatório de presença por período, com exportação em CSV. Só lê (`GET /attendance/reports`); quem
// pode vê-lo é decidido por quem usa.
import { useState } from 'react'
import { formatDate, todayIso } from '../../utils/attendanceCalendar'
import AdminButton from './AdminButton'
import AdminCard from './AdminCard'
import AdminTable from './AdminTable'

/** Uma linha por presença do aluno: módulo, aula, data e de onde veio. */
function entriesFor(student) {
  return (student.attendance || []).flatMap(item => (item.presence_entries || []).map(entry => ({
    module: item.module,
    label: item.label,
    date: item.date ? formatDate(item.date) : '—',
    source: entry.source === 'manual' ? 'Manual' : 'Atividade substitutiva',
  })))
}

/** Datas inicial e final do pedido: a semana ou o mês da data de referência, ou o intervalo dado. */
function reportRange(form) {
  if (form.period === 'custom') return { start: form.start_date, end: form.end_date }

  const date = new Date(`${form.reference_date}T12:00:00`)
  const iso = value => value.toISOString().slice(0, 10)
  if (form.period === 'month') {
    return {
      start: iso(new Date(date.getFullYear(), date.getMonth(), 1, 12)),
      end: iso(new Date(date.getFullYear(), date.getMonth() + 1, 0, 12)),
    }
  }
  const start = new Date(date)
  start.setDate(date.getDate() - (date.getDay() || 7) + 1)
  const end = new Date(start)
  end.setDate(start.getDate() + 6)
  return { start: iso(start), end: iso(end) }
}

/** Baixa o relatório como `relatorio-frequencia.csv`. */
function exportCsv(report) {
  const headers = ['Aluno', 'E-mail', 'Módulo', 'Parte', 'Data da aula', 'Origem da presença']
  const rows = report.students.flatMap(student => entriesFor(student).map(entry => [
    student.name, student.email, entry.module, entry.label || 'Parte', entry.date, entry.source,
  ]))
  const csv = [headers, ...rows].map(row => row.map(value => `"${String(value ?? '').replaceAll('"', '""')}"`).join(',')).join('\r\n')
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }))
  link.download = 'relatorio-frequencia.csv'
  link.click()
  URL.revokeObjectURL(link.href)
}

/**
 * @param {object} props
 * @param {string} props.API_URL base da API
 * @param {object[]} props.events eventos que o relatório oferece
 * @param {boolean} props.allStudents pode pedir sem escolher evento
 */
function AttendanceReport({ API_URL, events, allStudents }) {
  const [form, setForm] = useState(() => ({ event_id: '', period: 'week', reference_date: todayIso(), start_date: '', end_date: '' }))
  const [report, setReport] = useState(null)
  const set = key => input => setForm(current => ({ ...current, [key]: input.target.value }))
  const dateField = (label, key) => (
    <label className="adm-field">{label}<input className="adm-input" type="date" value={form[key]} onChange={set(key)} /></label>
  )

  async function load(submit) {
    submit.preventDefault()
    if (!allStudents && !form.event_id) {
      alert('Selecione o evento do relatório.')
      return
    }
    const range = reportRange(form)
    const params = new URLSearchParams({ start_date: range.start, end_date: range.end })
    if (form.event_id) params.set('event_id', form.event_id)
    let data
    try {
      data = await (await fetch(`${API_URL}/attendance/reports?${params}`)).json()
    } catch {
      alert('Não foi possível conectar ao servidor.')
      return
    }
    if (!data.success) {
      alert(data.message || (typeof data.detail === 'string' ? data.detail : '') || 'Não foi possível gerar o relatório.')
      return
    }
    setReport(data)
  }

  return (
    <AdminCard title="Relatório de presença">
      <form onSubmit={load} className="adm-report-form">
        <label className="adm-field">Evento
          <select className="adm-input" value={form.event_id} onChange={set('event_id')}>
            <option value="">{allStudents ? 'Todos os alunos' : 'Selecione o evento'}</option>
            {events.map(event => <option key={event.id} value={event.id}>{event.name}</option>)}
          </select>
        </label>
        <label className="adm-field">Período
          <select className="adm-input" value={form.period} onChange={set('period')}>
            <option value="week">Semanal</option>
            <option value="month">Mensal</option>
            <option value="custom">Personalizado</option>
          </select>
        </label>
        {form.period === 'custom' ? <>{dateField('De', 'start_date')}{dateField('Até', 'end_date')}</> : dateField('Data de referência', 'reference_date')}
        <AdminButton type="submit" className="adm-report-submit">Gerar relatório</AdminButton>
      </form>

      {report && <>
        <AdminButton variant="secondary" onClick={() => exportCsv(report)}>Exportar CSV</AdminButton>
        <AdminTable>
          <thead><tr><th>Aluno</th><th>E-mail</th><th>Frequência</th><th>Presenças</th><th>Data e origem da presença</th><th>A realizar</th></tr></thead>
          <tbody>
            {report.students.map(student => (
              <tr key={student.student_code}>
                <td>{student.name}</td>
                <td>{student.email}</td>
                <td>{student.stats.frequencia != null ? `${student.stats.frequencia}%` : '—'}</td>
                <td>{student.stats.presencas}</td>
                <td className="adm-report-sources">
                  {entriesFor(student).map(entry => `${entry.date} — ${entry.module} — ${entry.label || 'Parte'} — ${entry.source}`).join('\n') || '—'}
                </td>
                <td>{student.stats.a_realizar}</td>
              </tr>
            ))}
          </tbody>
        </AdminTable>
      </>}
    </AdminCard>
  )
}

export default AttendanceReport
