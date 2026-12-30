// Janela de uma turma: adicionar alunos e matricular a turma num curso. Não chama a API: recebe os
// códigos de quem já está na turma e as ações. Não tira aluno da turma (a API não tem essa rota).
import { useState } from 'react'
import { normalizeSearch } from '../../utils/search'
import AdminButton from './AdminButton'
import AdminCard from './AdminCard'
import AdminWindow from './AdminWindow'
import LoadFailure from './LoadFailure'

/**
 * @param {object} props
 * @param {string} props.name nome da turma
 * @param {string[]|null|undefined} props.memberCodes quem está na turma; undefined enquanto carrega,
 *   null quando a leitura falhou
 * @param {object} [props.memberFailure] por que a leitura falhou (ver `LoadFailure`)
 * @param {() => void} [props.onRetry] lê os alunos da turma de novo
 * @param {object[]} props.students contas que a lista oferece
 * @param {object[]} props.courses resposta de GET /courses
 * @param {boolean} props.personalData mostra o e-mail
 * @param {boolean} props.locked conta só de leitura: o que escreve fica desligado
 * @param {(studentCodes: string[]) => Promise<boolean>} props.onAddStudents true quando a API aceitou
 * @param {(courseCode: string) => Promise<boolean>} props.onEnroll o resultado é avisado por quem usa
 * @param {() => void} props.onClose
 */
function ClassWindow({ name, memberCodes, memberFailure, onRetry, students, courses, personalData, locked, onAddStudents, onEnroll, onClose }) {
  const [selected, setSelected] = useState([])
  const [query, setQuery] = useState('')
  const [courseCode, setCourseCode] = useState('')
  const [sending, setSending] = useState(false)

  const members = new Set(memberCodes || [])
  const needle = normalizeSearch(query)
  const shown = students
    .filter(student => normalizeSearch(`${student.name} ${personalData ? student.email : ''}`).includes(needle))
    // Quem já está na turma primeiro; depois, por nome.
    .sort((a, b) => members.has(b.student_code) - members.has(a.student_code) || a.name.localeCompare(b.name, 'pt-BR'))

  const toggle = (code, checked) =>
    setSelected(current => (checked ? [...current, code] : current.filter(item => item !== code)))

  async function add(event) {
    event.preventDefault()
    if (sending) return
    setSending(true)
    if (await onAddStudents(selected)) setSelected([])
    setSending(false)
  }

  async function enroll(event) {
    event.preventDefault()
    if (sending) return
    setSending(true)
    await onEnroll(courseCode)
    setSending(false)
  }

  return (
    <AdminWindow
      wide
      title={name}
      onClose={onClose}
      footer={<AdminButton variant="secondary" onClick={onClose}>Fechar</AdminButton>}
    >
      <div className="adm-columns adm-columns--preview">
        <AdminCard title="Adicionar alunos à turma">
          <input className="adm-input adm-members-search" aria-label="Pesquisar aluno" placeholder="Pesquisar aluno"
            value={query} onChange={event => setQuery(event.target.value)} />
          {memberCodes === undefined && <p className="adm-muted">Carregando...</p>}
          {memberCodes === null && <LoadFailure failure={memberFailure} onRetry={onRetry} />}
          <form onSubmit={add}>
            <fieldset className="adm-fieldset" disabled={locked}>
              {shown.length === 0 ? (
                <p className="adm-muted">Nenhum aluno nesta lista.</p>
              ) : (
                <div className="adm-members">
                  {shown.map(student => {
                    const inClass = members.has(student.student_code)
                    return (
                      <label key={student.student_code} className={inClass ? 'adm-member adm-member--in' : 'adm-member'}>
                        <input type="checkbox" disabled={inClass} checked={selected.includes(student.student_code)}
                          onChange={event => toggle(student.student_code, event.target.checked)} />
                        <span>
                          <strong>{student.name}</strong>
                          {personalData && <small>{student.email}</small>}
                          {inClass && <small className="adm-member-ok">✓ Já está na turma</small>}
                        </span>
                      </label>
                    )
                  })}
                </div>
              )}
              <div className="adm-box-actions">
                {/* A busca pode esconder quem está marcado; a contagem deixa isso à vista. */}
                {selected.length > 0 && <span className="adm-muted adm-btn--left" role="status">{selected.length} {selected.length === 1 ? 'selecionado' : 'selecionados'}</span>}
                <AdminButton type="submit" disabled={sending}>Adicionar selecionados</AdminButton>
              </div>
            </fieldset>
          </form>
        </AdminCard>

        <AdminCard title="Matricular turma em curso">
          <form onSubmit={enroll}>
            <fieldset className="adm-fieldset" disabled={locked}>
              <label className="adm-field">Curso
                <select className="adm-input" aria-label="Curso" value={courseCode} onChange={event => setCourseCode(event.target.value)}>
                  <option value="">Selecione um curso</option>
                  {courses.map(course => <option key={course.id} value={course.course_code}>{course.title}</option>)}
                </select>
              </label>
              <div className="adm-box-actions">
                <AdminButton variant="accent" type="submit" disabled={sending}>Matricular turma</AdminButton>
              </div>
            </fieldset>
          </form>
        </AdminCard>
      </div>
    </AdminWindow>
  )
}

export default ClassWindow
