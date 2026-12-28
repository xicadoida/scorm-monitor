// Presença por aluno, a partir da resposta de GET /views/events/{id}/attendance. Mostra nomes, nunca
// e-mail nem código. Não busca nem grava nada: quem lança a presença é quem passa `onMark`.

// Situações que a API aceita no lançamento; "atividade_substitutiva" é calculada por ela.
const MARK_LABELS = {
  presente: 'Presente',
  falta: 'Falta',
  justificada: 'Falta justificada',
  a_realizar: 'A realizar'
}
const STATUS_LABELS = { ...MARK_LABELS, atividade_substitutiva: 'Atividade substitutiva' }

/**
 * Desenha a tabela de presença. Com `onMark`, cada parte ativa de módulo do próprio evento vira uma
 * lista de situações; módulo global e parte arquivada a API não deixa o professor alterar.
 *
 * @param {object} props
 * @param {{modules: object[], students: object[]}} props.attendance resposta da API
 * @param {number} props.eventId evento da resposta
 * @param {string} props.className classe do contêiner com rolagem
 * @param {{table?: object, th?: object, td?: object}} [props.styles] para telas sem folha de estilo própria
 * @param {(studentCode: string, partId: number, status: string) => void} [props.onMark]
 * @param {boolean} [props.saving] desliga as listas durante a gravação
 */
function AttendanceTable({ attendance, eventId, className, styles = {}, onMark, saving = false }) {
  const modules = attendance.modules.filter(module => module.parts.length > 0)
  const students = attendance.students
  const parts = modules.flatMap(module => module.parts.map(part => ({
    ...part,
    moduleName: module.name,
    editable: Boolean(onMark) && part.active && module.event_id === eventId
  })))

  if (parts.length === 0) return <p>Nenhuma aula de frequência neste evento.</p>
  if (students.length === 0) return <p>Nenhum participante confirmado ainda.</p>

  return (
    <div className={className} style={{ overflowX: 'auto' }}>
      <table style={styles.table}>
        <thead>
          <tr>
            <th rowSpan={2} style={styles.th}>Nome</th>
            {modules.map(module => <th key={module.module_id} colSpan={module.parts.length} style={styles.th}>{module.name}</th>)}
            <th rowSpan={2} style={styles.th}>Frequência</th>
          </tr>
          <tr>{parts.map(part => <th key={part.part_id} style={styles.th}>{part.label}{!part.active && ' (arquivada)'}</th>)}</tr>
        </thead>
        <tbody>{students.map(student => {
          const statuses = new Map(student.parts.map(item => [item.part_id, item.status]))
          return (
            <tr key={student.student_code}>
              <td style={styles.td}>{student.name}</td>
              {parts.map(part => {
                const status = statuses.get(part.part_id) || 'a_realizar'
                return (
                  <td key={part.part_id} style={styles.td}>
                    {part.editable ? (
                      <select
                        aria-label={`${student.name}: ${part.moduleName}, ${part.label}`}
                        value={status}
                        disabled={saving}
                        onChange={event => onMark(student.student_code, part.part_id, event.target.value)}
                      >
                        {!MARK_LABELS[status] && <option value={status} disabled>{STATUS_LABELS[status] || status}</option>}
                        {Object.entries(MARK_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                      </select>
                    ) : STATUS_LABELS[status] || status}
                  </td>
                )
              })}
              <td style={styles.td}>{student.percent === null ? '—' : `${student.percent}%`}</td>
            </tr>
          )
        })}</tbody>
      </table>
    </div>
  )
}

export default AttendanceTable
